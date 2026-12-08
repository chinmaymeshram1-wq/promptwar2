import { vi } from 'vitest';
import type { GeminiConfig, ModelClient } from '../server/gemini';

type Reply = { text: string; tokens?: number } | Error;

/** A scripted Gemini: each call consumes the next reply (an Error rejects). */
export function fakeClient(...replies: Reply[]) {
  const generateContent = vi.fn<ModelClient['generateContent']>(() => {
    const next = replies.shift();
    if (!next) return Promise.reject(new Error('no scripted reply'));
    if (next instanceof Error) return Promise.reject(next);
    return Promise.resolve({ text: next.text, usageMetadata: { totalTokenCount: next.tokens ?? 100 } });
  });
  return { generateContent };
}

export const gemini = (client: ModelClient | null, models = ['model-a', 'model-b']): GeminiConfig => ({
  client,
  models,
});
