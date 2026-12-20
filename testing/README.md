# testing/ - the CSC411 test workspace

Jest (ES modules) + Supertest + mongodb-memory-server. One command runs the catalogue:

```bash
npm install && npm test
```

- `component/`, `integration/`, `system/`, `acceptance/` - the 30 catalogue cases (TC-C, TC-I,
  TC-S, TC-A), tagged with the requirement each one covers.
- `bdd/` - the three Given-When-Then scenarios for the ten-seat limit (jest-cucumber).
- `performance/` - the Locust profile and the six raw runs behind docs/PERFORMANCE.md.
- `results/` - the execution table generated from the Jest JSON report by
  `tools-make-results.mjs`.
- `support/` - the real Express app (same route table as backend/server.js), a fresh in-memory
  MongoDB per suite, and deterministic fixtures.

## Reading the coverage numbers next to this file

`coverage-summary-after.json` reports **41.59 % lines and 13.81 % functions for the whole of
`backend/src`**: the five features in scope plus identity are covered, while the 21 mounted route
groups outside the approved scope (admin back office, analytics, trains, AI assistant, reviews,
stadiums) are imported by the app but never called by the suite, so they count as uncovered. The
same file shows 100 % for `models/PromoCode.js` and the per-file table is in
`docs/COVERAGE.md`; the client seat-validation module is reported separately there at 80 %
statements after its two cases, 0 % before.
