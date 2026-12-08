/** Small presentational building blocks shared by the report, deal and method screens. */
import type { ReactNode } from 'react';

export type KpiTone = 'good' | 'bad' | 'warn';

/** One headline figure: label, value and a short note, with an optional coloured top rule. */
export function Kpi({ label, value, note, tone }: { label: string; value: string; note: string; tone?: KpiTone }) {
  return (
    <div className={tone ? `kpi ${tone}` : 'kpi'}>
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
      <span className="kpi-note">{note}</span>
    </div>
  );
}

/**
 * Horizontally scrollable table container. It is a labelled, focusable region so keyboard users
 * can scroll it on narrow screens (WCAG 2.1.1, axe "scrollable-region-focusable").
 */
export function TableWrap({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}
