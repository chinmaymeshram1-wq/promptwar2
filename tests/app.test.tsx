// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import type * as PdfModule from '../src/pdf';
import { briefReply, expectNoAxeViolations, extractReply, LAZY, mockApi, sentBody } from './uiHelpers';

vi.mock('../src/pdf', async (importOriginal) => ({
  ...(await importOriginal<typeof PdfModule>()),
  downloadReportPdf: vi.fn(() => Promise.resolve()),
}));
const { downloadReportPdf } = await import('../src/pdf');

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn());
  mockApi({ brief: [briefReply()] });
});
afterEach(() => vi.unstubAllGlobals());

async function openDemoReport(user: ReturnType<typeof userEvent.setup>, demo = 'Steel forging unit, Pune') {
  await user.click(screen.getByRole('button', { name: new RegExp(demo) }));
  await user.click(screen.getByRole('button', { name: /Generate report/ }));
}

describe('step-by-step carbon report', () => {
  it('starts on step 1 with the four ways to add data, and is accessible', async () => {
    const { container } = render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Carbon report' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Step 1 of 3' })).toBeInTheDocument();
    for (const name of ['Upload a bill', 'Describe in words', 'Try a demo factory', 'Enter manually']) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: 'Read with AI' })).toBeDisabled();
    await expectNoAxeViolations(container);
  });

  it('demo → review → full report with automatic AI suggestions', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: /Steel forging unit, Pune/ }));
    expect(screen.getByText('Demo data loaded: Steel forging unit, Pune')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Forged steel flanges')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Generate report/ }));

    expect(screen.getByRole('heading', { name: 'Forged steel flanges' })).toBeInTheDocument();
    expect(screen.getByText('Embedded emissions')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'CBAM cost by year' })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: /ranked by payback/ })).toBeInTheDocument();
    expect(await screen.findByText('Switch the furnace from coal first.')).toBeInTheDocument();
    expect(sentBody('/api/brief')).toMatchObject({ language: 'en' });
    await expectNoAxeViolations(container);
  });

  it('shows US exports as not subject to the border tax', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openDemoReport(user, 'Textile processor, Bhiwandi');
    expect(screen.getByText(/No carbon border tax applies at this destination/)).toBeInTheDocument();
  });

  it('reads text with AI, shows evidence, and asks for what is missing before the report', async () => {
    const user = userEvent.setup();
    mockApi({ extract: [extractReply], brief: [briefReply()] });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Use sample text' }));
    await user.click(screen.getByRole('button', { name: 'Read with AI' }));
    const evidence = await screen.findByRole('list', { name: 'Evidence quotes' });
    expect(within(evidence).getByText(/we produced 380 tonnes/)).toBeInTheDocument();
    expect(screen.getByText('How many kWh did you use?')).toBeInTheDocument();
    expect(screen.getByDisplayValue('AI flanges')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Generate report/ })).toBeDisabled();
    await user.type(screen.getByLabelText('Grid electricity (kWh/month)'), '250000');
    expect(screen.getByRole('button', { name: /Generate report/ })).toBeEnabled();
    expect(sentBody('/api/extract')).toMatchObject({ text: expect.stringContaining('forging unit') as unknown });
  });

  it('shows a friendly error when reading fails', async () => {
    const user = userEvent.setup();
    mockApi({ extract: [{ error: 'The AI service is busy right now.' }, 502] });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Use sample text' }));
    await user.click(screen.getByRole('button', { name: 'Read with AI' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The AI service is busy right now.');
  });

  it('manual entry starts empty and blocks the report until required numbers are filled', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Open empty form' }));
    expect(screen.getAllByText('Enter a number').length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Output (t/month)')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('button', { name: /Generate report/ })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /Back/ }));
    expect(screen.getByRole('heading', { name: 'How would you like to add your data?' })).toBeInTheDocument();
  });

  it('downloads the PDF report and saves it to My documents', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openDemoReport(user);
    await screen.findByText('Switch the furnace from coal first.');
    await user.click(screen.getByRole('button', { name: 'Download PDF report' }));
    expect(downloadReportPdf).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Product Carbon Report' }),
      'carbon-report-forged-steel-flanges.pdf',
    );
    await user.click(screen.getByRole('button', { name: 'Save to My documents' }));
    expect(screen.getByText('Saved to My documents.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'My documents' }));
    const doc = await screen.findByRole('heading', { name: 'Forged steel flanges' }, LAZY);
    await user.click(within(doc.closest('li')!).getByRole('button', { name: 'Open Forged steel flanges' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Download PDF report' })).toBeInTheDocument());
  });
});

describe('Hindi', () => {
  it('switches the whole interface, including the report and AI request, to Hindi', async () => {
    const user = userEvent.setup();
    mockApi({ brief: [briefReply('पहले भट्ठी को गैस पर बदलें।')] });
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'हिंदी' }));
    expect(document.documentElement.lang).toBe('hi');
    expect(screen.getByRole('button', { name: 'नियम और विनियम' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'आप अपना डेटा कैसे जोड़ना चाहेंगे?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Steel forging unit, Pune/ }));
    expect(screen.getByLabelText('उत्पाद')).toHaveValue('Forged steel flanges');
    await user.click(screen.getByRole('button', { name: /रिपोर्ट बनाएँ/ }));
    expect(screen.getByText('निहित उत्सर्जन')).toBeInTheDocument();
    expect(await screen.findByText('पहले भट्ठी को गैस पर बदलें।')).toBeInTheDocument();
    expect(screen.getAllByText('कोयले की जगह प्राकृतिक गैस अपनाएँ').length).toBeGreaterThan(0);
    expect(sentBody('/api/brief')).toMatchObject({ language: 'hi' });
    await expectNoAxeViolations(container);
  });
});

describe('other modules', () => {
  it('deal calculator uses the report and stays accessible', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await openDemoReport(user);
    await user.click(screen.getByRole('button', { name: 'Deal profit' }));
    expect(await screen.findByText('Deal result', {}, LAZY)).toBeInTheDocument();
    expect(screen.getByLabelText('Chargeable t CO2 per tonne')).toHaveValue(0.23);
    expect(screen.getByText('Break-even price')).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('rules filter by market and translate', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Rules & regulations' }));
    expect(await screen.findByText('EU carbon border tax (CBAM) charging phase', {}, LAZY)).toBeInTheDocument();
    expect(screen.queryByText('UK carbon border tax from 2027')).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'United Kingdom' }));
    expect(screen.getByText('UK carbon border tax from 2027')).toBeInTheDocument();
    await expectNoAxeViolations(container);
    await user.click(screen.getByRole('button', { name: 'हिंदी' }));
    expect(screen.getByText('EU कार्बन सीमा कर (CBAM) का शुल्क चरण')).toBeInTheDocument();
  });

  it('method page renders the calculator module', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Method & sources' }));
    expect(await screen.findByText(/Central Electricity Authority/, {}, LAZY)).toBeInTheDocument();
    expect(screen.getByText('48.5%')).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });
});
