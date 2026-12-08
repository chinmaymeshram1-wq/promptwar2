// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

async function expectNoAxeViolations(container: HTMLElement) {
  // Contrast is verified in a real browser (jsdom cannot compute colours).
  const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const jsonResponse = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

const meta = { source: 'gemini', model: 'test-model', latencyMs: 5, usage: { modelCalls: 1, totalTokens: 42 } };

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn());
});
afterEach(() => vi.unstubAllGlobals());

describe('Passport', () => {
  it('shows a full passport for the starting factory and is accessible', async () => {
    const { container } = render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: /carbon passport/i })).toBeInTheDocument();
    expect(screen.getByText('Embedded emissions')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'CBAM cost by year' })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: /reduction actions/i })).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('switches to a demo factory and explains that US exports carry no border tax', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Textile processor, Bhiwandi' }));
    expect(screen.getByDisplayValue('Dyed cotton fabric')).toBeInTheDocument();
    expect(screen.getByText(/No carbon border tax applies at this destination/)).toBeInTheDocument();
  });

  it('flags invalid input instead of calculating', async () => {
    const user = userEvent.setup();
    render(<App />);
    const output = screen.getByLabelText('Output (tonnes per month)');
    await user.clear(output);
    expect(screen.getByText('Enter a number')).toBeInTheDocument();
    expect(screen.getByText(/Fix the highlighted fields/)).toBeInTheDocument();
    expect(output).toHaveAttribute('aria-invalid', 'true');
  });

  it('reads text with AI, shows evidence and the trace, and applies values on request', async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockImplementation(() =>
      jsonResponse({
        ...meta,
        fields: { productName: 'AI flanges', outputTonnesPerMonth: 380 },
        evidence: [{ field: 'outputTonnesPerMonth', quote: 'we produced 380 tonnes' }],
        questions: ['Which country do you export to?'],
        trace: [{ step: 'Gemini reads the text', detail: 'test-model', ok: true, durationMs: 5 }],
      }),
    );
    render(<App />);
    const read = screen.getByRole('button', { name: 'Read with AI' });
    expect(read).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Use sample text' }));
    await user.click(read);
    const evidence = await screen.findByRole('list', { name: 'Evidence quotes' });
    expect(within(evidence).getByText(/we produced 380 tonnes/)).toBeInTheDocument();
    expect(screen.getByText('Which country do you export to?')).toBeInTheDocument();
    expect(screen.getByText(/How this answer was produced/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Apply 2 value/ }));
    expect(screen.getByDisplayValue('AI flanges')).toBeInTheDocument();
    const [url, init] = vi.mocked(fetch).mock.calls[0]!;
    expect(url).toBe('/api/extract');
    expect(init?.method).toBe('POST');
  });

  it('shows a friendly error when the AI is unavailable', async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockImplementation(() => jsonResponse({ error: 'AI reading is not configured.' }, 503));
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Use sample text' }));
    await user.click(screen.getByRole('button', { name: 'Read with AI' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('AI reading is not configured.');
  });

  it('explains results in Hindi and saves the passport to My documents', async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockImplementation(() =>
      jsonResponse({
        ...meta,
        brief: {
          headline: 'कोयले से गैस पर जाएँ।',
          reasoning: ['पहला कदम।'],
          priorities: [{ actionId: 'coal_to_gas', why: 'CBAM बचत।' }],
          caution: 'सत्यापन करवाएँ।',
        },
        trace: [{ step: 'Gemini explains the figures', detail: 'test-model', ok: true, durationMs: 5 }],
      }),
    );
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'हिंदी' }));
    expect(document.documentElement.lang).toBe('hi');
    await user.click(screen.getByRole('button', { name: 'AI से समझाएँ' }));
    expect(await screen.findByText('कोयले से गैस पर जाएँ।')).toBeInTheDocument();
    // Priority titles come from the computed actions, not from the model.
    expect(screen.getAllByText('Switch coal firing to natural gas')).toHaveLength(2);
    const body = JSON.parse(vi.mocked(fetch).mock.calls[0]![1]!.body as string) as { language: string };
    expect(body.language).toBe('hi');

    await user.click(screen.getByRole('button', { name: 'Save to My documents' }));
    expect(screen.getByText(/Saved to My documents/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'मेरे दस्तावेज़' }));
    const doc = await screen.findByRole('heading', { name: 'Forged steel flanges' }, { timeout: 5000 });
    expect(within(doc.closest('li')!).getByText('कोयले से गैस पर जाएँ।')).toBeInTheDocument();
  });
});

describe('Other screens', () => {
  it('calculates deal profit from the passport and stays accessible', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Deal profit' }));
    expect(await screen.findByText('Deal result', {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByText('Break-even price')).toBeInTheDocument();
    expect(screen.getByLabelText('Chargeable emissions (t CO2 per tonne)')).toHaveValue(0.23);
    await expectNoAxeViolations(container);
  });

  it('filters rules by company and switches them to Hindi', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Rules' }));
    expect(
      await screen.findByText('EU carbon border tax (CBAM) charging phase', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.queryByText('UK carbon border tax from 2027')).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'United Kingdom' }));
    expect(screen.getByText('UK carbon border tax from 2027')).toBeInTheDocument();
    await expectNoAxeViolations(container);
    await user.click(screen.getByRole('button', { name: 'हिंदी' }));
    expect(screen.getByText('EU कार्बन सीमा कर (CBAM) का शुल्क चरण')).toBeInTheDocument();
  });

  it('opens a saved document back into the passport', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Aluminium die-casting, Chakan' }));
    await user.click(screen.getByRole('button', { name: 'Save to My documents' }));
    await user.click(screen.getByRole('button', { name: 'Steel forging unit, Pune' }));
    await user.click(screen.getByRole('button', { name: 'My documents' }));
    // Secondary screens are lazy-loaded chunks, so allow time for the first import.
    const saved = await screen.findAllByRole('heading', { name: 'Aluminium die-cast housings' }, { timeout: 5000 });
    await user.click(
      within(saved[0]!.closest('li')!).getByRole('button', { name: 'Open Aluminium die-cast housings' }),
    );
    await waitFor(() => expect(screen.getByDisplayValue('Aluminium die-cast housings')).toBeInTheDocument());
  });

  it('renders the method page from the calculator module', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Method' }));
    expect(await screen.findByText(/Central Electricity Authority/, {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByText('48.5%')).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });
});
