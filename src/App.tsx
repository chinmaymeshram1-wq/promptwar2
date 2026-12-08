import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { FacilityInput } from '../shared/schemas';
import { RULES_REVIEWED } from '../shared/rules';
import { Sidebar, type Tab } from './components/Sidebar';
import { useFacility } from './hooks/useFacility';
import { I18nProvider, useI18n, type StringKey } from './i18n';
import { BLANK_INPUT, ReportView, type Step } from './views/ReportView';

// Secondary modules load on first visit, keeping the first page light.
const DealView = lazy(() => import('./views/DealView').then((m) => ({ default: m.DealView })));
const RulesView = lazy(() => import('./views/RulesView').then((m) => ({ default: m.RulesView })));
const DocumentsView = lazy(() => import('./views/DocumentsView').then((m) => ({ default: m.DocumentsView })));
const MethodView = lazy(() => import('./views/MethodView').then((m) => ({ default: m.MethodView })));

const TAB_LABEL: Record<Tab, StringKey> = {
  report: 'navReport',
  deal: 'navDeal',
  rules: 'navRules',
  documents: 'navDocuments',
  method: 'navMethod',
};

function Shell() {
  const { t, language } = useI18n();
  const facility = useFacility(BLANK_INPUT);
  const [tab, setTab] = useState<Tab>('report');
  const [step, setStep] = useState<Step>(1);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const go = useCallback((next: Tab) => {
    setTab(next);
    mainRef.current?.focus();
    mainRef.current?.scrollTo?.({ top: 0 });
  }, []);

  const openDocument = useCallback(
    (input: FacilityInput) => {
      facility.setDraft(input);
      setStep(3);
      go('report');
    },
    [facility, go],
  );

  return (
    <div className="layout">
      <a className="skip-link" href="#main">
        {t('skip')}
      </a>
      <Sidebar tab={tab} onSelect={go} />
      <main id="main" ref={mainRef} tabIndex={-1}>
        <div className="topbar">
          <p className="crumb">
            {t('workspace')} / <strong>{t(TAB_LABEL[tab])}</strong>
          </p>
          <div className="chips" aria-hidden="true">
            <span className="chip">{t('chipCalc')}</span>
            <span className="chip">{t('chipAi')}</span>
            <span className="chip">{t('chipRules', { d: RULES_REVIEWED })}</span>
          </div>
        </div>
        <div className="content">
          <Suspense fallback={<p className="muted">{t('loading')}</p>}>
            {tab === 'report' && <ReportView facility={facility} step={step} setStep={setStep} />}
            {tab === 'deal' && <DealView facility={facility.valid} assessment={facility.assessment} />}
            {tab === 'rules' && (
              <RulesView initialSector={facility.draft.sector} initialDestination={facility.draft.destination} />
            )}
            {tab === 'documents' && <DocumentsView onOpen={openDocument} />}
            {tab === 'method' && <MethodView />}
          </Suspense>
          <footer className="footer">{t('disclaimer')}</footer>
        </div>
      </main>
    </div>
  );
}

export function App() {
  return (
    <I18nProvider>
      <Shell />
    </I18nProvider>
  );
}
