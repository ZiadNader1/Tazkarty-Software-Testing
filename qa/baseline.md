# CSC411 | Expected behavior before execution
Source baseline 1d258a01c5fc5c9e0924a6f01fad9263a81a76b1. Scope approved per team. Based on README, activity and state diagrams and public routes. Numeric bounds adapted from data schemas already consulted. These are test team expectations, not a claim of blind derivation or stakeholder sign-off on individual rules.

FR01 Catalog returns the seeded event by ID and rejects a missing event.
FR02 Show availability must exclude booked or actively held seats.
FR03 An authenticated customer may hold an available seat. Another customer cannot take it. No anonymous holds.
FR04 The holder may release a hold. Expired holds become available. A booked seat cannot be held. Payment confirmation (simulated fixture) defines booked state.
FR05 An existing in-date active offer below quota gives its stated percentage. Reject if any condition fails. Eligible customers only for restricted offers.
FR06 Ratings must be whole stars 1 through 5. Proposed integer rule pending confirmation.
FR07 Discount percentage must lie within 1 through 100 inclusive.
FR08 A signed-in reviewer can create, read, edit and remove their review. Invalid inputs should yield 4xx and leave data intact.
FR09 A proposed quote helper shall calculate discounted totals, round half up to cents and reject invalid amounts or discounts.

Black-box selection before controller review
* CAT1/2 real and absent IDs. SEAT1/2/3 fresh, pending, booked. HOLD1/2/3 owner, competitor, guest. REL1/2 release and timeout. Simulate booking setup separately from payment.
* EP and BVA on integer grid. R [0,1,2,4,5,6] and fraction 2.5. P [0,1,2,99,100,101]. Low/high invalid, endpoints and inner neighbors valid. Fraction invalid for stars only.
* D000..D111 encode active, within period, quota remaining. All 8 feasible with independent fixtures. Only 111 accepts. Also test future start, unknown code, allowed/excluded users.
* Story scenarios. Customer discovers event and holds a seat. Owner releases it for another customer. Shopper receives valid discount and expired offer fails.
* Performance gate before measurement. Local GET /api/events/:id at 1, 10, 30 users (baseline, group, burst), twice each for 12 seconds, fixed 0.2 s wait, spawn 30/s. Each run p95 <= 300 ms, failures <1%, throughput >= 3 requests/s per user, nonempty sample. Short capacity probe only.
