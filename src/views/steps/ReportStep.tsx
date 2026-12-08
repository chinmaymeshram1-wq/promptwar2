import { useCallback, useState } from 'react';
import type { Assessment } from '../../../shared/assessment';
import type { BriefResponse, FacilityInput } from '../../../shared/schemas';
import { Card } from '../../components/Field';
import { EmissionsDonut } from '../../components/Charts';
import { ActionsTable, CbamOutlook, KpiGrid } from '../../components/Results';
import { useI18n } from '../../i18n';
import { downloadReportPdf, pdfFilename } from '../../pdf';
import { buildReport } from '../../report';
import { saveDocument } from '../../vault';
import { BriefCard } from './BriefCard';

interface Props {
  input: FacilityInput;
  assessment: Assessment;
  onEdit: () => void;
  onRestart: () => void;
}

export function ReportStep({ input, assessment, onEdit, onRestart }: Props) {
  const { t } = useI18n();
  const [brief, setBrief] = useState<BriefResponse | null>(null);
  const [note, setNote] = useState('');
  const onBrief = useCallback((next: BriefResponse | null) => {
    setBrief(next);
  }, []);

  const save = () => {
    const { ok } = saveDocument(input.productName, input, brief?.brief);
    setNote(ok ? t('saved') : t('saveFailed'));
  };

  return (
    <section aria-labelledby="s3-title" className="stack fade-in">
      <div className="report-head">
        <div>
          <h2 id="s3-title" className="step-title">
            {input.productName}
          </h2>
          <p className="muted">{input.companyName}</p>
        </div>
        <div className="actions">
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              void downloadReportPdf(buildReport(input, assessment, brief?.brief), pdfFilename(input.productName))
            }
          >
            {t('downloadPdf')}
          </button>
          <button type="button" className="btn" onClick={save}>
            {t('save')}
          </button>
        </div>
      </div>
      <p className="muted small" aria-live="polite">
        {note || t('pdfNote')}
      </p>
      <KpiGrid assessment={assessment} />
      <div className="report-grid">
        <EmissionsDonut footprint={assessment.footprint} />
        <CbamOutlook assessment={assessment} />
      </div>
      <BriefCard input={input} onBrief={onBrief} />
      <ActionsTable assessment={assessment} />
      <Card title={t('shareTitle')}>
        <div className="actions">
          <button type="button" className="btn" onClick={onEdit}>
            ← {t('editData')}
          </button>
          <button type="button" className="btn ghost" onClick={onRestart}>
            {t('newReport')}
          </button>
        </div>
      </Card>
    </section>
  );
}
