import axe from 'axe-core';
import { expect, vi } from 'vitest';

export const LAZY = { timeout: 5000 };

export async function expectNoAxeViolations(container: HTMLElement) {
  // Contrast is verified in a real browser (jsdom cannot compute colours).
  const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const meta = { source: 'gemini', model: 'test-model', latencyMs: 5, usage: { modelCalls: 1, totalTokens: 42 } };

export const briefReply = (headline = 'Switch the furnace from coal first.') => ({
  ...meta,
  brief: {
    headline,
    reasoning: ['Direct emissions drive the EU charge.'],
    priorities: [{ actionId: 'coal_to_gas', why: 'Largest CBAM saving.' }],
    caution: 'Verify before quoting.',
  },
  trace: [{ step: 'Gemini explains the figures', detail: 'test-model', ok: true, durationMs: 5 }],
});

export const extractReply = {
  ...meta,
  fields: { productName: 'AI flanges', sector: 'iron_steel', outputTonnesPerMonth: 380 },
  evidence: [{ field: 'outputTonnesPerMonth', quote: 'we produced 380 tonnes' }],
  questions: ['How many kWh did you use?'],
  trace: [{ step: 'Gemini reads the text', detail: 'test-model', ok: true, durationMs: 5 }],
};

const urlOf = (input: RequestInfo | URL): string =>
  typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

/** Routes mocked fetch calls by API path. */
export function mockApi(routes: { extract?: [unknown, number?]; brief?: [unknown, number?] }) {
  vi.mocked(fetch).mockImplementation((input) => {
    const route = urlOf(input).endsWith('/api/extract') ? routes.extract : routes.brief;
    return route ? json(route[0], route[1]) : json({ error: 'unexpected' }, 500);
  });
}

/** Parsed JSON body of the first call made to an API path. */
export function sentBody(path: string): Record<string, unknown> {
  const call = vi.mocked(fetch).mock.calls.find(([url]) => urlOf(url).endsWith(path));
  return JSON.parse(call![1]!.body as string) as Record<string, unknown>;
}
