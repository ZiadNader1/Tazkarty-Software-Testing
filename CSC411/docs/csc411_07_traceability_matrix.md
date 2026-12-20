# CSC411 Traceability Matrix - Tazkarty

**Document ID:** CSC411-TM-01
**Version:** 1.5 (final: execution pass 1, defect register reconciled, TDD fix merged and closed)
**Date:** 20 December 2026
**Author:** test analyst
**Basis:** 48 requirements FR-1.1 to FR-7.4; 30 test cases TC-C-01 to TC-A-03; defect register D-01 to D-16

Two directions are kept here: every requirement points to the tests that cover it, and every test points back to the requirement it verifies. A requirement with no test says why. The **Result** column is the execution outcome of the cases listed against it, recorded from the run of 20 December 2026 at 05:28 UTC: Pass, Fail or Blocked. Where no case exists it carries the coverage status instead - Not covered, Partial or Blocked - so the column is never empty and never a prediction.

Status vocabulary: **Covered** (at least one case designed), **Blocked** (a defect prevents the documented result), **Not covered** (deliberate, with a reason), **Partial** (covered at one level only where the requirement implies more).

---

## 1. Requirement to test

| Req. | Short statement | Feature | Tests | Result | Defect |
|----|------------------------------------------|--------|------------------------|------------|--------|
| FR-1.1 | Registration creates an unverified user; phone optional | support | TC-I-01, TC-C-11 | Pass (2 cases) |  |
| FR-1.2 | Duplicate email rejected | support | TC-I-01 | Pass (1 case) |  |
| FR-1.3 | Password minimum 6 characters | support | TC-C-12, TC-I-01, TC-A-01 | Pass (3 cases) | D-08 |
| FR-1.4 | Verification mail with 24-hour token; account survives a mail failure | support | not covered (see 4.1) | Not covered |  |
| FR-1.5 | Verification token accepted once, then cleared | support | not covered (see 4.1) | Not covered |  |
| FR-1.6 | Login returns a 7-day token; same message for wrong email and wrong password | support | TC-A-01, TC-S-01 | Pass (2 cases) |  |
| FR-1.7 | Login rate limit 5 per 15 minutes | support | not covered (see 4.1) | Not covered |  |
| FR-1.8 | Forgot password is generic and time-limited | support | not covered (see 4.1) | Not covered |  |
| FR-1.9 | Reset password with a valid token | support | not covered (see 4.1) | Not covered |  |
| FR-1.10 | Profile update limited to name, phone, password | support | not covered (see 4.1) | Not covered |  |
| FR-1.11 | Unverified accounts may log in | support | TC-A-01 | Pass (1 case) | D-09 |
| FR-2.1 | Event list returns active events only, newest first | F1 | TC-S-01 | Pass (1 case) |  |
| FR-2.2 | Filters: category, type, venue, championship, featured, search | F1 | TC-S-01, TC-I-08 | Fail - TC-I-08 (D-14) | D-02, D-14 |
| FR-2.3 | team matches home or away; team and search combine with AND | F1 | TC-S-01 | Pass (1 case) |  |
| FR-2.4 | Unknown stadium name returns an empty list | F1 | not covered (see 4.2) | Not covered |  |
| FR-2.5 | Single event with populated references; 404 when missing | F1 | TC-S-01 | Pass (1 case) |  |
| FR-2.6 | Show list, single show, shows of one event | F1 | TC-S-02 | Pass (1 case) |  |
| FR-2.7 | Admin-only event CRUD; delete is a soft delete | F1 | not covered (see 4.2) | Not covered |  |
| FR-2.8 | Sports event auto-creates one show | F1 | not covered (see 4.2) | Not covered |  |
| FR-3.1 | Availability releases expired holds and reports counts | F2 | TC-S-03 | Pass (1 case) |  |
| FR-3.2 | Lazy seat generation from hall config or grid, once | F2 | TC-C-08, TC-C-09 | Pass (2 cases) | D-15 (admin path, untested) |
| FR-3.3 | Booking locks seats for 5 minutes and creates pending ticket and payment | F2 | TC-I-02, TC-S-02, TC-S-05, TC-C-10 | Pass; blocked: TC-C-10 | D-01 |
| FR-3.4 | Lock only when available, expired or held by the caller; all-or-nothing with release | F2 | TC-I-03, TC-S-03, TC-S-05, TC-A-02 | Pass (4 cases) |  |
| FR-3.5 | Cron releases expired holds every minute | F2 | TC-S-03 | Pass (1 case) |  |
| FR-3.6 | Parallel 2-minute seat-lock API | F2 | not covered (see 4.3) | Not covered | D-12 |
| FR-4.1 | Gross price = show price x seats | F3 | TC-I-02, TC-S-02, TC-A-01 | Pass (3 cases) |  |
| FR-4.2 | Promo matched case-insensitively; unknown code leaves no ticket | F3 | TC-I-04 | Pass (1 case) | D-07 |
| FR-4.3 | Promo rejected when inactive, out of window or exhausted | F3 | TC-C-01 to TC-C-04, TC-I-04 | Pass (3 cases) |  |
| FR-4.4 | Per-user eligibility; empty list open to all | F3 | TC-C-05 to TC-C-07 | Pass (2 cases) |  |
| FR-4.5 | Discount percentage bounded 1 to 100 | F3 | TC-C-01, TC-I-04 | Pass (2 cases) |  |
| FR-4.6 | used_count increments once, at confirmation | F3 | TC-I-05 | Pass (1 case) |  |
| FR-4.7 | At most 10 seats per booking | F3 | TC-S-02, TC-I-02; TC-TDD-01 to TC-TDD-03; three BDD scenarios | Pass on `main` (client and server). On `1d258a0` the cycle recorded client-only behaviour, Pass 2 cases | D-13 (closed) |
| FR-4.8 | Public promo check | F3 | not covered (see 4.4) | Not covered; execution confirmed the case-sensitivity defect (D-07) | D-07 |
| FR-5.1 | Payment session for a pending booking | F4 | TC-S-04 | Pass (1 case) |  |
| FR-5.2 | Confirmation requires gateway success | F4 | TC-S-04 | Pass (1 case) | D-05 |
| FR-5.3 | Confirmation books seats, ticket, QR, promo count, notification | F4 | TC-I-05, TC-S-04, TC-A-01 | Pass (3 cases) |  |
| FR-5.4 | Lock-expired confirmation refunds and returns 400 | F4 | TC-I-05 variant (blocked) | Blocked - the variant needs the refund path, which cannot succeed (D-04); confirmed by execution: the call answers 500 and no inventory is lost | D-04 |
| FR-5.5 | Booking readable only by its owner; list returns own bookings | F4 | TC-I-09 | Pass (1 case) |  |
| FR-5.6 | Webhook maps paid, failed and refunded | F4 | not covered in this cycle (see 4.5) | Not covered; execution confirmed the `refunded` status cannot be stored at all | D-04 |
| FR-6.1 | Cancel requires the caller's own booking | F5 | TC-S-06 | Pass (1 case) |  |
| FR-6.2 | Refund only at least 24 hours before start | F5 | TC-I-06, TC-I-07, TC-A-03 | Pass (3 cases) |  |
| FR-6.3 | Pending ticket is cancelled, not refunded | F5 | TC-A-02 | Pass (1 case) |  |
| FR-6.4 | Cancel releases seats and notifies | F5 | TC-I-06, TC-S-06 | Pass (2 cases) |  |
| FR-6.5 | Delete only non-booked bookings | F5 | not covered (see 4.6) | Not covered |  |
| FR-7.1 | Protected endpoints refuse missing, invalid or orphaned tokens | support | TC-I-09 | Pass (1 case) |  |
| FR-7.2 | Admin endpoints require the admin role | support | TC-S-01 (setup), not dedicated | Partial; execution: Pass (1 case) | D-06 |
| FR-7.3 | Client guards block protected areas | support | every system case that logs in | Partial |  |
| FR-7.4 | Unauthenticated data-exposing endpoints recorded as defects | support | not testable as written (see 4.7) | Blocked; execution confirmed the four routers answer without a token | D-10 |

## 2. Test to requirement

| Test | Req. | Level | Design element | Result |
|------|-------------|-------|----------------|--------|
| TC-C-01 | FR-4.3 | component | R6, W1 branch B1/B3/B5/B7 | Pass (85 ms) |
| TC-C-02 | FR-4.3 | component | R2, W1 branch B2 | Pass (16 ms) |
| TC-C-03 | FR-4.3 | component | R3, W1 branch B6 | Pass (6 ms) |
| TC-C-04 | FR-4.3 | component | R4, W1 branch B8, boundary on max_uses | Pass (6 ms) |
| TC-C-05 | FR-4.4 | component | partition P17-equivalent, empty list | Pass (14 ms) |
| TC-C-06 | FR-4.4 | component | eligibility true | Pass (6 ms) |
| TC-C-07 | FR-4.4 | component | R5, eligibility false | Pass (6 ms) |
| TC-C-08 | FR-3.2 | component | W2 branch L5 false | Pass (5 ms) |
| TC-C-09 | FR-3.2 | component | duplicate id partition | Pass (9 ms) |
| TC-C-10 | FR-3.3 | component | lock countdown, three cases | Blocked - Angular runtime |
| TC-C-11 | FR-1.1 | component | phone validator, unused in production (D-08) | Pass (5 ms) |
| TC-C-12 | FR-1.3 | component | password policy, unused in production (D-08) | Pass (4 ms) |
| TC-I-01 | FR-1.2, FR-1.3 | integration | partition P1 to P3 | Pass (294 ms) |
| TC-I-02 | FR-3.3, FR-4.1 | integration | S1, P4 to P7 | Pass (58 ms) |
| TC-I-03 | FR-3.4 | integration | I6, all-or-nothing release | Pass (56 ms) |
| TC-I-04 | FR-4.2, FR-4.5 | integration | R1, R6, P14 to P16 | Pass (63 ms) |
| TC-I-05 | FR-5.3 | integration | T1, P3, S2 | Pass (398 ms) |
| TC-I-06 | FR-6.2 | integration | K2, boundary above 24 h | Pass (370 ms) |
| TC-I-07 | FR-6.2 | integration | K3, boundary below 24 h | Pass (361 ms) |
| TC-I-08 | FR-2.2 | integration | robustness, SA-02 | Fail - D-14 |
| TC-I-09 | FR-5.5, FR-7.1 | integration | ownership | Pass (70 ms) |
| TC-S-01 | FR-2.1 to FR-2.3 | system | F1 journey | Pass (223 ms) |
| TC-S-02 | FR-3.3, FR-4.7 | system | P4 to P7, client limit | Pass (98 ms) |
| TC-S-03 | FR-3.1, FR-3.4, FR-3.5 | system | S3, time control | Pass (81 ms) |
| TC-S-04 | FR-5.1 to FR-5.3 | system | T1, S2, P3 | Pass (463 ms) |
| TC-S-05 | FR-3.3, FR-3.4 | system | concurrency, RK-01 | Pass (82 ms) |
| TC-S-06 | FR-6.1 to FR-6.4 | system | T3, S4 | Pass (404 ms) |
| TC-A-01 | FR-1.1, FR-3.3, FR-4.1, FR-5.3 | acceptance | ATDD 1 | Pass (932 ms) |
| TC-A-02 | FR-3.4, FR-3.5, FR-6.3 | acceptance | ATDD 2 | Pass (92 ms) |
| TC-A-03 | FR-6.2 | acceptance | ATDD 3 | Pass (692 ms) |

## 3. Defect register

D-01 to D-13 were raised before execution, from reading the code and from the static analysis. D-14 is the first defect raised by execution and continues the same numbering; the automation role keeps a second register, where it is DEF-01, and this table is the single numbering. D-15 was found while building the suite.

The second register runs to D-20. Five of its entries are the executed confirmation of a defect already listed here, so they are recorded against the existing row rather than added as new ones; section 3.1 is the crosswalk. One row per defect is what keeps the counts in the completion report honest.

| ID | Title | Requirement | Source | Severity | Status |
|----|-------|----------------------|--------|----------|--------|
| D-01 | Duplicate `ref` key in the seat schema | FR-3.3 (data model) | SA-01 | S3 | Open |
| D-02 | Unescaped user input reaches `new RegExp`: malformed search returns 500, crafted pattern can stall the API | FR-2.2, FR-2.3 | SA-02, TC-I-08 | S2 | Open |
| D-03 | File path built from the `destination` route parameter (path traversal) | - (train feature, out of scope) | SA-03 | S2 | Open |
| D-04 | Refund path cannot succeed: payment status outside the schema enum, and a real refund call with a mock intent id | FR-5.4, FR-5.6 | CT-02, CT-03; execution (second register D-15, D-16) | S1 | Open, confirmed by execution |
| D-05 | `/api/bookings/confirm` marks a booking paid without any payment verification | FR-5.2 | CT-01; second register D-17 | S1 | Open, accepted as documented behaviour in the approval package (5/G2) |
| D-06 | `POST /api/admins/register` creates an admin without authentication | FR-7.2 (missing rule MR-03) | MR-03 | S1 | Open |
| D-07 | Promo code case handling differs between booking and the public check; `applicable_events` never enforced | FR-4.2, FR-4.8 | CT-05; execution (second register D-18) | S3 | Open, confirmed by execution |
| D-08 | Strong password policy exists but is never called; registration accepts 6 characters | FR-1.3 | AM-01 | S3 | Open |
| D-09 | Email verification not enforced at login (check commented out) | FR-1.11 | CT-04 | S3 | Open |
| D-10 | Endpoints return other users' data without a token (notifications, search history, AI conversations, recent bookings) | FR-7.4 | MR-02; second register D-19 | S2 | Open, confirmed by execution |
| D-11 | README contradicts the code and the deployment (Angular version, live API, architecture) | - | CT-06 | S4 | Open |
| D-12 | No `.env.example`; a parallel 2-minute seat-lock API contradicts the 5-minute booking hold | FR-3.6 | SA-08, package G10/G11 | S3 | Open |
| D-13 | Server does not enforce the 10-seat limit; the client alone did | FR-4.7 | MR-01; branch `a5f3c17`, merged fast-forward into `main` | S2 | **Closed**: verified by TC-TDD-01 to TC-TDD-03, three BDD scenarios and the `main` run of 36 tests (35 pass, 1 skipped) |
| D-14 | Malformed search pattern reaches `new RegExp` and returns 500 instead of 400 (found by TC-I-08; same root cause as D-02) | FR-2.2, FR-2.3 | TC-I-08 (execution, DEF-01) | S2 | Open |
| D-15 | `generateShowSeats` cannot satisfy the Seat schema: it writes `row` and `column`, the schema requires `row_label` and `seat_label` (second register D-20) | FR-3.2 (admin path) | component check on `utils/seatGenerator.js` | S3 | Open |
| D-16 | A database credential was committed inline in two backend scripts (`generate-seats.js`, `fix-shows.js`) | none: repository hygiene, not product behaviour | second register SA-04; verified in the clone at `1d258a0` | S1 | Open: the two scripts were cleaned in `a2cfb35` and the working tree no longer carries the string, but it remains in the git history of a public repository, so the old Atlas database user must be rotated or deleted |

Severity follows the definitions in the test plan: S1 blocks a journey or affects money, S2 gives a wrong result with a workaround, S3 is a wrong message or status code with the right outcome, S4 is hygiene.

### 3.1 Crosswalk to the second register

| Second register | This register | Note |
|----------|--------|------|
| DEF-01 | D-14 | First execution defect; the D-14 numbering is the one used in every document |
| D-15 | D-04 | Expired hold at confirmation returns 500: the stubbed intent id reaching the real refund call |
| D-16 | D-04 | `Payment.status` cannot store `refunded`: the second half of the same root cause |
| D-17 | D-05 | Two confirmation endpoints. Severity differs: the second register rates it 2, this one rates it S1 because a booking can be confirmed without payment |
| D-18 | D-07 | Promo check is case-sensitive; execution: `test10` answers 404 for a stored `TEST10` |
| D-19 | D-10 | Four routers answer without a token; `/api/bookings/recent` returns every user's bookings |
| D-20 | D-15 | New to this register; added with the evidence from that register |

## 4. Gaps and their justification

### 4.1 Identity lifecycle (FR-1.4, 1.5, 1.7 to 1.10)

Registration mail, verification, login rate limiting, forgot-password and reset are excluded from this cycle. They depend on an SMTP account the project does not have, and the rate limiter needs a controlled client IP. The four rules are simple and low-risk compared with the booking rules that the same hours buy. FR-1.1 to FR-1.3, FR-1.6 and FR-1.11 are covered because the booking journey needs a real account.

### 4.2 Event administration (FR-2.4, 2.7, 2.8)

Admin CRUD, the unknown-stadium case and the sports auto-show are administrative behaviours outside the five features. The auto-show rule is worth one integration test in a later cycle because it writes data as a side effect of an event create.

### 4.3 Parallel seat-lock API (FR-3.6)

No client uses it and it contradicts FR-3.3 on the hold duration (D-12). Testing it would produce a second, conflicting definition of "the seat hold", which is worse than leaving it out and saying so.

### 4.4 Public promo check (FR-4.8)

It duplicates part of FR-4.3 without the eligibility rule, and it is inconsistent with the booking path (D-07). The booking path is the one that affects money, so it carries the tests.

### 4.5 Webhook (FR-5.6)

A signed Stripe payload is required. A unit test with a stubbed verifier is scheduled in the regression set, together with the blocked refund case, once D-04 is decided.

### 4.6 Deleting bookings (FR-6.5)

Low risk and low value: it removes a record from the user's history. It is scheduled only if time remains after the completion report.

### 4.7 Access control as a written rule (FR-7.4)

There is no requirement stating who may read what, so the tester has no oracle beyond "this is wrong". Recorded as D-10 and left to the instructor to decide whether it belongs in the release recommendation.

## 5. Summary

| Status | Count |
|--------|-------|
| Covered | 30 |
| Partial (covered at one level only) | 3 |
| Blocked by a defect | 2 |
| Not covered, with justification | 13 |
| Total requirements | 48 |

Execution pass 1 (20 December 2026, 05:28 UTC): 30 of 30 designed cases executed - 28 pass, one fail (TC-I-08, defect D-14) and one blocked (TC-C-10, Angular runtime). No requirement changed coverage status as a result of the run; the fail confirms the defect D-02 predicted from the static analysis, and it is now recorded as D-14 with an execution trace behind it.

The register holds 16 defects after reconciliation: 15 open and one closed (D-13, merged into `main`). The functional cycle in section 2 was executed on `1d258a0`, before that merge, which is why FR-4.7 records the pre-fix behaviour there and a pass on `main`.

Thirteen of 48 requirements are uncovered, all of them outside the five features or dependent on an environment the project does not have. The matrix is kept current after every execution pass; the coverage counts above are design coverage, and the execution line below them is what the run produced.

