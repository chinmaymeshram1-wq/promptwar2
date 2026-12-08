# Contributing

1. `npm ci`, then `cp .env.example .env.local` (the Gemini key is optional).
2. Keep calculations in `shared/` as pure functions with unit tests. The AI must never produce a number.
3. Validate every new input with Zod in `shared/schemas.ts`.
4. Add both English and Hindi text in `src/strings.ts` (and `shared/rules.ts` for rules).
5. Before opening a pull request, run `npm run check && npm run format:check && npm run coverage`.

Commit messages follow Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`).
