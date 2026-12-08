// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import type * as PdfModule from '../src/pdf';
import { briefReply, extractReply, LAZY, mockApi, sentBody } from './uiHelpers';

vi.mock('../src/pdf', async (importOriginal) => ({
  ...(await importOriginal<typeof PdfModule>()),
  downloadReportPdf: vi.fn(() => Promise.resolve()),
}));
const { downloadReportPdf } = await import('../src/pdf');

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn());
  mockApi({ brief: [briefReply()], extract: [extractReply] });
  URL.createObjectURL = vi.fn(() => 'blob:test');
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.unstubAllGlobals());

const toDemoReview = async (user: ReturnType<typeof userEvent.setup>, demo = /Steel forging unit, Pune/) => {
  await user.click(screen.getByRole('button', { name: demo }));
};

describe('uploading a bill', () => {
  it('rejects unsupported types and sends a PDF to the AI as base64', async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<App />);
    const input = screen.getByLabelText(/Choose file/);
    await user.upload(input, new File(['hello'], 'notes.txt', { type: 'text/plain' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Upload a PDF, PNG, JPG or WEBP file.');
    await user.upload(input, new File(['%PDF-1.4'], 'bill.pdf', { type: 'application/pdf' }));
    expect(await screen.findByText('bill.pdf')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Read with AI' }));
    await screen.findByRole('list', { name: 'Evidence quotes' });
    expect(sentBody('/api/extract')).toMatchObject({
      file: { mimeType: 'application/pdf', dataBase64: 'JVBERi0xLjQ=' },
    });
  });

  it('rejects files over 3 MB before uploading', async () => {
    const user = userEvent.setup();
    render(<App />);
    const big = new File([new Uint8Array(3_100_000)], 'big.pdf', { type: 'application/pdf' });
    await user.upload(screen.getByLabelText(/Choose file/), big);
    expect(await screen.findByRole('alert')).toHaveTextContent('File is too large');
  });
});

describe('editing the factory form', () => {
  it('adds, edits and removes fuels and motors', async () => {
    const user = userEvent.setup();
    render(<App />);
    await toDemoReview(user);
    const fuels = screen.getByRole('group', { name: /Fuels burned on site/ });
    expect(within(fuels).getAllByRole('button', { name: /Remove fuel/ })).toHaveLength(2);
    await user.click(within(fuels).getByRole('button', { name: '+ Add fuel' }));
    await user.selectOptions(within(fuels).getByLabelText('Fuel 3'), 'lpg');
    await user.type(within(fuels).getByLabelText('Quantity (kg)'), '50');
    await user.click(within(fuels).getByRole('button', { name: 'Remove fuel 3' }));
    expect(within(fuels).getAllByRole('button', { name: /Remove fuel/ })).toHaveLength(2);

    const motors = screen.getByRole('group', { name: /Major motors/ });
    await user.click(within(motors).getByRole('button', { name: '+ Add motor' }));
    const name = within(motors).getByLabelText('Motor 4 name');
    await user.clear(name);
    await user.type(name, 'Compressor');
    await user.selectOptions(within(motors).getAllByLabelText('IE class')[3]!, 'IE1');
    await user.click(within(motors).getAllByRole('checkbox')[3]!);
    await user.clear(within(motors).getAllByLabelText('Load (0.1–1)')[3]!);
    await user.type(within(motors).getAllByLabelText('Load (0.1–1)')[3]!, '5');
    expect(screen.getByText('Fix the highlighted fields to continue.')).toBeInTheDocument();
    await user.click(within(motors).getByRole('button', { name: 'Remove motor 4' }));
    expect(screen.queryByText('Fix the highlighted fields to continue.')).not.toBeInTheDocument();
  });

  it('edits every company and energy field and validates them live', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Open empty form' }));
    await user.type(screen.getByLabelText('Company (optional)'), 'Acme Castings');
    await user.type(screen.getByLabelText('Product'), 'Aluminium housings');
    await user.selectOptions(screen.getByLabelText('Sector'), 'aluminium');
    await user.type(screen.getByLabelText('Output (t/month)'), '120');
    await user.type(screen.getByLabelText('Grid electricity (kWh/month)'), '90000');
    await user.clear(screen.getByLabelText('Tariff (₹/kWh)'));
    await user.type(screen.getByLabelText('Tariff (₹/kWh)'), '8.5');
    await user.selectOptions(screen.getByLabelText('Main export market'), 'UK');
    await user.type(screen.getByLabelText('Exports (t/year)'), '600');
    expect(screen.queryByText('Fix the highlighted fields to continue.')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Sector')).toHaveValue('aluminium');
    expect(screen.getByLabelText('Main export market')).toHaveValue('UK');

    await user.clear(screen.getByLabelText('Output (t/month)'));
    expect(screen.getByLabelText('Output (t/month)')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Fix the highlighted fields to continue.')).toBeInTheDocument();
  });

  it('shows translated errors in Hindi', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'हिंदी' }));
    await user.click(screen.getByRole('button', { name: 'खाली फ़ॉर्म खोलें' }));
    expect(screen.getAllByText('संख्या दर्ज करें').length).toBeGreaterThan(0);
    expect(screen.getAllByText('यह मान जाँचें').length).toBeGreaterThan(0);
  });
});

describe('report actions', () => {
  it('lets the user go back to edit, restart, and retry the AI', async () => {
    const user = userEvent.setup();
    mockApi({ brief: [{ error: 'Too many requests. Please wait a moment.' }, 429] });
    render(<App />);
    await toDemoReview(user);
    await user.click(screen.getByRole('button', { name: /Generate report/ }));
    expect(await screen.findByText('Too many requests. Please wait a moment.')).toBeInTheDocument();
    mockApi({ brief: [briefReply()] });
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Switch the furnace from coal first.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Edit data/ }));
    expect(screen.getByRole('heading', { name: 'Check your factory data' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Step 1|Add data/ }));
    expect(screen.getByRole('heading', { name: 'How would you like to add your data?' })).toBeInTheDocument();
  });
});

describe('deal calculator edits', () => {
  it('recalculates when who pays changes and rejects bad input', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Deal profit' }));
    await screen.findByText('Deal result', {}, LAZY);
    await user.selectOptions(screen.getByLabelText('Who pays import duty?'), 'exporter');
    await user.selectOptions(screen.getByLabelText('Shipment year'), '2034');
    await user.selectOptions(screen.getByLabelText('Destination'), 'UK');
    await user.selectOptions(screen.getByLabelText('Sector'), 'aluminium');
    await user.selectOptions(screen.getByLabelText('Who absorbs the carbon charge?'), 'buyer');
    expect(screen.getByText('Deal result')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Quantity (tonnes)'));
    expect(screen.getByText('Fix the highlighted fields to see the deal.')).toBeInTheDocument();
    expect(screen.getByText('Enter a number')).toBeInTheDocument();
  });
});

describe('My documents', () => {
  it('downloads PDFs, backs up, deletes one and clears all after confirmation', async () => {
    const user = userEvent.setup();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<App />);
    for (const demo of [/Steel forging unit, Pune/, /Textile processor, Bhiwandi/]) {
      await toDemoReview(user, demo);
      await user.click(screen.getByRole('button', { name: /Generate report/ }));
      await user.click(screen.getByRole('button', { name: 'Save to My documents' }));
      await user.click(screen.getByRole('button', { name: 'New report' }));
    }
    await user.click(screen.getByRole('button', { name: 'My documents' }));
    const textile = await screen.findByRole('heading', { name: 'Dyed cotton fabric' }, LAZY);
    await user.click(screen.getByRole('button', { name: 'Download Dyed cotton fabric as PDF' }));
    expect(downloadReportPdf).toHaveBeenCalledWith(
      expect.objectContaining({ subtitle: 'Demo Textiles · Dyed cotton fabric' }),
      'carbon-report-dyed-cotton-fabric.pdf',
    );
    await user.click(screen.getByRole('button', { name: 'Back up all (JSON)' }));
    expect(URL.createObjectURL).toHaveBeenCalled();
    await user.click(within(textile.closest('li')!).getByRole('button', { name: 'Delete Dyed cotton fabric' }));
    expect(screen.queryByRole('heading', { name: 'Dyed cotton fabric' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete all' }));
    expect(confirm).toHaveBeenCalled();
    expect(screen.getByText(/No saved reports yet/)).toBeInTheDocument();
  });
});
