# CSC411 execution results

Run date: 2026-12-20T05:28:17.526Z
Total cases: 30 - Pass 28, Fail 1, Blocked 1, Not run 0

| TC ID | Requirement level | Test | Actual result | Status | Defect |
|-------|-------------------|------|---------------|--------|--------|
| TC-A-01 | A | TC-A-01 Given two free adjacent seats, when a visitor registers, selects both and pays, then a QR ticket is in My bookin | as expected | Pass |  |
| TC-A-02 | A | TC-A-02 Given a visitor who left the payment page, when five minutes pass, then the seats are offered again and no charg | as expected | Pass |  |
| TC-A-03 | A | TC-A-03 Given a paid booking more than 24 h away it refunds on cancel; inside 24 h the system refuses and names the rule | as expected | Pass |  |
| TC-C-01 | C | Decision table R1-R7 (FR-4.3, FR-4.4) TC-C-01 R6: active, inside window, under max_uses -> isValid true | as expected | Pass |  |
| TC-C-02 | C | Decision table R1-R7 (FR-4.3, FR-4.4) TC-C-02 R2: is_active false -> isValid false | as expected | Pass |  |
| TC-C-03 | C | Decision table R1-R7 (FR-4.3, FR-4.4) TC-C-03 R3: valid_to one hour ago -> isValid false | as expected | Pass |  |
| TC-C-04 | C | Decision table R1-R7 (FR-4.3, FR-4.4) TC-C-04 R4 boundary: used_count 100 with max_uses 100 -> isValid false | as expected | Pass |  |
| TC-C-05 | C | Decision table R1-R7 (FR-4.3, FR-4.4) TC-C-05 empty applicable_users -> canBeUsedBy any caller is true | as expected | Pass |  |
| TC-C-06 | C | Decision table R1-R7 (FR-4.3, FR-4.4) TC-C-06 applicable_users contains the caller -> true | as expected | Pass |  |
| TC-C-07 | C | Decision table R1-R7 (FR-4.3, FR-4.4) TC-C-07 R5: applicable_users contains only another user -> false | as expected | Pass |  |
| TC-C-08 | C | Client seat-map validation, white-box W2 (FR-3.2) TC-C-08 two seats 200 units apart in one row -> isValid true, no issue | as expected | Pass |  |
| TC-C-09 | C | Client seat-map validation, white-box W2 (FR-3.2) TC-C-09 two sections sharing an id -> isValid false with a Duplicate I | as expected | Pass |  |
| TC-C-10 | C | Hold countdown (FR-3.3) TC-C-10 lockExpiresAt null -> 0, +120 s -> about 120, -30 s -> 0 | not executed: needs the Angular runtime (@angular/core signals); client Vitest suite is the right runner | Blocked |  |
| TC-C-11 | C | Bounded inputs in validators.js (FR-1.1, FR-1.3; finding D-08) TC-C-11 isValidPhone: 01012345678 true, 0101234567 false, | as expected | Pass |  |
| TC-C-12 | C | Bounded inputs in validators.js (FR-1.1, FR-1.3; finding D-08) TC-C-12 isStrongPassword: Abcdef12 true, Abcdef1 false, a | as expected | Pass |  |
| TC-I-01 | I | TC-I-01 registration duplicate (FR-1.2) TC-I-01 POST /api/users/register twice with the same email: second is 400, one u | as expected | Pass |  |
| TC-I-02 | I | TC-I-02 booking creation, state S1 and data assertions (FR-3.3, FR-4.1) TC-I-02 POST /api/bookings locks two seats for 5 | as expected | Pass |  |
| TC-I-03 | I | TC-I-03 failure path of the lock (FR-3.4) TC-I-03 one seat already booked: 400 naming it, the other seat is not left loc | as expected | Pass |  |
| TC-I-04 | I | TC-I-04 promo decision table R1 and R6 (FR-4.2, FR-4.5) TC-I-04 SAVE20, save20 succeed at 80 percent of gross; NOPE20 re | as expected | Pass |  |
| TC-I-05 | I | TC-I-05 payment confirmation (FR-5.3) TC-I-05 create-session then confirm: seats booked, ticket paid with QR, payment pa | as expected | Pass |  |
| TC-I-06 | I | TC-I-06 / TC-I-07 refund window boundaries (FR-6.2) TC-I-06 show starts 24 h + 2 s ahead: cancel refunds, seats released | as expected | Pass |  |
| TC-I-06 | I | TC-I-06 / TC-I-07 refund window boundaries (FR-6.2) TC-I-07 show starts 24 h - 2 s ahead: cancel is refused with the 24- | as expected | Pass |  |
| TC-I-08 | I | TC-I-08 malformed search pattern (FR-2.2, from SA-02) TC-I-08 GET /api/events?search=( returns 400 instead of a server e | search=( reaches RegExp and answers 500; expected 400 with a validation message | Fail | DEF-01 |
| TC-I-09 | I | TC-I-09 booking read access control (FR-5.5) TC-I-09 user_a reading user_b's booking gets 404 with no booking data | as expected | Pass |  |
| TC-S-01 | S | TC-S-01 discovery: search, category and team filters agree with the API | as expected | Pass |  |
| TC-S-02 | S | TC-S-02 three seats selected: checkout total is three seats and a second client sees them locked | as expected | Pass |  |
| TC-S-03 | S | TC-S-03 expiring the hold releases the seats for another user | as expected | Pass |  |
| TC-S-04 | S | TC-S-04 checkout completes: QR ticket, booked in My bookings, seat gone for a second user | as expected | Pass |  |
| TC-S-05 | S | TC-S-05 concurrency: two clients racing for one seat, exactly one wins | as expected | Pass |  |
| TC-S-06 | S | TC-S-06 cancellation from My bookings refunds and returns the seats to sale | as expected | Pass |  |

Status vocabulary: Pass, Fail, Blocked (prerequisite cannot be met), Not run.

Note: TC-I-08 is encoded in Jest as `test.failing`, so the suite stays green while the requirement violation is recorded here as a Fail.
