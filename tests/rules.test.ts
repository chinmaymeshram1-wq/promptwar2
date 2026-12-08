import { describe, expect, it } from 'vitest';
import { matchRules, ruleApplies, RULES } from '../shared/rules';

const ids = (rules: { id: string }[]) => rules.map((r) => r.id);

describe('rules library', () => {
  it('has complete English and Hindi text and an https source for every rule', () => {
    for (const rule of RULES) {
      for (const text of [rule.title, rule.summary, rule.action]) {
        expect(text.en.trim().length).toBeGreaterThan(10);
        expect(text.hi).toMatch(/[\u0900-\u097F]/); // contains Devanagari
      }
      expect(rule.source.url).toMatch(/^https:\/\//);
    }
    expect(new Set(ids([...RULES])).size).toBe(RULES.length);
  });
});

describe('matchRules', () => {
  it('shows EU CBAM rules to a steel exporter selling to the EU, in force first', () => {
    const rules = matchRules({ sector: 'iron_steel', destinations: ['EU'], listedBuyer: false });
    expect(ids(rules)).toContain('eu-cbam-definitive');
    expect(ids(rules)).not.toContain('uk-cbam-2027');
    expect(rules[0]?.status).toBe('in_force');
    const order = rules.map((r) => ['in_force', 'upcoming', 'watch'].indexOf(r.status));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('hides EU CBAM from sectors outside its scope', () => {
    expect(ids(matchRules({ sector: 'other', destinations: ['EU'], listedBuyer: false }))).not.toContain(
      'eu-cbam-definitive',
    );
  });

  it('adds the UK rule for UK sales and the SEBI rule only for listed buyers', () => {
    expect(ids(matchRules({ sector: 'aluminium', destinations: ['UK'], listedBuyer: false }))).toContain(
      'uk-cbam-2027',
    );
    const sebi = RULES.find((r) => r.id === 'sebi-brsr-value-chain')!;
    expect(ruleApplies(sebi, { sector: 'other', destinations: [], listedBuyer: false })).toBe(false);
    expect(ruleApplies(sebi, { sector: 'other', destinations: [], listedBuyer: true })).toBe(true);
  });
});
