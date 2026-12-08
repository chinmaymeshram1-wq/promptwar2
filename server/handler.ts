/**
 * Framework-agnostic HTTP policy shared by every API endpoint: method, same-origin, content type,
 * body size, JSON and schema validation, per-IP rate limit, response cache and safe error messages.
 * Used by the Vercel functions and the Vite dev server, and unit-tested directly.
 */
import type { z } from 'zod';
import type { ApiError } from '../shared/schemas.js';
import { cacheKey, type TtlCache } from './cache.js';
import type { RateLimiter } from './rateLimit.js';
import { ServiceError } from './serviceContext.js';

/** Default body cap for JSON endpoints. */
export const MAX_BODY_BYTES = 16 * 1024;
/** Cap for the extract endpoint, which may carry a base64 bill (stays under the 4.5 MB serverless limit). */
export const MAX_UPLOAD_BODY_BYTES = 4_400_000;

export interface HandlerRequest {
  method: string | undefined;
  contentType: string | undefined;
  clientIp: string;
  rawBody: string;
  /** Browser-sent Origin header; when present it must match `host`. */
  origin?: string;
  host?: string;
  requestId?: string;
}

export interface HandlerResponse<T> {
  status: number;
  body: T | ApiError;
  headers?: Record<string, string>;
}

export interface EndpointDeps<T> {
  limiter: RateLimiter;
  cache?: TtlCache<T>;
  log?: (event: Record<string, unknown>) => void;
}

export interface Endpoint<Req, Res> {
  name: string;
  schema: z.ZodType<Req>;
  run: (request: Req) => Promise<Res>;
  /** Body size cap in bytes; defaults to MAX_BODY_BYTES. */
  maxBytes?: number;
  /** Only successful, fully AI-generated results are worth caching. */
  shouldCache?: (response: Res) => boolean;
}

const error = (status: number, message: string, headers?: Record<string, string>): HandlerResponse<never> => ({
  status,
  body: { error: message },
  headers,
});

/** True when there is no Origin header (non-browser client) or it names the same host. */
export function isSameOrigin(origin: string | undefined, host: string | undefined): boolean {
  if (!origin) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Runs every cheap rejection before any parsing or model work. */
function precheck(req: HandlerRequest, maxBytes: number): HandlerResponse<never> | null {
  if (req.method !== 'POST') return error(405, 'Method not allowed.', { Allow: 'POST' });
  if (!isSameOrigin(req.origin, req.host)) return error(403, 'Cross-origin requests are not allowed.');
  if (!req.contentType?.toLowerCase().startsWith('application/json')) {
    return error(415, 'Content-Type must be application/json.');
  }
  if (Buffer.byteLength(req.rawBody, 'utf8') > maxBytes) return error(413, 'Request body too large.');
  return null;
}

export async function handleEndpoint<Req, Res>(
  req: HandlerRequest,
  endpoint: Endpoint<Req, Res>,
  deps: EndpointDeps<Res>,
): Promise<HandlerResponse<Res>> {
  const rejected = precheck(req, endpoint.maxBytes ?? MAX_BODY_BYTES);
  if (rejected) return rejected;
  const log = (event: Record<string, unknown>) =>
    deps.log?.({ requestId: req.requestId, endpoint: endpoint.name, ...event });

  let json: unknown;
  try {
    json = JSON.parse(req.rawBody);
  } catch {
    return error(400, 'Body must be valid JSON.');
  }
  const parsed = endpoint.schema.safeParse(json);
  if (!parsed.success) return error(400, parsed.error.issues[0]?.message ?? 'Invalid request.');

  const key = cacheKey(`${endpoint.name}:${JSON.stringify(parsed.data)}`);
  const cached = deps.cache?.get(key);
  if (cached) {
    log({ event: 'cache_hit' });
    return { status: 200, body: { ...cached, cached: true } };
  }

  const limit = deps.limiter.check(req.clientIp);
  if (!limit.allowed) {
    return error(429, 'Too many requests. Please wait a moment.', { 'Retry-After': String(limit.retryAfterSeconds) });
  }

  try {
    const result = await endpoint.run(parsed.data);
    if (endpoint.shouldCache?.(result) ?? true) deps.cache?.set(key, result);
    log({ event: 'ok' });
    return { status: 200, body: result, headers: { 'X-RateLimit-Remaining': String(limit.remaining) } };
  } catch (err) {
    if (err instanceof ServiceError) return error(err.status, err.message);
    // Never leak internals (stack traces, upstream messages) to the client.
    log({ event: 'error', message: err instanceof Error ? err.message.slice(0, 300) : 'unknown' });
    return error(500, 'Something went wrong. Please try again.');
  }
}
