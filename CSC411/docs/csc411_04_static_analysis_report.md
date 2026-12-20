# CSC411 Static Analysis Report - Tazkarty

**Document ID:** CSC411-SA-01
**Version:** 1.1 (adds SA-09 and a comparison with the repository's own lint run, section 6)
**Date:** 20 December 2026
**Analyst:** automation and performance engineer
**Code analysed:** commit `1d258a0`, `backend/` and `Frontend/tazkarty-frontend/src/`
**Raw evidence attached:** `csc411_04a_eslint_backend.txt`, `csc411_04b_eslint_frontend.txt`, `csc411_04c_npm_audit.txt`

---

## 1. What was run, and how

| Run | Command | Result |
|-----|---------|--------|
| API static analysis | `eslint --config eslint.config.mjs "src/**/*.js" server.js` in `backend/` | 38 problems: 19 errors, 19 warnings, in 12 files |
| Client static analysis | `eslint --config eslint.config.mjs "src/**/*.ts"` in `Frontend/tazkarty-frontend` | 351 problems: 351 errors, in 49 files |
| API dependency audit | `npm audit` in `backend/` | 22 advisories: 3 critical, 13 high, 6 moderate |
| Client dependency audit | `npm audit` in `Frontend/tazkarty-frontend` | 55 advisories: 6 critical, 31 high, 17 moderate, 1 low |

ESLint 9 with `@eslint/js` recommended, `typescript-eslint` 8 recommended and `eslint-plugin-security` recommended. The configuration is reproduced in the appendix. The project ships no lint configuration of its own, so this configuration was written for the review; that absence is itself a finding (SA-08).

The API was analysed as ES modules on Node with the Node global set. The client was analysed as TypeScript with the browser global set, without type-aware rules, because type-aware analysis needs the full Angular program and would have exceeded the review window. That limitation is stated again in section 5.

## 2. Genuine findings

### SA-01 Duplicate key in the seat schema - High

**Location:** `backend/src/models/Seat.js:8`
**Rule:** `no-dupe-keys`
**Evidence:** inside `show_id` the object literal declares `ref: "Show"` twice, on consecutive lines.
**Why it matters:** JavaScript keeps the last value, so the schema is currently correct by accident. The pattern is a copy-paste artefact, and the same edit made with two different targets would silently change the reference with no error at load time. It also means a reviewer cannot trust the file at a glance.
**Resolution:** delete the duplicate line. Add a lint gate to CI so the rule cannot regress.

### SA-02 Unescaped user input reaches the regular-expression constructor - High

**Locations:** `backend/src/controllers/eventController.js:149, 163, 176, 199`; `backend/src/controllers/showController.js:77`
**Rule:** `security/detect-non-literal-regexp`
**Evidence:** `new RegExp(search.trim(), "i")`, `new RegExp(team.trim(), "i")`, `new RegExp(stadium.trim(), "i")` and the category lookup all build a pattern from a query parameter.
**Why it matters:** two distinct effects. A pattern that does not compile (for example a single `(`) throws a `SyntaxError`, which the controller's catch block turns into a 500 with the error message, so malformed input is reported as a server fault. A crafted pattern with nested quantifiers can make the matching engine backtrack catastrophically and hold the single Node event loop, which stops every other request.
**Resolution:** escape the input (`str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")`) before building the pattern, or use the MongoDB text index that `models/Event.js` already declares. Validate the length of the search term. Confirm with test cases TC-I-08 and TC-S-06.

### SA-03 A file path is built from a route parameter - Medium

**Location:** `backend/src/controllers/trainController.js:21`
**Rule:** `security/detect-non-literal-fs-filename`
**Evidence:** `const fileName = \`cairo_to_${destination.toLowerCase()}.json\`;` then `path.join(__dirname, "../../uploads", fileName)` and `fs.readFile`.
**Why it matters:** `destination` comes straight from the URL. Segments such as `..%2F..%2Fserver` would resolve outside `uploads/`. The `.json` suffix limits what can be read, but it is still a traversal path into the deployed filesystem.
**Resolution:** validate `destination` against an allowlist of known city names (the repository ships six JSON files) and reject anything else with 400. Test at integration level.
**Note:** this endpoint belongs to the train feature, which is out of scope for the current cycle; the finding is recorded because it is in the same deployed process as the features under test.

### SA-04 Known vulnerable dependencies - High

**API:** 22 advisories, 3 critical (`mongoose`, `mongodb` and their transitive tree), 13 high (`multer`, `body-parser`, `express-rate-limit`, `jws`, `path-to-regexp`, `socket.io-parser`, `ws`, `engine.io`, `nodemailer`, `brace-expansion`, `minimatch`, `ip-address`, `proxy-addr`).
**Client:** 55 advisories, 6 critical and 31 high, concentrated in Angular packages and the build toolchain (`vite`, `rollup`, `tar`, `undici`, `lodash-es`, `postcss`), with runtime packages among them (`@angular/core`, `@angular/common`, `@angular/router`).
**Why it matters:** several of the API advisories sit on the request path (`body-parser`, `express-rate-limit`, `path-to-regexp`, `multer`), so they are reachable, not theoretical. The client's critical entries are mostly build-time, which lowers the production risk but does not remove it from the release decision.
**Resolution:** run `npm audit fix` on a branch, re-run the functional suite, and record the residual list with the release recommendation. Do not upgrade `mongoose` to a major version inside this cycle without re-testing the booking paths; the change is behavioural, not cosmetic.

### SA-05 Suppressed type errors in the client - Medium

**Locations:** `features/booking/components/payment-checkout/payment-checkout.ts:239`; `features/booking/components/seat-selection/seat-selection.ts:320, 327, 456`; `shared/components/seat-map/seat-map.ts:144, 148`; `shared/components/seat-renderer/canvas-renderer.ts:230`
**Rule:** `@typescript-eslint/ban-ts-comment`
**Why it matters:** all seven sites sit in the booking path, which is the path under test. `@ts-ignore` hides a compiler error without saying what it was, so a change to the seat model or the payment payload can break at run time with no build failure. `@ts-expect-error` would at least fail once the error disappears.
**Resolution:** replace with `@ts-expect-error` where the error is real and expected, and fix the typing where it is not. Not a functional defect today; a maintainability defect on the highest-risk path.

### SA-06 Dead code and duplicate logic in the API - Low

**Locations:** 19 unused variables or imports across 12 files, listed in the raw output. The ones worth naming: `adminController.js:6` declares `generateToken` and never uses it, signing the token inline at line 45 instead (two implementations of the same thing, so a future change to the token shape can miss one); `aiConversationController.js:9-10` imports `Venue` and `Stadium` without using them; `trainController.js:9` imports `mongoose` without using it; `errorHandler.js:27` and `adminMiddleware.js:20` have unused parameters that Express requires by signature.
**Why it matters:** low, but dead code in an authentication controller is the kind of thing a reviewer should not have to reason about.
**Resolution:** delete the unused imports and the dead helper. The Express-signature parameters are the only ones to leave in place, and they can be marked with a leading underscore.

### SA-07 Untyped values across the client - Medium

**Locations:** 303 `no-explicit-any` errors in 49 files. The heaviest are `features/admin/services/admin.ts` (74), `features/admin/components/event-management/event-management.ts` (32), `features/profile/components/my-bookings/my-bookings.ts` (20), `features/booking/components/seat-selection/seat-selection.ts` (15), `features/booking/components/confirmation-entertainment/confirmation-entertainment.component.ts` (14) and `core/services/events.service.ts` (13).
**Why it matters:** the API response shapes are typed in `app/models/*`, and then discarded at the service boundary, so a change in a response field cannot be caught by the compiler. The booking components are the ones that matter for this cycle.
**Resolution:** type the service return values from the existing models, starting with `booking.service.ts`, `events.service.ts` and `payment.service.ts`. This is a refactor, not a fix; it is scheduled after the test cycle so it cannot move the oracle under the tests.

### SA-08 No lint configuration and no test script in the API - Medium

**Location:** `backend/package.json`, `Frontend/tazkarty-frontend/package.json`
**Evidence:** the API has only `dev` and `start` scripts and no lint or test tooling; the client has a `test` script (Vitest) but no lint configuration.
**Why it matters:** the brief requires a static-analysis step in CI (activity G). Without a committed configuration, every run depends on the reviewer's local setup, which is exactly what happened here.
**Resolution:** commit `eslint.config.mjs` for both trees, add `npm run lint` and `npm test` to the API, and wire both into CI.

### SA-09 Credentials committed in two backend scripts - High

**Location:** `backend/generate-seats.js:7` and `backend/fix-shows.js:12`
**Rule:** none; ESLint has no rule for this and the files lint clean

Both files carry a full `mongodb+srv://` connection string with the user and password written inline, pointing at a live Atlas cluster. Anyone with read access to the repository, including a past member or anyone who has forked it, can open that cluster. The string is not read from the environment, so it is not a leak of a variable; it is the credential itself.

**Why the tool could not see it:** the value is a string literal assigned to a constant. `no-hardcoded-credentials` style rules do not exist in the recommended set, and a secret scanner is a separate tool. The finding came from reading the two scripts while checking why they account for four of the twenty warnings in the repository's own lint run, and it was verified directly in the clone at `1d258a0`.

**Recommendation:** rotate or delete that Atlas database user, and keep the URI in the environment like the rest of the backend. The rotation is the part that cannot wait: deleting the file does not un-leak a string that has been in the history.

**Current state (20 December 2026):** commit `a2cfb35` removed the string from both scripts, which now read `MONGO_URI` from the environment, so the tested tree is clean. The history is not: the repository is public, so the string can still be read from the earlier commits. Rotating or deleting the old Atlas database user is therefore still open and is now the only thing standing between that exposure and a dead credential.

## 3. Warnings reviewed and classified as not actionable

| Rule | Count | Where | Why it is not a finding |
|------|-------|-------|--------------------------|
| `security/detect-object-injection` | 12 | `eventController.js:290-295`, `venueController.js:108-109`, `stadiumController.js:146-147`, `validators.js:81` | Every write goes through a fixed allowlist (`allowedUpdates`) or a schema key list, and the key is never taken from user input as a free string. Reviewed line by line; no injection path. |
| `no-unused-vars` on catch parameters | 10 | `EventCategoryController.js` (5), `bookingController.js:227`, `userController.js:219`, `authMiddleware.js:33`, `adminMiddleware.js:20`, `trainController.js:24` | `catch (err)` is a conventional shape; the handler returns a fixed message. Removing the binding changes nothing observable. |
| `no-unused-vars` on `next` | 1 | `errorHandler.js:27` | Express identifies an error handler by its four-parameter signature. Removing `next` breaks the middleware. |
| `no-explicit-any` in `*.spec.ts` | 12 | client test files | Test doubles for partially built objects. |
| `no-unused-vars` for unused imports in spec files | 6 | client test files | Test scaffolding; harmless. |

These 41 items are recorded so that the count of 389 problems is not mistaken for 389 defects. After review, eight findings are genuine (SA-01 to SA-08).

## 4. What the tools could not see

- **Type-aware analysis** was not run on the client (no program service configured), so rules that need the type graph, such as floating promises and unsafe member access, were not applied. A follow-up run with `parserOptions.project` is recommended.
- **No cross-file data-flow analysis.** SA-02 was found because the pattern is a direct call, but a value that is escaped in one place and concatenated in another would not be caught.
- **No runtime analysis.** The audit reports advisory ranges, not reachability; SA-04 ranks by severity, not by whether the vulnerable function is actually called.
- **Business-logic defects are invisible to linters.** The duplicate confirmation endpoint, the payment status outside the schema enum and the missing server-side seat limit were found by reading the code, and they are recorded in the requirements review, not here.

## 5. Summary

| Class | Count | Highest severity |
|-------|-------|------------------|
| Genuine findings | 9 | High (SA-01, SA-02, SA-04, SA-09) |
| Warnings classified as not actionable | 41 | - |
| Dependency advisories, API | 22 | Critical (3) |
| Dependency advisories, client | 55 | Critical (6) |

The findings that need action before any release recommendation are SA-02 (a malformed search string returns 500 and a crafted one can stall the API), SA-04 (reachable advisories on the request path) and SA-09 (a database credential committed to the repository, which needs rotating whether or not the file is deleted). SA-01 is a one-line fix and should be taken with them.

One sentence ties this report to the pipeline document: the CI pipeline lints the API with the repository's own configuration, while the review in sections 2 to 4 used a stricter configuration over both codebases. Section 6 explains why the two numbers differ and why the stricter run is the primary one here.

## 6. Two runs, two configurations

The same commit was linted twice, with two configurations, on two occasions: once for this review and once by the repository's own gate as the pipeline runs it. Both results are real, and they are not interchangeable.

| | This report | The repository's own run |
|---|---|---|
| Configuration | ESLint 9 flat config written for the review: `@eslint/js` recommended, `typescript-eslint` recommended, `eslint-plugin-security` recommended | `eslint.config.mjs` at the repository root, as the project ships it |
| Scope | `backend/` and `Frontend/tazkarty-frontend/src/` | `backend/` only; `typescript-eslint` could not be installed in that environment, so the client could not be parsed |
| API result | 38 problems: 19 errors, 19 warnings, in 12 files | 21 problems: 1 error, 20 warnings |
| Client result | 351 errors in 49 files | not run |
| Raw output | `csc411_04a`, `csc411_04b`, `csc411_04c` | `docs/static/lint-backend.txt` |

**Why the numbers differ.** The repository's configuration turns the style rules off and applies the recommended sets only, so the same code yields about a fifth of the problems; and it lints the API alone, so the client's 351 errors never appear. Neither run is wrong. The repository's run answers "does this project's own gate pass", and the answer is "it reports one error and twenty warnings, and nobody acts on either". This review answers "what is wrong with this code", and to answer that the configuration has to be stricter and has to reach the client.

**Why this report stays the primary one.** It covers both codebases, it is the run with raw output for each, and its findings are the ones the defect register carries. The second run is quoted here because it is evidence about the project rather than only about the code: a quality gate that reports one error and lets it stand is a gate in name.

**The numbering does not line up, and that is worth saying once.** Both runs number their findings `SA-nn`, and from the third finding onwards the numbers mean different things.

| The other run's ID | Its finding | Where it sits in this report |
|----------|---------------|------------------------------|
| SA-01 | Duplicate key in the seat schema | SA-01, defect D-01 |
| SA-02 | Unescaped input in `new RegExp` | SA-02, defects D-02 and D-14 |
| SA-03 | `validators.js` is never called | Not a finding here: it is defect D-08, with TC-C-12 pinning the intended policy |
| SA-04 | Debug scripts carry a hardcoded Atlas URI | SA-09, defect D-16 |

Every `SA-nn` reference elsewhere in this submission means this report's numbering.

## Appendix: the configuration used

```js
// eslint.config.mjs
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import security from "eslint-plugin-security";
import globals from "globals";

export default [
  { ignores: ["**/node_modules/**", "**/dist/**", "**/*.min.js"] },
  {
    files: ["**/*.js", "**/*.mjs"],
    ...js.configs.recommended,
    plugins: { security },
    rules: { ...js.configs.recommended.rules, ...security.configs.recommended.rules },
    languageOptions: { ecmaVersion: 2023, sourceType: "module", globals: { ...globals.node } },
  },
  ...tseslint.configs.recommended,
  { files: ["**/*.ts"], languageOptions: { globals: { ...globals.browser } } },
];
```

