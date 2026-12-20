# CSC411 Test-First Development - Tazkarty

**Document ID:** CSC411-TDD-01
**Version:** 1.2 (BDD executed; wording aligned with the CI document; branch merged into main)
**Date:** 20 December 2026
**Prepared by:** test lead, from the branch evidence produced by the automation and performance engineer
**Feature:** server-side enforcement of the ten-seat booking limit (FR-4.7)
**Branch:** `feature/server-seat-limit`, five commits from `1dc6485` to `a5f3c17`, regression at `6d2d903`, merged fast-forward into `main`

---

## 1. The rule, and why the server had to learn it

The product allows at most ten seats in one booking. Before this branch, only the client knew that: `seat-selection.ts` stopped the user at ten and `environment.ts` carried the number, while `POST /api/bookings` accepted any number of seat ids a caller cared to send. The client is not the system's boundary, so the rule was not enforced at all against a crafted request or a second client.

That is the missing requirement MR-01 in the requirements review, and the defect D-13 in the register. The feature adds the rule where it belongs, in the API, and makes the two hold paths agree.

## 2. How the work was ordered

Three things happened in this order, and the order is the point:

1. The acceptance cases were committed before any implementation existed, so the contract was written down while it could still be argued about.
2. Each production change was made only after a test that failed for the right reason.
3. A regression run on the branch closed the loop against the catalogue.

## 3. Acceptance cases committed first

| ID | Committed at | State at commit time |
|----|--------------|----------------------|
| AC-4.7-a | `1dc6485` | Red: no implementation existed |
| AC-4.7-b | `1dc6485` | Red: no implementation existed |
| AC-4.7-c | `1dc6485` | Red: no implementation existed |

The three cases state the acceptance conditions for the rule: the boundary at ten seats, the rejection at eleven, and the same rule on the seat-hold path. Their exact wording lives with the suite; the cycles below are the record of what it took to make them pass.

## 4. The three cycles

| Commit | Cycle | What was expected | What happened |
|--------|-------|-------------------|---------------|
| `faa5e0e` | RED, cycle 1 | TC-TDD-01: eleven seats answer 400 | Answered 201. The API booked eleven seats: the defect reproduced in a test |
| `5303988` | GREEN, cycle 1 | The guard rejects more than ten | Guard added. TC-TDD-02 then went red: the first cut compared `>= 10`, so exactly ten seats were refused |
| `4e561d7` | GREEN, cycle 2 | Ten accepted, eleven refused | Comparison corrected to `> limit`, the limit named as a constant. Both boundary cases pass |
| `a5f3c17` | GREEN, cycle 3 | The rule holds on every path that takes seats | TC-TDD-03 was written first and went red: the seat-hold path took eleven seats and answered 200. The guard moved into `backend/src/utils/seatLimit.js` and both hold paths now call it |
| `6d2d903` | Regression | The new rule breaks nothing | 33 tests: 32 pass, 1 skipped, the catalogue of that moment unchanged. Re-run on `main` after the coverage-gap cycle: 53 tests, 52 pass, 1 skipped |

### 4.1 What each cycle actually caught

**Cycle 2 caught an off-by-one that no review would have caught.** The first implementation is the one most people write: `>= 10`. It satisfies "no more than ten" in the author's head and refuses a legal ten-seat booking in the code. The boundary case existed before the guard did, which is the only reason the mistake surfaced in the same minute it was made rather than in acceptance.

**Cycle 3 caught a second entry point.** The first fix covered the booking path only. A second path takes seats too (the seat hold), and it still accepted eleven. A single happy-path test would have called the feature done after cycle 2. This is the argument for the state model in the design: the same rule has to hold in every transition that reaches the state, not only on the route the client uses.

## 5. Behaviour-driven scenarios

Three Given-When-Then scenarios were written with `jest-cucumber` to state the rule in the language of the product rather than of the code. The HTTP-level version of the BDD scenarios was abandoned and its files removed; the direct-rule version runs green, three scenarios, in the same suite. The way they got there is worth recording, because the first route was abandoned for a reason and the second one has a limit that has to be stated with the result.

| Scenario set | Status | Where it runs |
|--------------|--------|---------------|
| Three scenarios for FR-4.7 | **Executed, 3 of 3 passing, under one second** | The same Jest suite as the catalogue, as its own project |
| The HTTP attempt | Abandoned and its files removed | Recorded in section 5.1 and in the branch history |

### 5.1 Why the HTTP version was abandoned

The first version drove the rule through HTTP. Its step file built the request URL by joining a base that already ended in `/api` with `/api/seat-lock/lock`, so the request went to `/api/api/seat-lock/lock` and Express answered 404. The project then failed to finish rather than failing on an assertion, which is the worse of the two failure modes: nothing said what was wrong, and the suite hung. The files were removed rather than left in the tree; the failure survives in the branch history and in this section.

Two things are worth taking from that. The double prefix is the kind of mistake a helper function invites when the base and the path are assembled in two places; and a step definition that never resolves its promise reports as a hang, not as an error, so the first thing to check is the request URL, not the scenario.

### 5.2 What replaced it

The scenarios now call the rule directly through `backend/src/utils/seatLimit.js`, the module the production code uses. Three scenarios, three passing, under a second, inside the same suite as everything else. That is a real execution of the rule, and it is not the same thing as an execution of the HTTP path: the scenarios prove the limit itself, while TC-TDD-01, TC-TDD-02 and TC-TDD-03 prove that both hold paths reach it over HTTP. Between the two, the rule is covered at the level it lives and at the level a caller meets it.

## 6. Defect outcome

D-13, "the server does not enforce the ten-seat limit", is fixed, verified and merged. The branch went into `main` as a fast-forward, 49 commits, and the suite was re-run there: 6 suites, 53 tests, 52 passed and 1 skipped, the three BDD scenarios included in that count.

The functional cycle recorded in the completion report was executed on `1d258a0`, before the merge, which is why the catalogue and the traceability matrix record the pre-fix behaviour for FR-4.7. On `main` the same cases behave as the branch showed: the client limit still stops the user at ten, and the API now refuses eleven on both paths that take seats.

## 7. What is still weak

The limit now exists twice: `environment.ts` in the client and `seatLimit.js` in the API. The two agree at ten today, and nothing keeps them agreeing. The honest fix is for one to be generated from the other, or for the client to read the limit from the API at start-up. Until then a change in one place is a silent drift, and the case that would catch it is an integration test that asks the API for the limit and compares it with the client constant. That case is not in the catalogue.
