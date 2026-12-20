# CSC411 Test Plan - Tazkarty

**Document ID:** CSC411-TP-01
**Version:** 1.0 (draft for approval)
**Date:** 20 December 2026
**System under test:** Tazkarty - Smart AI Ticket Reservation System (repository `ZiadNader1/Tazkarty-Smart-Ai-Ticket-reservation-system-`, commit `1d258a0`)
**Prepared by:** the test lead. The work was carried out by one person holding the brief's three roles; the role names below are kept because the artifact list is written in those terms
**Approved by:** course instructor (pending)

---

## 1. Purpose of this plan

This plan says how the testing will verify and validate Tazkarty against the 48 numbered requirements in the approved SUT package (FR-1.1 to FR-7.4), what is tested and what is not, where and with which tools, who does what, when, and what must be true before testing starts and before a release recommendation can be written.

It covers activities A to H of the brief: planning and risk analysis (A), static testing (B), test design (C), test levels and types including a performance experiment (D), test-first development (E), defect management (F), automation and CI (G), and test completion (H).

## 2. System under test

Tazkarty is an Angular single-page client and an Express/MongoDB REST API for event ticketing. A visitor discovers events, selects seats on an interactive map, holds them for a fixed time, pays, receives a QR ticket, and can cancel under a 24-hour refund rule.

- **Client:** `Frontend/tazkarty-frontend`, Angular single-page application, route guards for the user and admin areas, 57 existing Vitest spec files.
- **API:** `backend/`, Express 4 on Node 20, 21 route groups under `/api/*`, Mongoose 7 with 21 models, Socket.IO for notifications, a per-minute cron that releases expired seat holds.
- **Identity:** JWT valid 7 days, bcrypt hashes, hashed verification and reset tokens, rate limits on login and forgot-password.
- **Money:** Stripe SDK, but payment intents are stubbed in this build. Refunds and webhook signature verification do call the real SDK.

The deployed API on Render did not answer on 20 December 2026 (two probes timed out after 20 s each), so the SUT is a **local instance built from the same commit**. The deployed client on Netlify is reachable but is not used for testing.

## 3. Objectives

| ID | Objective | Measure of success |
|----|-----------|--------------------|
| O1 | Verify the five in-scope features against the written requirements | Every in-scope requirement has at least one executed test with a recorded result |
| O2 | Find defects that a user would notice in the booking journey | At least one test cycle executed at all four levels; all defects logged with evidence |
| O3 | Measure code coverage of two business-logic functions before and after adding tests | Statement and branch coverage reported twice per function, with remaining gaps explained |
| O4 | Judge performance at three load levels against criteria fixed before the run | p95, throughput and error rate reported for 1, 10 and 30 users, with a pass/fail statement |
| O5 | Leave the project with a repeatable automated suite and CI | One command runs the functional suite; CI green run and controlled red run captured as evidence |

## 4. Scope

### 4.1 In scope

| Feature | Requirements | Modules |
|---------|--------------|---------|
| F1 Event and show discovery | FR-2.1 to FR-2.8 | M1 Catalog |
| F2 Seat map availability and the timed hold | FR-3.1 to FR-3.5, FR-4.1 | M2 Booking and inventory |
| F3 Booking creation, price and promo-code discount | FR-4.1 to FR-4.8 | M2, M1 |
| F4 Payment confirmation and QR ticket issuance | FR-5.1 to FR-5.6 | M3, M2 |
| F5 Cancellation and refund eligibility | FR-6.1 to FR-6.5 | M2, M3 |
| Support: identity and access control | FR-1.1 to FR-1.11, FR-7.1 to FR-7.4 | Identity layer |

Modules: M1 Catalog, M2 Booking and inventory, M3 Payments and notifications. Identity is tested as a supporting module because every feature depends on it.

### 4.2 Out of scope

| Excluded | Reason |
|----------|--------|
| AI assistant and recommendations | Non-deterministic external language model; no stable pass/fail oracle |
| Train reservation (FR not allocated) | A second booking flow with its own models; would double the test basis without a new technique |
| Real card charging | Payment intents are stubbed in this build; no card is charged. Only the payment state machine is tested |
| SMTP delivery | No mail account; the mail call is stubbed and only the resulting token state is asserted |
| Admin back office, analytics, reviews, file uploads | Supporting CRUD and reporting; no rule that the chosen techniques exercise |
| FR-3.6 (parallel 2-minute seat-lock API) | No client uses it; its lock duration contradicts FR-3.3 (5 minutes). Logged as an ambiguity, not tested |
| Deployed environments | The Render API does not respond; the local instance is the SUT |

### 4.3 Not covered, with justification

FR-2.7 and FR-2.8 (admin event creation and automatic sports show) are in the requirement set but carry no test in this cycle. They are administrative behaviours outside the five features, and the time saved is spent on the concurrency and refund rules that carry the highest risk. This is recorded in the traceability matrix so the gap is visible rather than implied.

## 5. Test basis

1. The approved requirement set FR-1.1 to FR-7.4 (approval package, section 3).
2. The source code at commit `1d258a0`, read as the oracle where the requirements and the code disagree (section 5 of the approval package lists those disagreements).
3. The API contracts: routes, request bodies, status codes and messages as implemented.
4. The business rules in the approved scope: bounded inputs, the promo-code decision table, the ticket and payment state models, and the 24-hour refund rule.

## 6. Test approach

| Level | What is checked | Technique | Tool |
|-------|-----------------|-----------|------|
| Component (12 cases) | One function or one module in isolation: promo validity and eligibility, seat-map validation, lock countdown, input validators | Equivalence partitioning, boundary value analysis, branch coverage | Jest with c8 (API), Vitest (client) |
| Integration (9 cases) | Two or three modules together over HTTP and the database: booking creation, promo application, payment confirmation, cancellation, access control | Decision table, state transition, data-flow assertions on stored documents | Jest with Supertest against a local MongoDB |
| System (6 cases) | The whole application from the browser through the API to the database and back | End-to-end journeys, state checks after each step, two-user concurrency | Playwright against the local client and API |
| Acceptance (3 cases) | The user and business needs agreed in the brief | Given-When-Then scenarios | Playwright and jest-cucumber |
| Performance | Booking and availability endpoints under load | Three load levels, repeated runs, fixed criteria | Locust against the local API |

Black-box design is done before the implementation is inspected, and the design tables are written down first (test design document). White-box work follows, on two business-logic functions chosen for having real branching: `promoCodeSchema.methods.isValid` (four conditions) and the client's `validateNoOverlaps` (loop with an early exit).

## 7. Environment

| Component | Version | How it runs | Notes |
|-----------|---------|-------------|-------|
| Node.js | 20.x | Local process | API and test runner |
| MongoDB | 6 | Container (`docker-compose.yml`) or local | Single node, no replica set, so multi-document transactions are unavailable |
| API | commit `1d258a0` | `npm start` in `backend/` | Needs `.env` with `MONGO_URI`, `JWT_SECRET`; Stripe keys only for the webhook path |
| Client | commit `1d258a0` | `npm start` in `Frontend/tazkarty-frontend` | Talks to the local API through `environment.ts` |
| Browser | Chromium (Playwright) | Headless | Two contexts for the concurrency tests |
| Load generator | Locust | Local process | Runs on the same machine; results interpreted with that limitation stated |

The repository has no `.env.example`, so one is added and every variable is recorded in the environment section of the final report.

### 7.1 Test data management

- **Baseline fixture:** drop the database, run `seed-data.js` (clears venues, events and categories, inserts a known set), then `create-admin.js` for an admin account, then create the test users through the API so passwords are hashed by the product.
- **Seat fixture:** fix the hall geometry (`total_rows`, `total_columns` or `seat_map_config`) before the first availability call, because the API creates seat records lazily on that call.
- **Time control:** for rules that depend on time (5-minute hold, 24-hour refund window, 24-hour verification token, 10-minute reset token) the tests set the stored timestamps (`locked_until`, `show.start_time`, `emailVerificationExpire`, `resetPasswordExpire`) instead of waiting.
- **Payment:** the intent stub always succeeds, so confirmation is testable without a card. A test-only flag is not added to production code.
- **Isolation:** each integration case resets the collections it touches; each system case starts from the baseline fixture.

## 8. Tools

| Purpose | Tool | Version |
|---------|------|---------|
| API unit and integration tests | Jest, Supertest, c8 | latest stable at run time |
| Client unit tests | Vitest, jsdom (already in the project) | Vitest 4 |
| System and acceptance tests | Playwright, jest-cucumber | latest stable |
| Performance | Locust | latest stable |
| Static analysis | ESLint 9 with typescript-eslint 8 and eslint-plugin-security; `npm audit` | as installed |
| CI | GitHub Actions | hosted runner |
| Defect and evidence storage | Repository issue tracker, screenshots and logs committed under `docs/evidence/` | - |

## 9. Responsibilities

| Role | Member | Responsibilities |
|------|--------|------------------|
| Test lead | the author | Plan, risk register, schedule, entry and exit decisions, go/no-go recommendation, liaison with the instructor |
| Test analyst | the author | Requirements review, test design, test case catalogue, traceability, defect triage |
| Automation and performance engineer | the author | Test harness, CI pipeline, Playwright and Locust runs, coverage measurement, evidence capture |
| All roles | the author | Every row above was carried out by the same person; no work is attributed to anyone else |

The plan was written for the brief's team of two to three members, with work divided by role. The work was carried out by one person holding all three roles, so the roles below describe what was done rather than who did it.

## 10. Schedule

Day 0 is the approval of the SUT package (20 December 2026). Working days are counted from approval; the submission date is set by the instructor.

| Day | Activity | Deliverable |
|-----|----------|-------------|
| 0 | SUT package approved | Approval package v1.0 |
| 1 | Planning and risk analysis (A); environment brought up; baseline fixture rehearsed | Test plan, risk register, environment note |
| 2 | Requirements review and static analysis (B); findings triaged | Requirements review, static analysis report |
| 3-4 | Black-box design (C): partitions, boundaries, decision table, state model; white-box measurement on the two chosen functions | Test design document with initial coverage figures |
| 5-6 | Component and integration tests written and executed; defects logged | Test case catalogue filled in, defect reports |
| 7 | System tests; concurrency case; acceptance cases agreed with the "customer" (the product owner role) | Execution results, updated traceability |
| 8 | Performance experiment at 1, 10 and 30 users; criteria fixed before the run | Performance report |
| 9 | TDD feature (E): at least three red-green-refactor cycles with Git history; ATDD cases and BDD scenarios | Feature branch, Git log, scenario files |
| 10 | CI pipeline (G): green run and a controlled failing run; regression after fixes | CI evidence, regression results |
| 11 | Test completion (H): traceability, coverage summary, residual risk | Completion report with go/no-go |
| 12 | Buffer and submission | Final package |

## 11. Entry and exit criteria

| Entry criteria | Exit criteria |
|----------------|---------------|
| The SUT package is approved and the requirement IDs are frozen | All planned component, integration, system and acceptance tests executed |
| The local environment starts from a clean checkout and a clean database | Every in-scope requirement traced to at least one result |
| The baseline fixture runs without manual edits | No open defect of severity 1 or 2 without a documented decision |
| The hall used for seat testing has a fixed layout | Coverage measured for the two chosen functions, gaps explained |
| The payment stub is confirmed to work end to end | Performance criteria met, or the gap explained with evidence |
| The database can be reset in under five minutes | Completion report written with a release recommendation and residual risk |

## 12. Defect management

| Severity | Definition | Example from this system |
|----------|------------|--------------------------|
| S1 Critical | Data loss, money wrong, or a user blocked from completing the main journey | A paid booking that does not produce a ticket; a seat sold twice |
| S2 Major | A feature gives a wrong result or an incorrect state, with a workaround | Promo discount applied on the wrong base amount; refund allowed inside 24 hours |
| S3 Minor | Wrong message, wrong status code where the outcome is still correct, or a cosmetic problem | 500 instead of 400 for a malformed search string |
| S4 Trivial | Wording, layout, code hygiene | Unused variable, misleading log message |

Priority is set by the test lead, acting as the product owner role. Every defect report carries: ID, title, requirement and test reference, environment, preconditions, steps, expected result, actual result, severity, status, evidence (screenshot, log, database dump) and the build under test. Fixed defects go through confirmation testing and a regression run of the affected level.

## 13. Metrics and reporting

| Metric | How it is computed | Reported to |
|--------|--------------------|-------------|
| Execution progress | Executed / planned cases per level | Weekly status note |
| Pass rate | Passed / executed | Weekly status note |
| Defect density | Defects per requirement group | Defect triage |
| Defect ageing | Open days per defect, split by severity | Defect triage |
| Coverage | Statement and branch coverage for the two chosen functions, before and after | Design review and completion report |
| Performance | p95 response time, throughput, error rate, request count per load level | Performance report |

## 14. Risks

The risk register (CSC411-RR-01) holds 12 risks with likelihood, impact, priority and the testing response for each. The four that shape this plan are the seat-hold race, the refund path that cannot succeed as written, the stubbed payment gateway, and the time-dependent rules that need clock control.

## 15. Configuration management and deliverables

- The repository under test is pinned at commit `1d258a0`; every result records that commit and the test-data fixture version.
- Test code lives in the same repository, in the `testing/` workspace, on `main`. The test-first feature was built on `feature/server-seat-limit` and merged into `main` after review; the rest of the catalogue was committed straight to `main`.
- Deliverables: test plan, risk register, requirements review, static analysis report, test design, test case catalogue, traceability matrix, completion report, plus raw evidence (lint output, audit output, CI logs, screenshots).

## 16. Approval

| Role | Name | Signature | Date |
|------|------|-----------|------|
| Instructor | | | |
| Test lead | | | |

