/**
 * Every interface string in English and Hindi, plus a small context so the whole app switches language.
 * `{name}` placeholders are filled by `t(key, { name: value })`.
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Language } from '../shared/schemas';

const STRINGS = {
  // Shell
  tagline: ['Export carbon compliance', 'निर्यात कार्बन अनुपालन'],
  navReport: ['Carbon report', 'कार्बन रिपोर्ट'],
  navDeal: ['Deal profit', 'सौदा मुनाफ़ा'],
  navRules: ['Rules & regulations', 'नियम और विनियम'],
  navDocuments: ['My documents', 'मेरे दस्तावेज़'],
  navMethod: ['Method & sources', 'पद्धति और स्रोत'],
  language: ['Language', 'भाषा'],
  workspace: ['Workspace', 'कार्यक्षेत्र'],
  chipCalc: ['Calculators', 'कैलकुलेटर'],
  chipAi: ['Gemini AI', 'Gemini AI'],
  chipRules: ['Rules reviewed {d}', 'नियम समीक्षा {d}'],
  privacy: ['Your data stays in this browser', 'आपका डेटा इसी ब्राउज़र में रहता है'],
  skip: ['Skip to content', 'सामग्री पर जाएँ'],
  disclaimer: [
    'Estimates from published factors for decision support, not a verified CBAM declaration.',
    'प्रकाशित कारकों पर आधारित अनुमान, निर्णय में सहायता के लिए; यह सत्यापित CBAM घोषणा नहीं है।',
  ],
  loading: ['Loading…', 'लोड हो रहा है…'],

  // Steps
  step1: ['Add data', 'डेटा जोड़ें'],
  step2: ['Review', 'जाँचें'],
  step3: ['Report', 'रिपोर्ट'],
  stepOf: ['Step {n} of 3', 'चरण {n} / 3'],
  reportIntro: [
    'Three simple steps: add your data, check it, and get your carbon report with AI suggestions.',
    'तीन आसान चरण: डेटा जोड़ें, उसे जाँचें, और AI सुझावों के साथ अपनी कार्बन रिपोर्ट पाएँ।',
  ],

  // Step 1
  s1Title: ['How would you like to add your data?', 'आप अपना डेटा कैसे जोड़ना चाहेंगे?'],
  uploadTitle: ['Upload a bill', 'बिल अपलोड करें'],
  uploadHint: [
    'Electricity bill, fuel invoice or production log. PDF, JPG or PNG up to 3 MB.',
    'बिजली बिल, ईंधन चालान या उत्पादन रजिस्टर। PDF, JPG या PNG, अधिकतम 3 MB।',
  ],
  chooseFile: ['Choose file', 'फ़ाइल चुनें'],
  describeTitle: ['Describe in words', 'शब्दों में बताएँ'],
  describeHint: [
    'A few lines about last month: output, electricity, fuels and exports.',
    'पिछले महीने के बारे में कुछ पंक्तियाँ: उत्पादन, बिजली, ईंधन और निर्यात।',
  ],
  describeLabel: ['Factory description', 'कारखाने का विवरण'],
  sampleText: ['Use sample text', 'नमूना पाठ भरें'],
  readAi: ['Read with AI', 'AI से पढ़ें'],
  reading: ['Reading…', 'पढ़ रहा है…'],
  demoTitle: ['Try a demo factory', 'डेमो कारखाना आज़माएँ'],
  demoHint: ['Loads realistic sample data in one click.', 'एक क्लिक में वास्तविक जैसा नमूना डेटा।'],
  manualTitle: ['Enter manually', 'स्वयं भरें'],
  manualHint: ['Fill in the form yourself.', 'फ़ॉर्म खुद भरें।'],
  manualButton: ['Open empty form', 'खाली फ़ॉर्म खोलें'],
  uploadPrivacy: [
    'Do not upload personal data. Files are read once and never stored.',
    'व्यक्तिगत डेटा अपलोड न करें। फ़ाइलें केवल एक बार पढ़ी जाती हैं, सहेजी नहीं जातीं।',
  ],
  fileTooBig: ['File is too large (max 3 MB).', 'फ़ाइल बहुत बड़ी है (अधिकतम 3 MB)।'],
  fileType: ['Upload a PDF, PNG, JPG or WEBP file.', 'PDF, PNG, JPG या WEBP फ़ाइल अपलोड करें।'],
  orText: ['Optional note for the AI', 'AI के लिए वैकल्पिक नोट'],

  // Step 2
  s2Title: ['Check your factory data', 'अपने कारखाने का डेटा जाँचें'],
  s2Hint: [
    'Monthly figures. Every value can be edited before the report is built.',
    'मासिक आँकड़े। रिपोर्ट बनने से पहले हर मान बदला जा सकता है।',
  ],
  aiFound: ['What the AI read', 'AI ने क्या पढ़ा'],
  ruleFound: ['Read by the rule-based reader (AI was busy)', 'नियम-आधारित रीडर ने पढ़ा (AI व्यस्त था)'],
  nothingRead: ['No values could be read. Please fill the form.', 'कोई मान नहीं पढ़ा जा सका। कृपया फ़ॉर्म भरें।'],
  pleaseCheck: ['Please check', 'कृपया जाँचें'],
  demoLoaded: ['Demo data loaded: {name}', 'डेमो डेटा लोड हुआ: {name}'],
  back: ['Back', 'वापस'],
  generate: ['Generate report', 'रिपोर्ट बनाएँ'],
  fixFields: ['Fix the highlighted fields to continue.', 'आगे बढ़ने के लिए चिह्नित फ़ील्ड ठीक करें।'],
  secProduct: ['Company and product', 'कंपनी और उत्पाद'],
  secEnergy: ['Energy and export', 'ऊर्जा और निर्यात'],
  company: ['Company (optional)', 'कंपनी (वैकल्पिक)'],
  product: ['Product', 'उत्पाद'],
  sector: ['Sector', 'क्षेत्र'],
  output: ['Output (t/month)', 'उत्पादन (टन/माह)'],
  electricity: ['Grid electricity (kWh/month)', 'ग्रिड बिजली (kWh/माह)'],
  tariff: ['Tariff (₹/kWh)', 'बिजली दर (₹/kWh)'],
  market: ['Main export market', 'मुख्य निर्यात बाज़ार'],
  exportTonnes: ['Exports (t/year)', 'निर्यात (टन/वर्ष)'],
  fuels: ['Fuels burned on site (per month)', 'कारखाने में जलाया गया ईंधन (प्रति माह)'],
  noFuels: ['No fuels added.', 'कोई ईंधन नहीं जोड़ा गया।'],
  fuelN: ['Fuel {n}', 'ईंधन {n}'],
  quantity: ['Quantity ({unit})', 'मात्रा ({unit})'],
  addFuel: ['+ Add fuel', '+ ईंधन जोड़ें'],
  removeFuel: ['Remove fuel {n}', 'ईंधन {n} हटाएँ'],
  motors: ['Major motors (from the nameplate)', 'मुख्य मोटर (नेमप्लेट से)'],
  motorName: ['Motor {n} name', 'मोटर {n} का नाम'],
  ratedKw: ['Rated kW', 'रेटेड kW'],
  ieClass: ['IE class', 'IE श्रेणी'],
  hours: ['Hours/year', 'घंटे/वर्ष'],
  load: ['Load (0.1–1)', 'लोड (0.1–1)'],
  variable: ['Pump or fan, varying load', 'पंप या पंखा, बदलता लोड'],
  addMotor: ['+ Add motor', '+ मोटर जोड़ें'],
  removeMotor: ['Remove motor {n}', 'मोटर {n} हटाएँ'],
  remove: ['Remove', 'हटाएँ'],
  enterNumber: ['Enter a number', 'संख्या दर्ज करें'],
  checkValue: ['Check this value', 'यह मान जाँचें'],

  // Step 3
  kpiIntensity: ['Embedded emissions', 'निहित उत्सर्जन'],
  perTonne: ['t CO2 per tonne of product', 'टन CO2 प्रति टन उत्पाद'],
  kpiSplit: ['Direct · electricity', 'प्रत्यक्ष · बिजली'],
  kpiSplitNote: ['t CO2 per tonne', 'टन CO2 प्रति टन'],
  kpiAnnual: ['Factory emissions', 'कारखाने का उत्सर्जन'],
  perYear: ['t CO2 per year', 'टन CO2 प्रति वर्ष'],
  kpiCbam: ['CBAM cost in 2030', '2030 में CBAM लागत'],
  cbam2034: ['2034: {v} a year', '2034: {v} प्रति वर्ष'],
  outlookTitle: ['Carbon border tax outlook', 'कार्बन सीमा कर का अनुमान'],
  outlookHint: [
    'Yearly cost on your current exports as the charge rises from 2.5% (2026) to 100% (2034).',
    'मौजूदा निर्यात पर वार्षिक लागत, जैसे-जैसे शुल्क 2.5% (2026) से 100% (2034) तक बढ़ता है।',
  ],
  outlookList: ['CBAM cost by year', 'वर्ष के अनुसार CBAM लागत'],
  stApplies: [
    'The EU carbon border tax (CBAM) applies to this product.',
    'इस उत्पाद पर EU कार्बन सीमा कर (CBAM) लागू होता है।',
  ],
  stNotEu: [
    'No carbon border tax applies at this destination today. Buyers may still ask for this data.',
    'इस गंतव्य पर आज कोई कार्बन सीमा कर नहीं है। खरीदार फिर भी यह डेटा माँग सकते हैं।',
  ],
  stNotCovered: ['This sector is outside the EU carbon border tax today.', 'यह क्षेत्र आज EU कार्बन सीमा कर से बाहर है।'],
  stDeMinimis: ['The buyer is below the 50-tonne CBAM exemption.', 'खरीदार 50 टन की CBAM छूट सीमा से नीचे है।'],
  actionsTitle: ['Cuts that pay for themselves', 'अपनी लागत वसूलने वाले उपाय'],
  actionsCaption: ['Reduction actions ranked by payback', 'वसूली अवधि के अनुसार उपाय'],
  noActions: ['Add motors, fuels or electricity to see options.', 'विकल्प देखने के लिए मोटर, ईंधन या बिजली जोड़ें।'],
  colAction: ['Action', 'उपाय'],
  colInvest: ['Investment', 'निवेश'],
  colEnergy: ['Energy saving/yr', 'ऊर्जा बचत/वर्ष'],
  colCbam: ['CBAM saving/yr (2030)', 'CBAM बचत/वर्ष (2030)'],
  colCo2: ['CO2 cut/yr', 'CO2 कटौती/वर्ष'],
  colPayback: ['Payback', 'लागत वसूली'],
  months: ['{n} months', '{n} महीने'],
  underMonth: ['Under 1 month', '1 महीने से कम'],
  never: ['Does not pay back', 'लागत वसूल नहीं होती'],
  aiTitle: ['AI suggestions', 'AI सुझाव'],
  aiLoading: ['Gemini is reviewing your figures…', 'Gemini आपके आँकड़ों की समीक्षा कर रहा है…'],
  aiNote: [
    'Gemini explains the computed figures and can only quote numbers the calculators produced.',
    'Gemini गणना किए गए आँकड़े समझाता है और केवल कैलकुलेटर के आँकड़े ही बता सकता है।',
  ],
  ruleBrief: ['Rule-based summary (AI was busy)', 'नियम-आधारित सारांश (AI व्यस्त था)'],
  retry: ['Try again', 'फिर से कोशिश करें'],
  priorities: ['Do these first', 'पहले ये करें'],
  howProduced: ['How this answer was produced', 'यह उत्तर कैसे बना'],
  fromCache: ['from cache', 'कैश से'],
  downloadPdf: ['Download PDF report', 'PDF रिपोर्ट डाउनलोड करें'],
  pdfNote: [
    'The PDF is in English, ready to send to your EU buyer.',
    'PDF अंग्रेज़ी में है, जिसे सीधे EU खरीदार को भेजा जा सकता है।',
  ],
  save: ['Save to My documents', 'मेरे दस्तावेज़ में सहेजें'],
  saved: ['Saved to My documents.', 'मेरे दस्तावेज़ में सहेजा गया।'],
  saveFailed: ['Could not save: browser storage is unavailable.', 'सहेजा नहीं जा सका: ब्राउज़र स्टोरेज उपलब्ध नहीं है।'],
  editData: ['Edit data', 'डेटा बदलें'],
  newReport: ['New report', 'नई रिपोर्ट'],
  shareTitle: ['Send and keep', 'भेजें और सहेजें'],

  // Deal
  dealTitle: ['What will I really earn on this export?', 'इस निर्यात पर मुझे वास्तव में कितना मिलेगा?'],
  dealIntro: [
    'Price, freight, duty and the carbon border charge together: profit, break-even and the price that protects your margin.',
    'कीमत, भाड़ा, शुल्क और कार्बन सीमा कर एक साथ: मुनाफ़ा, ब्रेक-ईवन और मार्जिन बचाने वाली कीमत।',
  ],
  shipment: ['Shipment', 'शिपमेंट'],
  carbon: ['Carbon', 'कार्बन'],
  destination: ['Destination', 'गंतव्य'],
  year: ['Shipment year', 'शिपमेंट वर्ष'],
  qty: ['Quantity (tonnes)', 'मात्रा (टन)'],
  price: ['Selling price (₹/t)', 'बिक्री मूल्य (₹/टन)'],
  prodCost: ['Production cost (₹/t)', 'उत्पादन लागत (₹/टन)'],
  freight: ['Freight + insurance (₹ total)', 'भाड़ा + बीमा (₹ कुल)'],
  other: ['Other costs (₹ total)', 'अन्य लागत (₹ कुल)'],
  otherHint: ['Packing, port, agent, finance', 'पैकिंग, बंदरगाह, एजेंट, वित्त'],
  duty: ['Import duty (%)', 'आयात शुल्क (%)'],
  dutyHint: ['Check the tariff for your HS code', 'अपने HS कोड का शुल्क जाँचें'],
  whoDuty: ['Who pays import duty?', 'आयात शुल्क कौन देगा?'],
  target: ['Target margin (%)', 'लक्ष्य मार्जिन (%)'],
  chargeable: ['Chargeable t CO2 per tonne', 'शुल्क योग्य टन CO2 प्रति टन'],
  fromReport: ['Filled from your report', 'आपकी रिपोर्ट से भरा गया'],
  buildFirst: ['Build a report to fill this', 'इसे भरने के लिए रिपोर्ट बनाएँ'],
  euPrice: ['EU carbon price (€/t CO2)', 'EU कार्बन कीमत (€/टन CO2)'],
  indiaPrice: ['Carbon price paid in India (€/t)', 'भारत में चुकाई कार्बन कीमत (€/टन)'],
  fx: ['Exchange rate (₹/€)', 'विनिमय दर (₹/€)'],
  buyerImports: ['Buyer’s CBAM imports (t/year)', 'खरीदार का CBAM आयात (टन/वर्ष)'],
  buyerHint: ['Under 50 t the buyer is exempt', '50 टन से कम पर खरीदार को छूट'],
  whoCarbon: ['Who absorbs the carbon charge?', 'कार्बन शुल्क कौन वहन करेगा?'],
  payerMe: ['Me (price cut or DDP)', 'मैं (कीमत घटाकर या DDP)'],
  payerBuyer: ['The buyer', 'खरीदार'],
  dealResult: ['Deal result', 'सौदे का परिणाम'],
  profit: ['Profit', 'मुनाफ़ा'],
  marginNote: ['{m}% margin · {p}/t', '{m}% मार्जिन · {p}/टन'],
  breakEven: ['Break-even price', 'ब्रेक-ईवन कीमत'],
  targetPrice: ['Price for {m}% margin', '{m}% मार्जिन के लिए कीमत'],
  notReachable: ['Not reachable', 'संभव नहीं'],
  perTonneShort: ['per tonne', 'प्रति टन'],
  landed: ['Buyer’s landed cost', 'खरीदार की कुल लागत'],
  landedNote: ['per tonne incl. charges they pay', 'प्रति टन, उनके शुल्क सहित'],
  revenue: ['Revenue', 'राजस्व'],
  costProduction: ['Production', 'उत्पादन'],
  costFreight: ['Freight & insurance', 'भाड़ा और बीमा'],
  costOther: ['Other costs', 'अन्य लागत'],
  costDuty: ['Import duty', 'आयात शुल्क'],
  costCarbon: ['Carbon border charge (CBAM)', 'कार्बन सीमा शुल्क (CBAM)'],
  dealCaption: ['Revenue and costs for this shipment', 'इस शिपमेंट का राजस्व और लागत'],
  dealNote: ['Carbon charge on this shipment: {c}. Import duty: {d}.', 'इस शिपमेंट पर कार्बन शुल्क: {c}। आयात शुल्क: {d}।'],
  fixDeal: ['Fix the highlighted fields to see the deal.', 'सौदा देखने के लिए चिह्नित फ़ील्ड ठीक करें।'],

  // Rules
  rulesTitle: ['Rules that apply to your company', 'आपकी कंपनी पर लागू नियम'],
  rulesIntro: [
    'Choose your sector and markets. Only the export and carbon rules that concern you are shown.',
    'अपना क्षेत्र और बाज़ार चुनें। केवल वही निर्यात और कार्बन नियम दिखेंगे जो आप पर लागू होते हैं।',
  ],
  yourCompany: ['Your company', 'आपकी कंपनी'],
  markets: ['Markets you sell to', 'आप किन बाज़ारों में बेचते हैं'],
  listedBuyer: ['I supply a large listed Indian company', 'मैं किसी बड़ी सूचीबद्ध भारतीय कंपनी को आपूर्ति करता हूँ'],
  rulesCount: ['{n} rule(s) apply', '{n} नियम लागू'],
  reviewed: ['Library reviewed on', 'सूची की समीक्षा तिथि'],
  whatToDo: ['What to do', 'क्या करें'],
  effective: ['Effective', 'प्रभावी'],
  source: ['Source', 'स्रोत'],
  noRules: [
    'No rules match this profile. Try adding a market.',
    'इस प्रोफ़ाइल से कोई नियम मेल नहीं खाता। कोई बाज़ार जोड़कर देखें।',
  ],
  newTab: ['(opens in a new tab)', '(नए टैब में खुलेगा)'],

  // Documents
  docsTitle: ['My documents', 'मेरे दस्तावेज़'],
  docsIntro: [
    'Saved reports live only in this browser. Download any of them as a PDF to send or archive.',
    'सहेजी गई रिपोर्ट केवल इसी ब्राउज़र में रहती हैं। भेजने या रखने के लिए किसी को भी PDF में डाउनलोड करें।',
  ],
  exportAll: ['Back up all (JSON)', 'सबका बैकअप (JSON)'],
  deleteAll: ['Delete all', 'सब हटाएँ'],
  confirmDelete: ['Delete all saved documents from this browser?', 'इस ब्राउज़र से सभी सहेजे दस्तावेज़ हटाएँ?'],
  noDocs: [
    'No saved reports yet. Build one in Carbon report and choose “Save to My documents”.',
    'अभी कोई रिपोर्ट सहेजी नहीं गई। कार्बन रिपोर्ट बनाकर “मेरे दस्तावेज़ में सहेजें” चुनें।',
  ],
  open: ['Open', 'खोलें'],
  openDoc: ['Open {name}', '{name} खोलें'],
  delete: ['Delete', 'हटाएँ'],
  deleteDoc: ['Delete {name}', '{name} हटाएँ'],
  pdf: ['PDF', 'PDF'],
  pdfDoc: ['Download {name} as PDF', '{name} को PDF में डाउनलोड करें'],
  withBrief: ['with AI suggestions', 'AI सुझावों सहित'],
  savedOn: ['Saved', 'सहेजा गया'],

  // Method
  methodTitle: ['Method and sources', 'पद्धति और स्रोत'],
  methodIntro: [
    'Rendered from the same module the calculators use, so what you read is exactly what the code does.',
    'यह उसी मॉड्यूल से बना है जिसे कैलकुलेटर इस्तेमाल करते हैं, इसलिए जो आप पढ़ते हैं वही कोड करता है।',
  ],
  factorsTitle: ['Emission factors', 'उत्सर्जन कारक'],
  colSource: ['Source', 'स्रोत'],
  colFactor: ['Factor', 'कारक'],
  colRef: ['Reference', 'संदर्भ'],
  gridRow: ['Grid electricity (India)', 'ग्रिड बिजली (भारत)'],
  motorRow: ['Motor efficiency', 'मोटर दक्षता'],
  byClass: ['By IE class and size', 'IE श्रेणी और आकार के अनुसार'],
  cbamHowTitle: ['How the carbon border charge is estimated', 'कार्बन सीमा शुल्क का अनुमान कैसे लगता है'],
  cbamHow: [
    'Charge = tonnes exported × chargeable t CO2 per tonne × phase-in share × (EU carbon price − carbon price paid in India) × exchange rate. For iron & steel, aluminium and hydrogen only direct emissions count; for cement and fertilisers electricity counts too.',
    'शुल्क = निर्यात टन × प्रति टन शुल्क योग्य CO2 × चरणबद्ध हिस्सा × (EU कार्बन कीमत − भारत में चुकाई कीमत) × विनिमय दर। लोहा-इस्पात, एल्युमिनियम और हाइड्रोजन के लिए केवल प्रत्यक्ष उत्सर्जन गिना जाता है; सीमेंट और उर्वरक के लिए बिजली भी।',
  ],
  cbamSimplification: [
    'Simplification: the official method deducts free allocation using EU product benchmarks, so real certificates can be lower. Decision support, not a CBAM declaration.',
    'सरलीकरण: आधिकारिक पद्धति EU बेंचमार्क से मुफ्त आवंटन घटाती है, इसलिए वास्तविक प्रमाणपत्र कम हो सकते हैं। यह निर्णय सहायता है, CBAM घोषणा नहीं।',
  ],
  yearRow: ['Year', 'वर्ष'],
  shareRow: ['Share charged', 'शुल्क का हिस्सा'],
  assumptionsTitle: ['Default assumptions', 'डिफ़ॉल्ट मान्यताएँ'],
  aiPolicy: [
    'AI never produces a number: it reads your input into fields you review, and explains figures the calculators produced.',
    'AI कभी कोई संख्या नहीं बनाता: वह आपके इनपुट को फ़ील्ड में भरता है जिन्हें आप जाँचते हैं, और कैलकुलेटर के आँकड़े समझाता है।',
  ],
} as const satisfies Record<string, readonly [string, string]>;

export type StringKey = keyof typeof STRINGS;
export type Translate = (key: StringKey, vars?: Record<string, string | number>) => string;

export function translate(language: Language, key: StringKey, vars: Record<string, string | number> = {}): string {
  const text = STRINGS[key][language === 'en' ? 0 : 1];
  return text.replace(/\{(\w+)\}/g, (match, name: string) => String(vars[name] ?? match));
}

interface I18n {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translate;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('en');
  const value = useMemo<I18n>(
    () => ({ language, setLanguage, t: (key, vars) => translate(language, key, vars) }),
    [language],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside I18nProvider');
  return context;
}
