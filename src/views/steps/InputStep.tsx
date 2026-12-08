import { useId, useState } from 'react';
import type { DemoProfile } from '../../../shared/demoProfiles';
import { FILE_TYPES, LIMITS, type ExtractRequest, type ExtractResponse } from '../../../shared/schemas';
import { extractFacility } from '../../api';
import { useFileUpload, type UploadError } from '../../hooks/useFileUpload';
import { useRequest } from '../../hooks/useRequest';
import { useI18n, type StringKey } from '../../i18n';
import { StartOptions } from './StartOptions';

export const SAMPLE_TEXT = `We are a forging unit in Chakan making steel flanges. Last month we produced 380 tonnes.
Electricity bill shows 295,000 kWh. We burned 35 tonnes of coal in the furnace and 1,800 litres of diesel in the DG set.
We export about 1,200 tonnes a year to Germany. Main motors: 75 kW hammer drive IE1 running two shifts,
22 kW cooling water pump IE2 running round the clock.`;

const UPLOAD_ERRORS: Record<UploadError, StringKey> = { type: 'fileType', size: 'fileTooBig', content: 'fileContent' };

interface Props {
  onExtracted: (result: ExtractResponse) => void;
  onDemo: (profile: DemoProfile) => void;
  onManual: () => void;
}

/** Step 1: upload a bill or describe the factory for the AI, or start from a demo or an empty form. */
export function InputStep({ onExtracted, onDemo, onManual }: Props) {
  const { t } = useI18n();
  const fileId = useId();
  const [text, setText] = useState('');
  const upload = useFileUpload();
  const { state, run } = useRequest<ExtractRequest, ExtractResponse>(async (request, signal) => {
    const result = await extractFacility(request, signal);
    onExtracted(result);
    return result;
  });
  const canRead = (upload.file !== null || text.trim().length >= 20) && state.kind !== 'loading';
  const read = () => {
    const file = upload.file ? { mimeType: upload.file.mimeType, dataBase64: upload.file.dataBase64 } : undefined;
    void run({ text, file });
  };

  return (
    <section aria-labelledby="s1-title" className="stack fade-in">
      <h2 id="s1-title" className="step-title">
        {t('s1Title')}
      </h2>
      <div className="input-grid">
        <div className="panel">
          <h3>{t('uploadTitle')}</h3>
          <p className="muted">{t('uploadHint')}</p>
          <label htmlFor={fileId} className="dropzone">
            <span className="btn">{t('chooseFile')}</span>
            <span className="muted">{upload.file ? upload.file.name : 'PDF · JPG · PNG'}</span>
          </label>
          <input
            id={fileId}
            className="visually-hidden"
            type="file"
            accept={FILE_TYPES.join(',')}
            onChange={(e) => void upload.pick(e.target.files?.[0])}
          />
          {upload.error && (
            <p role="alert" className="field-error">
              {t(UPLOAD_ERRORS[upload.error])}
            </p>
          )}

          <h3 className="spaced">{t('describeTitle')}</h3>
          <p className="muted">{t('describeHint')}</p>
          <label htmlFor="describe" className="visually-hidden">
            {t('describeLabel')}
          </label>
          <textarea
            id="describe"
            rows={5}
            maxLength={LIMITS.textMaxChars}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
            }}
          />
          <div className="actions">
            <button type="button" className="btn primary" disabled={!canRead} onClick={read}>
              {state.kind === 'loading' ? t('reading') : t('readAi')}
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setText(SAMPLE_TEXT);
              }}
            >
              {t('sampleText')}
            </button>
            <span className="muted counter">
              {text.length}/{LIMITS.textMaxChars}
            </span>
          </div>
          <p className="muted small">{t('uploadPrivacy')}</p>
          <div aria-live="polite">
            {state.kind === 'error' && (
              <p role="alert" className="alert">
                {state.message}
              </p>
            )}
          </div>
        </div>
        <StartOptions onDemo={onDemo} onManual={onManual} />
      </div>
    </section>
  );
}
