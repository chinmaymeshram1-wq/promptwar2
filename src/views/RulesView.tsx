import { useMemo, useState } from 'react';
import { DESTINATIONS, DESTINATION_LABELS, type Destination, type Sector } from '../../shared/factors';
import { matchRules, RULES_REVIEWED, STATUS_LABELS } from '../../shared/rules';
import type { Language } from '../../shared/schemas';
import { Card, SelectField } from '../components/Field';
import { SECTOR_OPTIONS } from '../components/FacilityForm';
import { t } from '../i18n';

interface Props {
  language: Language;
  initialSector: Sector;
  initialDestination: Destination;
}

export function RulesView({ language, initialSector, initialDestination }: Props) {
  const [sector, setSector] = useState<Sector>(initialSector);
  const [destinations, setDestinations] = useState<Destination[]>([initialDestination]);
  const [listedBuyer, setListedBuyer] = useState(false);
  const rules = useMemo(() => matchRules({ sector, destinations, listedBuyer }), [sector, destinations, listedBuyer]);

  const toggle = (d: Destination) =>
    setDestinations((current) => (current.includes(d) ? current.filter((x) => x !== d) : [...current, d]));

  return (
    <div className="stack" lang={language}>
      <header className="page-head">
        <h1>{t('rulesTitle', language)}</h1>
        <p>{t('rulesIntro', language)}</p>
      </header>
      <Card title={language === 'en' ? 'Your company' : 'आपकी कंपनी'}>
        <div className="grid-3">
          <SelectField
            label={language === 'en' ? 'Sector' : 'क्षेत्र'}
            value={sector}
            options={SECTOR_OPTIONS}
            onChange={setSector}
          />
          <fieldset className="checks">
            <legend>{language === 'en' ? 'Markets you sell to' : 'आप किन बाज़ारों में बेचते हैं'}</legend>
            {DESTINATIONS.map((d) => (
              <label key={d}>
                <input type="checkbox" checked={destinations.includes(d)} onChange={() => toggle(d)} />
                {DESTINATION_LABELS[d]}
              </label>
            ))}
          </fieldset>
          <div className="field checkbox">
            <label>
              <input type="checkbox" checked={listedBuyer} onChange={(e) => setListedBuyer(e.target.checked)} />
              {language === 'en'
                ? 'I supply a large listed Indian company'
                : 'मैं किसी बड़ी सूचीबद्ध भारतीय कंपनी को आपूर्ति करता हूँ'}
            </label>
          </div>
        </div>
      </Card>

      <p className="muted" aria-live="polite">
        {rules.length} {language === 'en' ? 'rule(s) apply' : 'नियम लागू'} · {t('reviewed', language)} {RULES_REVIEWED}
      </p>
      {rules.length === 0 && <p className="alert">{t('noRules', language)}</p>}
      <ul className="rules">
        {rules.map((rule) => (
          <li key={rule.id} className="rule card">
            <div className="rule-head">
              <span className={`badge ${rule.status}`}>{STATUS_LABELS[rule.status][language]}</span>
              <span className="badge neutral">{rule.jurisdiction}</span>
              <span className="muted">
                {t('effective', language)}: {rule.effective}
              </span>
            </div>
            <h2>{rule.title[language]}</h2>
            <p>{rule.summary[language]}</p>
            <p>
              <strong>{t('whatToDo', language)}:</strong> {rule.action[language]}
            </p>
            <p className="muted">
              {t('source', language)}:{' '}
              <a href={rule.source.url} target="_blank" rel="noopener noreferrer">
                {rule.source.label}
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
