import { DEMO_PROFILES, type DemoProfile } from '../../../shared/demoProfiles';
import { useI18n } from '../../i18n';

/** The no-typing ways to start: a demo factory or an empty form. */
export function StartOptions({ onDemo, onManual }: { onDemo: (profile: DemoProfile) => void; onManual: () => void }) {
  const { t } = useI18n();
  return (
    <div className="stack">
      <div className="panel">
        <h3>{t('demoTitle')}</h3>
        <p className="muted">{t('demoHint')}</p>
        <ul className="demo-list">
          {DEMO_PROFILES.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="demo"
                onClick={() => {
                  onDemo(p);
                }}
              >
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
  );
}
