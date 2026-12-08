import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { TtlCache } from '../server/cache';
import { handleEndpoint, isSameOrigin, MAX_BODY_BYTES, type HandlerRequest } from '../server/handler';
import { RateLimiter } from '../server/rateLimit';
import { ServiceError } from '../server/serviceContext';

const schema = z.object({ name: z.string().min(1, 'Name required') });
const request = (overrides: Partial<HandlerRequest> = {}): HandlerRequest => ({
  method: 'POST',
  contentType: 'application/json',
  clientIp: '1.2.3.4',
  rawBody: JSON.stringify({ name: 'ok' }),
  origin: 'https://app.test',
  host: 'app.test',
  ...overrides,
});
const endpoint = (run = vi.fn(() => Promise.resolve({ hello: 'world' }))) => ({ name: 'test', schema, run });
const deps = (limit = 5) => ({
  limiter: new RateLimiter(limit, 60_000),
  cache: new TtlCache<{ hello: string }>(10, 60_000),
  log: vi.fn(),
});

describe('handleEndpoint', () => {
  it.each([
    ['wrong method', { method: 'GET' }, 405],
    ['cross-origin', { origin: 'https://evil.test' }, 403],
    ['malformed origin', { origin: 'not a url' }, 403],
    ['wrong content type', { contentType: 'text/plain' }, 415],
    ['oversized body', { rawBody: 'x'.repeat(MAX_BODY_BYTES + 1) }, 413],
    ['invalid JSON', { rawBody: '{nope' }, 400],
    ['schema failure', { rawBody: '{"name":""}' }, 400],
  ])('rejects %s before doing any work', async (_, overrides, status) => {
    const run = vi.fn();
    const res = await handleEndpoint(request(overrides), endpoint(run), deps());
    expect(res.status).toBe(status);
    expect(run).not.toHaveBeenCalled();
  });

  it('returns the first validation message', async () => {
    const res = await handleEndpoint(request({ rawBody: '{"name":""}' }), endpoint(), deps());
    expect(res.body).toEqual({ error: 'Name required' });
  });

  it('serves repeats from cache without running again', async () => {
    const run = vi.fn(() => Promise.resolve({ hello: 'world' }));
    const d = deps();
    await handleEndpoint(request(), endpoint(run), d);
    const second = await handleEndpoint(request(), endpoint(run), d);
    expect(run).toHaveBeenCalledTimes(1);
    expect(second.body).toEqual({ hello: 'world', cached: true });
  });

  it('respects shouldCache', async () => {
    const run = vi.fn(() => Promise.resolve({ hello: 'world' }));
    const d = deps();
    const ep = { ...endpoint(run), shouldCache: () => false };
    await handleEndpoint(request(), ep, d);
    await handleEndpoint(request(), ep, d);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('rate limits per client with Retry-After', async () => {
    const d = { ...deps(1), cache: undefined };
    await handleEndpoint(request(), endpoint(), d);
    const res = await handleEndpoint(request(), endpoint(), d);
    expect(res.status).toBe(429);
    expect(res.headers?.['Retry-After']).toBeDefined();
  });

  it('passes safe service errors through and hides unexpected ones', async () => {
    const safe = await handleEndpoint(
      request(),
      endpoint(vi.fn(() => Promise.reject(new ServiceError(503, 'AI off')))),
      deps(),
    );
    expect(safe).toMatchObject({ status: 503, body: { error: 'AI off' } });
    const d = deps();
    const leak = await handleEndpoint(request(), endpoint(vi.fn(() => Promise.reject(new Error('secret stack')))), d);
    expect(leak).toMatchObject({ status: 500, body: { error: 'Something went wrong. Please try again.' } });
    expect(JSON.stringify(leak.body)).not.toContain('secret');
    expect(d.log).toHaveBeenCalledWith(expect.objectContaining({ event: 'error' }));
  });
});

describe('isSameOrigin', () => {
  it('allows missing origins (server-to-server) and matching hosts only', () => {
    expect(isSameOrigin(undefined, 'a.test')).toBe(true);
    expect(isSameOrigin('https://a.test', 'a.test')).toBe(true);
    expect(isSameOrigin('https://b.test', 'a.test')).toBe(false);
  });
});
