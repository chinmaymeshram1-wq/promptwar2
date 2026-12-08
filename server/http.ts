/** Adapts Web-standard Request/Response (Vercel Functions) to the framework-agnostic handler. */
import { randomUUID } from 'node:crypto';
import {
  BriefRequestSchema,
  ExtractRequestSchema,
  type BriefRequest,
  type BriefResponse,
  type ExtractRequest,
  type ExtractResponse,
} from '../shared/schemas.js';
import { TtlCache } from './cache.js';
import { createGeminiFromEnv, type GeminiConfig } from './gemini.js';
import { handleEndpoint, MAX_BODY_BYTES, MAX_UPLOAD_BODY_BYTES } from './handler.js';
import { RateLimiter } from './rateLimit.js';
import { explainAssessment } from './explain.js';
import { extractFacility } from './extract.js';

const RATE_LIMIT_PER_MINUTE = 10;
const CACHE_ENTRIES = 200;
const CACHE_TTL_MS = 15 * 60_000;
const REQUEST_BUDGET_MS = 40_000;

export type ApiRoute = 'extract' | 'brief';

interface Runtime {
  gemini: GeminiConfig;
  limiter: RateLimiter;
  log: (event: Record<string, unknown>) => void;
  extractCache: TtlCache<ExtractResponse>;
  briefCache: TtlCache<BriefResponse>;
}

let runtime: Runtime | undefined;

/** Built once per warm instance, so the SDK client, limiter and caches are reused across requests. */
export function getRuntime(): Runtime {
  runtime ??= {
    gemini: createGeminiFromEnv(),
    // One limiter for both routes: the budget is per visitor, not per endpoint.
    limiter: new RateLimiter(RATE_LIMIT_PER_MINUTE, 60_000),
    log: (event) => {
      console.info(JSON.stringify(event));
    },
    extractCache: new TtlCache(CACHE_ENTRIES, CACHE_TTL_MS),
    briefCache: new TtlCache(CACHE_ENTRIES, CACHE_TTL_MS),
  };
  return runtime;
}

const context = (rt: Runtime, requestId: string) => ({
  gemini: rt.gemini,
  signal: AbortSignal.timeout(REQUEST_BUDGET_MS),
  onModelError: (err: unknown) => {
    rt.log({ requestId, event: 'model_error', message: err instanceof Error ? err.message.slice(0, 300) : 'unknown' });
  },
});

export function clientIpFrom(headers: Headers): string {
  return headers.get('x-real-ip') ?? headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

export async function handleWebRequest(
  request: Request,
  route: ApiRoute,
  rt: Runtime = getRuntime(),
): Promise<Response> {
  const maxBytes = route === 'extract' ? MAX_UPLOAD_BODY_BYTES : MAX_BODY_BYTES;
  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  // Do not read an oversized body at all; the handler answers 413.
  const rawBody = declaredLength > maxBytes ? 'x'.repeat(maxBytes + 1) : await request.text();
  const requestId = request.headers.get('x-vercel-id') ?? randomUUID();
  const req = {
    method: request.method,
    contentType: request.headers.get('content-type') ?? undefined,
    clientIp: clientIpFrom(request.headers),
    rawBody,
    origin: request.headers.get('origin') ?? undefined,
    host: request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? undefined,
    requestId,
  };
  const base = { limiter: rt.limiter, log: rt.log };

  const result =
    route === 'extract'
      ? await handleEndpoint<ExtractRequest, ExtractResponse>(
          req,
          {
            name: 'extract',
            schema: ExtractRequestSchema,
            maxBytes: MAX_UPLOAD_BODY_BYTES,
            run: (body) => extractFacility(body, context(rt, requestId)),
          },
          { ...base, cache: rt.extractCache },
        )
      : await handleEndpoint<BriefRequest, BriefResponse>(
          req,
          {
            name: 'brief',
            schema: BriefRequestSchema,
            run: (body) => explainAssessment(body, context(rt, requestId)),
            shouldCache: (res) => res.source === 'gemini',
          },
          { ...base, cache: rt.briefCache },
        );

  return new Response(JSON.stringify(result.body), {
    status: result.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Request-Id': requestId,
      ...result.headers,
    },
  });
}
