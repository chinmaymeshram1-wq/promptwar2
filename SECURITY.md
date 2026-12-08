# Security policy

## Reporting a vulnerability

Please open a private security advisory on this repository (Security → Advisories → Report a vulnerability).
Do not open public issues for security problems.

## Controls in place

| Area             | Control                                                                                                                                                        |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Secrets          | `GEMINI_API_KEY` is read only on the server (`server/gemini.ts`); it is never exposed to the client bundle. `.env*` files are git-ignored.                     |
| Input validation | Zod schemas with numeric bounds for every API body, AI output and browser-storage read (`shared/schemas.ts`, `src/vault.ts`).                                  |
| Request policy   | POST only, `application/json` only, 8 KB body cap (checked before reading when `Content-Length` is declared), same-origin enforcement (`server/handler.ts`).   |
| Abuse            | Per-IP fixed-window rate limit and a bounded TTL/LRU cache (`server/rateLimit.ts`, `server/cache.ts`).                                                         |
| Prompt injection | Untrusted text is delimited and declared untrusted; responses use JSON mode plus schema validation; the explanation model receives only server-computed facts. |
| Model output     | Never used as a number. Extracted fields are validated one by one and shown to the user for review. Unknown action ids are dropped.                            |
| Errors           | Generic client messages with a request id. Details are logged server-side only and truncated.                                                                  |
| Headers          | CSP without `unsafe-inline`, HSTS, `nosniff`, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy and COOP (`vercel.json`).                           |
| Exports          | CSV cells are quoted, and formula prefixes (`= + - @`) are neutralised.                                                                                        |
| Privacy          | Saved documents live in the user's browser only. No accounts and no server-side storage of user data.                                                          |
| Dependencies     | Four runtime dependencies; `npm audit` runs in CI.                                                                                                             |
