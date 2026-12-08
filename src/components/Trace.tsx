import type { AiMeta } from '../../shared/schemas';

/** Shows how an AI answer was produced: each step, whether it passed, timing and token use. */
export function Trace({ meta }: { meta: AiMeta }) {
  const sourceLabel = meta.source === 'gemini' ? `Gemini (${meta.model ?? 'unknown model'})` : 'Rule-based fallback';
  return (
    <details className="trace">
      <summary>
        How this answer was produced · {sourceLabel}
        {meta.cached ? ' · from cache' : ''} · {meta.usage.totalTokens} tokens · {meta.latencyMs} ms
      </summary>
      <ol>
        {meta.trace.map((step, i) => (
          <li key={i} className={step.ok ? 'ok' : 'warn'}>
            <span aria-hidden="true">{step.ok ? '✓' : '!'}</span> <strong>{step.step}</strong>: {step.detail}
            {step.durationMs > 0 && <span className="muted"> ({step.durationMs} ms)</span>}
          </li>
        ))}
      </ol>
    </details>
  );
}
