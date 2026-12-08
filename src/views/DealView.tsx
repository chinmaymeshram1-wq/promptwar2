import type { Assessment } from '../../shared/assessment';
import { DESTINATIONS, FIRST_CBAM_YEAR, LAST_CBAM_YEAR, SECTORS } from '../../shared/factors';
import type { DealInput, FacilityInput } from '../../shared/schemas';
import { RevenueSplit } from '../components/Charts';
import { DealResult } from '../components/DealResult';
import { Card, NumberField, SelectField } from '../components/Field';
import { useDeal } from '../hooks/useDeal';
import { useI18n, type StringKey } from '../i18n';
import { destinationLabel, sectorLabel } from '../labels';

type NumericKey = { [K in keyof DealInput]: DealInput[K] extends number ? K : never }[keyof DealInput];

const YEAR_OPTIONS = Array.from({ length: LAST_CBAM_YEAR - FIRST_CBAM_YEAR + 1 }, (_, i) => {
  const year = String(FIRST_CBAM_YEAR + i);
  return { value: year, label: year };
});

/** Export deal calculator: shipment and carbon inputs on top, live result below. */
export function DealView({ facility, assessment }: { facility: FacilityInput | null; assessment: Assessment | null }) {
  const { t, language } = useI18n();
  const { deal, errors, result, update } = useDeal(facility, assessment);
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
      onChange={(value) => {
        update(key, value);
      }}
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
            onChange={(v) => {
              update('destination', v);
            }}
          />
          <SelectField
            label={t('sector')}
            value={deal.sector}
            options={SECTORS.map((value) => ({ value, label: sectorLabel(value, language) }))}
            onChange={(v) => {
              update('sector', v);
            }}
          />
          <SelectField
            label={t('year')}
            value={String(deal.year)}
            options={YEAR_OPTIONS}
            onChange={(v) => {
              update('year', Number(v));
            }}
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
            onChange={(v) => {
              update('dutyBorneBy', v);
            }}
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
            onChange={(v) => {
              update('carbonBorneBy', v);
            }}
          />
        </div>
      </Card>
      <div aria-live="polite" className="stack">
        {result ? (
          <>
            <DealResult result={result} targetMarginPct={deal.targetMarginPct} />
            <RevenueSplit result={result} />
          </>
        ) : (
          <p className="alert" role="status">
            {t('fixDeal')}
          </p>
        )}
      </div>
    </div>
  );
}
