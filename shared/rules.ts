/**
 * Export and carbon regulations that affect Indian manufacturers, in English and Hindi.
 * Each rule declares which destinations, sectors and buyer types it applies to, so the app shows a
 * company only the rules that concern it. Reviewed on RULES_REVIEWED; always confirm with the source.
 */
import type { Destination, Sector } from './factors.js';
import type { Language } from './schemas.js';

export const RULES_REVIEWED = '2026-12-08';

export type Bilingual = Record<Language, string>;
export type RuleStatus = 'in_force' | 'upcoming' | 'watch';
type Jurisdiction = 'EU' | 'UK' | 'US' | 'India' | 'Global';

export interface Rule {
  id: string;
  jurisdiction: Jurisdiction;
  status: RuleStatus;
  effective: string;
  destinations: readonly Destination[] | 'all';
  sectors: readonly Sector[] | 'all';
  /** Only relevant when the company supplies a large listed Indian company. */
  requiresListedBuyer?: boolean;
  title: Bilingual;
  summary: Bilingual;
  action: Bilingual;
  source: { label: string; url: string };
}

export const STATUS_LABELS: Record<RuleStatus, Bilingual> = {
  in_force: { en: 'In force', hi: 'लागू' },
  upcoming: { en: 'Upcoming', hi: 'आगामी' },
  watch: { en: 'Watch', hi: 'नज़र रखें' },
};

const CBAM_SECTORS: readonly Sector[] = ['iron_steel', 'aluminium', 'cement', 'fertilisers', 'hydrogen'];
const EU_CBAM_SOURCE = {
  label: 'European Commission: CBAM',
  url: 'https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism_en',
};

export const RULES: readonly Rule[] = [
  {
    id: 'eu-cbam-definitive',
    jurisdiction: 'EU',
    status: 'in_force',
    effective: '2026-01-01',
    destinations: ['EU'],
    sectors: CBAM_SECTORS,
    title: {
      en: 'EU carbon border tax (CBAM) charging phase',
      hi: 'EU कार्बन सीमा कर (CBAM) का शुल्क चरण',
    },
    summary: {
      en: 'Since 1 January 2026, EU importers of iron and steel, aluminium, cement, fertilisers and hydrogen must be authorised CBAM declarants and pay for the emissions embedded in those goods.',
      hi: '1 जनवरी 2026 से लोहा-इस्पात, एल्युमिनियम, सीमेंट, उर्वरक और हाइड्रोजन के EU आयातकों को अधिकृत CBAM घोषणाकर्ता होना होगा और इन वस्तुओं में निहित उत्सर्जन का भुगतान करना होगा।',
    },
    action: {
      en: 'Send your EU buyer per-product emissions data (tonnes CO2 per tonne of product). Without it, the buyer must use EU default values.',
      hi: 'अपने EU खरीदार को प्रति उत्पाद उत्सर्जन डेटा (प्रति टन उत्पाद पर टन CO2) भेजें। इसके बिना खरीदार को EU के डिफ़ॉल्ट मान इस्तेमाल करने पड़ते हैं।',
    },
    source: EU_CBAM_SOURCE,
  },
  {
    id: 'eu-cbam-phase-in',
    jurisdiction: 'EU',
    status: 'in_force',
    effective: '2026-01-01',
    destinations: ['EU'],
    sectors: CBAM_SECTORS,
    title: { en: 'CBAM charge rises every year until 2034', hi: 'CBAM शुल्क 2034 तक हर साल बढ़ेगा' },
    summary: {
      en: 'The charge follows the phase-out of free EU allowances: about 2.5% of embedded emissions are charged in 2026, 48.5% in 2030 and 100% from 2034.',
      hi: 'यह शुल्क EU की मुफ्त अनुमतियों की समाप्ति के साथ बढ़ता है: 2026 में निहित उत्सर्जन का लगभग 2.5%, 2030 में 48.5% और 2034 से 100% पर शुल्क लगेगा।',
    },
    action: {
      en: 'Plan reductions now. Every tonne cut before 2030 protects your price when the charge becomes material.',
      hi: 'अभी से उत्सर्जन घटाने की योजना बनाएँ। 2030 से पहले घटाया गया हर टन, शुल्क बढ़ने पर आपकी कीमत बचाएगा।',
    },
    source: EU_CBAM_SOURCE,
  },
  {
    id: 'eu-cbam-scope',
    jurisdiction: 'EU',
    status: 'in_force',
    effective: '2026-01-01',
    destinations: ['EU'],
    sectors: CBAM_SECTORS,
    title: { en: 'Which emissions the EU charges', hi: 'EU किन उत्सर्जनों पर शुल्क लेता है' },
    summary: {
      en: 'For iron and steel, aluminium and hydrogen, only direct emissions (fuel burned on site) are charged. For cement and fertilisers, electricity emissions are charged too.',
      hi: 'लोहा-इस्पात, एल्युमिनियम और हाइड्रोजन के लिए केवल प्रत्यक्ष उत्सर्जन (कारखाने में जलाया गया ईंधन) पर शुल्क लगता है। सीमेंट और उर्वरक के लिए बिजली से होने वाले उत्सर्जन पर भी शुल्क लगता है।',
    },
    action: {
      en: 'Steel and aluminium exporters cut CBAM cost fastest by cleaning up furnaces and fuels; solar still cuts your power bill.',
      hi: 'इस्पात और एल्युमिनियम निर्यातक भट्ठी और ईंधन को स्वच्छ बनाकर CBAM लागत सबसे जल्दी घटा सकते हैं; सोलर से बिजली का बिल फिर भी घटता है।',
    },
    source: EU_CBAM_SOURCE,
  },
  {
    id: 'eu-cbam-de-minimis',
    jurisdiction: 'EU',
    status: 'in_force',
    effective: '2026-01-01',
    destinations: ['EU'],
    sectors: CBAM_SECTORS,
    title: { en: '50-tonne exemption for small importers', hi: 'छोटे आयातकों के लिए 50 टन की छूट' },
    summary: {
      en: 'EU importers bringing in less than 50 tonnes of CBAM goods a year are exempt after the 2025 simplification.',
      hi: '2025 के सरलीकरण के बाद, साल में 50 टन से कम CBAM वस्तुएँ आयात करने वाले EU आयातकों को छूट है।',
    },
    action: {
      en: 'Ask each EU buyer for their total yearly CBAM imports; small buyers may not pass any charge back to you.',
      hi: 'हर EU खरीदार से उसका कुल वार्षिक CBAM आयात पूछें; छोटे खरीदार शायद कोई शुल्क आप पर न डालें।',
    },
    source: EU_CBAM_SOURCE,
  },
  {
    id: 'eu-cbam-origin-price',
    jurisdiction: 'EU',
    status: 'in_force',
    effective: '2026-01-01',
    destinations: ['EU'],
    sectors: CBAM_SECTORS,
    title: { en: 'Carbon price paid in India can be deducted', hi: 'भारत में चुकाई गई कार्बन कीमत घटाई जा सकती है' },
    summary: {
      en: 'An explicit carbon price effectively paid in the country of origin reduces the CBAM certificates the importer must buy.',
      hi: 'मूल देश में वास्तव में चुकाई गई स्पष्ट कार्बन कीमत से आयातक को खरीदने वाले CBAM प्रमाणपत्र कम हो जाते हैं।',
    },
    action: {
      en: 'Keep proof of any carbon price you pay (for example under India’s carbon market) and share it with the buyer.',
      hi: 'आप जो भी कार्बन कीमत चुकाते हैं (जैसे भारत के कार्बन बाज़ार में) उसका प्रमाण रखें और खरीदार से साझा करें।',
    },
    source: EU_CBAM_SOURCE,
  },
  {
    id: 'uk-cbam-2027',
    jurisdiction: 'UK',
    status: 'upcoming',
    effective: '2027-01-01',
    destinations: ['UK'],
    sectors: ['iron_steel', 'aluminium', 'cement', 'fertilisers', 'hydrogen', 'other'],
    title: { en: 'UK carbon border tax from 2027', hi: '2027 से UK कार्बन सीमा कर' },
    summary: {
      en: 'The UK plans its own CBAM from 1 January 2027 covering aluminium, cement, ceramics, fertiliser, glass, hydrogen, and iron and steel.',
      hi: 'UK 1 जनवरी 2027 से अपना CBAM लाने की योजना बना रहा है, जिसमें एल्युमिनियम, सीमेंट, सिरेमिक, उर्वरक, काँच, हाइड्रोजन और लोहा-इस्पात शामिल हैं।',
    },
    action: {
      en: 'If you sell ceramics or glass (listed here under Other), check whether your product is covered. The same per-product data serves both the EU and UK.',
      hi: 'यदि आप सिरेमिक या काँच बेचते हैं (यहाँ "अन्य" में), तो जाँचें कि आपका उत्पाद शामिल है या नहीं। एक ही प्रति-उत्पाद डेटा EU और UK दोनों के काम आता है।',
    },
    source: {
      label: 'GOV.UK: UK CBAM from January 2027',
      url: 'https://www.gov.uk/government/consultations/introduction-of-a-uk-carbon-border-adjustment-mechanism-from-january-2027',
    },
  },
  {
    id: 'us-buyer-footprints',
    jurisdiction: 'US',
    status: 'watch',
    effective: '—',
    destinations: ['US'],
    sectors: 'all',
    title: { en: 'United States: no carbon border tax yet', hi: 'अमेरिका: अभी कोई कार्बन सीमा कर नहीं' },
    summary: {
      en: 'When this library was reviewed, the US had no federal carbon border charge on Indian goods. Proposals exist, and large US buyers already ask suppliers for product footprints.',
      hi: 'इस सूची की समीक्षा के समय, अमेरिका में भारतीय वस्तुओं पर कोई संघीय कार्बन सीमा शुल्क नहीं था। प्रस्ताव मौजूद हैं, और बड़े अमेरिकी खरीदार पहले से आपूर्तिकर्ताओं से उत्पाद फ़ुटप्रिंट माँगते हैं।',
    },
    action: {
      en: 'Keep your per-product footprint ready; it is a sales advantage today and protection if rules change.',
      hi: 'अपना प्रति-उत्पाद फ़ुटप्रिंट तैयार रखें; आज यह बिक्री में बढ़त है और नियम बदलने पर सुरक्षा।',
    },
    source: { label: 'ISO 14067: product carbon footprint', url: 'https://www.iso.org/standard/71206.html' },
  },
  {
    id: 'india-ccts',
    jurisdiction: 'India',
    status: 'in_force',
    effective: '2025-10-08',
    destinations: 'all',
    sectors: ['aluminium', 'cement', 'iron_steel', 'other'],
    title: { en: 'India Carbon Credit Trading Scheme targets', hi: 'भारत कार्बन क्रेडिट ट्रेडिंग योजना के लक्ष्य' },
    summary: {
      en: 'Large plants in aluminium, cement, chlor-alkali, pulp and paper, refineries, petrochemicals, textiles and secondary aluminium have binding emission-intensity targets; steel targets are pending.',
      hi: 'एल्युमिनियम, सीमेंट, क्लोर-अल्कली, लुगदी-कागज़, रिफ़ाइनरी, पेट्रोकेमिकल, कपड़ा और द्वितीयक एल्युमिनियम के बड़े संयंत्रों पर उत्सर्जन-तीव्रता के बाध्यकारी लक्ष्य हैं; इस्पात के लक्ष्य अभी आने बाकी हैं।',
    },
    action: {
      en: 'If your plant is an obligated entity, beating the target earns tradeable carbon credits. Track intensity per tonne monthly.',
      hi: 'यदि आपका संयंत्र बाध्य इकाई है, तो लक्ष्य से बेहतर प्रदर्शन पर बेचने योग्य कार्बन क्रेडिट मिलते हैं। हर महीने प्रति टन तीव्रता पर नज़र रखें।',
    },
    source: {
      label: 'ICAP: India notifies CCTS targets',
      url: 'https://icapcarbonaction.com/en/news/india-notifies-emission-intensity-targets-nine-sectors-under-carbon-credit-trading-scheme',
    },
  },
  {
    id: 'sebi-brsr-value-chain',
    jurisdiction: 'India',
    status: 'in_force',
    effective: '2025-03-28',
    destinations: 'all',
    sectors: 'all',
    requiresListedBuyer: true,
    title: { en: 'Listed buyers must report supplier ESG data', hi: 'सूचीबद्ध खरीदारों को आपूर्तिकर्ता ESG डेटा देना होगा' },
    summary: {
      en: 'SEBI’s BRSR Core value-chain disclosures cover suppliers making up 2% or more of a listed company’s purchases, phasing in to the top 1,000 listed companies by FY 2026-27.',
      hi: 'SEBI के BRSR Core मूल्य-श्रृंखला प्रकटीकरण उन आपूर्तिकर्ताओं पर लागू हैं जो किसी सूचीबद्ध कंपनी की खरीद का 2% या अधिक हैं; FY 2026-27 तक शीर्ष 1,000 सूचीबद्ध कंपनियाँ इसमें आएँगी।',
    },
    action: {
      en: 'Expect emissions questionnaires from large Indian customers. Reuse the same passport data you send to export buyers.',
      hi: 'बड़े भारतीय ग्राहकों से उत्सर्जन प्रश्नावली की अपेक्षा करें। निर्यात खरीदारों को भेजा गया वही पासपोर्ट डेटा दोबारा इस्तेमाल करें।',
    },
    source: {
      label: 'Mongabay India: SEBI value-chain rules',
      url: 'https://india.mongabay.com/2025/04/latest-esg-reporting-rules-redefine-key-suppliers-and-customers-of-listed-companies/',
    },
  },
  {
    id: 'iso-14067',
    jurisdiction: 'Global',
    status: 'watch',
    effective: '—',
    destinations: 'all',
    sectors: 'all',
    title: { en: 'Product carbon footprint standard (ISO 14067)', hi: 'उत्पाद कार्बन फ़ुटप्रिंट मानक (ISO 14067)' },
    summary: {
      en: 'ISO 14067 is the international standard buyers reference when they ask for a product carbon footprint.',
      hi: 'ISO 14067 वह अंतरराष्ट्रीय मानक है जिसका हवाला खरीदार उत्पाद कार्बन फ़ुटप्रिंट माँगते समय देते हैं।',
    },
    action: {
      en: 'Use CarbonPassport figures as a first estimate; get third-party verification before quoting them in contracts.',
      hi: 'CarbonPassport के आँकड़ों को पहले अनुमान के रूप में इस्तेमाल करें; अनुबंधों में लिखने से पहले तृतीय-पक्ष सत्यापन करवाएँ।',
    },
    source: { label: 'ISO 14067:2018', url: 'https://www.iso.org/standard/71206.html' },
  },
];

export interface RuleProfile {
  sector: Sector;
  destinations: readonly Destination[];
  listedBuyer: boolean;
}

const STATUS_ORDER: Record<RuleStatus, number> = { in_force: 0, upcoming: 1, watch: 2 };

export function ruleApplies(rule: Rule, profile: RuleProfile): boolean {
  const destinationOk = rule.destinations === 'all' || rule.destinations.some((d) => profile.destinations.includes(d));
  const sectorOk = rule.sectors === 'all' || rule.sectors.includes(profile.sector);
  const buyerOk = !rule.requiresListedBuyer || profile.listedBuyer;
  return destinationOk && sectorOk && buyerOk;
}

/** Rules that concern this company, in force first. */
export function matchRules(profile: RuleProfile, rules: readonly Rule[] = RULES): Rule[] {
  return rules
    .filter((rule) => ruleApplies(rule, profile))
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
}
