/** Shared types for the AI services: the request context and user-safe errors. */
import type { GeminiConfig } from './gemini.js';

/** A failure whose message is safe to show users. */
export class ServiceError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ServiceError';
  }
}

/** What every AI service needs: model access, a cancellation budget and a clock (injectable in tests). */
export interface ServiceContext {
  gemini: GeminiConfig;
  signal?: AbortSignal;
  now?: () => number;
  onModelError?: (error: unknown) => void;
}
