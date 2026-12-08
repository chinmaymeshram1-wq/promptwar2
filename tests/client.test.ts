import { describe, expect, it, vi } from 'vitest';
import { assess } from '../shared/assessment';
import { ApiRequestError, postJson } from '../src/api';
import { formatInr, formatInrShort } from '../src/format';
import { mergeExtracted, toFieldErrors } from '../src/hooks/useFacility';
import { translate } from '../src/i18n';
import { actionLabelById, destinationLabel, fuelUnit, sectorLabel } from '../src/labels';
import { createReportPdf, pdfFilename } from '../src/pdf';
import { buildReport, englishBrief, pdfSafe } from '../src/report';
import { clearDocuments, deleteDocument, loadDocuments, saveDocument } from '../src/vault';
import { facility } from './fixtures';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() {
    return this.data.size;
  }
  clear() {
    this.data.clear();
  }
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  key(index: number) {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

describe('vault (My documents)', () => {
  it('saves, lists newest first, deletes and clears', () => {
    const store = new MemoryStorage();
    expect(saveDocument('First', facility(), undefined, store).ok).toBe(true);
    const { documents } = saveDocument(' ', facility({ productName: 'Second product' }), undefined, store);
    expect(documents.map((d) => d.name)).toEqual(['Second product', 'First']);
    expect(deleteDocument(documents[0]!.id, store).map((d) => d.name)).toEqual(['First']);
    clearDocuments(store);
    expect(loadDocuments(store)).toEqual([]);
  });

  it('survives corrupted or tampered storage', () => {
    const store = new MemoryStorage();
    store.setItem('carbonpassport.vault.v1', '{not json');
    expect(loadDocuments(store)).toEqual([]);
    store.setItem('carbonpassport.vault.v1', JSON.stringify({ not: 'an array' }));
    expect(loadDocuments(store)).toEqual([]);
    saveDocument('Good', facility(), undefined, store);
    const raw = JSON.parse(store.getItem('carbonpassport.vault.v1')!) as unknown[];
    store.setItem('carbonpassport.vault.v1', JSON.stringify([...raw, { id: 'x', input: { sector: 'evil' } }]));
    expect(loadDocuments(store).map((d) => d.name)).toEqual(['Good']);
  });

  it('reports failure when storage is unavailable', () => {
    expect(saveDocument('No storage', facility(), undefined, null).ok).toBe(false);
    expect(loadDocuments(null)).toEqual([]);
  });

  it('keeps at most 50 documents', () => {
    const store = new MemoryStorage();
    for (let i = 0; i < 52; i++) saveDocument(`Doc ${i}`, facility(), undefined, store);
    expect(loadDocuments(store)).toHaveLength(50);
  });
});

describe('buyer carbon report', () => {
  const date = new Date('2026-12-08T00:00:00Z');

  it('builds every section from calculator output', () => {
    const report = buildReport(facility(), assess(facility()), undefined, date);
    expect(report.reference).toMatch(/^CP-20261208-STEELFLA/);
    expect(report.sections.map((s) => s.title)).toHaveLength(6);
    expect(report.sections[1]!.paragraphs[0]).toContain('0.122 t CO2 per tonne');
    expect(report.sections[2]!.table?.rows).toHaveLength(9);
    expect(JSON.stringify(report)).not.toContain('₹');
  });

  it('omits tables that do not apply and uses English even when the brief is Hindi', () => {
    const input = facility({ destination: 'US', fuels: [], motors: [], electricityKwhPerMonth: 0 });
    const report = buildReport(input, assess(input), undefined, date);
    expect(report.sections[2]!.table).toBeUndefined();
    expect(report.sections[3]!.table).toBeUndefined();
    const hindi = { headline: 'हिंदी', reasoning: ['कदम'], priorities: [], caution: 'जाँच' };
    expect(englishBrief(assess(facility()), hindi).headline).not.toMatch(/[\u0900-\u097F]/);
    const english = { headline: 'Cut coal.', reasoning: ['Step.'], priorities: [], caution: 'Verify.' };
    expect(englishBrief(assess(facility()), english)).toEqual(english);
    expect(pdfSafe('₹1,000 − “x” ’y’')).toBe(`INR 1,000 - "x" 'y'`);
  });

  it('renders a multi-section PDF', async () => {
    const doc = await createReportPdf(buildReport(facility(), assess(facility()), undefined, date));
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(1);
    expect(doc.output()).toContain('Product Carbon Report');
    expect(pdfFilename('Forged Steel / Flanges!')).toBe('carbon-report-forged-steel-flanges.pdf');
    expect(pdfFilename('***')).toBe('carbon-report-product.pdf');
  });
});

describe('formatting and i18n', () => {
  it('uses Indian grouping and short lakh/crore forms', () => {
    expect(formatInr(1234567)).toBe('₹12,34,567');
    expect(formatInrShort(250000)).toBe('₹2.5 L');
    expect(formatInrShort(-31_000_000)).toBe('-₹3.1 Cr');
    expect(formatInrShort(900)).toBe('₹900');
  });

  it('translates interface text and domain labels, filling placeholders', () => {
    expect(translate('en', 'navRules')).toBe('Rules & regulations');
    expect(translate('hi', 'navRules')).toBe('नियम और विनियम');
    expect(translate('en', 'stepOf', { n: 2 })).toBe('Step 2 of 3');
    expect(translate('en', 'stepOf')).toBe('Step {n} of 3');
    expect(sectorLabel('cement', 'hi')).toBe('सीमेंट');
    expect(destinationLabel('EU', 'en')).toBe('European Union');
    expect(fuelUnit('diesel', 'hi')).toBe('लीटर');
    expect(actionLabelById('rooftop_solar', 'hi')).toBe('छत पर सोलर लगाएँ');
    expect(actionLabelById('unknown', 'en')).toBe('unknown');
  });
});

describe('form helpers', () => {
  it('maps validation issues to friendly per-field messages', () => {
    expect(
      toFieldErrors([
        { path: ['outputTonnesPerMonth'], message: 'Invalid input: expected number, received NaN' },
        { path: ['motors', 0, 'ratedKw'], message: 'Too small' },
        { path: ['motors', 0, 'ratedKw'], message: 'Second message ignored' },
      ]),
    ).toEqual({ outputTonnesPerMonth: 'Enter a number', 'motors.0.ratedKw': 'Too small' });
  });

  it('merges AI fields over the draft without wiping the rest', () => {
    const merged = mergeExtracted(facility(), { outputTonnesPerMonth: 380, productName: undefined });
    expect(merged.outputTonnesPerMonth).toBe(380);
    expect(merged.productName).toBe('Steel flanges');
  });
});

describe('postJson', () => {
  const respond = (status: number, body: unknown) =>
    vi.fn<typeof fetch>(() => Promise.resolve(new Response(JSON.stringify(body), { status })));

  it('returns data on success and the server message on failure', async () => {
    await expect(postJson('/x', {}, undefined, respond(200, { ok: 1 }))).resolves.toEqual({ ok: 1 });
    await expect(postJson('/x', {}, undefined, respond(429, { error: 'Slow down' }))).rejects.toMatchObject({
      message: 'Slow down',
      status: 429,
    });
    await expect(postJson('/x', {}, undefined, respond(500, 'html'))).rejects.toThrow('Request failed (500).');
  });

  it('turns network failures into a friendly error but lets aborts through', async () => {
    const offline = vi.fn<typeof fetch>(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(postJson('/x', {}, undefined, offline)).rejects.toBeInstanceOf(ApiRequestError);
    const aborted = vi.fn<typeof fetch>(() => Promise.reject(new DOMException('aborted', 'AbortError')));
    await expect(postJson('/x', {}, undefined, aborted)).rejects.toMatchObject({ name: 'AbortError' });
  });
});
