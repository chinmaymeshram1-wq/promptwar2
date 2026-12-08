import type { Assessment } from '../../shared/assessment';
import type { CbamStatus } from '../../shared/cbam';
import { formatInr, formatInrShort, formatNumber } from '../format';
import { useI18n, type StringKey, type Translate } from '../i18n';
import { actionLabel } from '../labels';
import { Card } from './Field';

const STATUS: Record<CbamStatus, StringKey> = {
  applies: 'stApplies',
  not_eu: 'stNotEu',
  sector_not_covered: 'stNotCovered',
  below_de_minimis: 'stDeMinimis',
};

function paybackText(months: number | null, t: Translate): string {
  if (months === null) return t('never');
  return months < 1 ? t('underMonth') : t('months', { n: formatNumber(Math.round(months)) });
}

function Kpi({ label, value, note, tone }: { label: string; value: string; note: string; tone?: 'warn' }) {
  return (
    <div className={`kpi ${tone ?? ''}`}>
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
      <span className="kpi-note">{note}</span>
    </div>
  );
}

export function KpiGrid({ assessment }: { assessment: Assessment }) {
  const { t } = useI18n();
  const { footprint, cbam } = assessment;
  const at = (year: number) => cbam.outlook.find((p) => p.year === year)?.costInr ?? 0;
  return (
    <div className="kpis">
      <Kpi label={t('kpiIntensity')} value={formatNumber(footprint.totalIntensity)} note={t('perTonne')} />
      <Kpi
        label={t('kpiSplit')}
        value={`${formatNumber(footprint.directIntensity)} · ${formatNumber(footprint.indirectIntensity)}`}
        note={t('kpiSplitNote')}
      />
      <Kpi label={t('kpiAnnual')} value={formatNumber(footprint.annualTonnesCo2)} note={t('perYear')} />
      <Kpi
        label={t('kpiCbam')}
        value={formatInrShort(at(2030))}
        note={t('cbam2034', { v: formatInrShort(at(2034)) })}
        tone="warn"
      />
    </div>
  );
}

export function CbamOutlook({ assessment }: { assessment: Assessment }) {
  const { t } = useI18n();
  const { outlook, status } = assessment.cbam;
  const max = Math.max(1, ...outlook.map((p) => p.costInr));
  return (
    <Card title={t('outlookTitle')}>
      <p className={`status ${status === 'applies' ? 'warn' : 'ok'}`}>{t(STATUS[status])}</p>
      {status === 'applies' && (
        <>
          <p className="muted">{t('outlookHint')}</p>
          <ul className="bars" aria-label={t('outlookList')}>
            {outlook.map((p, i) => (
              <li key={p.year}>
                <span className="bar-year">{p.year}</span>
                <span className="bar-track" aria-hidden="true">
                  <span
                    className="bar-fill"
                    style={{ width: `${(p.costInr / max) * 100}%`, animationDelay: `${i * 60}ms` }}
                  />
                </span>
                <span className="bar-value">
                  {formatInrShort(p.costInr)} <span className="muted">({formatInr(p.costInrPerTonne)}/t)</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

export function ActionsTable({ assessment }: { assessment: Assessment }) {
  const { t, language } = useI18n();
  const { actions } = assessment;
  return (
    <Card title={t('actionsTitle')}>
      {actions.length === 0 ? (
        <p className="muted">{t('noActions')}</p>
      ) : (
        <div className="table-wrap">
          <table className="wide">
            <caption className="visually-hidden">{t('actionsCaption')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('colAction')}</th>
                <th scope="col">{t('colInvest')}</th>
                <th scope="col">{t('colEnergy')}</th>
                <th scope="col">{t('colCbam')}</th>
                <th scope="col">{t('colCo2')}</th>
                <th scope="col">{t('colPayback')}</th>
              </tr>
            </thead>
            <tbody>
              {actions.map((a) => (
                <tr key={a.id}>
                  <th scope="row">
                    {actionLabel(a.id, language)}
                    <span className="muted block">{a.detail}</span>
                  </th>
                  <td>{formatInrShort(a.capexInr)}</td>
                  <td className={a.annualEnergySavingInr < 0 ? 'negative' : undefined}>
                    {formatInrShort(a.annualEnergySavingInr)}
                  </td>
                  <td>{formatInrShort(a.annualCbamSavingInr)}</td>
                  <td>{formatNumber(a.annualCo2SavedT)} t</td>
                  <td>
                    <span className={`pill ${a.paybackMonths !== null && a.paybackMonths <= 24 ? 'good' : ''}`}>
                      {paybackText(a.paybackMonths, t)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
