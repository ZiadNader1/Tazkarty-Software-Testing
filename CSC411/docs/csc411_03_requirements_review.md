# CSC411 Requirements Review - Tazkarty

**Document ID:** CSC411-RV-01
**Version:** 1.0
**Date:** 20 December 2026
**Reviewers:** the test analyst role (author), with the test lead and automation roles held by the same person
**Basis:** requirement set FR-1.1 to FR-7.4, approved 20 December 2026; source code at commit `1d258a0`

This is the static review of the requirements (activity B). Each item is a defect in the requirement set or in the code it describes, not a test failure. Items are classified as **ambiguity** (more than one reading), **contradiction** (two sources disagree), **missing rule** (behaviour the product needs but no requirement states) or **untestable** (no observable oracle). Every item names the file and, where possible, the line, and proposes a resolution. Findings that came from running a tool are in the static analysis report (CSC411-SA-01); this document covers the reading of the requirement text against the code.

Severity here is the effect on testing: **High** means a test cannot be written or its result would be arguable, **Medium** means a test can be written but the expectation is arbitrary, **Low** means a wording or documentation problem.

---

## 1. Ambiguities

### AM-01 Password policy has two definitions - High

FR-1.3 fixes the minimum password length at 6 characters. `backend/src/utils/validators.js:40` defines `isStrongPassword` requiring at least 8 characters with upper case, lower case and a digit, and exports a registration schema that uses it. Neither is called by the register or reset paths in `backend/src/controllers/userController.js` (length check at the top of `registerUser`, and again in `resetPassword`).

*Consequence:* a tester cannot say whether an 8-character password with no digit is valid. The stronger policy also suggests the product intends more than the code enforces.

*Proposal:* keep FR-1.3 as written (6 characters) for this cycle, because that is the behaviour under test; raise the unused validator as a separate defect (D-08) and let the product owner decide whether the policy is adopted in a later release.

### AM-02 The entertainment category is defined by a database lookup - Medium

FR-2.2 defines "entertainment" as every event outside the category named `Sports`. `backend/src/controllers/eventController.js:129-136` finds that category by name with a case-insensitive regular expression, and if it is missing the filter silently degrades to no category filter at all.

*Consequence:* the same request returns different results depending on seed data. The rule is about a name, not an identifier.

*Proposal:* test with the seeded category present, and add a case that documents the degraded behaviour when the category is absent. Recommend the product reference the category by id.

### AM-03 Three promo rejections share one message - Medium

FR-4.3 lists three rejection conditions (inactive, outside the window, exhausted) and `bookingController.js` returns the same 400 message for all three: "Promo code expired or not active". FR-4.8, on the public check, returns three different messages for the same conditions.

*Consequence:* the decision table has three conditions and one observable outcome, so rules R2, R3 and R4 cannot be distinguished from the response body alone. They can be distinguished by setting up the state and asserting that no ticket was created.

*Proposal:* assert the message plus the absence of a ticket, and record the message collapse as a minor defect. Recommend distinct messages.

### AM-04 Seat position for configuration-based seats is approximate - Medium

FR-3.2 says seats are generated from the hall's seat-map configuration, keeping the configuration id. `bookingController.js` sets `row: row.index || 0` and `column: 0` for every seat in a configured row.

*Consequence:* several seats share the same row and column. Any test that identifies a seat by position is ambiguous; only `seat_config_id` and `_id` are reliable.

*Proposal:* all seat assertions use ids. Record the duplicate coordinates as a data-quality defect for the admin editor, not as a booking defect.

### AM-05 "Exactly 24 hours" is not reproducible to the millisecond - Medium

FR-6.2 accepts a cancellation at exactly 24 hours and refuses below it. `bookingController.js` computes `hoursUntilEvent = (eventTime - now) / 3600000` and refuses when it is below 24, so the boundary moves with execution time.

*Consequence:* a test that sets the show start to "now + 24 h" will drift below the boundary by the time the request runs.

*Proposal:* set the start time to now + 24 h + 2 s for the accept case and now + 24 h - 2 s for the refuse case, and state in the test design that the exact-millisecond case is not reproducible without clock control. This is recorded as a test-design decision, not a product defect.

### AM-06 Cancelling an already refunded or cancelled ticket is undefined - Low

FR-6.1 covers "not the caller's booking" and FR-6.2 and FR-6.3 cover booked and pending. No requirement says what happens for a ticket already `refunded` or `cancelled`. `cancelBooking` finds it, skips the 24-hour branch, sets the status to `cancelled` and returns 200.

*Consequence:* the state model has an unlisted transition (refunded to cancelled) that is currently allowed.

*Proposal:* test the observed behaviour, log it as an ambiguity, and add an explicit rule in the next revision of the requirements: cancelling a finished booking should return 409 or leave the state unchanged.

## 2. Contradictions

### CT-01 Two confirmation endpoints with different guarantees - High

FR-5.2 and FR-5.3 describe confirmation through `/api/payments/confirm`, which verifies the gateway first. `backend/src/controllers/bookingController.js` (`confirmBooking`) exposes `/api/bookings/confirm`, which marks the ticket booked, the seats booked and generates a QR code **without any payment check**, accepting any `transaction_id` from the client. The client uses the payment route; the other route is reachable by anyone with a token.

*Consequence:* one requirement, two behaviours, two possible oracles.

*Proposal:* the requirement stands for the payment route. Log the booking route as a serious defect (D-05) with a reproduction that books without paying, and exclude it from the requirement.

### CT-02 Payment status `refunded` is not allowed by the schema - High

`paymentController.js` sets `payment.status = "refunded"` in the lock-expired branch and in `handleRefund`. `models/Payment.js` allows only `pending`, `paid` and `failed`.

*Consequence:* the branch that FR-5.4 describes throws a validation error before it can return the documented 400. FR-5.6's refunded mapping cannot be observed through the API.

*Proposal:* defect D-04. FR-5.4 and FR-5.6 are marked blocked in the traceability matrix until the schema or the code changes.

### CT-03 The lock-expired refund calls the real gateway with a mock id - High

Same branch: `createRefund(paymentIntentId)` goes to the Stripe SDK with an id of the form `pi_mock_...`, which does not exist at Stripe. The error is thrown before the status assignment in CT-02, so the observable result is a 500.

*Consequence:* the documented "refunded" outcome of FR-5.4 cannot be produced at all in this build.

*Proposal:* defect D-04 (one report, two causes, both listed). Test the seat-release behaviour by forcing the failure and asserting what happens to the seats, and record the requirement as blocked rather than failed.

### CT-04 Verification is advisory at login, mandatory in the UI - Medium

FR-1.11 states that an unverified account can log in, and the code agrees (`userController.js`, the check is commented out). The client presents a verification screen and the registration response asks the user to verify. The brief's feature list treats email verification as a feature.

*Consequence:* a tester must not assert that unverified users are blocked, but a reviewer may reasonably expect it.

*Proposal:* keep FR-1.11 as the tested behaviour, log the commented-out check as a product decision to confirm (D-09).

### CT-05 Promo-code case handling differs between two endpoints - Medium

FR-4.2 says codes are matched case-insensitively at booking (`bookingController.js` uppercases the input). FR-4.8's public check (`promoCodeController.js`, `applyPromoCode`) queries `{ code }` without normalisation, while the model stores codes uppercased.

*Consequence:* the same code is accepted by one endpoint and rejected by the other. A tester who uses the public check to validate a code before booking gets a false negative.

*Proposal:* test both as they are and log the inconsistency (D-07). Recommend normalising in the controller.

### CT-06 Documentation contradicts the code and the deployment - Medium

`README.md` describes an Angular 19 client and a live Render API; `Frontend/tazkarty-frontend/package.json` pins Angular 21 and the Render API did not answer on 20 December 2026. The README also describes a "micro-services inspired" architecture, while the code is a single Express process.

*Consequence:* a reader who trusts the README will set up the wrong environment.

*Proposal:* the code is the source of truth. Log as a documentation defect (D-11) and correct the README after the cycle.

## 3. Missing rules

### MR-01 The ten-seat limit is not enforced by the API - High

FR-4.7 states the limit. `environment.ts` sets `maxSeatsPerBooking: 10` and `seat-selection.ts` blocks an eleventh seat. `bookingController.createBooking` accepts any length of `seatIds`.

*Consequence:* the rule is a client convention, not a business rule. A request with 50 seats succeeds if the seats are free.

*Proposal:* this is the feature chosen for the test-first work (activity E): write the acceptance cases and the failing tests first, then add the server-side check. Until then FR-4.7 is tested at the client level only.

### MR-02 No requirement covers the endpoints that expose other users' data - High

FR-7.4 records that `GET /api/notifications/user/:userId`, the search-history routes, the AI conversation routes and `GET /api/bookings/recent` (any logged-in user, all bookings) have no ownership check. There is no requirement that says who may read what, so the tester has no oracle beyond "this is wrong".

*Consequence:* these become defects without a requirement to trace them to.

*Proposal:* add an access-control requirement group in the next revision, stating the ownership rule per resource. For this cycle, log them under D-10 and trace them to FR-7.4 as the recording rule.

### MR-03 Admin authentication has no requirement - Medium

FR-7.2 needs an admin token but no requirement defines how an admin obtains one. `POST /api/admins/register` creates an admin with any role supplied in the body, and `POST /api/admins/login` issues a 7-day token. `adminController.js` also declares a `generateToken` helper it never uses, signing inline instead.

*Consequence:* the precondition of FR-7.2 is undefined, and the registration route is an unauthenticated way to create an admin.

*Proposal:* add FR-1.12 (admin registration and login) in the next revision. For this cycle, create the admin with `create-admin.js` and log the open registration route as a defect.

### MR-04 The public promo check does not apply eligibility - Medium

FR-4.4 applies `applicable_users` at booking. FR-4.8's public check does not, and neither path checks `applicable_events`, although the model stores it.

*Consequence:* the check endpoint can tell a user a code is valid that the booking step will then reject.

*Proposal:* test the booking path for eligibility (it is the one that matters), and record the check endpoint's behaviour as a documented limitation.

## 4. Untestable or unstable as written

| ID | Requirement | Problem | Proposal |
|----|-------------|---------|----------|
| UT-01 | FR-2.2 "entertainment" filter | Depends on a category name in the data, not on an identifier | Test only with the seeded category; document the degraded case |
| UT-02 | FR-3.2 seat generation from configuration | Row and column are approximate, so seat identity is not positional | Assert on ids only |
| UT-03 | FR-5.4 lock-expired refund | Cannot be produced in this build (CT-02, CT-03) | Mark blocked, not failed |
| UT-04 | FR-6.2 exact 24-hour boundary | Millisecond drift makes the exact case unreproducible | Use a 2-second margin either side and say so |
| UT-05 | FR-7.4 unauthenticated endpoints | No written rule to test against, only a general expectation | Record as defects under FR-7.4 until a rule exists |

## 5. Summary

| Class | Count | High | Medium | Low |
|-------|-------|------|--------|-----|
| Ambiguity | 6 | 1 | 3 | 2 |
| Contradiction | 6 | 3 | 3 | 0 |
| Missing rule | 4 | 2 | 2 | 0 |
| Untestable as written | 5 | 2 | 2 | 1 |

Twenty-one findings. Six of them change a test expectation (AM-01, AM-05, CT-01, CT-02/CT-03, CT-04, MR-01); the rest are logged for the product owner and do not stop the cycle. None of them prevents the five features from being tested, provided the traceability matrix keeps the blocked requirements visible.

