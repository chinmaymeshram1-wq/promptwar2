/**
 * Content of the buyer-facing carbon report, built only from calculator output (pure and testable).
 * The PDF is always in English because it is sent to EU buyers; a Hindi AI brief is replaced by the
 * rule-based English summary of the same figures.
 */
import type { Assessment } from '../shared/assessment';
import { fallbackBrief } from '../shared/brief';
import { GRID_FACTOR, SECTOR_LABELS, DESTINATION_LABELS, FUEL_FACTORS } from '../shared/factors';
import type { Brief, FacilityInput } from '../shared/schemas';

export interface ReportTable {
  head: string[];
  rows: string[][];
}

interface ReportSection {
  title: string;
  paragraphs: string[];
  table?: ReportTable;
}

export interface ReportContent {
  title: string;
  subtitle: string;
  reference: string;
  sections: ReportSection[];
}

const DEVANAGARI = /[ऀ-ॿ]/;
const NUMBER = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 });
const n = (value: number) => NUMBER.format(value);
/** Standard PDF fonts cannot draw the rupee sign, so amounts use the ISO code. */
const inr = (value: number) => `INR ${Math.round(value).toLocaleString('en-IN')}`;

const STATUS_TEXT: Record<Assessment['cbam']['status'], string> = {
  applies: 'The EU Carbon Border Adjustment Mechanism (CBAM) applies to this product.',
  not_eu: 'No carbon border charge applies at this destination today.',
  sector_not_covered: 'This sector is outside the scope of EU CBAM today.',
  below_de_minimis: 'The buyer is below the 50-tonne CBAM exemption.',
};

const sourceLabel = (source: Assessment['footprint']['sources'][number]['source']) =>
  source === 'electricity' ? 'Grid electricity' : FUEL_FACTORS[source].label;

/** Standard PDF fonts (WinAnsi) lack the rupee sign and some typographic marks. */
export const pdfSafe = (text: string): string =>
  text.replace(/₹\s?/g, 'INR ').replace(/[−–]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'");

/** Uses the AI brief when it is in English; otherwise the rule-based English summary. PDF-safe text. */
export function englishBrief(assessment: Assessment, brief?: Brief): Brief {
  const text = brief ? [brief.headline, ...brief.reasoning, brief.caution].join(' ') : '';
  const chosen = brief && !DEVANAGARI.test(text) ? brief : fallbackBrief(assessment, 'en');
  return {
    headline: pdfSafe(chosen.headline),
    reasoning: chosen.reasoning.map(pdfSafe),
    priorities: chosen.priorities.map((p) => ({ ...p, why: pdfSafe(p.why) })),
    caution: pdfSafe(chosen.caution),
  };
}

export function buildReport(
  input: FacilityInput,
  assessment: Assessment,
  brief?: Brief,
  date = new Date(),
): ReportContent {
  const { footprint, cbam, actions } = assessment;
  const summary = englishBrief(assessment, brief);
  const titles = new Map<string, string>(actions.map((a) => [a.id, a.title]));
  const reference = `CP-${date.toISOString().slice(0, 10).replace(/-/g, '')}-${input.productName
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 8)
    .toUpperCase()}`;

  return {
    title: 'Product Carbon Report',
    subtitle: `${input.companyName || 'Supplier'} · ${input.productName}`,
    reference: `${reference} · ${date.toISOString().slice(0, 10)}`,
    sections: [
      {
        title: '1. Supplier and product',
        paragraphs: [],
        table: {
          head: ['Item', 'Value'],
          rows: [
            ['Company', input.companyName || '-'],
            ['Product', input.productName],
            ['Sector', SECTOR_LABELS[input.sector]],
            ['Production (tonnes per month)', n(input.outputTonnesPerMonth)],
            ['Main export market', DESTINATION_LABELS[input.destination]],
            ['Exports (tonnes per year)', n(input.exportTonnesPerYear)],
          ],
        },
      },
      {
        title: '2. Embedded emissions per tonne of product',
        paragraphs: [
          `Total embedded emissions: ${n(footprint.totalIntensity)} t CO2 per tonne (direct ${n(footprint.directIntensity)}, indirect ${n(footprint.indirectIntensity)}).`,
          `Emissions chargeable under EU CBAM for this sector: ${n(footprint.chargeableIntensity)} t CO2 per tonne. Annual facility emissions: ${n(footprint.annualTonnesCo2)} t CO2.`,
        ],
        table: {
          head: ['Source', 'Scope', 'kg CO2 per month'],
          rows: footprint.sources.map((s) => [sourceLabel(s.source), s.scope, n(s.kgPerMonth)]),
        },
      },
      {
        title: '3. EU carbon border charge outlook',
        paragraphs: [
          STATUS_TEXT[cbam.status],
          'Estimated yearly charge on current export volume, at an EU carbon price of EUR 75/t and INR 100/EUR.',
        ],
        table:
          cbam.status === 'applies'
            ? {
                head: ['Year', 'Charge per year', 'Charge per tonne'],
                rows: cbam.outlook.map((p) => [String(p.year), inr(p.costInr), inr(p.costInrPerTonne)]),
              }
            : undefined,
      },
      {
        title: '4. Reduction plan',
        paragraphs: actions.length ? [] : ['No reduction levers were identified from the data provided.'],
        table: actions.length
          ? {
              head: ['Action', 'Investment', 'Benefit per year', 'CO2 cut per year', 'Payback'],
              rows: actions.map((a) => [
                a.title,
                inr(a.capexInr),
                inr(a.annualBenefitInr),
                `${n(a.annualCo2SavedT)} t`,
                a.paybackMonths === null ? 'No payback' : `${Math.round(a.paybackMonths)} months`,
              ]),
            }
          : undefined,
      },
      {
        title: '5. Summary and recommendations',
        paragraphs: [
          summary.headline,
          ...summary.reasoning,
          ...summary.priorities.map((p) => `Priority: ${titles.get(p.actionId) ?? p.actionId}. ${p.why}`),
        ],
      },
      {
        title: '6. Method and limitations',
        paragraphs: [
          `Direct emissions = fuel burned on site x emission factor (IPCC 2006, UK DESNZ 2024). Indirect emissions = grid electricity x ${GRID_FACTOR.kgCo2PerKwh} kg CO2/kWh (${GRID_FACTOR.source}).`,
          'Figures are estimates from monthly facility data and published average factors, prepared with CarbonPassport. They are not a verified CBAM declaration; installation-level monitoring and third-party verification are required before use in contracts.',
          summary.caution,
        ],
      },
    ],
  };
}
