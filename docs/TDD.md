# Test-first development: the server-side ten-seat limit (activity E)

Feature under test-first development: **FR-4.7**. The rule says a booking holds at most ten
seats; in this build only the Angular client enforces it (`environment.ts`
`maxSeatsPerBooking: 10`, `seat-selection.ts` blocks an eleventh selection) and the API accepts
any number. Finding G8 in the approval package, D-? in the design register.

Branch: `feature/server-seat-limit`. Every cycle below is a separate commit: test first (red),
then the smallest change that makes it pass (green), then the tidy-up (refactor).

## Acceptance cases agreed before any code (ATDD)

Written and committed before the first failing test, so the code answers to them.

**AC-4.7-a - A visitor may book up to ten seats.**
Given a show with at least eleven free seats and a signed-in visitor,
when the visitor submits a booking for ten seats,
then the API accepts it (201), ten seats become `locked` and the ticket total is ten times the
show price.

**AC-4.7-b - An eleventh seat is refused, with nothing held.**
Given the same show and visitor,
when the visitor submits a booking for eleven seats,
then the API answers 400 with a message that names the ten-seat limit, no seat is left `locked`
by that visitor and no ticket is created.

**AC-4.7-c - The rule is the same on every path that holds seats.**
Given a signed-in visitor and eleven seat ids,
when the visitor calls the parallel seat-hold endpoint `POST /api/seat-lock/lock`,
then it answers 400 with the same limit message and holds nothing, so a client cannot bypass the
booking path to hold an unlimited number of seats.

## Cycles

Each cycle is three commits on this branch: red (a failing test and its transcript), green (the
smallest change that passes it, with its transcript) and refactor (no behaviour change, suite
still green, transcript). Transcripts live in `testing/results/tdd/`.

| Cycle | Red | Green | Refactor |
|---|---|---|---|
| 1 the basic rule | TC-TDD-01: eleven seats refused | guard in `createBooking` | limit named as a constant |
| 2 the boundary | TC-TDD-02: exactly ten accepted | comparison corrected | guard extracted into a named predicate |
| 3 the second entry point | TC-TDD-03: seat-hold path refuses eleven | guard added to `lockSeats` | limit defined once in `utils/seatLimit.js`, used by both |

The BDD scenarios are in `testing/bdd/` and are described at the end of this document.
