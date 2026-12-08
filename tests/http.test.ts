import { describe, expect, it, vi } from 'vitest';
import { TtlCache } from '../server/cache';
import { clientIpFrom, getRuntime, handleWebRequest } from '../server/http';
import { RateLimiter } from '../server/rateLimit';
import { facility } from './fixtures';
import type { fakeClient } from './fakeModel';
import { gemini } from './fakeModel';

const runtime = (client: ReturnType<typeof fakeClient> | null = null) => ({
  gemini: gemini(client),
  limiter: new RateLimiter(10, 60_000),
  log: vi.fn(),
  extractCache: new TtlCache<never>(10, 60_000),
  briefCache: new TtlCache<never>(10, 60_000),
});

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('http://app.test/api/brief', {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'app.test', ...headers },
    body: JSON.stringify(body),
  });

describe('handleWebRequest', () => {
  it('serves a rule-based brief with security headers when AI is off', async () => {
    const res = await handleWebRequest(post({ input: facility(), language: 'en' }), 'brief', runtime());
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-request-id')).toBeTruthy();
    expect(((await res.json()) as { source: string }).source).toBe('fallback');
  });

  it('routes extract to the rule-based reader without a key', async () => {
    const res = await handleWebRequest(
      post({ text: 'We produced 100 tonnes of steel and used 5,000 kWh.' }),
      'extract',
      runtime(),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { source: string; fields: Record<string, unknown> };
    expect(body.source).toBe('fallback');
    expect(body.fields).toMatchObject({
      outputTonnesPerMonth: 100,
      electricityKwhPerMonth: 5000,
      sector: 'iron_steel',
    });
  });

  it('allows larger bodies only for uploads', async () => {
    const big = { text: '', file: { mimeType: 'application/pdf', dataBase64: 'JVBER' + 'A'.repeat(20_000) } };
    expect((await handleWebRequest(post(big), 'extract', runtime())).status).toBe(503);
    expect((await handleWebRequest(post({ ...big, language: 'en' }), 'brief', runtime())).status).toBe(413);
  });

  it('rejects a declared oversized body without reading it', async () => {
    const req = post({ input: facility(), language: 'en' }, { 'content-length': '999999' });
    expect((await handleWebRequest(req, 'brief', runtime())).status).toBe(413);
  });

  it('builds the runtime once per instance', () => {
    expect(getRuntime()).toBe(getRuntime());
  });
});

describe('clientIpFrom', () => {
  it('prefers x-real-ip, then the first forwarded address', () => {
    expect(clientIpFrom(new Headers({ 'x-real-ip': '9.9.9.9', 'x-forwarded-for': '1.1.1.1' }))).toBe('9.9.9.9');
    expect(clientIpFrom(new Headers({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2' }))).toBe('1.1.1.1');
    expect(clientIpFrom(new Headers())).toBe('unknown');
  });
});
