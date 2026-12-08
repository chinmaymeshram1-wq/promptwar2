/** Language state for the whole app: a context provider plus the `t` translator. */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Language } from '../shared/schemas';
import { STRINGS, type StringKey } from './strings';

export type { StringKey };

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
