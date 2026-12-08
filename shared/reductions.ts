/**
 * Reduction actions with capital cost, payback and CO2 saved, ranked by payback.
 * CBAM savings count only emissions the EU actually charges for the sector, so electricity-side actions
 * save CBAM cost for cement and fertilisers but not for steel or aluminium (direct emissions only).
 */
import { cbamCost } from './cbam.js';
import { ASSUMPTIONS, FUEL_FACTORS, GRID_FACTOR } from './factors.js';
import { chargeableIntensity, round } from './footprint.js';
import { motorEfficiency } from './motors.js';
import type { FacilityInput, Motor } from './schemas.js';
import type { Footprint } from './footprint.js';

type ActionId = 'motor_ie3' | 'vfd' | 'rooftop_solar' | 'coal_to_gas';

export interface ReductionAction {
  id: ActionId;
  title: string;
  detail: string;
  capexInr: number;
  annualKwhSaved: number;
  annualCo2SavedT: number;
  /** Negative when the cleaner option costs more to run (for example gas instead of coal). */
  annualEnergySavingInr: number;
  annualCbamSavingInr: number;
  annualBenefitInr: number;
  /** null when the action never pays back on these assumptions. */
  paybackMonths: number | null;
  newTotalIntensity: number;
}

export interface ReductionContext {
  year: number;
  euEtsPriceEur: number;
  eurInr: number;
}

interface Delta {
  id: ActionId;
  title: string;
  detail: string;
  capexInr: number;
  kwhSaved: number;
  /** Annual change in direct emissions, kg (positive = saved). */
  directKgSaved: number;
  /** Annual fuel cost change, INR (positive = saved). */
  fuelSavingInr: number;
}

const annualMotorKwh = (m: Motor): number =>
  (m.ratedKw * m.loadFactor * m.hoursPerYear) / motorEfficiency(m.ratedKw, m.ieClass);

function motorUpgrade(motors: Motor[]): Delta | null {
  const old = motors.filter((m) => m.ieClass === 'IE1' || m.ieClass === 'IE2');
  if (old.length === 0) return null;
  const kwhSaved = old.reduce((sum, m) => sum + annualMotorKwh(m) - annualMotorKwh({ ...m, ieClass: 'IE3' }), 0);
  const kw = old.reduce((sum, m) => sum + m.ratedKw, 0);
  return {
    id: 'motor_ie3',
    title: 'Replace old motors with IE3',
    detail: `${old.length} IE1/IE2 motor(s), ${round(kw, 1)} kW in total`,
    capexInr: kw * ASSUMPTIONS.ie3MotorCostInrPerKw,
    kwhSaved,
    directKgSaved: 0,
    fuelSavingInr: 0,
  };
}

function variableSpeedDrives(motors: Motor[]): Delta | null {
  const variable = motors.filter((m) => m.variableLoad);
  if (variable.length === 0) return null;
  const kwhSaved = variable.reduce((sum, m) => sum + annualMotorKwh(m) * ASSUMPTIONS.vfdSavingShare, 0);
  const kw = variable.reduce((sum, m) => sum + m.ratedKw, 0);
  return {
    id: 'vfd',
    title: 'Add variable-speed drives',
    detail: `${variable.length} pump/fan motor(s) with varying load`,
    capexInr: kw * ASSUMPTIONS.vfdCostInrPerKw,
    kwhSaved,
    directKgSaved: 0,
    fuelSavingInr: 0,
  };
}

function rooftopSolar(input: FacilityInput): Delta | null {
  const annualKwh = input.electricityKwhPerMonth * 12;
  const kwp = Math.min(
    ASSUMPTIONS.solarMaxKwp,
    Math.floor((annualKwh * ASSUMPTIONS.solarTargetShare) / ASSUMPTIONS.solarKwhPerKwpYear),
  );
  if (kwp < 1) return null;
  return {
    id: 'rooftop_solar',
    title: 'Install rooftop solar',
    detail: `${kwp} kWp covering about ${Math.round(ASSUMPTIONS.solarTargetShare * 100)}% of grid power`,
    capexInr: kwp * ASSUMPTIONS.solarCostInrPerKwp,
    kwhSaved: kwp * ASSUMPTIONS.solarKwhPerKwpYear,
    directKgSaved: 0,
    fuelSavingInr: 0,
  };
}

function coalToGas(input: FacilityInput): Delta | null {
  const coalTonnes = input.fuels.filter((f) => f.fuel === 'coal').reduce((s, f) => s + f.quantityPerMonth * 12, 0);
  if (coalTonnes <= 0) return null;
  const coal = FUEL_FACTORS.coal;
  const gas = FUEL_FACTORS.natural_gas;
  const coalGj = coalTonnes * coal.gjPerUnit;
  const gasScm = coalGj / (1 + ASSUMPTIONS.gasEfficiencyGain) / gas.gjPerUnit;
  return {
    id: 'coal_to_gas',
    title: 'Switch coal firing to natural gas',
    detail: `${round(coalTonnes, 0)} t coal/year replaced by ${Math.round(gasScm).toLocaleString('en-IN')} scm gas`,
    capexInr: coalGj * ASSUMPTIONS.coalToGasConversionCostInrPerGj,
    kwhSaved: 0,
    directKgSaved: coalTonnes * coal.kgCo2PerUnit - gasScm * gas.kgCo2PerUnit,
    fuelSavingInr: coalTonnes * coal.priceInrPerUnit - gasScm * gas.priceInrPerUnit,
  };
}

function toAction(delta: Delta, input: FacilityInput, footprint: Footprint, ctx: ReductionContext): ReductionAction {
  const annualTonnes = input.outputTonnesPerMonth * 12;
  const indirectKgSaved = delta.kwhSaved * GRID_FACTOR.kgCo2PerKwh;
  const newDirect = footprint.directIntensity - delta.directKgSaved / 1000 / annualTonnes;
  const newIndirect = footprint.indirectIntensity - indirectKgSaved / 1000 / annualTonnes;
  const chargeableNow = footprint.chargeableIntensity;
  const chargeableAfter = chargeableIntensity(input.sector, newDirect, newIndirect);
  const cbamParams = {
    destination: input.destination,
    sector: input.sector,
    year: ctx.year,
    tonnes: input.exportTonnesPerYear,
    euEtsPriceEur: ctx.euEtsPriceEur,
    originCarbonPriceEur: 0,
    eurInr: ctx.eurInr,
  };
  const cbamSaving =
    cbamCost({ ...cbamParams, chargeableIntensity: chargeableNow }).costInr -
    cbamCost({ ...cbamParams, chargeableIntensity: chargeableAfter }).costInr;
  const energySaving = delta.kwhSaved * input.tariffInrPerKwh + delta.fuelSavingInr;
  const benefit = energySaving + cbamSaving;
  return {
    id: delta.id,
    title: delta.title,
    detail: delta.detail,
    capexInr: round(delta.capexInr, 0),
    annualKwhSaved: round(delta.kwhSaved, 0),
    annualCo2SavedT: round((delta.directKgSaved + indirectKgSaved) / 1000, 1),
    annualEnergySavingInr: round(energySaving, 0),
    annualCbamSavingInr: round(cbamSaving, 0),
    annualBenefitInr: round(benefit, 0),
    paybackMonths: benefit > 0 ? round((delta.capexInr / benefit) * 12, 1) : null,
    newTotalIntensity: round(newDirect + newIndirect, 3),
  };
}

/** Best first: shortest payback, then most CO2 saved. Actions that never pay back come last. */
export function compareActions(a: ReductionAction, b: ReductionAction): number {
  if (a.paybackMonths === null && b.paybackMonths !== null) return 1;
  if (b.paybackMonths === null && a.paybackMonths !== null) return -1;
  const byPayback = (a.paybackMonths ?? 0) - (b.paybackMonths ?? 0);
  return byPayback !== 0 ? byPayback : b.annualCo2SavedT - a.annualCo2SavedT;
}

export function rankReductions(input: FacilityInput, footprint: Footprint, ctx: ReductionContext): ReductionAction[] {
  return [motorUpgrade(input.motors), variableSpeedDrives(input.motors), rooftopSolar(input), coalToGas(input)]
    .filter((delta): delta is Delta => delta !== null)
    .map((delta) => toAction(delta, input, footprint, ctx))
    .sort(compareActions);
}
