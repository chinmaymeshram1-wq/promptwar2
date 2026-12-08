import type { DealResult as Result } from '../../shared/deal';
import { formatInr, formatNumber } from '../format';
import { useI18n } from '../i18n';
import { COST_LABEL_KEYS } from '../labels';
import { Card } from './Field';
import { Kpi, TableWrap } from './Primitives';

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
      <TableWrap label={t('dealCaption')}>
        <table>
          <caption className="visually-hidden">{t('dealCaption')}</caption>
          <tbody>
            <tr>
              <th scope="row">{t('revenue')}</th>
              <td>{formatInr(result.revenueInr)}</td>
            </tr>
            {result.costs.map((line, i) => (
              <tr key={line.label}>
                <th scope="row">− {t(COST_LABEL_KEYS[i] ?? 'costOther')}</th>
                <td>{formatInr(line.amountInr)}</td>
              </tr>
            ))}
            <tr className="total">
              <th scope="row">{t('profit')}</th>
              <td>{formatInr(result.profitInr)}</td>
            </tr>
          </tbody>
        </table>
      </TableWrap>
      <p className="muted small">{t('dealNote', { c: formatInr(result.cbamCostInr), d: formatInr(result.dutyInr) })}</p>
    </Card>
  );
}
