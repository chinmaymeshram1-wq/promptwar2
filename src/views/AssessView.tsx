import { useCallback, useState } from 'react';
import { DEMO_PROFILES } from '../../shared/demoProfiles';
import type { BriefResponse, ExtractedFields, FacilityInput, Language } from '../../shared/schemas';
import { AiReader } from '../components/AiReader';
import { BriefPanel } from '../components/BriefPanel';
import { Card } from '../components/Field';
import { FacilityForm } from '../components/FacilityForm';
import { ActionsTable, CbamOutlook, KpiGrid } from '../components/Results';
import { downloadText, passportCsv } from '../download';
import type { useFacility } from '../hooks/useFacility';
import { saveDocument } from '../vault';

interface Props {
  facility: ReturnType<typeof useFacility>;
  language: Language;
}

export function AssessView({ facility, language }: Props) {
  const { draft, errors, update, valid, assessment, setDraft, applyExtracted } = facility;
  const [brief, setBrief] = useState<BriefResponse | null>(null);
  const [saveNote, setSaveNote] = useState('');
  const onBrief = useCallback((next: BriefResponse | null) => setBrief(next), []);
  const onApply = useCallback((fields: ExtractedFields) => applyExtracted(fields), [applyExtracted]);

  const loadDemo = (input: FacilityInput) => {
    setDraft(input);
    setSaveNote('');
  };

  const save = (input: FacilityInput) => {
    const { ok } = saveDocument(input.productName, input, brief?.brief);
    setSaveNote(ok ? 'Saved to My documents (this browser only).' : 'Could not save: browser storage is unavailable.');
  };

  return (
    <div className="stack">
      <header className="page-head">
        <h1>Your product’s carbon passport</h1>
        <p>
          Per-product emissions, your EU carbon border tax exposure and the cuts that pay back. Every number comes from
          tested calculators; AI only reads your words and explains the results.
        </p>
        <div className="demo-row" role="group" aria-label="Load a demo factory">
          <span className="muted">Try a demo factory:</span>
          {DEMO_PROFILES.map((p) => (
            <button key={p.id} type="button" className="btn chip" title={p.blurb} onClick={() => loadDemo(p.input)}>
              {p.label}
            </button>
          ))}
        </div>
      </header>

      <AiReader onApply={onApply} />
      <FacilityForm draft={draft} errors={errors} update={update} />

      <section aria-labelledby="passport-title" className="stack">
        <h2 id="passport-title" className="section-title">
          3. Your passport
        </h2>
        {!valid || !assessment ? (
          <p className="alert" role="status">
            Fix the highlighted fields to see your passport.
          </p>
        ) : (
          <>
            <KpiGrid assessment={assessment} />
            <CbamOutlook assessment={assessment} />
            <ActionsTable assessment={assessment} />
            <BriefPanel input={valid} assessment={assessment} language={language} onBrief={onBrief} />
            <Card title="Keep and share">
              <div className="actions">
                <button type="button" className="btn primary" onClick={() => save(valid)}>
                  Save to My documents
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    downloadText(
                      `carbon-passport-${valid.productName.slice(0, 30)}.csv`,
                      passportCsv(valid, assessment),
                    )
                  }
                >
                  Download buyer data sheet (CSV)
                </button>
              </div>
              <p className="muted" aria-live="polite">
                {saveNote}
              </p>
            </Card>
          </>
        )}
      </section>
    </div>
  );
}
