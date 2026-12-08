import type { Language } from '../../shared/schemas';
import { useI18n, type StringKey } from '../i18n';
import { Icon, type IconName } from './icons';
import { Logo } from './Logo';

export type Tab = 'report' | 'deal' | 'rules' | 'documents' | 'method';

const ITEMS: readonly { id: Tab; label: StringKey; icon: IconName }[] = [
  { id: 'report', label: 'navReport', icon: 'report' },
  { id: 'deal', label: 'navDeal', icon: 'deal' },
  { id: 'rules', label: 'navRules', icon: 'rules' },
  { id: 'documents', label: 'navDocuments', icon: 'documents' },
  { id: 'method', label: 'navMethod', icon: 'method' },
];

const LANGUAGES: readonly { id: Language; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिंदी' },
];

/** Fixed left navigation: brand, modules, language switch. */
export function Sidebar({ tab, onSelect }: { tab: Tab; onSelect: (tab: Tab) => void }) {
  const { t, language, setLanguage } = useI18n();
  return (
    <aside className="sidebar">
      <div className="brand">
        <Logo />
        <div>
          <strong>CarbonPassport</strong>
          <span>{t('tagline')}</span>
        </div>
      </div>
      <p className="side-label" aria-hidden="true">
        {t('workspace')}
      </p>
      <nav aria-label="Modules">
        <ul>
          {ITEMS.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="nav-item"
                aria-current={tab === item.id ? 'page' : undefined}
                onClick={() => {
                  onSelect(item.id);
                }}
              >
                <Icon name={item.icon} />
                <span>{t(item.label)}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="sidebar-foot">
        <div className="lang" role="group" aria-label={t('language')}>
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={language === l.id}
              onClick={() => {
                setLanguage(l.id);
              }}
            >
              {l.label}
            </button>
          ))}
        </div>
        <p className="privacy">{t('privacy')}</p>
      </div>
    </aside>
  );
}
