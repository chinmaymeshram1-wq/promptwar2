import { useMemo, useState } from 'react';
import type { Assessment } from '../../shared/assessment';
import { calculateDeal } from '../../shared/deal';
import { ASSUMPTIONS } from '../../shared/factors';
import { DealInputSchema, type DealInput, type FacilityInput } from '../../shared/schemas';
import { toFieldErrors } from './useFacility';

/** A typical first shipment, pre-filled from the current report where one exists. */
function initialDeal(facility: FacilityInput | null, assessment: Assessment | null): DealInput {
  return {
    destination: facility?.destination ?? 'EU',
    sector: facility?.sector ?? 'iron_steel',
    year: 2030,
    quantityTonnes: 100,
    sellingPriceInrPerTonne: 95000,
    productionCostInrPerTonne: 72000,
    freightInsuranceInr: 450000,
    otherCostsInr: 100000,
    importDutyPct: 0,
    chargeableIntensity: assessment?.footprint.chargeableIntensity ?? 2,
    euEtsPriceEur: ASSUMPTIONS.euEtsPriceEur,
    originCarbonPriceEur: 0,
    eurInr: ASSUMPTIONS.eurInr,
    dutyBorneBy: 'buyer',
    carbonBorneBy: 'exporter',
    buyerAnnualTonnes: 1000,
    targetMarginPct: 12,
  };
}

/** Deal inputs, their validation errors and the live result (null while any input is invalid). */
export function useDeal(facility: FacilityInput | null, assessment: Assessment | null) {
  const [deal, setDeal] = useState<DealInput>(() => initialDeal(facility, assessment));
  const parsed = useMemo(() => DealInputSchema.safeParse(deal), [deal]);
  const errors = useMemo(() => (parsed.success ? {} : toFieldErrors(parsed.error.issues)), [parsed]);
  const result = useMemo(() => (parsed.success ? calculateDeal(parsed.data) : null), [parsed]);
  const update = <K extends keyof DealInput>(key: K, value: DealInput[K]) => {
    setDeal((d) => ({ ...d, [key]: value }));
  };
  return { deal, errors, result, update };
}
