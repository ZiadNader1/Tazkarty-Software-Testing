# Coverage evidence (activity C, white-box)

Tool: `c8` reading V8 coverage from the Jest run (`NODE_V8_COVERAGE`), because Jest
cannot instrument native ES modules without a transform. Raw data and reports are in
`testing/coverage/` (after) and `testing/coverage-before/` (before).

## How to reproduce

```bash
cd testing
# after: the whole catalogue
NODE_V8_COVERAGE=coverage/tmp NODE_OPTIONS=--experimental-vm-modules npx jest --runInBand
cd ..
npx --prefix testing c8 report --temp-directory=testing/coverage/tmp \
  --include='backend/src/**' --exclude='backend/src/routes/**' \
  --reporter=text --reporter=json-summary --report-dir=testing/coverage
```

The `c8 report` step must run from the repository root: the SUT sources live outside
the `testing/` directory and c8 matches `--include` patterns against the current
directory, so patterns starting with `../` silently match nothing.

## Overall, whole backend/src after the catalogue

| Metric | Value |
|---|---|
| Statements | 42.68 % |
| Branches | 68.1 % |
| Functions | 15.68 % |
| Lines | 42.68 % |

Per file, the modules the five features exercise:

| File | Stmts | Branch | Funcs |
|---|---|---|---|
| models/PromoCode.js | 100 % | 100 % | 100 % |
| controllers/paymentController.js | 53.61 % | 23.52 % | 25 % |
| utils/seatLimit.js | 100 % | 100 % | 100 % |
| controllers/bookingController.js | 55.24 % | 59.64 % | 75 % |
| middleware/authMiddleware.js | 65.3 % | 40 % | 50 % |
| utils/validators.js | 67.4 % | 100 % | 22.22 % |

The low overall function figure is expected: the app mounts 21 route groups and the
catalogue covers five features plus identity. Files outside the tested features
(admin, analytics, trains, AI, reviews, stadiums) are imported by the app but never
called, so they count as uncovered. That is a scope statement, not a gap in the
catalogue.

## Before / after for the two business-logic functions

Target: `PromoCode.isValid()` and `PromoCode.canBeUsedBy()` (FR-4.3, FR-4.4), the
functions behind the promo-code decision table.

| State | Suite that ran | Statements | Functions | Uncovered lines |
|---|---|---|---|---|
| Before | system cases only (no component case touches the model methods) | 87.67 % | **0 %** | 55-61 (`isValid`), 65-66 (`canBeUsedBy`) |
| After | full catalogue, TC-C-01..TC-C-07 added | 100 % | **100 %** | none |

Initial gap: every statement of the model file that runs at import time was covered,
but both functions were never executed, so statement coverage alone hid the gap - the
function counter and the line list 55-61 / 65-66 are what exposed it. After adding the
seven decision-table cases the file is fully covered on statements, branches and
functions.

Raw evidence: `testing/coverage-summary-before.json` and
`testing/coverage-summary-after.json`.

## Update after the coverage review (17 cases added)

The review added TC-I-10 .. TC-I-26 in `testing/integration/coverage-gaps.test.mjs`: the password
boundary through registration (5, 6, 7), the refund window just inside, exactly at and just
outside 24 hours, the ticket state transitions pending->booked, pending->cancelled and two
invalid ones, and the promo rules R2, R3 (both sides of the window), R4, R5 and R7.

| Metric | Before the review | After the review |
|---|---|---|
| Statements (backend/src) | 41.59 % | 42.68 % |
| Branches | 66.46 % | 68.1 % |
| Functions | 13.81 % | 15.68 % |
| bookingController.js statements | 49.43 % | 55.24 % |
| bookingController.js functions | 62.5 % | 75 % |
| PromoCode.js | 100 % | 100 % |
| utils/seatLimit.js | - | 100 % |
| seat-validation.mjs (client) | 80 % | 80 % |

The client seat-validation module does not move: the new cases are integration cases against the
API, and TC-C-08/09 remain the only two that reach the client logic. Its 75 % function figure is
still `validateAll`, which no case calls.
