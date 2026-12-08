/** Interface text in English and Hindi. Rule texts carry their own translations in shared/rules. */
import type { Language } from '../shared/schemas';

const STRINGS = {
  appTagline: {
    en: 'Carbon data and export profit for Indian manufacturers',
    hi: 'भारतीय निर्माताओं के लिए कार्बन डेटा और निर्यात मुनाफ़ा',
  },
  navAssess: { en: 'Passport', hi: 'पासपोर्ट' },
  navDeal: { en: 'Deal profit', hi: 'सौदा मुनाफ़ा' },
  navRules: { en: 'Rules', hi: 'नियम' },
  navDocuments: { en: 'My documents', hi: 'मेरे दस्तावेज़' },
  navMethod: { en: 'Method', hi: 'पद्धति' },
  rulesTitle: { en: 'Rules that apply to your company', hi: 'आपकी कंपनी पर लागू नियम' },
  rulesIntro: {
    en: 'Choose your sector and markets. Only the export and carbon rules that concern you are shown.',
    hi: 'अपना क्षेत्र और बाज़ार चुनें। केवल वही निर्यात और कार्बन नियम दिखेंगे जो आप पर लागू होते हैं।',
  },
  whatToDo: { en: 'What to do', hi: 'क्या करें' },
  effective: { en: 'Effective', hi: 'प्रभावी' },
  source: { en: 'Source', hi: 'स्रोत' },
  noRules: {
    en: 'No rules match this profile. Try adding a destination.',
    hi: 'इस प्रोफ़ाइल से कोई नियम मेल नहीं खाता। कोई गंतव्य जोड़कर देखें।',
  },
  reviewed: { en: 'Library reviewed on', hi: 'सूची की समीक्षा तिथि' },
  explain: { en: 'Explain with AI', hi: 'AI से समझाएँ' },
  reasoning: { en: 'AI reasoning', hi: 'AI का तर्क' },
  priorities: { en: 'Do these first', hi: 'पहले ये करें' },
} as const satisfies Record<string, Record<Language, string>>;

export type StringKey = keyof typeof STRINGS;

export const t = (key: StringKey, language: Language): string => STRINGS[key][language];
