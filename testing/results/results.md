# CSC411 execution results

Run date: 2026-12-20T07:07:43.471Z
Total cases: 47 - Pass 44, Fail 2, Blocked 1, Not run 0

| TC ID | Requirement level | Test | Actual result | Status | Defect |
|-------|-------------------|------|---------------|--------|--------|
| TC-A-01 | A | TC-A-01 Given two free adjacent seats, when a visitor registers, selects both and pays, then a QR ticket is in My bookin | as expected | Pass |  |
| TC-A-02 | A | TC-A-02 Given a visitor who left the payment page, when five minutes pass, then the seats are offered again and no charg | as expected | Pass |  |
| TC-A-03 | A | TC-A-03 Given a paid booking more than 24 h away it refunds on cancel; inside 24 h the system refuses and names the rule | as expected | Pass |  |
| TC-C-01 | C | TC-C-01 R6: active, inside window, under max_uses -> isValid true | as expected | Pass |  |
| TC-C-02 | C | TC-C-02 R2: is_active false -> isValid false | as expected | Pass |  |
| TC-C-03 | C | TC-C-03 R3: valid_to one hour ago -> isValid false | as expected | Pass |  |
| TC-C-04 | C | TC-C-04 R4 boundary: used_count 100 with max_uses 100 -> isValid false | as expected | Pass |  |
| TC-C-05 | C | TC-C-05 empty applicable_users -> canBeUsedBy any caller is true | as expected | Pass |  |
| TC-C-06 | C | TC-C-06 applicable_users contains the caller -> true | as expected | Pass |  |
| TC-C-07 | C | TC-C-07 R5: applicable_users contains only another user -> false | as expected | Pass |  |
| TC-C-08 | C | TC-C-08 two seats 200 units apart in one row -> isValid true, no issues | as expected | Pass |  |
| TC-C-09 | C | TC-C-09 two sections sharing an id -> isValid false with a Duplicate ID issue | as expected | Pass |  |
| TC-C-10 | C | TC-C-10 lockExpiresAt null -> 0, +120 s -> about 120, -30 s -> 0 | not executed: needs the Angular runtime (@angular/core signals); client Vitest suite is the right runner | Blocked |  |
| TC-C-11 | C | TC-C-11 isValidPhone: 01012345678 true, 0101234567 false, 02012345678 false, "" false | as expected | Pass |  |
| TC-C-12 | C | TC-C-12 isStrongPassword: Abcdef12 true, Abcdef1 false, abcdef12 false | as expected | Pass |  |
| TC-I-01 | I | TC-I-01 POST /api/users/register twice with the same email: second is 400, one user stored | as expected | Pass |  |
| TC-I-02 | I | TC-I-02 POST /api/bookings locks two seats for 5 minutes and stores a 200 pending booking | as expected | Pass |  |
| TC-I-03 | I | TC-I-03 one seat already booked: 400 naming it, the other seat is not left locked, no ticket | as expected | Pass |  |
| TC-I-04 | I | TC-I-04 SAVE20, save20 succeed at 80 percent of gross; NOPE20 returns 400 and creates no ticket | as expected | Pass |  |
| TC-I-05 | I | TC-I-05 create-session then confirm: seats booked, ticket paid with QR, payment paid, notification, used_count +1 | as expected | Pass |  |
| TC-I-06 | I | TC-I-06 show starts 24 h + 2 s ahead: cancel refunds, seats released, notification stored | as expected | Pass |  |
| TC-I-07 | I | TC-I-07 show starts 24 h - 2 s ahead: cancel is refused with the 24-hour message, nothing changes | as expected | Pass |  |
| TC-I-08 | I | TC-I-08 GET /api/events?search=( returns 400 instead of a server error | search=( reaches RegExp and answers 500; expected 400 with a validation message | Fail | D-14 |
| TC-I-09 | I | TC-I-09 user_a reading user_b's booking gets 404 with no booking data | as expected | Pass |  |
| TC-I-10 | I | TC-I-10 a password of exactly 5 characters is rejected | as expected | Pass |  |
| TC-I-11 | I | TC-I-11 a password of exactly 6 characters is accepted | as expected | Pass |  |
| TC-I-12 | I | TC-I-12 a password of exactly 7 characters is accepted | as expected | Pass |  |
| TC-I-13 | I | TC-I-13 one second inside the window (23 h 59 m 59 s) is refused | as expected | Pass |  |
| TC-I-14 | I | TC-I-14 exactly 24 hours ahead: the stored rule accepts it (clock drift aside) | as expected | Pass |  |
| TC-I-15 | I | TC-I-15 one second outside the window (24 h 0 m 1 s) is refunded | as expected | Pass |  |
| TC-I-16 | I | TC-I-16 pending -> booked is the payment confirmation | as expected | Pass |  |
| TC-I-17 | I | TC-I-17 pending -> cancelled releases the seats without a payment | as expected | Pass |  |
| TC-I-18 | I | TC-I-18 invalid transition booked -> pending: a confirmed booking cannot be re-confirmed | as expected | Pass |  |
| TC-I-19 | I | TC-I-19 invalid transition refunded -> booked: a refunded ticket cannot be re-booked | as expected | Pass |  |
| TC-I-20 | I | TC-I-20 R2: an inactive code is refused | as expected | Pass |  |
| TC-I-21 | I | TC-I-21 R3: a code past its valid_to is refused | as expected | Pass |  |
| TC-I-22 | I | TC-I-22 R3: a code before its valid_from is refused | as expected | Pass |  |
| TC-I-23 | I | TC-I-23 R4: a code at its max_uses is refused | as expected | Pass |  |
| TC-I-24 | I | TC-I-24 R5: a code restricted to other users is refused for this caller | as expected | Pass |  |
| TC-I-25 | I | TC-I-25 R7: a code with an empty user list applies to anyone | as expected | Pass |  |
| TC-I-26 | I | TC-I-26 re-confirming a booked ticket answers 4xx, not 500 | re-confirming a booked ticket answers 500; expected a clean 4xx (state invariant holds) | Fail | D-21 |
| TC-S-01 | S | TC-S-01 discovery: search, category and team filters agree with the API | as expected | Pass |  |
| TC-S-02 | S | TC-S-02 three seats selected: checkout total is three seats and a second client sees them locked | as expected | Pass |  |
| TC-S-03 | S | TC-S-03 expiring the hold releases the seats for another user | as expected | Pass |  |
| TC-S-04 | S | TC-S-04 checkout completes: QR ticket, booked in My bookings, seat gone for a second user | as expected | Pass |  |
| TC-S-05 | S | TC-S-05 concurrency: two clients racing for one seat, exactly one wins | as expected | Pass |  |
| TC-S-06 | S | TC-S-06 cancellation from My bookings refunds and returns the seats to sale | as expected | Pass |  |

Status vocabulary: Pass, Fail, Blocked (prerequisite cannot be met), Not run.

Note: TC-I-08 is encoded in Jest as `test.failing`, so the suite stays green while the requirement violation is recorded here as a Fail.
