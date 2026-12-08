import { useId, useState } from 'react';
import { DEMO_PROFILES, type DemoProfile } from '../../../shared/demoProfiles';
import {
  FILE_TYPES,
  LIMITS,
  MAX_FILE_BASE64_CHARS,
  type ExtractRequest,
  type ExtractResponse,
} from '../../../shared/schemas';
import { extractFacility } from '../../api';
import { useRequest } from '../../hooks/useRequest';
import { useI18n } from '../../i18n';

export const SAMPLE_TEXT = `We are a forging unit in Chakan making steel flanges. Last month we produced 380 tonnes.
Electricity bill shows 295,000 kWh. We burned 35 tonnes of coal in the furnace and 1,800 litres of diesel in the DG set.
We export about 1,200 tonnes a year to Germany. Main motors: 75 kW hammer drive IE1 running two shifts,
22 kW cooling water pump IE2 running round the clock.`;

interface UploadedFile {
  name: string;
  mimeType: (typeof FILE_TYPES)[number];
  dataBase64: string;
}

/** Reads a File as base64 without the data-URL prefix. */
function readAsBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? (reader.result.split(',')[1] ?? '') : '');
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });
}

const isFileType = (type: string): type is UploadedFile['mimeType'] => (FILE_TYPES as readonly string[]).includes(type);

interface Props {
  onExtracted: (result: ExtractResponse) => void;
  onDemo: (profile: DemoProfile) => void;
  onManual: () => void;
}

export function InputStep({ onExtracted, onDemo, onManual }: Props) {
  const { t } = useI18n();
  const fileId = useId();
  const [text, setText] = useState('');
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [fileError, setFileError] = useState('');
  const { state, run } = useRequest<ExtractRequest, ExtractResponse>(async (request, signal) => {
    const result = await extractFacility(request, signal);
    onExtracted(result);
    return result;
  });
  const canRead = (file !== null || text.trim().length >= 20) && state.kind !== 'loading';

  const pickFile = async (picked: File | undefined) => {
    setFileError('');
    setFile(null);
    if (!picked) return;
    if (!isFileType(picked.type)) return setFileError(t('fileType'));
    const dataBase64 = await readAsBase64(picked);
    if (dataBase64.length > MAX_FILE_BASE64_CHARS) return setFileError(t('fileTooBig'));
    setFile({ name: picked.name, mimeType: picked.type, dataBase64 });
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
            <span className="muted">{file ? file.name : 'PDF · JPG · PNG'}</span>
          </label>
          <input
            id={fileId}
            className="visually-hidden"
            type="file"
            accept={FILE_TYPES.join(',')}
            onChange={(e) => void pickFile(e.target.files?.[0])}
          />
          {fileError && (
            <p role="alert" className="field-error">
              {fileError}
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
            onChange={(e) => setText(e.target.value)}
          />
          <div className="actions">
            <button
              type="button"
              className="btn primary"
              disabled={!canRead}
              onClick={() =>
                void run({ text, file: file ? { mimeType: file.mimeType, dataBase64: file.dataBase64 } : undefined })
              }
            >
              {state.kind === 'loading' ? <span className="spinner-label">{t('reading')}</span> : t('readAi')}
            </button>
            <button type="button" className="btn ghost" onClick={() => setText(SAMPLE_TEXT)}>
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

        <div className="stack">
          <div className="panel">
            <h3>{t('demoTitle')}</h3>
            <p className="muted">{t('demoHint')}</p>
            <ul className="demo-list">
              {DEMO_PROFILES.map((p) => (
                <li key={p.id}>
                  <button type="button" className="demo" onClick={() => onDemo(p)}>
                    <strong>{p.label}</strong>
                    <span className="muted">{p.blurb}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="panel">
            <h3>{t('manualTitle')}</h3>
            <p className="muted">{t('manualHint')}</p>
            <button type="button" className="btn" onClick={onManual}>
              {t('manualButton')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
