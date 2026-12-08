import { useCallback, useEffect } from 'react';
import type { BriefRequest, BriefResponse, FacilityInput } from '../../../shared/schemas';
import { explainAssessment } from '../../api';
import { Card } from '../../components/Field';
import { Trace } from '../../components/Trace';
import { useRequest } from '../../hooks/useRequest';
import { useI18n } from '../../i18n';
import { actionLabelById } from '../../labels';

/** AI suggestions, requested automatically when the report opens and again when the language changes. */
export function BriefCard({
  input,
  onBrief,
}: {
  input: FacilityInput;
  onBrief: (brief: BriefResponse | null) => void;
}) {
  const { t, language } = useI18n();
  const fetcher = useCallback((req: BriefRequest, signal: AbortSignal) => explainAssessment(req, signal), []);
  const { state, run } = useRequest(fetcher);

  useEffect(() => {
    onBrief(null);
    void run({ input, language });
  }, [input, language, run, onBrief]);

  useEffect(() => {
    if (state.kind === 'done') onBrief(state.data);
  }, [state, onBrief]);

  return (
    <Card title={t('aiTitle')}>
      <div aria-live="polite" lang={language}>
        {state.kind === 'loading' && (
          <p className="muted loading-line">
            <span className="dot-pulse" aria-hidden="true" /> {t('aiLoading')}
          </p>
        )}
        {state.kind === 'error' && (
          <div className="alert" role="alert">
            <p>{state.message}</p>
            <button type="button" className="btn" onClick={() => void run({ input, language })}>
              {t('retry')}
            </button>
          </div>
        )}
        {state.kind === 'done' && (
          <div className="brief fade-in">
            {state.data.source === 'fallback' && <p className="tag">{t('ruleBrief')}</p>}
            <p className="headline">{state.data.brief.headline}</p>
            <ol className="reasoning">
              {state.data.brief.reasoning.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
            {state.data.brief.priorities.length > 0 && (
              <>
                <h3>{t('priorities')}</h3>
                <ul className="priorities">
                  {state.data.brief.priorities.map((p) => (
                    <li key={p.actionId}>
                      <strong>{actionLabelById(p.actionId, language)}</strong> {p.why}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="caution">{state.data.brief.caution}</p>
            <Trace meta={state.data} />
          </div>
        )}
        <p className="muted small">{t('aiNote')}</p>
      </div>
    </Card>
  );
}
