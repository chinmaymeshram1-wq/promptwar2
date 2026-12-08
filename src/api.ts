/** Typed client for the two AI endpoints. Errors carry a user-safe message and the HTTP status. */
import type { ApiError, BriefRequest, BriefResponse, ExtractRequest, ExtractResponse } from '../shared/schemas';

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

const isApiError = (value: unknown): value is ApiError =>
  typeof value === 'object' && value !== null && typeof (value as ApiError).error === 'string';

export async function postJson<T>(
  path: string,
  body: unknown,
  signal?: AbortSignal,
  fetchImpl: typeof fetch = fetch,
): Promise<T> {
  let response: Response;
  try {
    response = await fetchImpl(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiRequestError('Network error. Check your connection and try again.', 0);
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiRequestError(isApiError(data) ? data.error : `Request failed (${response.status}).`, response.status);
  }
  return data as T;
}

export const extractFacility = (body: ExtractRequest, signal?: AbortSignal) =>
  postJson<ExtractResponse>('/api/extract', body, signal);

export const explainAssessment = (body: BriefRequest, signal?: AbortSignal) =>
  postJson<BriefResponse>('/api/brief', body, signal);
