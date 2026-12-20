# CSC411 Test Design - Tazkarty

**Document ID:** CSC411-TD-01
**Version:** 1.0
**Date:** 20 December 2026
**Author:** test analyst
**Basis:** requirement set FR-1.1 to FR-7.4; source code at commit `1d258a0`

The design is written before the implementation is inspected for white-box purposes, and the black-box tables below were derived from the requirement text first. Where the code forced a decision (for example the exact boundary margin), the decision and its reason are recorded in the table rather than left implicit.

---

## 1. Equivalence partitioning

### 1.1 Input A: password supplied at registration and at password reset (FR-1.3, FR-1.9)

| Partition | Values in the partition | Representative | Expected result |
|-----------|-------------------------|----------------|-----------------|
| P1: shorter than the minimum | length 0 to 5 | `"abc12"` (5) | 400 "Password must be at least 6 characters", no user created |
| P2: valid length, ordinary content | length 6 or more | `"abc123"` (6) | 201 on register, 200 on reset |
| P3: empty or missing | absent, `""` | `""` | 400, and the message is the length message (the code checks length before anything else) |

*Justification:* the only rule the code applies is a length comparison (`userController.js`, `registerUser` and `resetPassword`). Content rules exist in `utils/validators.js` but are not called, so partitions by character class would have no observable effect and are excluded (see AM-01). P3 is separated from P1 because a missing field exercises the request-shape path, not the rule.

### 1.2 Input B: number of seats in one booking (FR-3.3, FR-4.7)

| Partition | Values | Representative | Expected result |
|-----------|--------|----------------|-----------------|
| P4: no seats | `seatIds` empty or absent | `[]` | 400 "show_id and seatIds are required", nothing locked |
| P5: valid quantity | 1 to 10 | 1 and 10 | 201, ticket with the same number of seats, all locked |
| P6: over the intended limit | 11 or more | 11 | Per FR-4.7, rejected. The API does not enforce it (MR-01), so the case is expected to fail until the TDD feature lands |
| P7: duplicated seat in the list | same id twice | `[s1, s1]` | 400 on the second attempt inside the request (the seat is already locked by the same user, which the query allows, so this must be confirmed by execution) |

*Justification:* 10 is the product limit stated in `environment.ts` and enforced in `seat-selection.ts`; 0 is the request-shape boundary; P7 comes from the lock query allowing `locked_by` the same user, which makes a duplicate id a genuinely different partition rather than a repeat of P5.

### 1.3 Input C: promo `discount_percentage` (FR-4.5)

| Partition | Values | Representative | Expected result |
|-----------|--------|----------------|-----------------|
| P8: below the schema minimum | less than 1 | 0 | 400 from Mongoose validation when the code is created; a promo with 0 cannot exist |
| P9: valid | 1 to 100 | 1, 50, 100 | Discount applied on the gross price |
| P10: above the schema maximum | more than 100 | 101 | 400 from Mongoose validation when the code is created |

*Justification:* the bound is declared in the schema (`min: 1`, `max: 100`), so the boundary is a product decision, not a guess. P10 matters because a discount above 100 would make the total negative if it could be stored.

### 1.4 Input D: time between the cancellation request and the show start (FR-6.2)

| Partition | Values | Representative | Expected result |
|-----------|--------|----------------|-----------------|
| P11: inside the refund window | at least 24 h | 48 h | 200, ticket `refunded`, seats released |
| P12: outside the refund window | less than 24 h | 2 h | 400 "Refunds are only allowed at least 24 hours before the event.", ticket stays `booked` |
| P13: show already started | negative | -1 h | 400, same message (the rule is "at least 24 h", which a past show also violates) |

*Justification:* the rule is one comparison, so the meaningful partitions are the two sides of the threshold plus the pathological case a user can reach by opening an old booking.

### 1.5 Input E: promo code string at booking (FR-4.2)

| Partition | Values | Representative | Expected result |
|-----------|--------|----------------|-----------------|
| P14: exists, correct case | seeded code | `SAVE20` | Applied |
| P15: exists, different case | lowercase of a seeded code | `save20` | Applied, because the booking path uppercases the input |
| P16: does not exist | any other string | `NOPE20` | 400 "Invalid promo code", no ticket created |
| P17: empty or whitespace | `""`, `"   "` | `""` | Treated as no promo: no discount, booking succeeds. Confirmed by the `if (promoCode)` guard |

*Justification:* P15 and P17 exist because the code normalises in one place and guards in another; both are cheap to test and both are places where a future change would break silently.

## 2. Boundary value analysis

### 2.1 Password length (bound 6, from FR-1.3)

| Item | Value | Expected |
|------|-------|----------|
| Below the boundary | 5 characters | 400 |
| On the boundary | 6 characters | 201 |
| Above the boundary | 7 characters | 201 |

*Justification:* the comparison is `password.length < 6`, so the boundary is inclusive on 6. A test at 5 and 6 alone would pass even if the operator were changed to `<=`, which is why 7 is included.

### 2.2 Seats per booking (bound 10, from FR-4.7)

| Item | Value | Expected |
|------|-------|----------|
| Lower boundary, below | 0 seats | 400 |
| Lower boundary, on | 1 seat | 201 |
| Upper boundary, on | 10 seats | 201 |
| Upper boundary, above | 11 seats | 400 (per requirement; not enforced by the API today) |

*Justification:* two bounds in one input. 10 and 11 are the pair that matters for the release decision, because the client and the server disagree exactly there.

### 2.3 Refund window (bound 24 h, from FR-6.2)

| Item | Value | Expected |
|------|-------|----------|
| Below the boundary | start = now + 24 h - 2 s | 400, ticket stays booked |
| On the boundary | start = now + 24 h | 200 in principle; not reproducible to the millisecond, see below |
| Above the boundary | start = now + 24 h + 2 s | 200, ticket refunded |

*Justification and decision:* the code compares with millisecond precision against the request time, so a show set to exactly "now + 24 h" will have drifted below the threshold by the time the request executes. The design therefore uses a 2-second margin on each side and states that the exact-millisecond case is not reproducible without clock control (AM-05). The margin is small enough that an off-by-one error in the rule (a whole minute, or an hour) still fails the test.

### 2.4 Seat hold expiry (bound 5 minutes, from FR-3.3 and FR-3.4)

| Item | Value | Expected |
|------|-------|----------|
| Before expiry | `locked_until` = now + 30 s | Seat stays locked, confirmation succeeds |
| At expiry | `locked_until` = now | Treated as expired by the availability query (`locked_until < now` is false at equality, so the seat is still locked at the instant of equality) |
| After expiry | `locked_until` = now - 1 s | Released to `available` on the next availability call or cron tick |

*Justification:* this bound is invisible in the UI and is where the payment step can fail after the user has paid, so it is tested at the database level as well as through the API.

## 3. Decision table: promo-code acceptance at booking (FR-4.2 to FR-4.4)

Conditions: C1 code exists; C2 `is_active`; C3 now inside `valid_from` to `valid_to`; C4 `used_count < max_uses`; C5 `applicable_users` empty or contains the caller.

| Rule | C1 | C2 | C3 | C4 | C5 | Expected result | Test case |
|------|----|----|----|----|----|-----------------|-----------|
| R1 | N | - | - | - | - | 400 "Invalid promo code"; no ticket; seats released | TC-I-04 |
| R2 | Y | N | - | - | - | 400 "Promo code expired or not active"; no ticket | TC-C-02 |
| R3 | Y | Y | N (expired) | - | - | 400 same message | TC-C-03 |
| R4 | Y | Y | Y | N (limit reached) | - | 400 same message | TC-C-04 |
| R5 | Y | Y | Y | Y | N (caller not listed) | 400 "You cannot use this promo code" | TC-C-07 |
| R6 | Y | Y | Y | Y | Y (caller listed) | 201; total = gross - (gross x pct / 100) | TC-I-04 |
| R7 | Y | Y | Y | Y | n/a (empty list) | 201; discount applied | TC-I-04 |

Coverage of the table: R1 to R7 are all feasible. R2, R3 and R4 collapse to one message, so the assertion for those three rules is the message **plus** the absence of a ticket (AM-03). Conditions that are irrelevant to a rule are marked "-", which is what makes the table feasible in seven rules rather than thirty-two.

## 4. Decision table: cancellation outcome (FR-6.2, FR-6.3)

| Rule | Ticket status | Hours until start | Expected result |
|------|---------------|-------------------|-----------------|
| K1 | pending | any | 200, status `cancelled`, seats released |
| K2 | booked | 24 h or more | 200, status `refunded`, seats released |
| K3 | booked | less than 24 h | 400, status stays `booked`, seats stay `booked` |
| K4 | refunded | any | Current code sets `cancelled` and returns 200; not specified in the requirements (AM-06) |
| K5 | cancelled | any | Current code returns 200 and leaves it `cancelled`; not specified |

## 5. State model

### 5.1 Ticket

States: `pending`, `booked`, `refunded`, `cancelled`. Initial state: `pending` (created by booking).

| ID | From | Event | To | Expected result |
|----|------|-------|----|-----------------|
| T1 | pending | payment confirmed | booked | 200, `isPaid` true, QR present, seats `booked` |
| T2 | pending | cancelled by owner | cancelled | 200, seats released |
| T3 | booked | cancelled at least 24 h before start | refunded | 200, seats released |
| T4 | booked | cancelled inside 24 h | booked (no change) | 400, seats unchanged |
| T5 | booked | owner deletes the booking | booked (refused) | 400 "Cannot delete active bookings. Cancel them first." |
| T6 | cancelled | owner deletes the booking | (removed) | 200, record gone |

Invalid transitions that must be refused or must not occur:

| ID | Attempt | Expected result |
|----|---------|-----------------|
| I1 | pending to booked without a payment record | Refused: `/api/payments/confirm` returns 404 "Payment record not found"; `/api/bookings/confirm` currently allows it (defect D-05) |
| I2 | booked to pending | Not reachable through any endpoint; a direct state write must not be used to fake it |
| I3 | refunded to booked | Not reachable; cancelling a refunded ticket must not resurrect it |
| I4 | booked to cancelled (bypassing the refund rule) | Must not occur: a booked ticket cancelled inside 24 h stays booked (T4) |
| I5 | cancelled to booked | Not reachable |
| I6 | pending to booked after the hold expired | Refused: 400 "Seat lock expired", or 500 in this build (D-04) |

### 5.2 Payment

States: `pending`, `paid`, `failed`. The code also writes `refunded`, which the schema rejects (CT-02).

| ID | From | Event | To | Expected result |
|----|------|-------|----|-----------------|
| P1 | (none) | booking created | pending | Payment record with the booking total |
| P2 | pending | session created | pending | Record gains the payment-intent id |
| P3 | pending | confirmation succeeds | paid | 200, ticket booked |
| P4 | pending | webhook payment_failed | failed | Seats released, ticket cancelled, notification stored |
| P5 | paid | webhook charge.refunded | refunded | Rejected by the schema in this build (D-04) |

### 5.3 Seat

States: `available`, `locked`, `booked` (plus the static `gap`, `blocked`, `maintenance`, `disabled` values the schema allows for layout).

| ID | From | Event | To | Expected result |
|----|------|-------|----|-----------------|
| S1 | available | booking created | locked | `locked_by` caller, `locked_until` = now + 5 min |
| S2 | locked | confirmation succeeds | booked | `locked_by` and `locked_until` cleared |
| S3 | locked | hold expires | available | Released by the availability query or the cron tick |
| S4 | booked | booking cancelled | available | Released on cancel |
| S5 | locked | payment failed webhook | available | Released on failure |

Invalid transitions: `booked` to `locked` (a sold seat must never return to a hold), and `locked` to `locked` by a second user while the first hold is valid (this is the concurrency case, RK-01).

## 6. White-box design for two business-logic functions

### 6.1 W1: `promoCodeSchema.methods.isValid` (`backend/src/models/PromoCode.js`)

The function is one boolean expression with four operands:

```
return this.is_active
    && (!this.valid_from || now >= this.valid_from)
    && (!this.valid_to   || now <= this.valid_to)
    && this.used_count < this.max_uses;
```

Statements: 2 (the `now` assignment and the return). Branches: 4 decision points, 8 branch outcomes.

| Branch | Condition | Covered by existing tests |
|--------|-----------|---------------------------|
| B1 true | `is_active` is true | No test exists for this function |
| B2 false | `is_active` is false | No |
| B3 true | `valid_from` absent or now is after it | No |
| B4 false | now is before `valid_from` | No |
| B5 true | `valid_to` absent or now is before it | No |
| B6 false | now is after `valid_to` | No |
| B7 true | `used_count < max_uses` | No |
| B8 false | `used_count >= max_uses` | No |

*Expected initial coverage:* 0 percent statement and 0 percent branch, because no test file references the model. *Gaps:* all eight branches. *Tests to add:* TC-C-01 to TC-C-04, one per decision point, plus a case with `valid_from` in the future to cover B4, which the four initial cases do not reach. *After adding:* every branch reachable except the short-circuit outcomes that a later operand cannot be observed from, which is why the assertion for each case is on the returned boolean rather than on which operand decided it.

### 6.2 W2: `validateNoOverlaps` (`Frontend/tazkarty-frontend/src/app/core/logic/seat-validation.ts`)

Statements: about 14 (three nested loops, coordinate resolution, inner loop, distance computation, conditional push, accumulator push, return). Branches: the three loops (entered or not), the inner loop (entered or not), and the distance comparison (true or false) - 10 branch outcomes.

| Branch | Condition | Covered by the existing spec (`seat-logic.spec.ts:49`) |
|--------|-----------|--------------------------------------------------------|
| L1 | `sections` has at least one entry | Yes |
| L1' | `sections` is empty | No |
| L2 | a section has at least one row | Yes |
| L2' | a row list is empty | No |
| L3 | a row has at least one seat | Yes |
| L3' | a seat list is empty | No |
| L4 | `occupiedSpaces` has an entry (second seat onwards) | Yes (two seats) |
| L4' | first seat, no comparison | Yes |
| L5 true | distance below the threshold | Yes (seats at 0,0 and 10,10) |
| L5 false | distance at or above the threshold | No |

*Expected initial coverage:* high statement coverage, roughly half the branches, because the single existing test only exercises the overlap path. *Gaps:* the empty-configuration paths (L1', L2', L3') and the no-overlap path (L5 false). *Tests to add:* TC-C-08 (no overlap, two seats far apart) and a companion case for an empty configuration. *After adding:* all ten branch outcomes, with the remaining statement gap being the coordinate arithmetic for a seat in a second section, which is worth one more case.

*Caveat for the report:* 100 percent coverage of this function would not prove that the overlap rule is right. The threshold is `SEAT_SIZE - SEAT_BUFFER` = 25 pixels with no unit, and the function compares seat centres, so two 30-pixel seats 26 pixels apart are reported as valid. That is a business-rule question for the product owner, not a coverage question.

## 7. How the design maps to the test case catalogue

| Design element | Cases |
|----------------|-------|
| P1-P3, BVA 2.1 (password) | TC-C-11, TC-I-01 |
| P4-P7, BVA 2.2 (seats) | TC-C-10, TC-I-02, TC-I-03, TC-S-02 |
| P8-P10 (discount) | TC-C-01 to TC-C-04 (validity), TC-I-04 (amount) |
| P11-P13, BVA 2.3 (refund window) | TC-I-06, TC-I-07, TC-A-03 |
| P14-P17, decision table R1-R7 | TC-I-04, TC-C-01 to TC-C-07 |
| BVA 2.4 (hold expiry) | TC-S-03, TC-S-05 |
| State model T1-T6, I1-I6 | TC-I-05, TC-I-06, TC-I-07, TC-S-04, TC-S-06 |
| Payment states P1-P5 | TC-I-05, TC-S-04 |
| Seat states S1-S5 | TC-I-02, TC-I-05, TC-S-03 |
| W1 branches | TC-C-01 to TC-C-04 |
| W2 branches | TC-C-08, TC-C-09 |

