import type { DealInput, FacilityInput, Motor } from '../shared/schemas';

export const motor = (overrides: Partial<Motor> = {}): Motor => ({
  label: 'Pump',
  ratedKw: 22,
  ieClass: 'IE2',
  hoursPerYear: 6000,
  loadFactor: 0.7,
  variableLoad: false,
  ...overrides,
});

export const facility = (overrides: Partial<FacilityInput> = {}): FacilityInput => ({
  companyName: 'Test Co',
  productName: 'Steel flanges',
  sector: 'iron_steel',
  outputTonnesPerMonth: 100,
  electricityKwhPerMonth: 10_000,
  fuels: [
    { fuel: 'coal', quantityPerMonth: 2 },
    { fuel: 'diesel', quantityPerMonth: 100 },
  ],
  motors: [],
  destination: 'EU',
  exportTonnesPerYear: 1000,
  tariffInrPerKwh: 9,
  ...overrides,
});

export const deal = (overrides: Partial<DealInput> = {}): DealInput => ({
  destination: 'EU',
  sector: 'iron_steel',
  year: 2030,
  quantityTonnes: 100,
  sellingPriceInrPerTonne: 100_000,
  productionCostInrPerTonne: 70_000,
  freightInsuranceInr: 500_000,
  otherCostsInr: 100_000,
  importDutyPct: 10,
  chargeableIntensity: 1,
  euEtsPriceEur: 75,
  originCarbonPriceEur: 0,
  eurInr: 100,
  dutyBorneBy: 'buyer',
  carbonBorneBy: 'exporter',
  buyerAnnualTonnes: 1000,
  targetMarginPct: 15,
  ...overrides,
});
