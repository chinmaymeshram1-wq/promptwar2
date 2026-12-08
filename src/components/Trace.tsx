import type { AiMeta } from '../../shared/schemas';
import { useI18n } from '../i18n';

/** Shows how an AI answer was produced: each step, whether it passed, timing and token use. */
export function Trace({ meta }: { meta: AiMeta }) {
  const { t } = useI18n();
  const source = meta.source === 'gemini' ? `Gemini (${meta.model ?? '?'})` : 'Rule-based';
  return (
    <details className="trace">
      <summary>
        {t('howProduced')} · {source}
        {meta.cached ? ` · ${t('fromCache')}` : ''} · {meta.usage.totalTokens} tokens · {meta.latencyMs} ms
      </summary>
      <ol>
        {meta.trace.map((step, i) => (
          <li key={i} className={step.ok ? 'ok' : 'warn'}>
            <span aria-hidden="true">{step.ok ? '✓' : '!'}</span> <strong>{step.step}</strong>: {step.detail}
          </li>
        ))}
      </ol>
    </details>
  );
}
