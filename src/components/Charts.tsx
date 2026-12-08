/**
 * Two small, dependency-free charts: emission sources as a donut and shipment revenue as a split bar.
 * Each chart has a visible legend with the exact values, which also serves as its text alternative.
 */
import type { Footprint } from '../../shared/footprint';
import type { DealResult } from '../../shared/deal';
import { formatInr, formatInrShort, formatNumber } from '../format';
import { useI18n, type StringKey } from '../i18n';
import { fuelLabel } from '../labels';
import { Card } from './Field';

export interface Slice {
  label: string;
  value: number;
  color: string;
}

/** Positive slices with their percentage share and start offset (0–100), in input order. */
export function toShares(slices: readonly Slice[]): (Slice & { pct: number; offset: number })[] {
  const kept = slices.filter((s) => s.value > 0);
  const total = kept.reduce((sum, s) => sum + s.value, 0);
  if (total === 0) return [];
  let offset = 0;
  return kept.map((s) => {
    const pct = (s.value / total) * 100;
    const slice = { ...s, pct, offset };
    offset += pct;
    return slice;
  });
}

const SOURCE_COLORS = ['#111111', '#1a7f37', '#8a5300', '#6b6b6b', '#b42318', '#9a9a9a'];
/** Circumference of r = 15.9155 is 100, so dash lengths read directly as percentages. */
const RADIUS = 15.9155;

function Legend({ items, format }: { items: ReturnType<typeof toShares>; format: (v: number) => string }) {
  return (
    <ul className="legend">
      {items.map((s) => (
        <li key={s.label}>
          <span className="swatch" style={{ background: s.color }} aria-hidden="true" />
          <span className="legend-label">{s.label}</span>
          <span className="legend-value">
            {format(s.value)} <span className="muted">· {formatNumber(Math.round(s.pct))}%</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function EmissionsDonut({ footprint }: { footprint: Footprint }) {
  const { t, language } = useI18n();
  const shares = toShares(
    footprint.sources.map((s, i) => ({
      label: `${s.source === 'electricity' ? t('sourceElectricity') : fuelLabel(s.source, language)} (${t(
        s.scope === 'direct' ? 'scopeDirect' : 'scopeIndirect',
      )})`,
      value: s.kgPerMonth / 1000,
      color: SOURCE_COLORS[i % SOURCE_COLORS.length] ?? '#111111',
    })),
  );
  return (
    <Card title={t('sourcesTitle')}>
      <p className="muted">{t('sourcesHint')}</p>
      {shares.length === 0 ? (
        <p className="muted">{t('noEmissions')}</p>
      ) : (
        <div className="donut-wrap">
          <figure className="donut" aria-hidden="true">
            <svg viewBox="0 0 42 42">
              <circle cx="21" cy="21" r={RADIUS} fill="none" stroke="var(--surface-2)" strokeWidth="6" />
              {shares.map((s) => (
                <circle
                  key={s.label}
                  cx="21"
                  cy="21"
                  r={RADIUS}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="6"
                  strokeDasharray={`${s.pct} ${100 - s.pct}`}
                  strokeDashoffset={25 - s.offset}
                />
              ))}
            </svg>
            <figcaption>
              <strong>{formatNumber(Math.round(footprint.totalKgPerMonth / 100) / 10)}</strong>
              <span>{t('chartUnit')}</span>
            </figcaption>
          </figure>
          <Legend items={shares} format={(v) => `${formatNumber(Math.round(v * 10) / 10)} t`} />
        </div>
      )}
    </Card>
  );
}

const COST_LABELS: readonly StringKey[] = ['costProduction', 'costFreight', 'costOther', 'costDuty', 'costCarbon'];
const COST_COLORS = ['#111111', '#6b6b6b', '#b0b0b0', '#8a5300', '#b42318'];

export function RevenueSplit({ result }: { result: DealResult }) {
  const { t } = useI18n();
  const shares = toShares([
    ...result.costs.map((line, i) => ({
      label: t(COST_LABELS[i] ?? 'costOther'),
      value: line.amountInr,
      color: COST_COLORS[i] ?? '#b0b0b0',
    })),
    { label: t('profit'), value: result.profitInr, color: '#1a7f37' },
  ]);
  return (
    <Card title={t('splitTitle')}>
      <p className="muted">{t('splitHint')}</p>
      <div className="split-bar" aria-hidden="true">
        {shares.map((s) => (
          <span key={s.label} style={{ width: `${s.pct}%`, background: s.color }} />
        ))}
      </div>
      <Legend items={shares} format={formatInrShort} />
      {result.profitInr < 0 && <p className="status warn">{t('splitLoss', { v: formatInr(-result.profitInr) })}</p>}
    </Card>
  );
}
