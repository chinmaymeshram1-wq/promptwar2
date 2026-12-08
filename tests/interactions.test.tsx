// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

const LAZY = { timeout: 5000 };

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn());
  URL.createObjectURL = vi.fn(() => 'blob:test');
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.unstubAllGlobals());

describe('editing the factory form', () => {
  it('adds, edits and removes fuels and motors', async () => {
    const user = userEvent.setup();
    render(<App />);
    const fuels = screen.getByRole('group', { name: /Fuels burned on site/ });
    expect(within(fuels).getAllByRole('button', { name: /Remove/ })).toHaveLength(2);
    await user.click(within(fuels).getByRole('button', { name: '+ Add fuel' }));
    expect(within(fuels).getAllByRole('button', { name: /Remove/ })).toHaveLength(3);
    await user.selectOptions(within(fuels).getByLabelText('Fuel 3'), 'lpg');
    await user.type(within(fuels).getByLabelText('Quantity per month (kg)'), '50');
    await user.click(within(fuels).getByRole('button', { name: 'Remove fuel 3' }));
    expect(within(fuels).getAllByRole('button', { name: /Remove/ })).toHaveLength(2);

    const motors = screen.getByRole('group', { name: /Major motors/ });
    await user.click(within(motors).getByRole('button', { name: '+ Add motor' }));
    const name = within(motors).getByLabelText('Motor 4 name');
    await user.clear(name);
    await user.type(name, 'Compressor');
    await user.selectOptions(within(motors).getAllByLabelText('IE class')[3]!, 'IE1');
    await user.click(within(motors).getAllByRole('checkbox')[3]!);
    await user.clear(within(motors).getAllByLabelText('Load (0.1–1)')[3]!);
    await user.type(within(motors).getAllByLabelText('Load (0.1–1)')[3]!, '5');
    expect(screen.getByText(/Fix the highlighted fields/)).toBeInTheDocument();
    await user.click(within(motors).getByRole('button', { name: 'Remove motor 4' }));
    expect(screen.queryByText(/Fix the highlighted fields/)).not.toBeInTheDocument();
  });

  it('downloads the buyer data sheet', async () => {
    const user = userEvent.setup();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Download buyer data sheet (CSV)' }));
    expect(URL.createObjectURL).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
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
    expect(screen.getByText(/Fix the highlighted fields to see the deal/)).toBeInTheDocument();
  });
});

describe('My documents management', () => {
  it('exports, deletes one and clears all after confirmation', async () => {
    const user = userEvent.setup();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Save to My documents' }));
    await user.click(screen.getByRole('button', { name: 'Textile processor, Bhiwandi' }));
    await user.click(screen.getByRole('button', { name: 'Save to My documents' }));
    await user.click(screen.getByRole('button', { name: 'My documents' }));
    const textile = await screen.findByRole('heading', { name: 'Dyed cotton fabric' }, LAZY);
    await user.click(screen.getByRole('button', { name: 'Export all (JSON)' }));
    expect(URL.createObjectURL).toHaveBeenCalled();
    await user.click(within(textile.closest('li')!).getByRole('button', { name: /^Delete/ }));
    expect(screen.queryByRole('heading', { name: 'Dyed cotton fabric' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete all' }));
    expect(confirm).toHaveBeenCalled();
    expect(screen.getByText(/No saved passports yet/)).toBeInTheDocument();
  });
});
