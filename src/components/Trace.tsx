import type { AiMeta } from '../../shared/schemas';
import { useI18n } from '../i18n';

/** Shows how an AI answer was produced: each step, whether it passed, timing and token use. */
export function Trace({ meta }: { meta: AiMeta }) {
  const { t } = useI18n();
  const source = meta.source === 'gemini' ? `Gemini (${meta.model ?? '?'})` : t('ruleBased');
  return (
    <details className="trace">
      <summary>
        {t('howProduced')} · {source}
        {meta.cached ? ` · ${t('fromCache')}` : ''} · {t('tokens', { n: meta.usage.totalTokens })} · {meta.latencyMs} ms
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
