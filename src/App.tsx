import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { DEMO_PROFILES } from '../shared/demoProfiles';
import type { FacilityInput, Language } from '../shared/schemas';
import { useFacility } from './hooks/useFacility';
import { t, type StringKey } from './i18n';
import { AssessView } from './views/AssessView';

// Secondary screens load on first visit, keeping the initial bundle small.
const DealView = lazy(() => import('./views/DealView').then((m) => ({ default: m.DealView })));
const RulesView = lazy(() => import('./views/RulesView').then((m) => ({ default: m.RulesView })));
const DocumentsView = lazy(() => import('./views/DocumentsView').then((m) => ({ default: m.DocumentsView })));
const MethodView = lazy(() => import('./views/MethodView').then((m) => ({ default: m.MethodView })));

export type Tab = 'assess' | 'deal' | 'rules' | 'documents' | 'method';

const TABS: readonly { id: Tab; label: StringKey }[] = [
  { id: 'assess', label: 'navAssess' },
  { id: 'deal', label: 'navDeal' },
  { id: 'rules', label: 'navRules' },
  { id: 'documents', label: 'navDocuments' },
  { id: 'method', label: 'navMethod' },
];

// The first demo factory is a sensible starting point; every value stays editable.
const STARTING_INPUT = DEMO_PROFILES[0]!.input;

export function App() {
  const facility = useFacility(STARTING_INPUT);
  const [tab, setTab] = useState<Tab>('assess');
  const [language, setLanguage] = useState<Language>('en');
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const go = useCallback((next: Tab) => {
    setTab(next);
    mainRef.current?.focus();
  }, []);

  const openDocument = useCallback(
    (input: FacilityInput) => {
      facility.setDraft(input);
      go('assess');
    },
    [facility, go],
  );

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            CP
          </span>
          <div>
            <strong>CarbonPassport</strong>
            <span className="tagline">{t('appTagline', language)}</span>
          </div>
        </div>
        <div className="lang" role="group" aria-label="Language">
          {(['en', 'hi'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              className="btn chip"
              aria-pressed={language === lang}
              onClick={() => setLanguage(lang)}
            >
              {lang === 'en' ? 'English' : 'हिंदी'}
            </button>
          ))}
        </div>
        <nav aria-label="Main">
          <ul>
            {TABS.map(({ id, label }) => (
              <li key={id}>
                <button
                  type="button"
                  className="nav-btn"
                  aria-current={tab === id ? 'page' : undefined}
                  onClick={() => go(id)}
                >
                  {t(label, language)}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main" ref={mainRef} tabIndex={-1}>
        <Suspense fallback={<p className="muted">Loading…</p>}>
          {tab === 'assess' && <AssessView facility={facility} language={language} />}
          {tab === 'deal' && <DealView facility={facility.valid} assessment={facility.assessment} />}
          {tab === 'rules' && (
            <RulesView
              language={language}
              initialSector={facility.draft.sector}
              initialDestination={facility.draft.destination}
            />
          )}
          {tab === 'documents' && <DocumentsView onOpen={openDocument} />}
          {tab === 'method' && <MethodView />}
        </Suspense>
      </main>
      <footer className="footer">
        <p>
          Estimates from published factors for decision support, not a verified CBAM declaration. Your data stays in
          your browser unless you ask the AI to read or explain it.
        </p>
      </footer>
    </>
  );
}
