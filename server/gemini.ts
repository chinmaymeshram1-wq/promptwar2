/**
 * Gemini access: one structured-output call with a per-call timeout, tried along a chain of models so
 * one overloaded or retired model never breaks the app. The API key is read from the server
 * environment only and never reaches the browser.
 */
import { GoogleGenAI, HarmBlockThreshold, HarmCategory, type GenerateContentParameters } from '@google/genai';
import type { TokenUsage } from '../shared/schemas.js';

/**
 * Benchmarked on 8 Dec 2026 with a JSON prompt: flash-lite-latest and 3-flash-preview answered in about
 * 6 s; 3.1-flash-lite returned 503 (high demand) and the 2.5 models return 404 (retired).
 */
const DEFAULT_MODELS = ['gemini-flash-lite-latest', 'gemini-3-flash-preview', 'gemini-3.5-flash'];
const CALL_TIMEOUT_MS = 15_000;

/** Minimal surface of `GoogleGenAI['models']` used here, so tests can pass a fake. */
export interface ModelClient {
  generateContent(params: GenerateContentParameters): Promise<{
    text?: string;
    usageMetadata?: { totalTokenCount?: number };
  }>;
}

export interface GeminiConfig {
  client: ModelClient | null;
  /** Tried in order; the first model that answers with valid JSON wins. */
  models: readonly string[];
}

/** `GEMINI_MODELS` is an optional comma-separated override of the model chain. */
export function createGeminiFromEnv(env: Record<string, string | undefined> = process.env): GeminiConfig {
  const apiKey = env.GEMINI_API_KEY?.trim();
  const configured = (env.GEMINI_MODELS ?? '')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  const models = configured.length > 0 ? configured : DEFAULT_MODELS;
  return { client: apiKey ? new GoogleGenAI({ apiKey }).models : null, models };
}

/** Blocks clearly harmful content in anything the model writes back. */
const SAFETY_SETTINGS = [
  HarmCategory.HARM_CATEGORY_HARASSMENT,
  HarmCategory.HARM_CATEGORY_HATE_SPEECH,
  HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
  HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
].map((category) => ({ category, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE }));

export interface JsonCall<T> {
  config: GeminiConfig & { client: ModelClient };
  systemInstruction: string;
  prompt: string;
  /** Optional document (PDF or image) sent alongside the prompt. */
  file?: { mimeType: string; dataBase64: string };
  responseSchema: Record<string, unknown>;
  /** Validates the parsed JSON; returning null moves on to the next model. */
  accept: (value: unknown) => T | null;
  signal?: AbortSignal;
  callTimeoutMs?: number;
  onError?: (error: unknown) => void;
}

export interface JsonResult<T> {
  /** The first accepted answer, or null if every model failed or answered invalidly. */
  value: T | null;
  model: string | null;
  usage: TokenUsage;
}

const promptParts = (call: Pick<JsonCall<unknown>, 'prompt' | 'file'>) => [
  ...(call.file ? [{ inlineData: { mimeType: call.file.mimeType, data: call.file.dataBase64 } }] : []),
  { text: call.prompt },
];

const callSignal = (budget: AbortSignal | undefined, timeoutMs: number): AbortSignal =>
  budget ? AbortSignal.any([budget, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs);

/** Tries each model in turn until one gives an accepted answer. Never throws. */
export async function generateJson<T>(call: JsonCall<T>): Promise<JsonResult<T>> {
  const usage: TokenUsage = { modelCalls: 0, totalTokens: 0 };
  for (const model of call.config.models) {
    if (call.signal?.aborted) break;
    try {
      const response = await call.config.client.generateContent({
        model,
        contents: [{ role: 'user', parts: promptParts(call) }],
        config: {
          systemInstruction: call.systemInstruction,
          responseMimeType: 'application/json',
          responseJsonSchema: call.responseSchema,
          safetySettings: SAFETY_SETTINGS,
          temperature: 0.2,
          abortSignal: callSignal(call.signal, call.callTimeoutMs ?? CALL_TIMEOUT_MS),
        },
      });
      usage.modelCalls++;
      usage.totalTokens += response.usageMetadata?.totalTokenCount ?? 0;
      const value = call.accept(JSON.parse(response.text ?? ''));
      if (value !== null) return { value, model, usage };
      call.onError?.(new Error(`${model} returned output that failed validation`));
    } catch (error) {
      call.onError?.(error);
    }
  }
  return { value: null, model: null, usage };
}
