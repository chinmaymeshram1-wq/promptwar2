/** Bilingual labels for domain values (sectors, markets, fuels, actions) shown in the interface. */
import type { Destination, Fuel, Sector } from '../shared/factors';
import type { ReductionAction } from '../shared/reductions';
import type { Language } from '../shared/schemas';
import type { StringKey } from './strings';

type Labels<K extends string> = Record<K, readonly [string, string]>;

const SECTOR: Labels<Sector> = {
  iron_steel: ['Iron & steel', 'लोहा और इस्पात'],
  aluminium: ['Aluminium', 'एल्युमिनियम'],
  cement: ['Cement', 'सीमेंट'],
  fertilisers: ['Fertilisers', 'उर्वरक'],
  hydrogen: ['Hydrogen', 'हाइड्रोजन'],
  other: ['Other manufacturing', 'अन्य विनिर्माण'],
};

const DESTINATION: Labels<Destination> = {
  EU: ['European Union', 'यूरोपीय संघ'],
  UK: ['United Kingdom', 'यूनाइटेड किंगडम'],
  US: ['United States', 'संयुक्त राज्य अमेरिका'],
  other: ['Other countries', 'अन्य देश'],
};

const FUEL: Labels<Fuel> = {
  coal: ['Coal', 'कोयला'],
  diesel: ['Diesel', 'डीज़ल'],
  lpg: ['LPG', 'एलपीजी'],
  natural_gas: ['Natural gas (PNG)', 'प्राकृतिक गैस (PNG)'],
  furnace_oil: ['Furnace oil', 'फ़र्नेस ऑयल'],
};

const UNIT: Labels<Fuel> = {
  coal: ['tonnes', 'टन'],
  diesel: ['litres', 'लीटर'],
  lpg: ['kg', 'kg'],
  natural_gas: ['scm', 'scm'],
  furnace_oil: ['kg', 'kg'],
};

const ACTION: Labels<ReductionAction['id']> = {
  motor_ie3: ['Replace old motors with IE3', 'पुरानी मोटरों को IE3 से बदलें'],
  vfd: ['Add variable-speed drives', 'वेरिएबल-स्पीड ड्राइव लगाएँ'],
  rooftop_solar: ['Install rooftop solar', 'छत पर सोलर लगाएँ'],
  coal_to_gas: ['Switch coal firing to natural gas', 'कोयले की जगह प्राकृतिक गैस अपनाएँ'],
};

/** String keys for DealResult.costs, in the order calculateDeal returns them. */
export const COST_LABEL_KEYS: readonly StringKey[] = [
  'costProduction',
  'costFreight',
  'costOther',
  'costDuty',
  'costCarbon',
];

const pick = (pair: readonly [string, string], language: Language) => pair[language === 'en' ? 0 : 1];

export const sectorLabel = (s: Sector, l: Language) => pick(SECTOR[s], l);
export const destinationLabel = (d: Destination, l: Language) => pick(DESTINATION[d], l);
export const fuelLabel = (f: Fuel, l: Language) => pick(FUEL[f], l);
export const fuelUnit = (f: Fuel, l: Language) => pick(UNIT[f], l);
export const actionLabel = (id: ReductionAction['id'], l: Language) => pick(ACTION[id], l);

/** Looks up an action title from an id string that may come from AI output. */
export function actionLabelById(id: string, language: Language): string {
  return id in ACTION ? actionLabel(id as ReductionAction['id'], language) : id;
}
