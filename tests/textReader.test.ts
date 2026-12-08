import { describe, expect, it } from 'vitest';
import { readFacilityText } from '../shared/textReader';
import { SAMPLE_TEXT } from '../src/views/report/InputStep';

describe('readFacilityText (rule-based reader)', () => {
  it('reads the sample description with a quote for every value', () => {
    const { fields, evidence } = readFacilityText(SAMPLE_TEXT);
    expect(fields).toEqual({
      outputTonnesPerMonth: 380,
      electricityKwhPerMonth: 295000,
      exportTonnesPerYear: 1200,
      fuels: [
        { fuel: 'coal', quantityPerMonth: 35 },
        { fuel: 'diesel', quantityPerMonth: 1800 },
      ],
      sector: 'iron_steel',
      destination: 'EU',
    });
    expect(evidence.find((e) => e.field === 'electricityKwhPerMonth')?.quote).toBe('295,000 kWh');
  });

  it.each([
    [
      'We produced 50 tonnes of aluminium castings for the UK',
      { sector: 'aluminium', destination: 'UK', outputTonnesPerMonth: 50 },
    ],
    ['cement plant shipping to the USA, 1200 scm of natural gas', { sector: 'cement', destination: 'US' }],
    ['fertiliser unit using 300 kg of LPG and 900 kg furnace oil', { sector: 'fertilisers' }],
  ])('recognises sectors, markets and fuels: %s', (text, expected) => {
    expect(readFacilityText(text).fields).toMatchObject(expected);
  });

  it('returns nothing for text without figures', () => {
    expect(readFacilityText('We are a small family business.')).toEqual({ fields: {}, evidence: [] });
  });
});
