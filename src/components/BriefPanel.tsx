import { useCallback, useEffect } from 'react';
import type { Assessment } from '../../shared/assessment';
import type { BriefRequest, BriefResponse, FacilityInput, Language } from '../../shared/schemas';
import { explainAssessment } from '../api';
import { useRequest } from '../hooks/useRequest';
import { t } from '../i18n';
import { Card } from './Field';
import { Trace } from './Trace';

interface Props {
  input: FacilityInput;
  assessment: Assessment;
  language: Language;
  onBrief: (brief: BriefResponse | null) => void;
}

export function BriefPanel({ input, assessment, language, onBrief }: Props) {
  const fetcher = useCallback((req: BriefRequest, signal: AbortSignal) => explainAssessment(req, signal), []);
  const { state, run, reset } = useRequest(fetcher);
  const titles = new Map<string, string>(assessment.actions.map((a) => [a.id, a.title]));

  // A brief describes one exact input; any edit makes it stale.
  useEffect(() => {
    reset();
    onBrief(null);
  }, [input, language, reset, onBrief]);

  useEffect(() => {
    if (state.kind === 'done') onBrief(state.data);
  }, [state, onBrief]);

  return (
    <Card
      title={t('reasoning', language)}
      actions={
        <button
          type="button"
          className="btn primary"
          disabled={state.kind === 'loading'}
          onClick={() => void run({ input, language })}
        >
          {state.kind === 'loading' ? '…' : t('explain', language)}
        </button>
      }
    >
      <div aria-live="polite" lang={language}>
        {state.kind === 'idle' && (
          <p className="muted">
            Gemini explains the computed figures step by step. It can only quote numbers the calculators produced.
          </p>
        )}
        {state.kind === 'error' && (
          <p role="alert" className="alert">
            {state.message}
          </p>
        )}
        {state.kind === 'done' && (
          <div className="brief">
            <p className="headline">{state.data.brief.headline}</p>
            <ol className="reasoning">
              {state.data.brief.reasoning.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
            {state.data.brief.priorities.length > 0 && (
              <>
                <h3>{t('priorities', language)}</h3>
                <ul>
                  {state.data.brief.priorities.map((p) => (
                    <li key={p.actionId}>
                      <strong>{titles.get(p.actionId) ?? p.actionId}</strong>: {p.why}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="caution">{state.data.brief.caution}</p>
            <Trace meta={state.data} />
          </div>
        )}
      </div>
    </Card>
  );
}
