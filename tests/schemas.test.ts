import { describe, expect, it } from 'vitest';
import { DEMO_PROFILES, findDemoProfile } from '../shared/demoProfiles';
import { BriefRequestSchema, DealInputSchema, ExtractRequestSchema, FacilityInputSchema } from '../shared/schemas';
import { deal, facility, motor } from './fixtures';

describe('FacilityInputSchema', () => {
  it('accepts every demo profile', () => {
    for (const profile of DEMO_PROFILES) expect(FacilityInputSchema.safeParse(profile.input).success).toBe(true);
    expect(findDemoProfile('forging-pune')?.input.sector).toBe('iron_steel');
    expect(findDemoProfile('nope')).toBeUndefined();
  });

  it.each([
    ['zero output', { outputTonnesPerMonth: 0 }],
    ['negative electricity', { electricityKwhPerMonth: -1 }],
    ['NaN (empty field)', { electricityKwhPerMonth: Number.NaN }],
    ['Infinity', { exportTonnesPerYear: Number.POSITIVE_INFINITY }],
    ['blank product', { productName: '   ' }],
    ['unknown sector', { sector: 'mining' }],
    ['too many motors', { motors: Array.from({ length: 21 }, () => motor()) }],
    ['tiny motor', { motors: [motor({ ratedKw: 0.1 })] }],
    ['load factor above 1', { motors: [motor({ loadFactor: 1.5 })] }],
  ])('rejects %s', (_, overrides) => {
    expect(FacilityInputSchema.safeParse({ ...facility(), ...overrides }).success).toBe(false);
  });
});

describe('API and deal schemas', () => {
  it('bounds AI input text', () => {
    expect(ExtractRequestSchema.safeParse({ text: 'too short' }).success).toBe(false);
    expect(ExtractRequestSchema.safeParse({ text: 'x'.repeat(2001) }).success).toBe(false);
    expect(ExtractRequestSchema.safeParse({ text: 'We make 100 tonnes of steel a month.' }).success).toBe(true);
  });

  it('accepts uploads only when content matches the declared type', () => {
    const upload = (mimeType: string, dataBase64: string) =>
      ExtractRequestSchema.safeParse({ file: { mimeType, dataBase64 } }).success;
    expect(upload('application/pdf', 'JVBERi0xLjQ=')).toBe(true);
    expect(upload('image/png', 'iVBORw0KGgoAAAA=')).toBe(true);
    expect(upload('image/png', 'JVBERi0xLjQ=')).toBe(false);
    expect(upload('application/pdf', 'not base64!')).toBe(false);
    expect(upload('text/plain', 'aGVsbG8=')).toBe(false);
    expect(ExtractRequestSchema.safeParse({}).success).toBe(false);
  });

  it('accepts only supported languages', () => {
    expect(BriefRequestSchema.safeParse({ input: facility(), language: 'hi' }).success).toBe(true);
    expect(BriefRequestSchema.safeParse({ input: facility(), language: 'fr' }).success).toBe(false);
  });

  it('rejects deals outside the modelled years or with zero quantity', () => {
    expect(DealInputSchema.safeParse(deal()).success).toBe(true);
    expect(DealInputSchema.safeParse(deal({ year: 2040 })).success).toBe(false);
    expect(DealInputSchema.safeParse(deal({ quantityTonnes: 0 })).success).toBe(false);
  });
});
