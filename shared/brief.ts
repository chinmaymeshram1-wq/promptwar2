/**
 * Deterministic brief used when the AI is unavailable, plus the compact facts the AI is allowed to see.
 * Both read only from the computed assessment, so every number is traceable to tested code.
 */
import { ACTION_VALUATION_YEAR, type Assessment } from './assessment.js';
import { SECTOR_LABELS } from './factors.js';
import type { Brief, FacilityInput, Language } from './schemas.js';

const inr = (value: number): string => `₹${Math.round(value).toLocaleString('en-IN')}`;

function costInYear(assessment: Assessment, year: number): number {
  return assessment.cbam.outlook.find((p) => p.year === year)?.costInr ?? 0;
}

/** The only data sent to the model: aggregates and computed figures, no free text from the user. */
export function briefFacts(input: FacilityInput, assessment: Assessment) {
  const { footprint, cbam, actions } = assessment;
  return {
    sector: SECTOR_LABELS[input.sector],
    destination: input.destination,
    outputTonnesPerMonth: input.outputTonnesPerMonth,
    exportTonnesPerYear: input.exportTonnesPerYear,
    intensity: {
      totalTco2PerTonne: footprint.totalIntensity,
      directTco2PerTonne: footprint.directIntensity,
      indirectTco2PerTonne: footprint.indirectIntensity,
      cbamChargeableTco2PerTonne: footprint.chargeableIntensity,
    },
    annualTonnesCo2: footprint.annualTonnesCo2,
    cbamStatus: cbam.status,
    cbamCostInr: {
      2026: costInYear(assessment, 2026),
      2030: costInYear(assessment, 2030),
      2034: costInYear(assessment, 2034),
    },
    actionValuationYear: ACTION_VALUATION_YEAR,
    actions: actions.map((a) => ({
      id: a.id,
      title: a.title,
      capexInr: a.capexInr,
      annualBenefitInr: a.annualBenefitInr,
      annualCbamSavingInr: a.annualCbamSavingInr,
      annualCo2SavedT: a.annualCo2SavedT,
      paybackMonths: a.paybackMonths,
    })),
  };
}

const STATUS_TEXT: Record<Assessment['cbam']['status'], Record<Language, string>> = {
  applies: { en: 'The EU carbon border tax applies to this product.', hi: 'इस उत्पाद पर EU कार्बन सीमा कर लागू होता है।' },
  not_eu: {
    en: 'No carbon border tax applies at this destination today, but buyers may still ask for this data.',
    hi: 'इस गंतव्य पर आज कोई कार्बन सीमा कर नहीं है, लेकिन खरीदार यह डेटा फिर भी माँग सकते हैं।',
  },
  sector_not_covered: {
    en: 'This sector is outside the EU carbon border tax today, but the scope may widen.',
    hi: 'यह क्षेत्र आज EU कार्बन सीमा कर से बाहर है, लेकिन दायरा बढ़ सकता है।',
  },
  below_de_minimis: {
    en: 'The buyer is below the 50-tonne exemption.',
    hi: 'खरीदार 50 टन की छूट सीमा से नीचे है।',
  },
};

export function fallbackBrief(assessment: Assessment, language: Language): Brief {
  const { footprint, actions } = assessment;
  const top = actions.filter((a) => a.paybackMonths !== null).slice(0, 3);
  const cost2030 = inr(costInYear(assessment, 2030));
  const cost2034 = inr(costInYear(assessment, 2034));
  const en = language === 'en';
  return {
    headline: en
      ? `Each tonne you make carries ${footprint.totalIntensity} t CO2; ${top.length} action(s) pay back.`
      : `आपके हर टन उत्पाद में ${footprint.totalIntensity} टन CO2 है; ${top.length} उपाय अपनी लागत वसूल करते हैं।`,
    reasoning: [
      en
        ? `Direct emissions are ${footprint.directIntensity} t and electricity adds ${footprint.indirectIntensity} t CO2 per tonne.`
        : `प्रत्यक्ष उत्सर्जन ${footprint.directIntensity} टन है और बिजली से प्रति टन ${footprint.indirectIntensity} टन CO2 जुड़ता है।`,
      STATUS_TEXT[assessment.cbam.status][language],
      en
        ? `At today's assumptions the yearly charge on your exports is ${cost2030} in 2030 and ${cost2034} in 2034.`
        : `मौजूदा मान्यताओं पर आपके निर्यात पर वार्षिक शुल्क 2030 में ${cost2030} और 2034 में ${cost2034} होगा।`,
    ],
    priorities: top.map((a) => ({
      actionId: a.id,
      why: en
        ? `${a.title}: pays back in ${a.paybackMonths} months and saves ${a.annualCo2SavedT} t CO2 a year.`
        : `${a.title}: ${a.paybackMonths} महीनों में लागत वसूल, हर साल ${a.annualCo2SavedT} टन CO2 की बचत।`,
    })),
    caution: en
      ? 'Estimates use published average factors. Get third-party verification before quoting figures to buyers.'
      : 'अनुमान प्रकाशित औसत कारकों पर आधारित हैं। खरीदारों को आँकड़े देने से पहले तृतीय-पक्ष सत्यापन करवाएँ।',
  };
}
