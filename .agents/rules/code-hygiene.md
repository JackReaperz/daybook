# Lead Machine v3 - Code Hygiene & Security Rules

These rules are mandatory for every commit in this repository.

## 1. File Size & Modularity
- Every TypeScript source file under `src/` MUST stay focused and under **600 lines**.
- Split large features into cohesive modules (`src/data/`, `src/services/`, `src/ui/`, `src/utils/`).

## 2. Zero Fake Features
- Never ship mock loading timers (`setTimeout` fake spinners), hardcoded demo lead generators, or placeholder buttons.
- Every interactive control must execute real, verifiable logic.

## 3. XSS & HTML Escaping
- Escape all user-entered and API-fetched strings (Overpass, Nominatim, CSV, Smart Paste, JSON import) before injecting into HTML using `esc()` and `escAttr()` from `src/html-utils.ts`.
- Validate external URLs via `safeUrl()` before rendering `href` attributes.

## 4. Typography Hygiene
- **Zero em dashes** anywhere in source code, UI copy, call/WhatsApp scripts, comments, or documentation.
- Use a standard hyphen (`-`) or middle dot (`·`) instead.

## 5. PDPA & Personal Data Guard
- Never commit valid Malaysian NRIC numbers (`YYMMDD-PB-####`), real personal Malaysian mobile numbers (`01X-XXXX XXXX` / `+601X...`), or real non-`@example.com` email addresses in source code, tests, or documentation.
- Advisor details (`advisorName`, `advisorPhone`, `agencyName`) live strictly in local IndexedDB settings and are never hardcoded in the repository.

## 6. Versioning & Game-Style Patch Notes (JPOS Studio Standard)
- Keep `package.json` `version`, `src/version.ts` (`APP_VERSION`), `src/data/patch-notes.ts`, and `CHANGELOG.md` in exact sync on every release (enforced by `src/__tests__/integration.test.ts`).
- Write patch notes in plain, human-friendly game patch-log style (`New & Improved`, `Fixed`, `Quality of Life`, `Under the Hood`) with zero em dashes and strictly fake placeholders.

## 7. Verification Gate (Required Before Every Commit)
1. `npm run typecheck`
2. `npm test`
3. `npm run build`
4. `npm run check:hygiene`
