// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { calculateDeal } from '../shared/deal';
import type { AiMeta } from '../shared/schemas';
import { DealResult } from '../src/components/DealResult';
import { TableWrap } from '../src/components/Primitives';
import { Trace } from '../src/components/Trace';
import { I18nProvider } from '../src/i18n';
import { deal } from './fixtures';

const inEnglish = (ui: ReactNode) => render(<I18nProvider>{ui}</I18nProvider>);

describe('DealResult', () => {
  it('marks a loss and says when no price reaches the target margin', () => {
    // Duty and carbon paid by the exporter scale with price, so a 95% margin is impossible.
    const result = calculateDeal(
      deal({ sellingPriceInrPerTonne: 60_000, dutyBorneBy: 'exporter', importDutyPct: 10, targetMarginPct: 95 }),
    );
    inEnglish(<DealResult result={result} targetMarginPct={95} />);
    expect(result.profitInr).toBeLessThan(0);
    expect(screen.getAllByText('Not reachable').length).toBeGreaterThan(0);
    expect(document.querySelector('.kpi.bad')).not.toBeNull();
  });
});

describe('Trace', () => {
  const meta: AiMeta = {
    source: 'fallback',
    model: null,
    latencyMs: 12,
    usage: { modelCalls: 2, totalTokens: 0 },
    trace: [
      { step: 'Gemini reads the text', detail: 'model busy', ok: false, durationMs: 10 },
      { step: 'Rule-based reader', detail: '3 fields', ok: true, durationMs: 1 },
    ],
    cached: true,
  };

  it('shows the fallback source, cache use and failed steps', () => {
    inEnglish(<Trace meta={meta} />);
    expect(screen.getByText(/Rule-based · from cache · 0 tokens · 12 ms/)).toBeInTheDocument();
    expect(screen.getByText('Gemini reads the text').closest('li')).toHaveClass('warn');
    expect(screen.getByText('Rule-based reader').closest('li')).toHaveClass('ok');
  });
});

describe('TableWrap', () => {
  it('is a labelled region that keyboard users can focus to scroll', async () => {
    const user = userEvent.setup();
    inEnglish(
      <TableWrap label="Reduction plan">
        <table>
          <tbody>
            <tr>
              <td>row</td>
            </tr>
          </tbody>
        </table>
      </TableWrap>,
    );
    await user.tab();
    expect(screen.getByRole('region', { name: 'Reduction plan' })).toHaveFocus();
  });
});
