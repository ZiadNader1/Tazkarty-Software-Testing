# CSC411 Test Case Catalogue - Tazkarty

**Document ID:** CSC411-TC-01
**Version:** 1.1 (executed 20 December 2026)
**Date:** 20 December 2026
**Author:** test analyst
**Basis:** test design CSC411-TD-01; requirements FR-1.1 to FR-7.4

Forty-seven cases: 12 component, 26 integration, 6 system and 3 acceptance. Requirement references use the approved IDs without renumbering. All forty-seven cases were executed on 20 December 2026 at 07:07 UTC against the local instance: 44 pass, two fail (TC-I-08, defect D-14, and TC-I-26, defect D-21) and one is blocked (TC-C-10, Angular runtime). The **Actual** column records what was observed, not what was expected, and a case with no entry there has not been run.

Status vocabulary for the execution pass: Pass, Fail, Blocked (a prerequisite cannot be met), Not run. TC-I-08 is encoded in the suite as a known-failing test so the run stays green while the requirement violation is recorded here as a Fail; TC-I-26 is a plain assertion that fails until D-21 is fixed.

**Environment for every case:** local API at `http://localhost:5000/api`, local client at `http://localhost:4200`, MongoDB 6 with the baseline fixture (seed data, admin account, two registered users `user_a` and `user_b`), build at commit `1d258a0`. Where a case changes stored timestamps, it says so and restores them.

---

## 1. Component tests (TC-C)

| ID | Requirement | Technique | Inputs and preconditions | Expected result | Actual | Status |
|----|----------|----------|------------------|------------------|---------------|------|
| TC-C-01 | FR-4.3 | Decision table R6 | `PromoCode` document: `is_active` true, `valid_from` yesterday, `valid_to` tomorrow, `used_count` 0, `max_uses` 100. Call `isValid()` | Returns `true` | As expected; 85 ms. | Pass |
| TC-C-02 | FR-4.3 | Decision table R2 | Same document with `is_active` false | Returns `false` | As expected; 16 ms. | Pass |
| TC-C-03 | FR-4.3 | Decision table R3 | Same document with `valid_to` set to one hour ago | Returns `false` | As expected; 6 ms. | Pass |
| TC-C-04 | FR-4.3 | Decision table R4, boundary on `max_uses` | `used_count` 100, `max_uses` 100 | Returns `false` | As expected; 6 ms. | Pass |
| TC-C-05 | FR-4.4 | Equivalence partition | `applicable_users` empty, any caller id | `canBeUsedBy(user)` returns `true` | As expected; 14 ms. | Pass |
| TC-C-06 | FR-4.4 | Equivalence partition | `applicable_users` contains the caller id | Returns `true` | As expected; 6 ms. | Pass |
| TC-C-07 | FR-4.4 | Decision table R5 | `applicable_users` contains another user only | Returns `false` | As expected; 6 ms. | Pass |
| TC-C-08 | FR-3.2 | Branch coverage, W2 branch L5 false | Seat map config with two seats 200 units apart in one row | `validateNoOverlaps` returns `isValid` true and an empty issue list | As expected; 5 ms. | Pass |
| TC-C-09 | FR-3.2 | Equivalence partition | Config with two sections sharing the same id | `validateUniqueIds` returns `isValid` false and one issue containing "Duplicate ID" | As expected; 9 ms. | Pass |
| TC-C-10 | FR-3.3 | Boundary, three cases in one test | `lockExpiresAt` null; 120 s in the future; 30 s in the past | Returns 0; about 120; 0 | Not executed: the hold countdown reads Angular signals (@angular/core), which the Jest environment does not provide. The client Vitest suite is the right runner. | Blocked |
| TC-C-11 | FR-1.1 | Boundary and equivalence | `isValidPhone` with `01012345678`, `0101234567`, `02012345678`, `""` | `true`, `false`, `false`, `false` | As expected; 5 ms. | Pass |
| TC-C-12 | FR-1.3 | Boundary | `isStrongPassword` with `Abcdef12`, `Abcdef1`, `abcdef12` | `true`, `false`, `false` | As expected; 4 ms. | Pass |

Note on TC-C-11 and TC-C-12: both functions exist in `backend/src/utils/validators.js` and are not called by any route (D-08). They are tested as pure functions to document the intended policy and to make the gap visible; they do not describe current API behaviour.

## 2. Integration tests (TC-I)

| ID | Requirement | Technique | Inputs and preconditions | Expected result | Actual | Status |
|----|----------|----------|------------------|------------------|---------------|------|
| TC-I-01 | FR-1.2 | Equivalence partition | `POST /api/users/register` twice with the same email | Second call returns 400 "Email already exists"; user count stays 1 | As expected; 294 ms. | Pass |
| TC-I-02 | FR-3.3, FR-4.1 | State transition S1, data assertions | `POST /api/bookings` as `user_a` with a show at price 100 and two available seat ids | 201; both seats `locked` with `locked_by` = `user_a` and `locked_until` about 5 minutes ahead; ticket `pending` with `price_per_seat` 100 and `total_price` 200; payment `pending` with amount 200 | As expected; 58 ms. | Pass |
| TC-I-03 | FR-3.4 | State transition, failure path | Same request but one of the two seats is already `booked` | 400 naming the unavailable seat; the other seat is **not** left locked by `user_a`; no ticket created | As expected; 56 ms. | Pass |
| TC-I-04 | FR-4.2, FR-4.5 | Decision table R1, R6, partitions P14 to P16 | Three bookings: with `SAVE20` (20 percent), with `save20`, with `NOPE20` | First and second succeed with `total_price` = 80 percent of gross; third returns 400 "Invalid promo code" and creates no ticket | As expected; 63 ms. | Pass |
| TC-I-05 | FR-5.3 | State transitions T1, P3, S2 | Create a booking, then `POST /api/payments/create-session`, then `POST /api/payments/confirm` with the returned intent id | 200; seats `booked` with lock fields cleared; ticket `booked`, `isPaid` true, `qr_code_url` present; payment `paid`; one notification row for the user; promo `used_count` incremented by one when a promo was used | As expected; 398 ms. | Pass |
| TC-I-06 | FR-6.2 | Decision table K2, boundary above | Booked ticket, `show.start_time` set to now + 24 h + 2 s, `POST /api/bookings/cancel` | 200; ticket `refunded`; both seats `available` with lock fields null; notification stored | As expected; 370 ms. | Pass |
| TC-I-07 | FR-6.2 | Decision table K3, boundary below | Booked ticket, `show.start_time` set to now + 24 h - 2 s, same request | 400 "Refunds are only allowed at least 24 hours before the event."; ticket still `booked`; seats still `booked` | As expected; 361 ms. | Pass |
| TC-I-08 | FR-2.2 | Robustness (from SA-02) | `GET /api/events?search=(` | 400 with a validation message and no server error. Current expectation from the code is 500; the case documents the defect | `GET /api/events?search=(` reaches `new RegExp()` in eventController and answers 500; expected 400 with a validation message. | Fail - D-14 |
| TC-I-09 | FR-5.5 | Access control | `GET /api/bookings/{id}` for a booking owned by `user_b`, using `user_a`'s token | 404, and no booking data in the body | As expected; 70 ms. | Pass |

## 3. System tests (TC-S)

| ID | Requirement | Technique | Inputs and preconditions | Expected result | Actual | Status |
|----|----------|----------|------------------|------------------|---------------|------|
| TC-S-01 | FR-2.1, FR-2.2, FR-2.3 | Journey, oracle from the API | Open `/events`, search for a seeded event title, then filter by category and by team | The list shows only matching events; the count matches the same query through the API; no console error | As expected; 223 ms. | Pass |
| TC-S-02 | FR-3.3 | Journey with a state check | Open a show's seat map as `user_a`, select three seats, continue to checkout | Checkout shows three seats and the correct total; the countdown is running; the seats appear locked to a second browser context | As expected; 98 ms. | Pass |
| TC-S-03 | FR-3.1, FR-3.4 | Time control, state transition S3 | With a hold in place, set `locked_until` to one second in the past in the database, then reload the seat map | The seats are `available` again and can be selected by another user | As expected; 81 ms. | Pass |
| TC-S-04 | FR-5.1 to FR-5.3 | Journey, state transitions T1, S2 | Complete the checkout with the stub card form | Confirmation page shows the QR ticket; the booking appears in My bookings with status booked; the seat is unavailable to a second user | As expected; 463 ms. | Pass |
| TC-S-05 | FR-3.3, FR-3.4 | Concurrency | Two browser contexts select the same single seat and submit within one second of each other | Exactly one request returns 201 and one returns 400; exactly one seat document is `booked`; only one ticket exists | As expected; 82 ms. | Pass |
| TC-S-06 | FR-6.1 to FR-6.4 | Journey, state transitions T3, S4 | From My bookings, cancel a booking whose show starts in three days | Status becomes refunded; the seats are selectable again on the seat map; a confirmation message is shown | As expected; 404 ms. | Pass |

## 4. Acceptance tests (TC-A)

| ID | Requirement | Technique | Inputs and preconditions | Expected result | Actual | Status |
|----|----------|----------|------------------|------------------|---------------|------|
| TC-A-01 | FR-3.3, FR-4.1, FR-5.3 | Given-When-Then | **Given** an event with at least two adjacent free seats, **when** a visitor registers, selects both seats and pays, **then** the visitor sees a QR ticket in My bookings and the seats are no longer offered to anyone else | All three clauses hold in one uninterrupted session | As expected; 932 ms. | Pass |
| TC-A-02 | FR-3.4, FR-3.5 | Given-When-Then | **Given** a visitor who selected seats and left the payment page, **when** five minutes pass, **then** the seats are offered again to other visitors and no charge exists for the first visitor | Seats released; no payment record in a paid state for the abandoned booking | As expected; 92 ms. | Pass |
| TC-A-03 | FR-6.2 | Given-When-Then | **Given** a paid booking for a show more than 24 hours away, **when** the visitor cancels, **then** the booking is refunded and the seats return to sale; **and given** the same visitor tries to cancel a booking inside 24 hours, **then** the system refuses and explains why | Both halves hold; the refusal message names the 24-hour rule | As expected; 692 ms. | Pass |

### 4.1 Coverage-gap cases added after the review (TC-I-10 to TC-I-26)

Seventeen integration cases were added after the review of the first package, to close the gaps it named: the password boundary at 5, 6 and 7 characters through the real registration endpoint, the refund window at 23 h 59 m 59 s, exactly 24 h and 24 h 0 m 1 s, the ticket state transitions including two invalid ones, the promo decision-table rules that had no case, and re-confirmation of an already booked ticket (D-21). They are executed in `testing/integration/coverage-gaps.test.mjs`.

| Case | What it exercises | Actual | Status |
|---|---|---|---|
| TC-I-10 | TC-I-10 a password of exactly 5 characters is rejected | Pass |  |
| TC-I-11 | TC-I-11 a password of exactly 6 characters is accepted | Pass |  |
| TC-I-12 | TC-I-12 a password of exactly 7 characters is accepted | Pass |  |
| TC-I-13 | TC-I-13 one second inside the window (23 h 59 m 59 s) is refused | Pass |  |
| TC-I-14 | TC-I-14 exactly 24 hours ahead: the stored rule accepts it (clock drift aside) | Pass |  |
| TC-I-15 | TC-I-15 one second outside the window (24 h 0 m 1 s) is refunded | Pass |  |
| TC-I-16 | TC-I-16 pending -> booked is the payment confirmation | Pass |  |
| TC-I-17 | TC-I-17 pending -> cancelled releases the seats without a payment | Pass |  |
| TC-I-18 | TC-I-18 invalid transition booked -> pending: a confirmed booking cannot be re-confirmed | Pass |  |
| TC-I-19 | TC-I-19 invalid transition refunded -> booked: a refunded ticket cannot be re-booked | Pass |  |
| TC-I-20 | TC-I-20 R2: an inactive code is refused | Pass |  |
| TC-I-21 | TC-I-21 R3: a code past its valid_to is refused | Pass |  |
| TC-I-22 | TC-I-22 R3: a code before its valid_from is refused | Pass |  |
| TC-I-23 | TC-I-23 R4: a code at its max_uses is refused | Pass |  |
| TC-I-24 | TC-I-24 R5: a code restricted to other users is refused for this caller | Pass |  |
| TC-I-25 | TC-I-25 R7: a code with an empty user list applies to anyone | Pass |  |
| TC-I-26 | TC-I-26 re-confirming a booked ticket answers 4xx, not 500 | Fail | D-21 |

## 5. Coverage of the catalogue against the design

| Design element | Cases |
|----------------|-------|
| Equivalence partitions P1 to P17 | TC-C-11, TC-C-12, TC-I-01, TC-I-02, TC-I-04, TC-I-06, TC-I-07 |
| Boundary values (password, seats, refund window, hold expiry) | TC-C-10, TC-I-02, TC-I-06, TC-I-07, TC-S-03 |
| Decision table R1 to R7 | TC-C-01 to TC-C-07, TC-I-04 |
| Decision table K1 to K3 | TC-I-06, TC-I-07, TC-A-03 |
| State transitions T1 to T6, S1 to S5, P1 to P5 | TC-I-02, TC-I-05, TC-I-06, TC-S-03, TC-S-04, TC-S-06 |
| Invalid transitions I1 to I6 | TC-I-03 (I6), TC-I-05 (I1 expected refusal), TC-S-05 |
| White-box W1 and W2 branches | TC-C-01 to TC-C-09 |

Two invalid transitions have no dedicated case: I2 (booked to pending) and I5 (cancelled to booked) are not reachable through any endpoint, so they are covered by inspection in the design and recorded as "no path", rather than by a test that would have to write to the database directly.

## 6. What is not in the catalogue, and why

| Not covered | Reason |
|-------------|--------|
| FR-2.4 to FR-2.8 (stadium filter edge, event CRUD, sports auto-show) | Administrative or secondary discovery behaviour, outside the five features; listed in the traceability matrix as uncovered with justification |
| FR-3.6 (parallel seat-lock API) | No consumer; contradicts FR-3.3 on duration (D-12) |
| FR-5.4 (lock-expired refund) | Blocked by D-04: the code cannot produce the documented result |
| FR-5.6 (webhook mapping) | Needs a signed Stripe payload; a unit test with a stubbed verifier is possible and is scheduled in the regression set rather than the main catalogue |
| FR-7.3 (client guards) | Covered indirectly by every system case that requires a login; a dedicated guard test is scheduled with the regression set |
| Performance | Separate experiment, not a functional case |

