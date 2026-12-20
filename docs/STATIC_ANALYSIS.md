# Static analysis (activity B)

Tool: ESLint 9 with the flat config at the repository root (`eslint.config.mjs`), plus the
requirements review in the approval package (section 3) and the manual reading recorded in
section 5 of that package.

Raw output, unedited: `docs/static/lint-backend.txt`.

```bash
# from the repository root
npx eslint backend --format stylish > docs/static/lint-backend.txt
```

Result on the API: **21 problems - 1 error, 20 warnings.**

## Genuine findings

**SA-01 (error) `backend/src/models/Seat.js:8` - duplicate key `ref`.** The schema declares
`ref: "Show"` twice on `show_id`. The second wins silently, so nothing is broken today, but it
is the signature of a copy-paste edit and it is the only error ESLint reports in the API. It
belongs in the defect register as a severity-3 code-quality defect.

**SA-02 (was a warning-level reading, now an executed defect) unescaped user input in
`new RegExp(...)`.** `eventController.getEvents` builds regular expressions from `search`,
`team` and `stadium` without escaping. ESLint's `no-control-regex` and the recommended set do
not catch this; it was found by reading the handler and confirmed by execution as **D-14**
(`GET /api/events?search=(` answers 500). This is the clearest example in the project of a
finding that static analysis does not give you for free.

**SA-03 `backend/src/utils/validators.js` is never called.** `isStrongPassword` (8 characters,
upper and lower case, a digit) and the registration schema in that file are imported by nothing;
`userController` enforces only `password.length < 6`. ESLint cannot see this because the module
is syntactically fine. It is finding G5 in the approval package and D-08 in the design register,
and TC-C-12 pins the intended policy so the gap stays visible.

**SA-04 the four debug and repair scripts at the backend root** (`fix-seats.js`,
`debug_seatmap.js`, `debug_check_seats.js`, `fix-seats.js` variants) are linted as application
code and account for four of the twenty warnings. They are not application code and two of them
(`fix-shows.js`, `generate-seats.js`) carried a hardcoded Atlas connection string with
credentials until commit `a2cfb35`, which removed the string and made both scripts read
`MONGO_URI` from the environment. The tested tree is clean; the history is not, and the
repository is public, so the old Atlas database user needs rotating or deleting.

## Noise (reported, not a defect)

- **17 of the 20 warnings are `no-unused-vars`** - unused `err`/`error` catch bindings, unused
  imports (`mongoose`, `Venue`, `User`, `Stadium`, `eventCategory`), and an unused
  `generateToken`. They are real dead code but they carry no behavioural risk. Two deserve a
  second look: `sendEmail.js` assigns `info` from `transporter.sendMail` and never returns or
  logs it, so a silent mail failure is invisible; and `middleware/authMiddleware.js` imports
  `User` only for its side effect of registering the model, which works but hides the
  dependency.
- The debug scripts' warnings (SA-04) are noise in the sense that they are not part of the SUT,
  but the credential they used to carry is still readable in the git history.
- Style rules (quotes, semicolons, indentation) are deliberately not enabled: the project has no
  shared style config and a style-only report would bury the four findings above.

## What was not run, and why

The Angular client was not linted. The ESLint TypeScript parser (`typescript-eslint`) could not
be installed in this environment - `npm install` at the repository root failed with ERESOLVE and
the flat config will not lint files outside its own directory, so the config has to sit at the
root next to a working `node_modules`. The client therefore has: `tsc` through the Angular build
(`npx ng build --configuration development` compiles cleanly, warnings only) and the existing 57
Vitest spec files. Linting the client is the one open item in activity B, and the fix is a root
`package.json` with `eslint`, `typescript-eslint` and `@typescript-eslint/parser` pinned, then a
second config block for `Frontend/**/*.ts`.
