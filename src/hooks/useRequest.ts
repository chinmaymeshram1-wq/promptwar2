import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiRequestError } from '../api';

export type RequestState<T> =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string; status: number }
  | { kind: 'done'; data: T };

/**
 * One request at a time: a new run cancels the previous one, unmount cancels everything,
 * and errors become user-safe messages.
 */
export function useRequest<Req, Res>(fn: (request: Req, signal: AbortSignal) => Promise<Res>) {
  const [state, setState] = useState<RequestState<Res>>({ kind: 'idle' });
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const run = useCallback(
    async (request: Req) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      setState({ kind: 'loading' });
      try {
        const data = await fn(request, controller.signal);
        if (!controller.signal.aborted) setState({ kind: 'done', data });
      } catch (err) {
        if (controller.signal.aborted) return;
        setState({
          kind: 'error',
          message: err instanceof Error ? err.message : 'Something went wrong.',
          status: err instanceof ApiRequestError ? err.status : -1,
        });
      }
    },
    [fn],
  );

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    setState({ kind: 'idle' });
  }, []);

  return { state, run, reset };
}
