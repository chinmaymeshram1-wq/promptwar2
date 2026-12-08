/**
 * Every emission factor and default assumption used by the calculators, with its source.
 * The Method page renders this same module, so what users read is exactly what the code uses.
 */

export const SECTORS = ['iron_steel', 'aluminium', 'cement', 'fertilisers', 'hydrogen', 'other'] as const;
export type Sector = (typeof SECTORS)[number];

export const DESTINATIONS = ['EU', 'UK', 'US', 'other'] as const;
export type Destination = (typeof DESTINATIONS)[number];

export const FUELS = ['coal', 'diesel', 'lpg', 'natural_gas', 'furnace_oil'] as const;
export type Fuel = (typeof FUELS)[number];

export const SECTOR_LABELS: Record<Sector, string> = {
  iron_steel: 'Iron & steel',
  aluminium: 'Aluminium',
  cement: 'Cement',
  fertilisers: 'Fertilisers',
  hydrogen: 'Hydrogen',
  other: 'Other manufacturing',
};

export const DESTINATION_LABELS: Record<Destination, string> = {
  EU: 'European Union',
  UK: 'United Kingdom',
  US: 'United States',
  other: 'Other countries',
};

export interface FuelFactor {
  label: string;
  unit: string;
  /** kg CO2 per unit of fuel burned. */
  kgCo2PerUnit: number;
  /** Net calorific value, GJ per unit (used for fuel-switch energy equivalence). */
  gjPerUnit: number;
  /** Default delivered price, INR per unit (assumption, used only for savings estimates). */
  priceInrPerUnit: number;
  source: string;
}

export const FUEL_FACTORS: Record<Fuel, FuelFactor> = {
  coal: {
    label: 'Coal',
    unit: 'tonne',
    kgCo2PerUnit: 2403,
    gjPerUnit: 25.8,
    priceInrPerUnit: 8000,
    source: 'UK DESNZ/DEFRA GHG conversion factors 2024 (industrial coal); NCV IPCC 2006',
  },
  diesel: {
    label: 'Diesel',
    unit: 'litre',
    kgCo2PerUnit: 2.66,
    gjPerUnit: 0.0359,
    priceInrPerUnit: 90,
    source: 'IPCC 2006 Guidelines, Vol. 2 (74,100 kg CO2/TJ)',
  },
  lpg: {
    label: 'LPG',
    unit: 'kg',
    kgCo2PerUnit: 2.983,
    gjPerUnit: 0.0473,
    priceInrPerUnit: 95,
    source: 'IPCC 2006 Guidelines, Vol. 2',
  },
  natural_gas: {
    label: 'Natural gas (PNG)',
    unit: 'scm',
    kgCo2PerUnit: 2.02,
    gjPerUnit: 0.0359,
    priceInrPerUnit: 55,
    source: 'UK DESNZ/DEFRA GHG conversion factors 2024 (natural gas, per m3)',
  },
  furnace_oil: {
    label: 'Furnace oil',
    unit: 'kg',
    kgCo2PerUnit: 3.17,
    gjPerUnit: 0.0404,
    priceInrPerUnit: 55,
    source: 'IPCC 2006 Guidelines, Vol. 2 (residual fuel oil, 77,400 kg CO2/TJ)',
  },
};

/** India grid electricity, kg CO2 per kWh. */
export const GRID_FACTOR = {
  kgCo2PerKwh: 0.716,
  source: 'Central Electricity Authority, CO2 Baseline Database for the Indian Power Sector, v19',
} as const;

/** Default commercial assumptions; every one is editable in the UI or listed on the Method page. */
export const ASSUMPTIONS = {
  electricityTariffInrPerKwh: 9,
  euEtsPriceEur: 75,
  eurInr: 100,
  ie3MotorCostInrPerKw: 4500,
  vfdCostInrPerKw: 2500,
  /** Typical energy saving from a variable-frequency drive on a variable-flow pump or fan. */
  vfdSavingShare: 0.2,
  solarCostInrPerKwp: 45000,
  /** Annual yield of rooftop solar in Maharashtra. */
  solarKwhPerKwpYear: 1450,
  /** Rooftop solar sized to cover this share of annual grid electricity. */
  solarTargetShare: 0.15,
  solarMaxKwp: 500,
  /** Gas boilers and furnaces are typically more efficient than coal-fired ones. */
  gasEfficiencyGain: 0.1,
  coalToGasConversionCostInrPerGj: 600,
} as const;

/** CBAM-covered sectors and which emissions the EU charges for each in the definitive period. */
export const CBAM_SCOPE: Record<Sector, { covered: boolean; chargesIndirect: boolean }> = {
  iron_steel: { covered: true, chargesIndirect: false },
  aluminium: { covered: true, chargesIndirect: false },
  hydrogen: { covered: true, chargesIndirect: false },
  cement: { covered: true, chargesIndirect: true },
  fertilisers: { covered: true, chargesIndirect: true },
  other: { covered: false, chargesIndirect: false },
};

/**
 * Share of EU ETS free allocation still granted in each year. The CBAM obligation applies to the
 * remainder, so the effective charge rises from 2.5% (2026) to 100% (2034).
 * Source: Regulation (EU) 2023/956 and Directive (EU) 2023/959 (EU ETS phase-out schedule).
 */
export const CBAM_FREE_ALLOCATION: Readonly<Record<number, number>> = {
  2026: 0.975,
  2027: 0.95,
  2028: 0.9,
  2029: 0.775,
  2030: 0.515,
  2031: 0.39,
  2032: 0.265,
  2033: 0.14,
  2034: 0,
};

export const CBAM_YEARS = Object.keys(CBAM_FREE_ALLOCATION).map(Number);
export const FIRST_CBAM_YEAR = 2026;
export const LAST_CBAM_YEAR = 2034;
/** Importers bringing in less than this many tonnes of CBAM goods a year are exempt (2025 simplification). */
export const CBAM_DE_MINIMIS_TONNES = 50;
