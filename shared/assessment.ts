/** One call that turns validated facility data into the full passport: footprint, CBAM outlook, actions. */
import { cbamOutlook, cbamStatus, type CbamStatus, type OutlookPoint } from './cbam.js';
import { ASSUMPTIONS } from './factors.js';
import { calculateFootprint, type Footprint } from './footprint.js';
import { rankReductions, type ReductionAction } from './reductions.js';
import type { FacilityInput } from './schemas.js';

/** Year used to value CBAM savings of reduction actions: the first year with a material charge. */
export const ACTION_VALUATION_YEAR = 2030;

export interface Assessment {
  footprint: Footprint;
  cbam: { status: CbamStatus; outlook: OutlookPoint[] };
  actions: ReductionAction[];
}

export function assess(input: FacilityInput): Assessment {
  const footprint = calculateFootprint(input);
  const market = { euEtsPriceEur: ASSUMPTIONS.euEtsPriceEur, eurInr: ASSUMPTIONS.eurInr };
  return {
    footprint,
    cbam: {
      status: cbamStatus(input),
      outlook: cbamOutlook({
        destination: input.destination,
        sector: input.sector,
        tonnes: input.exportTonnesPerYear,
        chargeableIntensity: footprint.chargeableIntensity,
        originCarbonPriceEur: 0,
        ...market,
      }),
    },
    actions: rankReductions(input, footprint, { year: ACTION_VALUATION_YEAR, ...market }),
  };
}
