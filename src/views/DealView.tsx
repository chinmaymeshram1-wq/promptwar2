import { useMemo, useState } from 'react';
import type { Assessment } from '../../shared/assessment';
import { calculateDeal } from '../../shared/deal';
import { ASSUMPTIONS, FIRST_CBAM_YEAR, LAST_CBAM_YEAR } from '../../shared/factors';
import { DealInputSchema, type DealInput, type FacilityInput } from '../../shared/schemas';
import { Card, NumberField, SelectField } from '../components/Field';
import { DESTINATION_OPTIONS, SECTOR_OPTIONS } from '../components/FacilityForm';
import { formatInr, formatNumber } from '../format';
import { toFieldErrors } from '../hooks/useFacility';

type NumericKey = { [K in keyof DealInput]: DealInput[K] extends number ? K : never }[keyof DealInput];

const PAYER_OPTIONS = [
  { value: 'exporter', label: 'Me (I cut my price or ship DDP)' },
  { value: 'buyer', label: 'The buyer' },
] as const;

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
  const [deal, setDeal] = useState<DealInput>(() => initialDeal(facility, assessment));
  const parsed = useMemo(() => DealInputSchema.safeParse(deal), [deal]);
  const errors = parsed.success ? {} : toFieldErrors(parsed.error.issues);
  const result = useMemo(() => (parsed.success ? calculateDeal(parsed.data) : null), [parsed]);
  const set = <K extends keyof DealInput>(key: K, value: DealInput[K]) => setDeal((d) => ({ ...d, [key]: value }));
  const num = (key: NumericKey, label: string, hint?: string) => (
    <NumberField
      label={label}
      hint={hint}
      value={deal[key]}
      error={errors[key]}
      onChange={(value) => setDeal((d) => ({ ...d, [key]: value }))}
    />
  );

  return (
    <div className="stack">
      <header className="page-head">
        <h1>What will I really earn on this export?</h1>
        <p>
          Price, freight, duty and the carbon border charge in one place: your profit, break-even and the price that
          protects your margin.
        </p>
      </header>
      <Card title="The shipment">
        <div className="grid-3">
          <SelectField
            label="Destination"
            value={deal.destination}
            options={DESTINATION_OPTIONS}
            onChange={(v) => set('destination', v)}
          />
          <SelectField label="Sector" value={deal.sector} options={SECTOR_OPTIONS} onChange={(v) => set('sector', v)} />
          <SelectField
            label="Shipment year"
            value={String(deal.year)}
            options={YEAR_OPTIONS}
            onChange={(v) => set('year', Number(v))}
          />
          {num('quantityTonnes', 'Quantity (tonnes)')}
          {num('sellingPriceInrPerTonne', 'Selling price (₹ per tonne)')}
          {num('productionCostInrPerTonne', 'Production cost (₹ per tonne)')}
          {num('freightInsuranceInr', 'Freight + insurance (₹, total)')}
          {num('otherCostsInr', 'Other costs (₹, total)', 'Packing, port, agent, finance')}
          {num('importDutyPct', 'Import duty (%)', 'Check the destination tariff for your HS code')}
          <SelectField
            label="Who pays import duty?"
            value={deal.dutyBorneBy}
            options={PAYER_OPTIONS}
            onChange={(v) => set('dutyBorneBy', v)}
          />
          {num('targetMarginPct', 'Target margin (%)')}
        </div>
      </Card>
      <Card title="Carbon">
        <div className="grid-3">
          {num(
            'chargeableIntensity',
            'Chargeable emissions (t CO2 per tonne)',
            assessment ? 'Filled from your passport' : 'Build a passport to fill this',
          )}
          {num('euEtsPriceEur', 'EU carbon price (€ per t CO2)')}
          {num('originCarbonPriceEur', 'Carbon price paid in India (€ per t CO2)')}
          {num('eurInr', 'Exchange rate (₹ per €)')}
          {num('buyerAnnualTonnes', 'Buyer’s total CBAM imports (t per year)', 'Under 50 t the buyer is exempt')}
          <SelectField
            label="Who absorbs the carbon charge?"
            value={deal.carbonBorneBy}
            options={PAYER_OPTIONS}
            onChange={(v) => set('carbonBorneBy', v)}
          />
        </div>
      </Card>

      <div aria-live="polite">
        {!result ? (
          <p className="alert" role="status">
            Fix the highlighted fields to see the deal.
          </p>
        ) : (
          <Card title="Deal result">
            <div className="kpis">
              <div className="kpi">
                <span className="kpi-label">Profit</span>
                <span className={`kpi-value ${result.profitInr < 0 ? 'negative' : ''}`}>
                  {formatInr(result.profitInr)}
                </span>
                <span className="kpi-note">
                  {formatNumber(result.marginPct)}% margin · {formatInr(result.profitPerTonneInr)}/t
                </span>
              </div>
              <div className="kpi">
                <span className="kpi-label">Break-even price</span>
                <span className="kpi-value">
                  {result.breakEvenPriceInrPerTonne === null
                    ? 'Not reachable'
                    : formatInr(result.breakEvenPriceInrPerTonne)}
                </span>
                <span className="kpi-note">per tonne</span>
              </div>
              <div className="kpi">
                <span className="kpi-label">Price for {formatNumber(deal.targetMarginPct)}% margin</span>
                <span className="kpi-value">
                  {result.targetPriceInrPerTonne === null ? 'Not reachable' : formatInr(result.targetPriceInrPerTonne)}
                </span>
                <span className="kpi-note">per tonne</span>
              </div>
              <div className="kpi">
                <span className="kpi-label">Buyer’s landed cost</span>
                <span className="kpi-value">{formatInr(result.buyerLandedInrPerTonne)}</span>
                <span className="kpi-note">per tonne incl. charges they pay</span>
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <caption className="visually-hidden">Revenue and costs for this shipment</caption>
                <tbody>
                  <tr>
                    <th scope="row">Revenue</th>
                    <td>{formatInr(result.revenueInr)}</td>
                  </tr>
                  {result.costs.map((line) => (
                    <tr key={line.label}>
                      <th scope="row">− {line.label}</th>
                      <td>{formatInr(line.amountInr)}</td>
                    </tr>
                  ))}
                  <tr className="total">
                    <th scope="row">Profit</th>
                    <td>{formatInr(result.profitInr)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="muted">
              Carbon border charge on this shipment: {formatInr(result.cbamCostInr)} (
              {result.cbamStatus.replace(/_/g, ' ')}). Import duty: {formatInr(result.dutyInr)}.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
