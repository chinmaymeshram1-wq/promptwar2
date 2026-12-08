import { describe, expect, it } from 'vitest';
import {
  calculateFootprint,
  chargeableIntensity,
  electricityEmissionsKg,
  fuelEmissionsKg,
  round,
} from '../shared/footprint';
import { facility } from './fixtures';

describe('calculateFootprint', () => {
  it('splits direct (fuel) and indirect (grid) emissions per tonne of product', () => {
    const f = calculateFootprint(facility());
    // coal 2 t x 2403 + diesel 100 L x 2.66 = 5072 kg; grid 10,000 kWh x 0.716 = 7160 kg
    expect(f.directKgPerMonth).toBe(5072);
    expect(f.indirectKgPerMonth).toBe(7160);
    expect(f.directIntensity).toBe(0.051);
    expect(f.indirectIntensity).toBe(0.072);
    expect(f.totalIntensity).toBe(0.122);
    expect(f.annualTonnesCo2).toBe(146.8);
  });

  it('charges only direct emissions for steel but direct + indirect for cement', () => {
    expect(calculateFootprint(facility()).chargeableIntensity).toBe(0.051);
    expect(calculateFootprint(facility({ sector: 'cement' })).chargeableIntensity).toBe(0.122);
    expect(calculateFootprint(facility({ sector: 'other' })).chargeableIntensity).toBe(0);
  });

  it('skips zero fuels and zero electricity instead of listing empty sources', () => {
    const f = calculateFootprint(
      facility({ fuels: [{ fuel: 'lpg', quantityPerMonth: 0 }], electricityKwhPerMonth: 0 }),
    );
    expect(f.sources).toEqual([]);
    expect(f.totalIntensity).toBe(0);
  });

  it('exposes the unit conversions it relies on', () => {
    expect(fuelEmissionsKg({ fuel: 'natural_gas', quantityPerMonth: 100 })).toBeCloseTo(202);
    expect(electricityEmissionsKg(1000)).toBeCloseTo(716);
    expect(chargeableIntensity('fertilisers', 1, 2)).toBe(3);
    expect(chargeableIntensity('aluminium', 1, 2)).toBe(1);
    expect(round(1.23456, 2)).toBe(1.23);
  });
});
