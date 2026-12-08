/**
 * Export deal calculator: what is left after production, freight, import duty and the carbon border
 * charge, and which price protects a target margin. Pure and deterministic.
 */
import { cbamCost, type CbamStatus } from './cbam.js';
import { round } from './footprint.js';
import type { DealInput } from './schemas.js';

interface DealLine {
  label: string;
  amountInr: number;
}

export interface DealResult {
  revenueInr: number;
  costs: DealLine[];
  totalCostInr: number;
  profitInr: number;
  marginPct: number;
  profitPerTonneInr: number;
  cbamStatus: CbamStatus;
  /** Carbon border charge for the whole shipment, whoever pays it. */
  cbamCostInr: number;
  /** Import duty for the whole shipment, whoever pays it. */
  dutyInr: number;
  /** What the buyer pays per tonne once duty and carbon charges they bear are added. */
  buyerLandedInrPerTonne: number;
  /** null when no price can reach the margin (costs that scale with price exceed it). */
  breakEvenPriceInrPerTonne: number | null;
  targetPriceInrPerTonne: number | null;
}

/** Duty is charged on the CIF value: goods plus freight and insurance. */
const dutyOn = (input: DealInput, pricePerTonne: number): number =>
  (pricePerTonne * input.quantityTonnes + input.freightInsuranceInr) * (input.importDutyPct / 100);

/**
 * Price per tonne at which margin equals `marginPct`, solving
 * P*q*(1 - m - d') = fixed + d'*F, where d' is the duty rate only when the exporter pays it.
 */
function priceForMargin(input: DealInput, fixedCostsInr: number, marginPct: number): number | null {
  const dutyRate = input.dutyBorneBy === 'exporter' ? input.importDutyPct / 100 : 0;
  const denominator = input.quantityTonnes * (1 - marginPct / 100 - dutyRate);
  if (denominator <= 0) return null;
  return round((fixedCostsInr + dutyRate * input.freightInsuranceInr) / denominator, 0);
}

export function calculateDeal(input: DealInput): DealResult {
  const revenue = input.sellingPriceInrPerTonne * input.quantityTonnes;
  const cbam = cbamCost({
    destination: input.destination,
    sector: input.sector,
    year: input.year,
    tonnes: input.quantityTonnes,
    chargeableIntensity: input.chargeableIntensity,
    euEtsPriceEur: input.euEtsPriceEur,
    originCarbonPriceEur: input.originCarbonPriceEur,
    eurInr: input.eurInr,
    buyerAnnualTonnes: input.buyerAnnualTonnes,
  });
  const duty = dutyOn(input, input.sellingPriceInrPerTonne);
  const exporterPaysDuty = input.dutyBorneBy === 'exporter';
  const exporterPaysCarbon = input.carbonBorneBy === 'exporter';

  const costs: DealLine[] = [
    { label: 'Production', amountInr: input.productionCostInrPerTonne * input.quantityTonnes },
    { label: 'Freight & insurance', amountInr: input.freightInsuranceInr },
    { label: 'Other costs', amountInr: input.otherCostsInr },
    { label: 'Import duty', amountInr: exporterPaysDuty ? duty : 0 },
    { label: 'Carbon border charge (CBAM)', amountInr: exporterPaysCarbon ? cbam.costInr : 0 },
  ].map((line) => ({ ...line, amountInr: round(line.amountInr, 0) }));

  const totalCost = costs.reduce((sum, line) => sum + line.amountInr, 0);
  const profit = revenue - totalCost;
  // Costs that do not scale with the selling price (duty is handled inside priceForMargin).
  const fixedCosts =
    input.productionCostInrPerTonne * input.quantityTonnes +
    input.freightInsuranceInr +
    input.otherCostsInr +
    (exporterPaysCarbon ? cbam.costInr : 0);
  const buyerExtras = (exporterPaysDuty ? 0 : duty) + (exporterPaysCarbon ? 0 : cbam.costInr);

  return {
    revenueInr: round(revenue, 0),
    costs,
    totalCostInr: round(totalCost, 0),
    profitInr: round(profit, 0),
    marginPct: round((profit / revenue) * 100, 1),
    profitPerTonneInr: round(profit / input.quantityTonnes, 0),
    cbamStatus: cbam.status,
    cbamCostInr: cbam.costInr,
    dutyInr: round(duty, 0),
    buyerLandedInrPerTonne: round(input.sellingPriceInrPerTonne + buyerExtras / input.quantityTonnes, 0),
    breakEvenPriceInrPerTonne: priceForMargin(input, fixedCosts, 0),
    targetPriceInrPerTonne: priceForMargin(input, fixedCosts, input.targetMarginPct),
  };
}
