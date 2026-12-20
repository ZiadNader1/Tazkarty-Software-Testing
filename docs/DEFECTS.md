# Defect register (activity F)

Numbering continues from the design document: D-01 to D-13 are the findings raised during
design and static review, **D-14** is the search-pattern defect found by execution, and new
defects found during execution start at **D-15**. Every row names the requirement and the test
case that exposed it, so the traceability matrix can be joined on either key.

Environment for every entry: local SUT from commit `1d258a0` (+ the `testing/` suite),
Node 22.24.0, Express 4, Mongoose 7, MongoDB 8.3.16 in-process (`mongodb-memory-server`),
payment gateway stubbed, no SMTP. Reproduce with `cd testing && npm test`.

Severity scale: 1 = blocks a feature or loses money/state, 2 = wrong behaviour with a
workaround, 3 = cosmetic or consistency, 4 = documentation.

---

## D-14 - A malformed search pattern returns 500 instead of 400

| Field | Value |
|---|---|
| Requirement | FR-2.2 (filters must be robust to input) |
| Test | TC-I-08 (integration, currently `test.failing`) |
| Steps | `GET /api/events?search=(` |
| Expected | 400 with a validation message, no server error |
| Actual | 500 `SyntaxError: Invalid regular expression: /(/: Unterminated group`; the handler logs "Get Events Error" and answers `{message: "Invalid regular expression..."}` |
| Severity | 2 |
| Status | Open |

Root cause: `eventController.getEvents` builds `new RegExp(search.trim(), 'i')` (and the same
for `team` and `stadium`) directly from user input. There is no escape and no try/catch around
the construction, so any string that is not a valid regular expression throws before the query
runs, and the outer catch turns it into a 500. The client never sends `(`, but the endpoint is
public, so this is reachable by anyone.

Fix direction: escape the input (`search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`) or wrap the
construction and answer 400. When D-14 is fixed, TC-I-08 must be rewritten as a normal
assertion in the same change - leaving it as `test.failing` would make the regression run look
like a new defect.

---

## D-15 - An expired seat hold at confirmation returns 500, not 400 (finding G4, executed)

| Field | Value |
|---|---|
| Requirement | FR-5.4 |
| Test | The catalogue marks FR-5.4 as not covered ("blocked by D-04"); execution confirms the block |
| Steps | Create a booking, open a payment session, set `locked_until` one second in the past, `POST /api/payments/confirm` with the intent id |
| Expected | 400 "Seat lock expired. Payment refunded." |
| Actual | 500. `createRefund()` is called with a stubbed intent id (`pi_mock_...`), the real Stripe SDK rejects it, the throw escapes the handler, and the client gets a generic 500 |
| Severity | 1 |
| Status | Open, confirmed |

Root cause: the build mixes a stub (`createPaymentIntent`/`confirmPaymentIntent` return
`pi_mock_*`) with a real SDK call in the failure path (`stripeService.createRefund`). The
refund cannot succeed, so the documented 400 is unreachable. Consequence for the test basis:
FR-5.4 cannot be judged until the refund path is stubbed too. The state outcome is still
observable and is asserted by the check below.

Confirmation testing (performed, recorded here because it is the evidence the register asks
for): after the failed confirmation the two seats are still `locked` (not `booked`) and the
ticket is still `pending` - no seat was double-sold, so the damage is the wrong status code and
the missing refund record, not lost inventory.

---

## D-16 - `Payment.status` cannot store the `refunded` value the controller writes (finding G3, executed)

| Field | Value |
|---|---|
| Requirement | FR-5.6 (payment state model) |
| Test | Component check on the schema (in the catalogue this sits under the state model, not a numbered TC) |
| Steps | `Payment.create({... status: 'refunded' })` |
| Expected | The state model in the design lists a refunded payment state |
| Actual | `ValidationError: status: 'refunded' is not a valid enum value`; the enum is `pending, paid, failed` |
| Severity | 2 |
| Status | Open |

Root cause: `models/Payment.js` enum was never extended when the refund handling was added to
`paymentController`. Any code path that tries to persist `refunded` throws instead of storing
it, which is what turns D-15 into a 500 rather than a 400.

---

## D-17 - Two different confirmation endpoints with different oracles (finding G2, inspected)

| Field | Value |
|---|---|
| Requirement | FR-5.2, FR-5.3 |
| Test | TC-I-05 and TC-S-04 use the documented path (`/api/payments/confirm`) |
| Steps | `POST /api/bookings/confirm` with a ticket id, no payment involved |
| Expected | One documented confirmation path |
| Actual | `/api/bookings/confirm` marks the ticket booked and the seats booked without checking any payment; `/api/payments/confirm` verifies the gateway first |
| Severity | 2 |
| Status | Open, accepted as documented behaviour in the approval package (5/G2) |

Root cause: the booking controller grew a confirmation step before payments were added, and
the payment controller added a second one. The client uses the payment path; the other is dead
code that still works, which means a booking can be confirmed without paying.

---

## D-18 - The public promo check is case-sensitive while booking is not (finding G7, executed)

| Field | Value |
|---|---|
| Requirement | FR-4.8 |
| Test | Manual check during suite development; not a catalogue case |
| Steps | `POST /api/promocodes/apply {"code":"test10"}` for a stored `TEST10` |
| Expected | Consistent with FR-4.2: accepted |
| Actual | 404 "Invalid code". The model stores the code upper-cased, and the check queries with the raw input, so a lower-case code never matches |
| Severity | 3 |
| Status | Open |

Root cause: `promoCodeController.applyPromoCode` calls `PromoCode.findOne({ code })` with the
input as typed; the booking path upper-cases first. One-line fix (`code.toUpperCase()`).

---

## D-19 - Unauthenticated endpoints expose other users' data (finding G9, inspected)

| Field | Value |
|---|---|
| Requirement | FR-7.4 (recorded as a defect, not as an accepted requirement) |
| Test | Inspection of `notificationRoutes.js`, `searchHistoryRoutes.js`, `aiConversationRoutes.js`, `ticketRoutes.js` (`/recent`) |
| Steps | `GET /api/notifications/user/<any id>` with no token; `GET /api/bookings/recent` with any logged-in user |
| Expected | 401 without a token; own data only |
| Actual | Notifications and search history answer without a token; `/api/bookings/recent` returns every user's bookings to any logged-in user |
| Severity | 2 |
| Status | Open, needs an instructor decision per 4.8 RK-5 |

Root cause: those routers were written without the `protect` middleware, and the recent-bookings
handler was written for the admin dashboard but mounted under the user-facing booking router.

---

## D-20 - `generateShowSeats` cannot satisfy the Seat schema (found while building the suite)

| Field | Value |
|---|---|
| Requirement | FR-3.2 (second generation path) |
| Test | Component check on `utils/seatGenerator.js` |
| Steps | `POST /api/seats/generate` as an admin, or call `generateShowSeats(showId, 3, 4)` |
| Expected | Seats created with row and seat labels, like the lazy path |
| Actual | `ValidationError: Seat validation failed: row_label: Path 'row_label' is required., seat_label: Path 'seat_label' is required.` - the function writes only `row` and `column` |
| Severity | 3 |
| Status | Open |

Root cause: the lazy generator in `bookingController` was updated for the richer Seat schema and
this older admin path was not. Nobody calls it, so the defect is invisible in the product.

---

## Summary

| ID | Requirement | Test reference | Severity | Status |
|---|---|---|---|---|
| D-14 | FR-2.2 | TC-I-08 | 2 | Open |
| D-15 | FR-5.4 | blocked case in the catalogue | 1 | Open, confirmed |
| D-16 | FR-5.6 | schema check | 2 | Open |
| D-17 | FR-5.2/5.3 | TC-I-05, TC-S-04 | 2 | Open |
| D-18 | FR-4.8 | manual | 3 | Open |
| D-19 | FR-7.4 | inspection | 2 | Open |
| D-20 | FR-3.2 | component check | 3 | Open |

D-14, D-15 and D-16 are the three that were root-caused in full above. No fix is committed in
this build, so there is no confirmation/regression pair to report yet; the TDD branch covers
FR-4.7, which is a missing rule rather than a defect.
