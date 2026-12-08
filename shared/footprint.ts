/** Embedded emissions of a product, from monthly facility data. Pure and deterministic. */
import { CBAM_SCOPE, FUEL_FACTORS, GRID_FACTOR, type Fuel, type Sector } from './factors.js';
import type { FacilityInput, FuelUse } from './schemas.js';

interface EmissionSource {
  source: 'electricity' | Fuel;
  scope: 'direct' | 'indirect';
  kgPerMonth: number;
}

export interface Footprint {
  sources: EmissionSource[];
  directKgPerMonth: number;
  indirectKgPerMonth: number;
  totalKgPerMonth: number;
  /** tonnes CO2 per tonne of product */
  directIntensity: number;
  indirectIntensity: number;
  totalIntensity: number;
  /** Intensity the EU charges under CBAM for this sector (direct only for steel, aluminium and hydrogen). */
  chargeableIntensity: number;
  annualTonnesCo2: number;
}

export const round = (value: number, digits = 2): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

export const fuelEmissionsKg = ({ fuel, quantityPerMonth }: FuelUse): number =>
  quantityPerMonth * FUEL_FACTORS[fuel].kgCo2PerUnit;

export const electricityEmissionsKg = (kwh: number): number => kwh * GRID_FACTOR.kgCo2PerKwh;

export function chargeableIntensity(sector: Sector, direct: number, indirect: number): number {
  const scope = CBAM_SCOPE[sector];
  if (!scope.covered) return 0;
  return scope.chargesIndirect ? direct + indirect : direct;
}

export function calculateFootprint(input: FacilityInput): Footprint {
  const sources: EmissionSource[] = input.fuels
    .filter((use) => use.quantityPerMonth > 0)
    .map((use) => ({ source: use.fuel, scope: 'direct' as const, kgPerMonth: fuelEmissionsKg(use) }));
  if (input.electricityKwhPerMonth > 0) {
    sources.push({
      source: 'electricity',
      scope: 'indirect',
      kgPerMonth: electricityEmissionsKg(input.electricityKwhPerMonth),
    });
  }

  const sum = (scope: EmissionSource['scope']) =>
    sources.filter((s) => s.scope === scope).reduce((total, s) => total + s.kgPerMonth, 0);
  const direct = sum('direct');
  const indirect = sum('indirect');
  const tonnesProduct = input.outputTonnesPerMonth;
  const directIntensity = direct / 1000 / tonnesProduct;
  const indirectIntensity = indirect / 1000 / tonnesProduct;

  return {
    sources: sources.map((s) => ({ ...s, kgPerMonth: round(s.kgPerMonth, 1) })),
    directKgPerMonth: round(direct, 1),
    indirectKgPerMonth: round(indirect, 1),
    totalKgPerMonth: round(direct + indirect, 1),
    directIntensity: round(directIntensity, 3),
    indirectIntensity: round(indirectIntensity, 3),
    totalIntensity: round(directIntensity + indirectIntensity, 3),
    chargeableIntensity: round(chargeableIntensity(input.sector, directIntensity, indirectIntensity), 3),
    annualTonnesCo2: round(((direct + indirect) * 12) / 1000, 1),
  };
}
