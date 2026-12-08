import { describe, expect, it } from 'vitest';
import { cbamCost, cbamOutlook, cbamStatus, chargeableShare } from '../shared/cbam';

const base = {
  destination: 'EU' as const,
  sector: 'iron_steel' as const,
  year: 2030,
  tonnes: 1000,
  chargeableIntensity: 2,
  euEtsPriceEur: 75,
  originCarbonPriceEur: 0,
  eurInr: 100,
};

describe('chargeableShare', () => {
  it('follows the EU free-allocation phase-out', () => {
    expect(chargeableShare(2026)).toBeCloseTo(0.025);
    expect(chargeableShare(2030)).toBeCloseTo(0.485);
    expect(chargeableShare(2034)).toBe(1);
  });
  it('is zero before the charging phase and full after it', () => {
    expect(chargeableShare(2025)).toBe(0);
    expect(chargeableShare(2040)).toBe(1);
  });
});

describe('cbamStatus', () => {
  it('applies only to covered sectors sold into the EU above the de minimis', () => {
    expect(cbamStatus(base)).toBe('applies');
    expect(cbamStatus({ ...base, destination: 'US' })).toBe('not_eu');
    expect(cbamStatus({ ...base, sector: 'other' })).toBe('sector_not_covered');
    expect(cbamStatus({ ...base, buyerAnnualTonnes: 49 })).toBe('below_de_minimis');
    expect(cbamStatus({ ...base, buyerAnnualTonnes: 50 })).toBe('applies');
  });
});

describe('cbamCost', () => {
  it('prices certificates for the chargeable share', () => {
    const cost = cbamCost(base);
    // 1000 t x 2 t CO2/t x 48.5% = 970 certificates x €75 x ₹100
    expect(cost.certificates).toBe(970);
    expect(cost.costEur).toBe(72_750);
    expect(cost.costInr).toBe(7_275_000);
    expect(cost.costInrPerTonne).toBe(7275);
  });

  it('deducts a carbon price already paid in India, never below zero', () => {
    expect(cbamCost({ ...base, originCarbonPriceEur: 25 }).costInr).toBe(4_850_000);
    expect(cbamCost({ ...base, originCarbonPriceEur: 500 }).costInr).toBe(0);
  });

  it('is zero when CBAM does not apply, and safe for zero tonnes', () => {
    expect(cbamCost({ ...base, destination: 'UK' }).costInr).toBe(0);
    expect(cbamCost({ ...base, tonnes: 0 }).costInrPerTonne).toBe(0);
  });
});

describe('cbamOutlook', () => {
  it('covers 2026 to 2034 and never decreases', () => {
    const outlook = cbamOutlook(base);
    expect(outlook.map((p) => p.year)).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034]);
    for (let i = 1; i < outlook.length; i++) {
      expect(outlook[i]!.costInr).toBeGreaterThanOrEqual(outlook[i - 1]!.costInr);
    }
  });
});
