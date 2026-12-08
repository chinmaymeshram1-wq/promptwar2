/**
 * The two AI features. Gemini reads and explains; it never produces a number the user sees.
 * - extract: free text -> validated facility fields with evidence quotes, for the user to review.
 * - brief: the server recomputes the assessment itself, then asks Gemini to explain those figures.
 */
import { assess } from '../shared/assessment.js';
import { briefFacts, fallbackBrief } from '../shared/brief.js';
import { readFacilityText } from '../shared/textReader.js';
import {
  BriefSchema,
  EvidenceSchema,
  ExtractedFieldsSchema,
  type Brief,
  type BriefRequest,
  type BriefResponse,
  type ExtractRequest,
  type ExtractResponse,
  type ExtractedFields,
  type TraceStep,
} from '../shared/schemas.js';
import { generateJson, type GeminiConfig } from './gemini.js';
import { BRIEF_SCHEMA, EXTRACT_INSTRUCTION, EXTRACT_SCHEMA, briefInstruction, wrapUntrusted } from './prompts.js';

/** A failure whose message is safe to show users. */
export class ServiceError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ServiceError';
  }
}

export interface ServiceContext {
  gemini: GeminiConfig;
  signal?: AbortSignal;
  now?: () => number;
  onModelError?: (error: unknown) => void;
}

const REQUIRED_FIELDS = [
  'productName',
  'sector',
  'outputTonnesPerMonth',
  'electricityKwhPerMonth',
  'destination',
] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Keeps each field that passes validation and drops the rest, so one bad value cannot sink the whole read. */
export function sanitizeFields(raw: unknown): { fields: ExtractedFields; dropped: string[] } {
  const fields: Record<string, unknown> = {};
  const dropped: string[] = [];
  if (!isRecord(raw)) return { fields: {}, dropped };
  const shape = ExtractedFieldsSchema.shape;
  for (const [key, value] of Object.entries(raw)) {
    if (!(key in shape) || value === null || value === undefined) continue;
    const parsed = shape[key as keyof typeof shape].safeParse(value);
    if (parsed.success) fields[key] = parsed.data;
    else dropped.push(key);
  }
  return { fields, dropped };
}

const listOf = <T>(value: unknown, guard: (item: unknown) => T | null, max: number): T[] =>
  (Array.isArray(value) ? value : [])
    .map(guard)
    .filter((item): item is T => item !== null)
    .slice(0, max);

const REQUIRED_MISSING = (fields: ExtractedFields) => REQUIRED_FIELDS.filter((key) => !(key in fields));

function missingStep(fields: ExtractedFields): TraceStep {
  const missing = REQUIRED_MISSING(fields);
  return {
    step: 'Check what is missing',
    detail: missing.length ? `Not found: ${missing.join(', ')}` : 'All essential fields found',
    ok: missing.length === 0,
    durationMs: 0,
  };
}

/** Rule-based answer for text when the model is unavailable, so the user is never left without a result. */
function ruleBasedExtraction(
  text: string,
  reason: string,
  base: Pick<ExtractResponse, 'trace' | 'usage'>,
  latencyMs: number,
): ExtractResponse {
  const { fields, evidence } = readFacilityText(text);
  return {
    fields,
    evidence,
    questions: [],
    source: 'fallback',
    model: null,
    latencyMs,
    usage: base.usage,
    trace: [
      ...base.trace,
      {
        step: 'Rule-based reader',
        detail: `${reason}; ${Object.keys(fields).length} field(s) read by pattern`,
        ok: true,
        durationMs: 0,
      },
      missingStep(fields),
    ],
  };
}

export async function extractFacility(request: ExtractRequest, ctx: ServiceContext): Promise<ExtractResponse> {
  const now = ctx.now ?? (() => performance.now());
  const started = now();
  const trace: TraceStep[] = [
    {
      step: 'Isolate input',
      detail: request.file
        ? `Document (${request.file.mimeType}) and text treated as untrusted data`
        : 'Text wrapped as untrusted data; instructions inside it are ignored',
      ok: true,
      durationMs: 0,
    },
  ];
  const noUsage = { modelCalls: 0, totalTokens: 0 };

  if (!ctx.gemini.client) {
    if (request.file)
      throw new ServiceError(503, 'Reading documents needs the AI service. Describe the bill in words instead.');
    return ruleBasedExtraction(
      request.text,
      'AI not configured',
      { trace, usage: noUsage },
      Math.round(now() - started),
    );
  }

  const t0 = now();
  const result = await generateJson({
    config: { ...ctx.gemini, client: ctx.gemini.client },
    systemInstruction: EXTRACT_INSTRUCTION,
    prompt: wrapUntrusted(request.text || 'Read the attached bill or production document.'),
    file: request.file,
    responseSchema: EXTRACT_SCHEMA,
    accept: (value) => (isRecord(value) ? value : null),
    signal: ctx.signal,
    onError: ctx.onModelError,
  });
  trace.push({
    step: request.file ? 'Gemini reads the document' : 'Gemini reads the text',
    detail: result.model ? `${result.model}, ${result.usage.totalTokens} tokens` : 'All models busy or unavailable',
    ok: result.value !== null,
    durationMs: Math.round(now() - t0),
  });
  if (!result.value) {
    if (request.file || !request.text) {
      throw new ServiceError(
        502,
        'The AI service is busy right now. Try again in a minute, or describe the bill in words.',
      );
    }
    return ruleBasedExtraction(
      request.text,
      'Gemini unavailable',
      { trace, usage: result.usage },
      Math.round(now() - started),
    );
  }

  const { fields, dropped } = sanitizeFields(result.value.fields);
  trace.push({
    step: 'Validate every value',
    detail: `${Object.keys(fields).length} field(s) accepted${dropped.length ? `, rejected: ${dropped.join(', ')}` : ''}`,
    ok: dropped.length === 0,
    durationMs: 0,
  });
  trace.push(missingStep(fields));

  return {
    fields,
    evidence: listOf(
      result.value.evidence,
      (e) => {
        const parsed = EvidenceSchema.safeParse(e);
        return parsed.success ? parsed.data : null;
      },
      20,
    ),
    questions: listOf(result.value.questions, (q) => (typeof q === 'string' && q.length <= 200 ? q : null), 3),
    source: 'gemini',
    model: result.model,
    latencyMs: Math.round(now() - started),
    usage: result.usage,
    trace,
  };
}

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
