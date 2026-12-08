import { describe, expect, it } from 'vitest';
import { calculateDeal } from '../shared/deal';
import { deal } from './fixtures';

describe('calculateDeal', () => {
  it('deducts production, freight, other costs and the carbon charge the exporter absorbs', () => {
    const r = calculateDeal(deal());
    // CBAM: 100 t x 1 x 48.5% x €75 x ₹100 = ₹363,750
    expect(r.cbamCostInr).toBe(363_750);
    expect(r.revenueInr).toBe(10_000_000);
    expect(r.totalCostInr).toBe(7_000_000 + 500_000 + 100_000 + 363_750);
    expect(r.profitInr).toBe(2_036_250);
    expect(r.marginPct).toBe(20.4);
    // Duty (10% of CIF ₹10.5M) is the buyer's, so it lands on their cost per tonne.
    expect(r.dutyInr).toBe(1_050_000);
    expect(r.buyerLandedInrPerTonne).toBe(110_500);
  });

  it('moves duty and carbon onto the exporter when they bear them', () => {
    const r = calculateDeal(deal({ dutyBorneBy: 'exporter', carbonBorneBy: 'buyer' }));
    expect(r.costs.find((c) => c.label === 'Import duty')?.amountInr).toBe(1_050_000);
    expect(r.costs.find((c) => c.label.startsWith('Carbon'))?.amountInr).toBe(0);
    expect(r.buyerLandedInrPerTonne).toBe(103_638);
  });

  it('charges no carbon outside the EU', () => {
    expect(calculateDeal(deal({ destination: 'US' })).cbamCostInr).toBe(0);
  });

  it.each([
    { dutyBorneBy: 'buyer' as const, importDutyPct: 0 },
    { dutyBorneBy: 'exporter' as const, importDutyPct: 8 },
  ])('target price actually yields the target margin ($dutyBorneBy pays duty)', (overrides) => {
    const input = deal({ ...overrides, targetMarginPct: 15 });
    const price = calculateDeal(input).targetPriceInrPerTonne!;
    expect(calculateDeal({ ...input, sellingPriceInrPerTonne: price }).marginPct).toBeCloseTo(15, 0);
    const breakEven = calculateDeal(input).breakEvenPriceInrPerTonne!;
    expect(Math.abs(calculateDeal({ ...input, sellingPriceInrPerTonne: breakEven }).profitInr)).toBeLessThan(200);
  });

  it('reports an unreachable margin as null', () => {
    const r = calculateDeal(deal({ dutyBorneBy: 'exporter', importDutyPct: 50, targetMarginPct: 60 }));
    expect(r.targetPriceInrPerTonne).toBeNull();
  });
});
