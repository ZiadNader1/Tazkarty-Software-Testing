# CSC411 Risk Register - Tazkarty

**Document ID:** CSC411-RR-01
**Version:** 1.0
**Date:** 20 December 2026
**Owner:** test lead
**Related:** test plan CSC411-TP-01, section 14

Scoring: likelihood L and impact I are each rated 1 (low), 2 (medium) or 3 (high). Priority P = L x I, where 6 to 9 is high, 3 to 5 is medium and 1 to 2 is low. The testing response is the activity that reduces the risk or produces evidence about it; it is not a general mitigation for the product.

| ID | Risk | Type | L | I | P | Testing response | Early warning | Req. |
|----|----------------------------------|------------|---|---|---|------------------------------|--------------------|------------|
| RK-01 | Two users hold the same seat because the hold is not atomic: no transaction and no unique index on (show, seat) | Concurrency / data integrity | 2 | 3 | 6 | Integration test with two authenticated clients on one seat; system test with two browser contexts; assert stored seat documents, not only responses | Both requests return 201 for the same seat | FR-3.3, FR-3.4 |
| RK-02 | A failed step in booking leaves seats locked or a half-written ticket, because multi-document transactions are disabled | Data integrity | 3 | 2 | 6 | Inject a failure at each step (invalid promo after seats are locked, payment record failure) and assert seat and ticket state afterwards | Seats stay locked after a 400 response | FR-3.4, FR-4.2 |
| RK-03 | The refund path cannot succeed as written, so FR-5.4 and FR-6.2 cannot be judged: payment status `refunded` is outside the schema enum, and the lock-expired branch calls a real Stripe refund with a mock intent id | Functional / environment | 3 | 3 | 9 | Confirm the defect first with a direct call, then test the surrounding state machine and record the requirement as blocked on the fix | 500 with a Mongoose validation error, or a Stripe "no such payment_intent" error | FR-5.4, FR-6.2 |
| RK-04 | The stubbed payment gateway hides real gateway behaviour: every intent succeeds | Environment / oracle | 3 | 2 | 6 | State the limitation in every payment result; test only the state machine around the stub, including a forced failure through the webhook handler | No path in the suite ever produces a declined card | FR-5.2, FR-5.6 |
| RK-05 | Endpoints that return other users' data without a token inflate the defect count and blur the release decision | Security / access control | 3 | 2 | 6 | Log each as a defect with evidence, then agree with the instructor whether access control is part of the recommendation | Any 200 response to an unauthenticated request for another user's data | FR-7.1, FR-7.4 |
| RK-06 | Time-dependent rules make the suite slow or flaky if tested by waiting | Test execution | 2 | 2 | 4 | Set stored timestamps instead of waiting; run the time-based cases against a fixed clock offset | Cases that pass only on a fast machine | FR-3.1, FR-6.2, FR-1.4 |
| RK-07 | Seat fixtures drift because seats are created lazily on the first availability call, and config-based seats get approximate row and column values | Test data | 2 | 2 | 4 | Fix the hall geometry before the first call; reset between suites; assert on seat ids rather than order | Different seat counts between runs | FR-3.2 |
| RK-08 | The deployed API stays down, so only a local instance exists and the test machine is the reference environment | Environment | 3 | 1 | 3 | Local instance is the SUT; record the limitation; keep the fixture scripted so the run reproduces from a clean checkout | Render still timing out at the next probe | all |
| RK-09 | Two confirmation endpoints give two different oracles for one requirement (`/api/bookings/confirm` skips the payment check) | Requirements / oracle | 2 | 2 | 4 | Test the documented path (`/api/payments/confirm`) and log the other as a defect; never mix them in one case | A booking marked paid without a payment record | FR-5.2, FR-5.3 |
| RK-10 | Load results are distorted because the generator, the API and the database share one machine | Performance | 2 | 2 | 4 | Fixed load profile, three repeats per level, report the spread rather than a single number, state the limitation | p95 that swings by more than 30 percent between repeats | O4 |
| RK-11 | Known vulnerable dependencies (22 in the API, 55 in the client, including 3 and 6 critical) are shipped, and some are reachable from user input | Security / dependencies | 3 | 2 | 6 | Record the audit output as evidence; identify which advisories touch runtime code (multer, body-parser, express-rate-limit, mongoose) rather than build tooling; report as a release-condition risk | Audit total unchanged after a fix attempt | - |
| RK-12 | Unescaped user input reaches `new RegExp` in the search filters, so a malformed pattern returns 500 and a crafted pattern can stall the API | Robustness / security | 3 | 2 | 6 | Integration case with an unbalanced bracket and a nested-quantifier pattern; assert 400 and a bounded response time | 500 on `?search=(`, or a request that does not return within the timeout | FR-2.2, FR-2.3 |

## Risks ranked by priority

| Priority | Risks |
|----------|-------|
| High (6-9) | RK-03, RK-01, RK-02, RK-04, RK-05, RK-11, RK-12 |
| Medium (3-5) | RK-06, RK-07, RK-09, RK-10, RK-08 |

## Notes on the two highest risks

**RK-03** is the only risk that blocks a requirement rather than a test. The approval package documents the expected behaviour of the lock-expired refund (400, seats released) and the code cannot produce it: `paymentController.confirmPayment` sets `payment.status = "refunded"` while `models/Payment.js` allows only `pending`, `paid` and `failed`, and before that it calls `createRefund` with a mock intent id, which the real Stripe SDK rejects. The test is written and stays blocked until either the schema or the refund call is fixed. Reporting it as "failed" would blame the requirement for a defect.

**RK-01** is the highest-value functional risk because it is the one a user would feel: a seat sold twice. It cannot be excluded by reading the code, because the code looks correct per request and only fails under concurrency. It is therefore tested twice, once at integration level with two clients and once at system level with two browser contexts.

