/**
 * AI feature 2: explain an assessment. The server recomputes the figures itself and sends Gemini only
 * those computed facts; a rule-based brief in the same language is returned if the model is unavailable.
 */
import { assess } from '../shared/assessment.js';
import { briefFacts, fallbackBrief } from '../shared/brief.js';
import { BriefSchema, type Brief, type BriefRequest, type BriefResponse, type TraceStep } from '../shared/schemas.js';
import { generateJson } from './gemini.js';
import { BRIEF_SCHEMA, briefInstruction } from './prompts.js';
import type { ServiceContext } from './serviceContext.js';

/** Validates the model's brief and keeps only priorities that name a computed action. */
export function validateBrief(raw: unknown, knownActionIds: ReadonlySet<string>): Brief | null {
  const parsed = BriefSchema.safeParse(raw);
  if (!parsed.success) return null;
  return { ...parsed.data, priorities: parsed.data.priorities.filter((p) => knownActionIds.has(p.actionId)) };
}

export async function explainAssessment(request: BriefRequest, ctx: ServiceContext): Promise<BriefResponse> {
  const now = ctx.now ?? (() => performance.now());
  const started = now();
  const assessment = assess(request.input);
  const trace: TraceStep[] = [
    {
      step: 'Recompute on the server',
      detail: `${assessment.footprint.totalIntensity} t CO2 per tonne; ${assessment.actions.length} action(s) ranked`,
      ok: true,
      durationMs: Math.round(now() - started),
    },
  ];
  const fallback = (detail: string): BriefResponse => ({
    brief: fallbackBrief(assessment, request.language),
    source: 'fallback',
    model: null,
    latencyMs: Math.round(now() - started),
    usage: { modelCalls: 0, totalTokens: 0 },
    trace: [...trace, { step: 'Rule-based explanation', detail, ok: true, durationMs: 0 }],
  });

  if (!ctx.gemini.client) return fallback('AI not configured; explanation written from the computed figures');

  const knownIds = new Set<string>(assessment.actions.map((a) => a.id));
  const t0 = now();
  const result = await generateJson({
    config: { ...ctx.gemini, client: ctx.gemini.client },
    systemInstruction: briefInstruction(request.language),
    prompt: `<facts>\n${JSON.stringify(briefFacts(request.input, assessment))}\n</facts>`,
    responseSchema: BRIEF_SCHEMA,
    accept: (value) => validateBrief(value, knownIds),
    signal: ctx.signal,
    onError: ctx.onModelError,
  });
  const brief = result.value;
  trace.push({
    step: 'Gemini explains the figures',
    detail: result.model ? `${result.model}, ${result.usage.totalTokens} tokens` : 'Model unavailable',
    ok: brief !== null,
    durationMs: Math.round(now() - t0),
  });
  if (!brief)
    return { ...fallback('AI output failed validation; used the rule-based explanation'), usage: result.usage };

  trace.push({
    step: 'Validate the answer',
    detail: 'Schema checked; unknown action ids removed',
    ok: true,
    durationMs: 0,
  });
  return {
    brief,
    source: 'gemini',
    model: result.model,
    latencyMs: Math.round(now() - started),
    usage: result.usage,
    trace,
  };
}
