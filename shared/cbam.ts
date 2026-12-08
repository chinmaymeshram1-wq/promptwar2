/**
 * EU Carbon Border Adjustment Mechanism (CBAM) cost estimates.
 *
 * Simplification (stated on the Method page): the phase-in share is applied to all chargeable embedded
 * emissions. The official calculation deducts free allocation using EU product benchmarks, so real
 * certificates can be lower. Results are decision support, not a CBAM declaration.
 */
import {
  CBAM_DE_MINIMIS_TONNES,
  CBAM_FREE_ALLOCATION,
  CBAM_SCOPE,
  CBAM_YEARS,
  type Destination,
  type Sector,
} from './factors.js';
import { round } from './footprint.js';

export type CbamStatus = 'applies' | 'not_eu' | 'sector_not_covered' | 'below_de_minimis';

export interface CbamParams {
  destination: Destination;
  sector: Sector;
  year: number;
  tonnes: number;
  /** tonnes CO2 per tonne of product that the EU charges for this sector */
  chargeableIntensity: number;
  euEtsPriceEur: number;
  /** Explicit carbon price already paid in India, deductible under CBAM. */
  originCarbonPriceEur: number;
  eurInr: number;
  /** Total CBAM goods the EU buyer imports per year; below 50 t the buyer is exempt. */
  buyerAnnualTonnes?: number;
}

export interface CbamCost {
  status: CbamStatus;
  chargeableShare: number;
  certificates: number;
  costEur: number;
  costInr: number;
  costInrPerTonne: number;
}

/** Share of embedded emissions that needs certificates in `year` (0 before 2026, 1 from 2034). */
export function chargeableShare(year: number): number {
  const free = CBAM_FREE_ALLOCATION[year];
  if (free !== undefined) return 1 - free;
  return year > Math.max(...CBAM_YEARS) ? 1 : 0;
}

export function cbamStatus(params: Pick<CbamParams, 'destination' | 'sector' | 'buyerAnnualTonnes'>): CbamStatus {
  if (params.destination !== 'EU') return 'not_eu';
  if (!CBAM_SCOPE[params.sector].covered) return 'sector_not_covered';
  if (params.buyerAnnualTonnes !== undefined && params.buyerAnnualTonnes < CBAM_DE_MINIMIS_TONNES) {
    return 'below_de_minimis';
  }
  return 'applies';
}

export function cbamCost(params: CbamParams): CbamCost {
  const status = cbamStatus(params);
  const share = status === 'applies' ? chargeableShare(params.year) : 0;
  const certificates = params.tonnes * params.chargeableIntensity * share;
  const netPriceEur = Math.max(0, params.euEtsPriceEur - params.originCarbonPriceEur);
  const costEur = certificates * netPriceEur;
  const costInr = costEur * params.eurInr;
  return {
    status,
    chargeableShare: round(share, 3),
    certificates: round(certificates, 2),
    costEur: round(costEur, 0),
    costInr: round(costInr, 0),
    costInrPerTonne: params.tonnes > 0 ? round(costInr / params.tonnes, 0) : 0,
  };
}

export interface OutlookPoint {
  year: number;
  costInr: number;
  costInrPerTonne: number;
}

/** CBAM cost for the same annual export volume across every phase-in year (2026 to 2034). */
export function cbamOutlook(params: Omit<CbamParams, 'year'>): OutlookPoint[] {
  return CBAM_YEARS.map((year) => {
    const { costInr, costInrPerTonne } = cbamCost({ ...params, year });
    return { year, costInr, costInrPerTonne };
  });
}
