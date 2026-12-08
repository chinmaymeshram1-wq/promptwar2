import { useMemo, useState } from 'react';
import type { Assessment } from '../../shared/assessment';
import { calculateDeal } from '../../shared/deal';
import { ASSUMPTIONS, DESTINATIONS, FIRST_CBAM_YEAR, LAST_CBAM_YEAR, SECTORS } from '../../shared/factors';
import { DealInputSchema, type DealInput, type FacilityInput } from '../../shared/schemas';
import { Card, NumberField, SelectField } from '../components/Field';
import { formatInr, formatNumber } from '../format';
import { toFieldErrors } from '../hooks/useFacility';
import { useI18n, type StringKey } from '../i18n';
import { destinationLabel, sectorLabel } from '../labels';

type NumericKey = { [K in keyof DealInput]: DealInput[K] extends number ? K : never }[keyof DealInput];

const COST_LABELS: StringKey[] = ['costProduction', 'costFreight', 'costOther', 'costDuty', 'costCarbon'];
const YEAR_OPTIONS = Array.from({ length: LAST_CBAM_YEAR - FIRST_CBAM_YEAR + 1 }, (_, i) => {
  const year = String(FIRST_CBAM_YEAR + i);
  return { value: year, label: year };
});

function initialDeal(facility: FacilityInput | null, assessment: Assessment | null): DealInput {
  return {
    destination: facility?.destination ?? 'EU',
    sector: facility?.sector ?? 'iron_steel',
    year: 2030,
    quantityTonnes: 100,
    sellingPriceInrPerTonne: 95000,
    productionCostInrPerTonne: 72000,
    freightInsuranceInr: 450000,
    otherCostsInr: 100000,
    importDutyPct: 0,
    chargeableIntensity: assessment?.footprint.chargeableIntensity ?? 2,
    euEtsPriceEur: ASSUMPTIONS.euEtsPriceEur,
    originCarbonPriceEur: 0,
    eurInr: ASSUMPTIONS.eurInr,
    dutyBorneBy: 'buyer',
    carbonBorneBy: 'exporter',
    buyerAnnualTonnes: 1000,
    targetMarginPct: 12,
  };
}

export function DealView({ facility, assessment }: { facility: FacilityInput | null; assessment: Assessment | null }) {
  const { t, language } = useI18n();
  const [deal, setDeal] = useState<DealInput>(() => initialDeal(facility, assessment));
  const parsed = useMemo(() => DealInputSchema.safeParse(deal), [deal]);
  const errors = parsed.success ? {} : toFieldErrors(parsed.error.issues);
  const result = useMemo(() => (parsed.success ? calculateDeal(parsed.data) : null), [parsed]);
  const set = <K extends keyof DealInput>(key: K, value: DealInput[K]) => setDeal((d) => ({ ...d, [key]: value }));
  const payerOptions = [
    { value: 'exporter', label: t('payerMe') },
    { value: 'buyer', label: t('payerBuyer') },
  ] as const;
  const num = (key: NumericKey, label: StringKey, hint?: string) => (
    <NumberField
      label={t(label)}
      hint={hint}
      value={deal[key]}
      error={errors[key] ? t(Number.isNaN(deal[key]) ? 'enterNumber' : 'checkValue') : undefined}
      onChange={(value) => setDeal((d) => ({ ...d, [key]: value }))}
    />
  );

  return (
    <div className="stack fade-in">
      <header className="page-head">
        <h1>{t('dealTitle')}</h1>
        <p>{t('dealIntro')}</p>
      </header>
      <Card title={t('shipment')}>
        <div className="form-grid">
          <SelectField
            label={t('destination')}
            value={deal.destination}
            options={DESTINATIONS.map((value) => ({ value, label: destinationLabel(value, language) }))}
            onChange={(v) => set('destination', v)}
          />
          <SelectField
            label={t('sector')}
            value={deal.sector}
            options={SECTORS.map((value) => ({ value, label: sectorLabel(value, language) }))}
            onChange={(v) => set('sector', v)}
          />
          <SelectField
            label={t('year')}
            value={String(deal.year)}
            options={YEAR_OPTIONS}
            onChange={(v) => set('year', Number(v))}
          />
          {num('quantityTonnes', 'qty')}
          {num('sellingPriceInrPerTonne', 'price')}
          {num('productionCostInrPerTonne', 'prodCost')}
          {num('freightInsuranceInr', 'freight')}
          {num('otherCostsInr', 'other', t('otherHint'))}
          {num('importDutyPct', 'duty', t('dutyHint'))}
          <SelectField
            label={t('whoDuty')}
            value={deal.dutyBorneBy}
            options={payerOptions}
            onChange={(v) => set('dutyBorneBy', v)}
          />
          {num('targetMarginPct', 'target')}
        </div>
      </Card>
      <Card title={t('carbon')}>
        <div className="form-grid">
          {num('chargeableIntensity', 'chargeable', assessment ? t('fromReport') : t('buildFirst'))}
          {num('euEtsPriceEur', 'euPrice')}
          {num('originCarbonPriceEur', 'indiaPrice')}
          {num('eurInr', 'fx')}
          {num('buyerAnnualTonnes', 'buyerImports', t('buyerHint'))}
          <SelectField
            label={t('whoCarbon')}
            value={deal.carbonBorneBy}
            options={payerOptions}
            onChange={(v) => set('carbonBorneBy', v)}
          />
        </div>
      </Card>

      <div aria-live="polite">
        {!result ? (
          <p className="alert" role="status">
            {t('fixDeal')}
          </p>
        ) : (
          <Card title={t('dealResult')}>
            <div className="kpis">
              <div className={`kpi ${result.profitInr < 0 ? 'bad' : 'good'}`}>
                <span className="kpi-label">{t('profit')}</span>
                <span className="kpi-value">{formatInr(result.profitInr)}</span>
                <span className="kpi-note">
                  {t('marginNote', { m: formatNumber(result.marginPct), p: formatInr(result.profitPerTonneInr) })}
                </span>
              </div>
              <div className="kpi">
                <span className="kpi-label">{t('breakEven')}</span>
                <span className="kpi-value">
                  {result.breakEvenPriceInrPerTonne === null
                    ? t('notReachable')
                    : formatInr(result.breakEvenPriceInrPerTonne)}
                </span>
                <span className="kpi-note">{t('perTonneShort')}</span>
              </div>
              <div className="kpi">
                <span className="kpi-label">{t('targetPrice', { m: formatNumber(deal.targetMarginPct) })}</span>
                <span className="kpi-value">
                  {result.targetPriceInrPerTonne === null
                    ? t('notReachable')
                    : formatInr(result.targetPriceInrPerTonne)}
                </span>
                <span className="kpi-note">{t('perTonneShort')}</span>
              </div>
              <div className="kpi">
                <span className="kpi-label">{t('landed')}</span>
                <span className="kpi-value">{formatInr(result.buyerLandedInrPerTonne)}</span>
                <span className="kpi-note">{t('landedNote')}</span>
              </div>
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
            <p className="muted small">
              {t('dealNote', { c: formatInr(result.cbamCostInr), d: formatInr(result.dutyInr) })}
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
