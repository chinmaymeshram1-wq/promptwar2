import { useI18n, type StringKey } from '../i18n';

const STEPS: StringKey[] = ['step1', 'step2', 'step3'];

/** Three-step progress indicator; completed steps can be revisited. */
export function Stepper({ current, onGo }: { current: 1 | 2 | 3; onGo: (step: 1 | 2 | 3) => void }) {
  const { t } = useI18n();
  return (
    <nav aria-label={t('stepOf', { n: current })} className="stepper">
      <ol>
        {STEPS.map((key, i) => {
          const step = (i + 1) as 1 | 2 | 3;
          const state = step < current ? 'done' : step === current ? 'current' : 'pending';
          return (
            <li key={key} className={`step ${state}`}>
              <button
                type="button"
                disabled={step > current}
                aria-current={state === 'current' ? 'step' : undefined}
                onClick={() => {
                  onGo(step);
                }}
              >
                <span className="step-num" aria-hidden="true">
                  {state === 'done' ? '✓' : step}
                </span>
                <span className="step-label">{t(key)}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
