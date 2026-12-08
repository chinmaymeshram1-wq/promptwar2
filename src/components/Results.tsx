import type { Assessment } from '../../shared/assessment';
import type { CbamStatus } from '../../shared/cbam';
import { formatInr, formatInrShort, formatMonths, formatNumber } from '../format';
import { Card } from './Field';

const STATUS_NOTE: Record<CbamStatus, string> = {
  applies: 'The EU carbon border tax (CBAM) applies to this product.',
  not_eu: 'No carbon border tax applies at this destination today. Buyers may still ask for this data.',
  sector_not_covered: 'This sector is outside the EU carbon border tax today.',
  below_de_minimis: 'The buyer is below the 50-tonne CBAM exemption.',
};

function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="kpi">
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
      {note && <span className="kpi-note">{note}</span>}
    </div>
  );
}

export function KpiGrid({ assessment }: { assessment: Assessment }) {
  const { footprint, cbam } = assessment;
  const at = (year: number) => cbam.outlook.find((p) => p.year === year)?.costInr ?? 0;
  return (
    <div className="kpis">
      <Kpi
        label="Embedded emissions"
        value={`${formatNumber(footprint.totalIntensity)} t CO2/t`}
        note="per tonne of product"
      />
      <Kpi
        label="Direct · electricity"
        value={`${formatNumber(footprint.directIntensity)} · ${formatNumber(footprint.indirectIntensity)}`}
        note="t CO2 per tonne"
      />
      <Kpi label="Factory emissions" value={`${formatNumber(footprint.annualTonnesCo2)} t`} note="CO2 per year" />
      <Kpi label="CBAM cost 2030" value={formatInrShort(at(2030))} note={`2034: ${formatInrShort(at(2034))} a year`} />
    </div>
  );
}

export function CbamOutlook({ assessment }: { assessment: Assessment }) {
  const { outlook, status } = assessment.cbam;
  const max = Math.max(1, ...outlook.map((p) => p.costInr));
  return (
    <Card title="Carbon border tax outlook (your exports, per year)">
      <p className="muted">{STATUS_NOTE[status]} The charge phases in from 2.5% in 2026 to 100% in 2034.</p>
      {status === 'applies' && (
        <ul className="bars" aria-label="CBAM cost by year">
          {outlook.map((p) => (
            <li key={p.year}>
              <span className="bar-year">{p.year}</span>
              <span className="bar-track" aria-hidden="true">
                <span className="bar-fill" style={{ width: `${(p.costInr / max) * 100}%` }} />
              </span>
              <span className="bar-value">
                {formatInrShort(p.costInr)} <span className="muted">({formatInr(p.costInrPerTonne)}/t)</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function ActionsTable({ assessment }: { assessment: Assessment }) {
  const { actions } = assessment;
  return (
    <Card title="Cuts that pay for themselves">
      {actions.length === 0 ? (
        <p className="muted">Add motors, fuels or electricity use to see reduction options.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <caption className="visually-hidden">Reduction actions ranked by payback</caption>
            <thead>
              <tr>
                <th scope="col">Action</th>
                <th scope="col">Investment</th>
                <th scope="col">Energy saving / yr</th>
                <th scope="col">CBAM saving / yr (2030)</th>
                <th scope="col">CO2 cut / yr</th>
                <th scope="col">Payback</th>
              </tr>
            </thead>
            <tbody>
              {actions.map((a) => (
                <tr key={a.id}>
                  <th scope="row">
                    {a.title}
                    <span className="muted block">{a.detail}</span>
                  </th>
                  <td>{formatInrShort(a.capexInr)}</td>
                  <td className={a.annualEnergySavingInr < 0 ? 'negative' : undefined}>
                    {formatInrShort(a.annualEnergySavingInr)}
                  </td>
                  <td>{formatInrShort(a.annualCbamSavingInr)}</td>
                  <td>{formatNumber(a.annualCo2SavedT)} t</td>
                  <td>{formatMonths(a.paybackMonths)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
