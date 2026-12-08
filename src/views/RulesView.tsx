import { useMemo, useState } from 'react';
import { DESTINATIONS, SECTORS, type Destination, type Sector } from '../../shared/factors';
import { matchRules, RULES_REVIEWED, STATUS_LABELS } from '../../shared/rules';
import { Card, SelectField } from '../components/Field';
import { useI18n } from '../i18n';
import { destinationLabel, sectorLabel } from '../labels';

export function RulesView({
  initialSector,
  initialDestination,
}: {
  initialSector: Sector;
  initialDestination: Destination;
}) {
  const { t, language } = useI18n();
  const [sector, setSector] = useState<Sector>(initialSector);
  const [destinations, setDestinations] = useState<Destination[]>([initialDestination]);
  const [listedBuyer, setListedBuyer] = useState(false);
  const rules = useMemo(() => matchRules({ sector, destinations, listedBuyer }), [sector, destinations, listedBuyer]);
  const toggle = (d: Destination) => {
    setDestinations((current) => (current.includes(d) ? current.filter((x) => x !== d) : [...current, d]));
  };

  return (
    <div className="stack fade-in">
      <header className="page-head">
        <h1>{t('rulesTitle')}</h1>
        <p>{t('rulesIntro')}</p>
      </header>
      <Card title={t('yourCompany')}>
        <div className="form-grid filters">
          <SelectField
            label={t('sector')}
            value={sector}
            options={SECTORS.map((value) => ({ value, label: sectorLabel(value, language) }))}
            onChange={setSector}
          />
          <fieldset className="checks">
            <legend>{t('markets')}</legend>
            {DESTINATIONS.map((d) => (
              <label key={d} className="check">
                <input
                  type="checkbox"
                  checked={destinations.includes(d)}
                  onChange={() => {
                    toggle(d);
                  }}
                />
                {destinationLabel(d, language)}
              </label>
            ))}
          </fieldset>
          <label className="check">
            <input
              type="checkbox"
              checked={listedBuyer}
              onChange={(e) => {
                setListedBuyer(e.target.checked);
              }}
            />
            {t('listedBuyer')}
          </label>
        </div>
      </Card>
      <p className="muted" aria-live="polite">
        {t('rulesCount', { n: rules.length })} · {t('reviewed')} {RULES_REVIEWED}
      </p>
      {rules.length === 0 && <p className="alert">{t('noRules')}</p>}
      <ul className="rules">
        {rules.map((rule) => (
          <li key={rule.id} className="card rule">
            <div className="rule-head">
              <span className={`badge ${rule.status}`}>{STATUS_LABELS[rule.status][language]}</span>
              <span className="badge neutral">{rule.jurisdiction}</span>
              <span className="muted">
                {t('effective')}: {rule.effective}
              </span>
            </div>
            <h2>{rule.title[language]}</h2>
            <p>{rule.summary[language]}</p>
            <p className="todo">
              <strong>{t('whatToDo')}:</strong> {rule.action[language]}
            </p>
            <p className="muted small">
              {t('source')}:{' '}
              <a href={rule.source.url} target="_blank" rel="noopener noreferrer">
                {rule.source.label}
                <span className="visually-hidden"> {t('newTab')}</span>
              </a>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
