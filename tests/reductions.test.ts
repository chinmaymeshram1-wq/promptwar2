import { describe, expect, it } from 'vitest';
import { assess } from '../shared/assessment';
import { calculateFootprint } from '../shared/footprint';
import { motorEfficiency } from '../shared/motors';
import { compareActions, rankReductions, type ReductionAction } from '../shared/reductions';
import { facility, motor } from './fixtures';

const ctx = { year: 2030, euEtsPriceEur: 75, eurInr: 100 };
const rank = (input = facility()) => rankReductions(input, calculateFootprint(input), ctx);
const find = (actions: ReductionAction[], id: string) => actions.find((a) => a.id === id);

describe('motorEfficiency', () => {
  it('reads IEC 60034-30-1 values and rounds up to the next tabulated size', () => {
    expect(motorEfficiency(7.5, 'IE3')).toBeCloseTo(0.904);
    expect(motorEfficiency(8, 'IE3')).toBeCloseTo(0.914);
    expect(motorEfficiency(500, 'IE1')).toBeCloseTo(0.94);
    expect(motorEfficiency(22, 'IE1')).toBeLessThan(motorEfficiency(22, 'IE4'));
  });
});

describe('rankReductions', () => {
  it('upgrades only IE1/IE2 motors', () => {
    expect(find(rank(facility({ motors: [motor({ ieClass: 'IE3' })] })), 'motor_ie3')).toBeUndefined();
    const upgrade = find(rank(facility({ motors: [motor({ ieClass: 'IE1', ratedKw: 75 })] })), 'motor_ie3');
    expect(upgrade?.annualKwhSaved).toBeGreaterThan(0);
    expect(upgrade?.capexInr).toBe(75 * 4500);
  });

  it('suggests variable-speed drives only for variable loads', () => {
    expect(find(rank(facility({ motors: [motor()] })), 'vfd')).toBeUndefined();
    expect(find(rank(facility({ motors: [motor({ variableLoad: true })] })), 'vfd')?.annualKwhSaved).toBeGreaterThan(0);
  });

  it('sizes rooftop solar to the share target and caps it', () => {
    const small = find(rank(facility({ electricityKwhPerMonth: 10_000 })), 'rooftop_solar');
    expect(small?.detail).toMatch(/^12 kWp/);
    const huge = find(rank(facility({ electricityKwhPerMonth: 50_000_000 })), 'rooftop_solar');
    expect(huge?.detail).toMatch(/^500 kWp/);
    expect(find(rank(facility({ electricityKwhPerMonth: 100 })), 'rooftop_solar')).toBeUndefined();
  });

  it('values electricity-side actions at zero CBAM for steel but not for cement', () => {
    expect(find(rank(), 'rooftop_solar')?.annualCbamSavingInr).toBe(0);
    expect(find(rank(facility({ sector: 'cement' })), 'rooftop_solar')?.annualCbamSavingInr).toBeGreaterThan(0);
  });

  it('shows coal-to-gas as cleaner, costlier fuel, with a CBAM saving for steel exporters', () => {
    const swap = find(rank(facility({ fuels: [{ fuel: 'coal', quantityPerMonth: 40 }] })), 'coal_to_gas');
    expect(swap?.annualCo2SavedT).toBeGreaterThan(0);
    expect(swap?.annualEnergySavingInr).toBeLessThan(0);
    expect(swap?.annualCbamSavingInr).toBeGreaterThan(0);
  });

  it('returns nothing for a plant with no levers', () => {
    expect(rank(facility({ fuels: [], electricityKwhPerMonth: 0, motors: [] }))).toEqual([]);
  });
});

describe('compareActions', () => {
  const action = (paybackMonths: number | null, annualCo2SavedT = 1) =>
    ({ paybackMonths, annualCo2SavedT }) as ReductionAction;
  it('puts shorter payback first, ties by CO2, never-pays-back last', () => {
    const sorted = [action(null), action(24), action(6, 1), action(6, 5)].sort(compareActions);
    expect(sorted.map((a) => [a.paybackMonths, a.annualCo2SavedT])).toEqual([
      [6, 5],
      [6, 1],
      [24, 1],
      [null, 1],
    ]);
  });
});

describe('assess', () => {
  it('builds footprint, CBAM outlook and ranked actions in one pass', () => {
    const result = assess(facility({ motors: [motor({ ieClass: 'IE1', variableLoad: true })] }));
    expect(result.cbam.status).toBe('applies');
    expect(result.cbam.outlook).toHaveLength(9);
    expect(result.actions.length).toBeGreaterThanOrEqual(3);
  });
});
