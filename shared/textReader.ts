/**
 * Rule-based reader: pulls common facility figures out of plain text with patterns.
 * Used when Gemini is unavailable (no key, quota, overload), so text input always gets an answer.
 * Less flexible than the model, but deterministic, instant and fully tested.
 */
import type { Destination, Fuel, Sector } from './factors.js';
import type { ExtractedFields } from './schemas.js';

export interface ReaderResult {
  fields: ExtractedFields;
  evidence: { field: string; quote: string }[];
}

const NUM = String.raw`(\d[\d,]*(?:\.\d+)?)`;
const toNumber = (raw: string): number => Number(raw.replace(/,/g, ''));

const FUEL_PATTERNS: Record<Fuel, RegExp> = {
  coal: new RegExp(String.raw`${NUM}\s*(?:t|tonnes?|tons?|mt)\b(?:\s+of)?\s+coal`, 'i'),
  diesel: new RegExp(String.raw`${NUM}\s*(?:l|litres?|liters?)\b(?:\s+of)?\s+diesel`, 'i'),
  lpg: new RegExp(String.raw`${NUM}\s*kg\b(?:\s+of)?\s+lpg`, 'i'),
  natural_gas: new RegExp(String.raw`${NUM}\s*(?:scm|m3)\b(?:\s+of)?\s+(?:natural\s+gas|png|gas)`, 'i'),
  furnace_oil: new RegExp(String.raw`${NUM}\s*kg\b(?:\s+of)?\s+furnace\s+oil`, 'i'),
};

const OUTPUT = new RegExp(
  String.raw`(?:produced|production|output|manufactured|made|make)\D{0,30}?${NUM}\s*(?:t|tonnes?|tons?|mt)\b`,
  'i',
);
const ELECTRICITY = new RegExp(String.raw`${NUM}\s*(?:kwh|units)\b`, 'i');
const EXPORT = new RegExp(String.raw`export\w*\D{0,30}?${NUM}\s*(?:t|tonnes?|tons?|mt)\b`, 'i');

const SECTOR_WORDS: [RegExp, Sector][] = [
  [/alumin/i, 'aluminium'],
  [/\b(?:steel|iron|forg\w*|fastener\w*)\b/i, 'iron_steel'],
  [/\bcement\b/i, 'cement'],
  [/\bfertili[sz]er/i, 'fertilisers'],
  [/\bhydrogen\b/i, 'hydrogen'],
];

const DESTINATION_WORDS: [RegExp, Destination][] = [
  [/\b(?:germany|france|italy|spain|netherlands|belgium|poland|sweden|austria|europe|european union|eu)\b/i, 'EU'],
  [/\b(?:uk|united kingdom|britain|england)\b/i, 'UK'],
  [/\b(?:usa|us|united states|america)\b/i, 'US'],
];

export function readFacilityText(text: string): ReaderResult {
  const fields: ExtractedFields = {};
  const evidence: ReaderResult['evidence'] = [];
  const take = (field: string, match: RegExpMatchArray | null): number | null => {
    if (!match?.[1]) return null;
    evidence.push({ field, quote: match[0].trim().slice(0, 200) });
    return toNumber(match[1]);
  };

  const output = take('outputTonnesPerMonth', OUTPUT.exec(text));
  if (output !== null && output > 0) fields.outputTonnesPerMonth = output;
  const kwh = take('electricityKwhPerMonth', ELECTRICITY.exec(text));
  if (kwh !== null) fields.electricityKwhPerMonth = kwh;
  const exported = take('exportTonnesPerYear', EXPORT.exec(text));
  if (exported !== null) fields.exportTonnesPerYear = exported;

  const fuels = (Object.keys(FUEL_PATTERNS) as Fuel[])
    .map((fuel) => ({ fuel, quantityPerMonth: take(`fuel: ${fuel}`, text.match(FUEL_PATTERNS[fuel])) }))
    .filter((f): f is { fuel: Fuel; quantityPerMonth: number } => f.quantityPerMonth !== null);
  if (fuels.length > 0) fields.fuels = fuels;

  const sector = SECTOR_WORDS.find(([pattern]) => pattern.test(text));
  if (sector) fields.sector = sector[1];
  const destination = DESTINATION_WORDS.find(([pattern]) => pattern.test(text));
  if (destination) fields.destination = destination[1];

  return { fields, evidence };
}
