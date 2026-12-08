import type { ExtractResponse } from '../../../shared/schemas';
import { Card } from '../../components/Field';
import { FacilityForm } from '../../components/FacilityForm';
import { Trace } from '../../components/Trace';
import type { useFacility } from '../../hooks/useFacility';
import { useI18n } from '../../i18n';

const fieldName = (key: string) => key.replace(/([A-Z])/g, ' $1').toLowerCase();

interface Props {
  facility: ReturnType<typeof useFacility>;
  extraction: ExtractResponse | null;
  demoName: string | null;
  onBack: () => void;
  onGenerate: () => void;
}

export function ReviewStep({ facility, extraction, demoName, onBack, onGenerate }: Props) {
  const { t } = useI18n();
  return (
    <section aria-labelledby="s2-title" className="stack fade-in">
      <div>
        <h2 id="s2-title" className="step-title">
          {t('s2Title')}
        </h2>
        <p className="muted">{t('s2Hint')}</p>
      </div>
      {demoName && <p className="banner">{t('demoLoaded', { name: demoName })}</p>}
      {extraction && (
        <Card title={extraction.source === 'gemini' ? t('aiFound') : t('ruleFound')}>
          {extraction.evidence.length === 0 ? (
            <p className="muted">{t('nothingRead')}</p>
          ) : (
            <ul className="evidence" aria-label="Evidence quotes">
              {extraction.evidence.map((e, i) => (
                <li key={i}>
                  <span className="tag">{fieldName(e.field)}</span> “{e.quote}”
                </li>
              ))}
            </ul>
          )}
          {extraction.questions.length > 0 && (
            <>
              <h3>{t('pleaseCheck')}</h3>
              <ul>
                {extraction.questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </>
          )}
          <Trace meta={extraction} />
        </Card>
      )}
      <FacilityForm draft={facility.draft} errors={facility.errors} update={facility.update} />
      <div className="action-bar">
        <button type="button" className="btn" onClick={onBack}>
          ← {t('back')}
        </button>
        {!facility.valid && (
          <span className="field-error" role="status">
            {t('fixFields')}
          </span>
        )}
        <button type="button" className="btn primary" disabled={!facility.valid} onClick={onGenerate}>
          {t('generate')} →
        </button>
      </div>
    </section>
  );
}
