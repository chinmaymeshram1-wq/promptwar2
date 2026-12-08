// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { calculateDeal } from '../shared/deal';
import { calculateFootprint } from '../shared/footprint';
import { EmissionsDonut, RevenueSplit, toShares } from '../src/components/Charts';
import { I18nProvider } from '../src/i18n';
import { deal, facility } from './fixtures';

describe('toShares', () => {
  it('turns values into percentages with running offsets', () => {
    const shares = toShares([
      { label: 'a', value: 30, color: '#000' },
      { label: 'b', value: 10, color: '#111' },
    ]);
    expect(shares.map((s) => [s.pct, s.offset])).toEqual([
      [75, 0],
      [25, 75],
    ]);
  });

  it('drops zero and negative slices and handles an empty total', () => {
    expect(toShares([{ label: 'x', value: -5, color: '#000' }])).toEqual([]);
    expect(
      toShares([
        { label: 'x', value: 0, color: '#000' },
        { label: 'y', value: 2, color: '#000' },
      ]),
    ).toHaveLength(1);
  });
});

describe('charts', () => {
  it('shows each emission source with its share', () => {
    render(
      <I18nProvider>
        <EmissionsDonut footprint={calculateFootprint(facility())} />
      </I18nProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Where your CO2 comes from' })).toBeInTheDocument();
    expect(screen.getByText(/Grid electricity \(indirect\)/)).toBeInTheDocument();
  });

  it('splits shipment revenue into costs and profit', () => {
    render(
      <I18nProvider>
        <RevenueSplit result={calculateDeal(deal())} />
      </I18nProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Where the money goes' })).toBeInTheDocument();
    expect(screen.getByText('Production')).toBeInTheDocument();
  });

  it('warns when costs exceed revenue', () => {
    render(
      <I18nProvider>
        <RevenueSplit result={calculateDeal(deal({ sellingPriceInrPerTonne: 50_000 }))} />
      </I18nProvider>,
    );
    expect(screen.getByText(/Costs exceed revenue by/)).toBeInTheDocument();
  });

  it('shows a note when there are no emissions', () => {
    render(
      <I18nProvider>
        <EmissionsDonut footprint={calculateFootprint(facility({ electricityKwhPerMonth: 0, fuels: [] }))} />
      </I18nProvider>,
    );
    expect(screen.getByText('No emissions entered yet.')).toBeInTheDocument();
  });
});
