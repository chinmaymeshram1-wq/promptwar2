import { useState } from 'react';
import { LIMITS, type ExtractRequest, type ExtractResponse, type ExtractedFields } from '../../shared/schemas';
import { extractFacility } from '../api';
import { useRequest } from '../hooks/useRequest';
import { Card } from './Field';
import { Trace } from './Trace';

const SAMPLE = `We are a forging unit in Chakan making steel flanges. Last month we produced 380 tonnes.
Electricity bill shows 295,000 kWh. We burned 35 tonnes of coal in the furnace and 1,800 litres of diesel in the DG set.
We export about 1,200 tonnes a year to Germany. Main motors: 75 kW hammer drive IE1 running two shifts,
22 kW cooling water pump IE2 running round the clock.`;

const label = (key: string) => key.replace(/([A-Z])/g, ' $1').toLowerCase();

export function AiReader({ onApply }: { onApply: (fields: ExtractedFields) => void }) {
  const [text, setText] = useState('');
  const [applied, setApplied] = useState(false);
  const { state, run } = useRequest<ExtractRequest, ExtractResponse>(extractFacility);
  const tooShort = text.trim().length < 20;

  const submit = () => {
    setApplied(false);
    void run({ text });
  };

  return (
    <Card title="1. Describe your factory, or paste a bill">
      <p className="muted">
        Gemini reads plain words (English or Hinglish) and fills the form with a quote for every value. You review
        before anything is calculated. Do not paste personal data.
      </p>
      <label htmlFor="ai-text" className="visually-hidden">
        Factory description
      </label>
      <textarea
        id="ai-text"
        rows={6}
        maxLength={LIMITS.textMaxChars}
        value={text}
        placeholder="Example: Last month we made 380 t of steel flanges, used 295,000 kWh and 35 t of coal…"
        onChange={(e) => setText(e.target.value)}
      />
      <div className="actions">
        <button type="button" className="btn primary" disabled={tooShort || state.kind === 'loading'} onClick={submit}>
          {state.kind === 'loading' ? 'Reading…' : 'Read with AI'}
        </button>
        <button type="button" className="btn ghost" onClick={() => setText(SAMPLE)}>
          Use sample text
        </button>
        <span className="muted counter">
          {text.length}/{LIMITS.textMaxChars}
        </span>
      </div>

      <div aria-live="polite">
        {state.kind === 'error' && (
          <p role="alert" className="alert">
            {state.message}
          </p>
        )}
        {state.kind === 'done' && (
          <div className="extraction">
            <h3>What the AI found</h3>
            {state.data.evidence.length === 0 ? (
              <p className="muted">No values could be read from this text.</p>
            ) : (
              <ul className="evidence" aria-label="Evidence quotes">
                {state.data.evidence.map((e, i) => (
                  <li key={i}>
                    <strong>{label(e.field)}</strong>: “{e.quote}”
                  </li>
                ))}
              </ul>
            )}
            {state.data.questions.length > 0 && (
              <>
                <h3>Questions to complete the picture</h3>
                <ul>
                  {state.data.questions.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </>
            )}
            <Trace meta={state.data} />
            <button
              type="button"
              className="btn primary"
              disabled={Object.keys(state.data.fields).length === 0}
              onClick={() => {
                onApply(state.data.fields);
                setApplied(true);
              }}
            >
              Apply {Object.keys(state.data.fields).length} value(s) to the form
            </button>
            {applied && <p className="success">Applied. Check the form below, then see your passport.</p>}
          </div>
        )}
      </div>
    </Card>
  );
}
