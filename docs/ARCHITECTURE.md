# Architecture

CarbonPassport separates **understanding** (AI) from **computation** (deterministic code), and keeps each concern
in a small module with one job.

## Layers

| Layer  | Folder            | Responsibility                                                                                  | Depends on                         |
| ------ | ----------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------- |
| Domain | `shared/`         | Pure, deterministic calculators, rules and schemas. No I/O, no React, no network.               | `zod` only                         |
| Server | `server/`, `api/` | HTTP policy, AI services and Gemini access. Runs as Vercel Functions or in the Vite dev server. | `shared/`, `@google/genai`         |
| Client | `src/`            | React UI, browser storage, PDF rendering. Calls the server only for the two AI features.        | `shared/`, `react`, `jspdf` (lazy) |

`shared/` is imported by both sides, so the browser shows exactly the numbers the server would compute.

## Request flow

```mermaid
sequenceDiagram
    participant U as Browser
    participant H as server/handler.ts
    participant S as server/extract.ts · explain.ts
    participant G as Gemini (model chain)
    participant D as shared/ calculators

    U->>H: POST /api/extract {text | file}
    H->>H: method · origin · content type · size · Zod · rate limit · cache
    H->>S: validated request
    S->>G: untrusted text/document, JSON schema
    alt a model answers with valid JSON
        G-->>S: fields + evidence
        S->>S: validate each field separately
    else every model fails (text only)
        S->>S: rule-based reader (shared/textReader.ts)
    end
    S-->>U: fields, evidence, questions, trace
    U->>D: user reviews; assess() runs in the browser
    U->>H: POST /api/brief {input, language}
    H->>S: validated input
    S->>D: recompute assess() on the server
    S->>G: computed facts only
    G-->>S: brief, validated and action ids checked
    S-->>U: brief (or a rule-based brief) + trace
```

## Module map

| Module                                   | One job                                                                         |
| ---------------------------------------- | ------------------------------------------------------------------------------- |
| `shared/factors.ts`, `shared/motors.ts`  | Cited emission factors, CBAM scope and phase-in, IEC motor efficiencies         |
| `shared/footprint.ts`                    | Emissions per tonne from monthly facility data                                  |
| `shared/cbam.ts`                         | CBAM status, cost and 2026–2034 outlook                                         |
| `shared/reductions.ts`                   | Reduction actions with payback, ranked                                          |
| `shared/deal.ts`                         | Shipment profit, break-even and target-margin price                             |
| `shared/rules.ts`                        | Bilingual regulation library and company matching                               |
| `shared/textReader.ts`                   | Rule-based extraction when the AI is unavailable                                |
| `server/handler.ts`                      | Framework-agnostic HTTP policy shared by all endpoints                          |
| `server/extract.ts`, `server/explain.ts` | The two AI features                                                             |
| `server/gemini.ts`, `server/prompts.ts`  | Model chain with timeouts; prompts and response schemas                         |
| `src/hooks/*`                            | State logic (facility, deal, upload, request lifecycle), kept out of components |
| `src/views/steps/*`                      | The three report steps                                                          |
| `src/components/Primitives.tsx`          | Shared KPI tile and keyboard-scrollable table region                            |
| `src/components/Charts.tsx`              | Dependency-free emissions donut and revenue split bar                           |
| `src/report.ts`, `src/pdf.ts`            | Buyer report content (pure) and its PDF rendering                               |

## Failure handling

| Failure                                          | Behaviour                                                                                         |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| A Gemini model is overloaded or times out (15 s) | The next model in the chain is tried                                                              |
| A model returns JSON in the wrong shape          | Rejected by validation; the next model is tried                                                   |
| Every model fails for text                       | Rule-based reader answers (`source: "fallback"`)                                                  |
| Every model fails for the brief                  | Rule-based brief in the same language                                                             |
| No API key configured                            | Demo, form, report, deal, rules and documents still work; text reading uses the rule-based reader |
| Browser storage unavailable or corrupted         | The vault returns an empty list; invalid entries are skipped                                      |
