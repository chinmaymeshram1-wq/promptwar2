/**
 * Illustrative factories for instant demos and for evaluators without an API key.
 * Figures are realistic for the cluster type but are not data from any real company.
 */
import { ASSUMPTIONS } from './factors.js';
import type { FacilityInput } from './schemas.js';

export interface DemoProfile {
  id: string;
  label: string;
  blurb: string;
  input: FacilityInput;
}

export const DEMO_PROFILES: DemoProfile[] = [
  {
    id: 'forging-pune',
    label: 'Steel forging unit, Pune',
    blurb: 'Forged flanges for a German buyer; coal-fired furnace and old motors.',
    input: {
      companyName: 'Demo Forge Works',
      productName: 'Forged steel flanges',
      sector: 'iron_steel',
      outputTonnesPerMonth: 420,
      electricityKwhPerMonth: 310_000,
      fuels: [
        { fuel: 'coal', quantityPerMonth: 38 },
        { fuel: 'diesel', quantityPerMonth: 2000 },
      ],
      motors: [
        {
          label: 'Hammer drive',
          ratedKw: 75,
          ieClass: 'IE1',
          hoursPerYear: 6000,
          loadFactor: 0.7,
          variableLoad: false,
        },
        {
          label: 'Cooling water pump',
          ratedKw: 22,
          ieClass: 'IE2',
          hoursPerYear: 7000,
          loadFactor: 0.6,
          variableLoad: true,
        },
        {
          label: 'Furnace blower',
          ratedKw: 30,
          ieClass: 'IE2',
          hoursPerYear: 6500,
          loadFactor: 0.65,
          variableLoad: true,
        },
      ],
      destination: 'EU',
      exportTonnesPerYear: 1500,
      tariffInrPerKwh: ASSUMPTIONS.electricityTariffInrPerKwh,
    },
  },
  {
    id: 'aluminium-chakan',
    label: 'Aluminium die-casting, Chakan',
    blurb: 'Grid-heavy casting shop exporting housings to the EU.',
    input: {
      companyName: 'Demo Alucast',
      productName: 'Aluminium die-cast housings',
      sector: 'aluminium',
      outputTonnesPerMonth: 90,
      electricityKwhPerMonth: 180_000,
      fuels: [{ fuel: 'furnace_oil', quantityPerMonth: 9000 }],
      motors: [
        {
          label: 'Hydraulic pump',
          ratedKw: 37,
          ieClass: 'IE2',
          hoursPerYear: 6000,
          loadFactor: 0.7,
          variableLoad: true,
        },
        { label: 'Compressor', ratedKw: 45, ieClass: 'IE1', hoursPerYear: 6500, loadFactor: 0.75, variableLoad: false },
      ],
      destination: 'EU',
      exportTonnesPerYear: 400,
      tariffInrPerKwh: ASSUMPTIONS.electricityTariffInrPerKwh,
    },
  },
  {
    id: 'textile-us',
    label: 'Textile processor, Bhiwandi',
    blurb: 'Exports to the US: no carbon border tax today, but buyers ask for footprints.',
    input: {
      companyName: 'Demo Textiles',
      productName: 'Dyed cotton fabric',
      sector: 'other',
      outputTonnesPerMonth: 150,
      electricityKwhPerMonth: 120_000,
      fuels: [{ fuel: 'coal', quantityPerMonth: 60 }],
      motors: [
        { label: 'Stenter fan', ratedKw: 15, ieClass: 'IE2', hoursPerYear: 7000, loadFactor: 0.6, variableLoad: true },
      ],
      destination: 'US',
      exportTonnesPerYear: 900,
      tariffInrPerKwh: ASSUMPTIONS.electricityTariffInrPerKwh,
    },
  },
];

export const findDemoProfile = (id: string): DemoProfile | undefined => DEMO_PROFILES.find((p) => p.id === id);
