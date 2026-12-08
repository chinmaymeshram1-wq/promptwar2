# Changelog

## 1.3.0 · 8 December 2026

- Code quality: ESLint `strictTypeChecked`; removed deprecated Zod calls, a non-null assertion and unnecessary conditionals; shared `Kpi`, `TableWrap` and cost-label keys replace duplicated code.
- Accessibility: scrollable tables are labelled, keyboard-focusable regions; zero axe violations (WCAG 2.2 AA + best practice) on 28 screens in a real browser, English and Hindi, desktop and mobile; AI trace fully translated.
- Efficiency: React and Zod split into long-cached vendor chunks.
- Testing: full review-form editing, loss and unreachable-price deals, failed AI trace steps and keyboard table focus.

## 1.2.0 · 8 December 2026

- Charts: emission sources donut on the report and a revenue split bar on Deal profit (bilingual, dependency-free SVG/CSS, with value legends).
- Layout: equal-height cards in two-column rows, aligned stepper, aligned filter labels, spacing between result tiles and tables.
- Mobile: wide tables scroll inside their card instead of widening the page.

## 1.1.0 · 8 December 2026

- Guided 3-step flow: add data → review → report.
- Bill upload (PDF/image) read by Gemini, with type, size and file-signature checks.
- Rule-based reader so text input works when the AI is busy.
- English PDF carbon report for EU buyers; saved documents download as PDF.
- Whole interface in Hindi; monochrome ERP design with a fixed sidebar.
- Refactor: AI services split into `extract`, `explain` and shared context; state moved into hooks.

## 1.0.0 · 8 December 2026

- Carbon passport, CBAM outlook, reduction actions, deal calculator, bilingual rules, My documents.
- Hardened API, Gemini model chain, 105 tests.
