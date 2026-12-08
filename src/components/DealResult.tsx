import type { DealResult as Result } from '../../shared/deal';
import { formatInr, formatNumber } from '../format';
import { useI18n, type StringKey } from '../i18n';
import { Card } from './Field';

/** Cost lines in the order calculateDeal returns them. */
const COST_LABELS: readonly StringKey[] = ['costProduction', 'costFreight', 'costOther', 'costDuty', 'costCarbon'];

function Kpi({ label, value, note, tone }: { label: string; value: string; note: string; tone?: 'good' | 'bad' }) {
  return (
    <div className={`kpi ${tone ?? ''}`}>
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
      <span className="kpi-note">{note}</span>
    </div>
  );
}

/** Profit, break-even, target price and the cost breakdown of one shipment. */
export function DealResult({ result, targetMarginPct }: { result: Result; targetMarginPct: number }) {
  const { t } = useI18n();
  const price = (value: number | null) => (value === null ? t('notReachable') : formatInr(value));
  return (
    <Card title={t('dealResult')}>
      <div className="kpis">
        <Kpi
          label={t('profit')}
          value={formatInr(result.profitInr)}
          note={t('marginNote', { m: formatNumber(result.marginPct), p: formatInr(result.profitPerTonneInr) })}
          tone={result.profitInr < 0 ? 'bad' : 'good'}
        />
        <Kpi label={t('breakEven')} value={price(result.breakEvenPriceInrPerTonne)} note={t('perTonneShort')} />
        <Kpi
          label={t('targetPrice', { m: formatNumber(targetMarginPct) })}
          value={price(result.targetPriceInrPerTonne)}
          note={t('perTonneShort')}
        />
        <Kpi label={t('landed')} value={formatInr(result.buyerLandedInrPerTonne)} note={t('landedNote')} />
      </div>
      <div className="table-wrap">
        <table>
          <caption className="visually-hidden">{t('dealCaption')}</caption>
          <tbody>
            <tr>
              <th scope="row">{t('revenue')}</th>
              <td>{formatInr(result.revenueInr)}</td>
            </tr>
            {result.costs.map((line, i) => (
              <tr key={line.label}>
                <th scope="row">− {t(COST_LABELS[i] ?? 'costOther')}</th>
                <td>{formatInr(line.amountInr)}</td>
              </tr>
            ))}
            <tr className="total">
              <th scope="row">{t('profit')}</th>
              <td>{formatInr(result.profitInr)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="muted small">{t('dealNote', { c: formatInr(result.cbamCostInr), d: formatInr(result.dutyInr) })}</p>
    </Card>
  );
}
