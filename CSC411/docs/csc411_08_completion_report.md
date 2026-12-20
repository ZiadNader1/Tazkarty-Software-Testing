# CSC411 Test Completion Report - Tazkarty

**Document ID:** CSC411-CR-01
**Version:** 1.4 (final: every section written; the signature and the author's own reflection paragraphs are the only items outside this document)
**Date started:** 20 December 2026
**Owner:** test lead
**Status:** every measurement is recorded: execution results (3, 4, 5, 6.1), performance (7), coverage (6.2), the test-first feature (4.1, CSC411-TDD-01) and the CI evidence (CSC411-CI-01). The go/no-go decision (11.2) is written and awaits the signature criterion 7 asks for

This report closes the test cycle. It states what was tested, what the results were, what remains unknown, and whether the system should be released. Everything that is not yet measured is marked **TBD** and has the source that will fill it, so the report cannot be signed with an empty claim.

---

## 1. Document control

| Item | Value |
|------|-------|
| System under test | Tazkarty, commit `1d258a0` |
| Environment | Local. Execution and performance runs: Node 22.24.0, Express 4, Mongoose 7, MongoDB 8.3.16 in-process, API on port 5000. Delivery stack in the repository: Node 20 image, MongoDB 6, Angular client on port 4200 |
| Requirement baseline | FR-1.1 to FR-7.4 (48 requirements), approved 20 December 2026 |
| Test basis documents | Test plan CSC411-TP-01, test design CSC411-TD-01, test case catalogue CSC411-TC-01, traceability CSC411-TM-01 |
| Cycles executed | One functional cycle, 20 December 2026 at 05:28 UTC, 30 cases against the local instance (Jest); one performance cycle, six Locust runs of 15 s; one coverage run (c8); the TDD cycles and three BDD scenarios on `feature/server-seat-limit`; one CI green run and one controlled failing run; one confirmation run on `main` after the merge (6 suites, 36 tests, 35 passed, 1 skipped) |
| Report prepared by | test lead |
| Distribution | course instructor |

## 2. Executive summary

The system was tested as planned. All 30 designed functional cases ran against the local instance: 28 passed, one failed and one was blocked by the test environment rather than by the product. The performance experiment met all four criteria with a wide margin, the worst p95 being 61 ms at 30 users against a 1500 ms budget and no error in 2587 requests. Coverage of the two white-box functions went from 0 to 100 percent once the component cases ran. Sixteen defects are in the register, four of them critical: payment is simulated, a booking can be confirmed without payment, anyone who can reach the API can create an admin account, and a database credential sits in the repository. The test-first feature is merged into `main`, where the suite re-ran at 36 tests with 35 passing, and it closes D-13. The CI pipeline runs on every push, with a green run and a controlled failing run both recorded. Every criterion that can be met on evidence is met or has a stated reason, and the recommendation is a conditional go scoped to course use.

In points:

- Planned coverage: 30 functional cases across four levels, a performance experiment at three load levels, and two white-box functions.
- Executed: 30 of 30. 28 pass, one fails (TC-I-08, defect D-14) and one is blocked by the test environment (TC-C-10, which needs the Angular runtime).
- Performance: AC-P1 to AC-P4 all met. Throughput rises from 2.0 to 62 req/s as users go from 1 to 30, p95 stays between 18 and 61 ms, and no request in 2587 took longer than 287 ms.
- Coverage: `PromoCode.js` reports 0 percent of functions covered while only the system cases run, and 100 percent of statements, branches and functions once TC-C-01 to TC-C-07 are added. The backend overall sits at 41.59 percent of statements, which is scope, not a gap: 13 of 48 requirements are out of scope by design.
- Defects found: 16 in the register, 4 of them S1 and 5 S2. Thirteen were raised before execution (D-01 to D-13), one came from execution (D-14) and confirms what the static analysis predicted, one was found while building the suite (D-15), and one is the committed database credential (D-16). One is closed (D-13, fixed and merged), fifteen are open.
- Test-first development: three acceptance cases committed before any code, three red-green-refactor cycles, a regression run of 33 tests, and three BDD scenarios passing in the same suite. The boundary case caught an off-by-one in the first guard and the third cycle caught a second entry point. The BDD scenarios drive the rule through the module the production code uses; TC-TDD-01 to TC-TDD-03 cover the same rule over HTTP.
- CI: a green run of 5 projects and 33 tests, and a controlled failing run over the same selection that stopped at the failed assertion with a non-zero exit and exported no results table. Both are recorded on GitHub Actions with run URLs, after two commits fixed a missing build step that would have made the first workflow fail on a clean checkout.
- Still open: the countersignature criterion 7 requires, and the author's own reflection paragraphs. Nothing else in the package is outstanding.
- Recommendation: GO WITH CONDITIONS, scoped to course use, with the conditions in 11.2.

## 3. Scope delivered against scope planned

| Planned | Delivered | Difference and reason |
|---------|-----------|-----------------------|
| F1 Event and show discovery | Yes - 3 cases executed: 2 pass, 1 fail (D-14) | One case fails on a crafted search string; the rest of the feature behaves as specified |
| F2 Seat map and timed hold | Yes - 9 cases executed: 8 pass, 1 blocked | TC-C-10 needs the Angular runtime and runs in the client suite instead |
| F3 Booking, price and promo discount | Yes - 9 cases executed, all pass | The 10-seat limit remains client-side only (D-13, the TDD feature) |
| F4 Payment confirmation and QR ticket | Yes - 4 cases executed, all pass | The lock-expired confirmation variant stays blocked by D-04, as designed |
| F5 Cancellation and refund | Yes - 5 cases executed, all pass | Passes against the stub payment path; the real refund path is still broken (D-04) |
| Identity and access control (support) | Yes - 6 cases executed, all pass | Access-control rules that are missing from the code are carried as defects D-06 and D-10, not as passes |
| Performance experiment, 3 load levels | Yes - six runs, two per level, all four criteria met | AC-P1 to AC-P4 met with margin. Two repeats per level instead of the three the plan assumed; the deviation and its effect are stated in section 7 |
| TDD feature with 3 cycles | Yes - merged into `main` | Three cycles with their red states, three BDD scenarios passing, a regression run of 33 tests and a confirmation run on `main` of 36. D-13 is closed. The functional cycle below was executed on `1d258a0` before the merge, which is stated wherever it matters (CSC411-TDD-01) |
| CI pipeline with green and red runs | Yes - workflow, green run and controlled failing run | `.github/workflows/ci.yml` with both transcripts under `docs/ci/`; the limits (no client build or test, no client lint, lint reported not enforced) are stated in CSC411-CI-01 section 7 |

Out-of-scope items are listed in the test plan, section 4.2. Any item that moved between planned and delivered is recorded here with the reason, not silently dropped.

## 4. Execution summary

| Level | Planned | Executed | Passed | Failed | Blocked | Not run | Pass rate |
|-------|---------|----------|--------|--------|---------|---------|-----------|
| Component | 12 | 12 | 11 | 0 | 1 | 0 | 100 percent |
| Integration | 9 | 9 | 8 | 1 | 0 | 0 | 89 percent |
| System | 6 | 6 | 6 | 0 | 0 | 0 | 100 percent |
| Acceptance | 3 | 3 | 3 | 0 | 0 | 0 | 100 percent |
| **Total** | **30** | **30** | **28** | **1** | **1** | **0** | **97 percent** |

Pass rate is passed divided by passed plus failed; a blocked case is neither. Blocked cases name their cause: TC-C-10 is blocked by the test environment, not by the product (the hold countdown reads Angular signals, which Jest cannot provide, so the case runs in the client suite), and the lock-expired refund variant stays blocked by D-04, whose refund path cannot succeed against the stub.

### 4.1 Regression run after fixes

| Defect fixed | Confirmation test | Regression set executed | Result |
|--------------|-------------------|-------------------------|--------|
| D-13, the server did not enforce the ten-seat limit | TC-TDD-01, TC-TDD-02, TC-TDD-03: eleven seats answer 400, ten answer 201, and the hold path obeys the same rule; plus the three BDD scenarios for the same rule | Branch at `6d2d903`: 33 tests, 32 pass, 1 skipped, catalogue unchanged at 28 pass, 1 fail, 1 blocked. After the fast-forward merge into `main`: 6 suites, 36 tests, 35 pass, 1 skipped, the three BDD scenarios included | Fixed, verified and merged. The functional cycle in section 4 ran on `1d258a0` before the merge, so the catalogue records the pre-fix behaviour while `main` does not |

The confirmation tests were written first and failed for the right reasons before the fix: TC-TDD-01 answered 201 where it expected 400, and TC-TDD-03 showed the hold path taking eleven seats. The one skipped test in every run is TC-C-10, the Angular-runtime case; the BDD scenarios are executed and green, as CSC411-TDD-01 section 5 records.

## 5. Defect summary

| Severity | Raised | Closed (fixed, verified, merged) | Open |
|----------|--------|----------------------------------|------|
| S1 Critical | 4 | 0 | 4 |
| S2 Major | 5 | 1 | 4 |
| S3 Minor | 6 | 0 | 6 |
| S4 Trivial | 1 | 0 | 1 |
| **Total** | **16** | **1** | **15** |

Sixteen defects are in the register: D-01 to D-13 raised before execution from the code review and the static analysis, D-14 raised by execution (TC-I-08), D-15 found while building the suite (the admin seat generator), and D-16, a database credential committed in two backend scripts, raised by the second static analysis run and verified in the clone. D-13 is the one closed row: fixed on `feature/server-seat-limit`, verified by TC-TDD-01 to TC-TDD-03 and the three BDD scenarios, merged into `main` as a fast-forward, and confirmed there by the 36-test run. It was still open on `1d258a0`, the commit the functional cycle in section 4 was executed against, which is why the catalogue records the pre-fix behaviour for FR-4.7 and the matrix says so. Nothing else has been fixed, so the open count is what a release decision has to carry.

### 5.1 Root cause analysis of the most serious defects

**D-04 - the refund path cannot succeed.** Two independent causes meet in one branch. The payment status `refunded` is not in the schema enum, which lists only `pending`, `paid` and `failed`, so persisting it raises a validation error. And the failure path calls the real Stripe SDK with a stubbed `pi_mock_` intent id, which the SDK rejects, so the throw escapes the handler and the client gets a generic 500. Both come from the same decision to stub payment intents while leaving the refund code real, and from a status list that was never extended when refunds were added. Execution confirmed both halves and added the evidence that matters: after the failed confirmation the two seats were still locked and the ticket still pending, so no seat was double-sold. The damage is the wrong status code and the missing refund record, not lost inventory.

**D-05 - confirmation without payment.** Two confirmation routes exist because the booking flow was written before the payment flow, and the older route was never removed. `/api/bookings/confirm` builds the ticket state directly from the request instead of from a gateway result, so a ticket id is enough to mark a booking paid. The client uses the payment route; the older route is dead code that still works, which is why it survived review.

**D-16 - a database credential is in the repository.** Two debug scripts at the backend root (`generate-seats.js`, `fix-shows.js`) each carry a complete `mongodb+srv://` URI with the user and password written inline, pointing at a live Atlas cluster, instead of reading `MONGO_URI` from the environment like the rest of the backend. The root cause is the same one that produced the other dead scripts: a one-off repair written at the console, saved next to the application and never cleaned up, in a project with no ignore list and no secret scan. Deleting the files does not undo it. Commit `a2cfb35` cleaned both scripts and made them read `MONGO_URI` from the environment, so the tested tree no longer carries the string, but the password is still in the git history of a repository that is now public, and rotating or deleting that old Atlas database user is the only real remedy.

**D-02 - malformed search returns 500.** Search input is passed to `new RegExp` without escaping, and the controller's catch-all converts the syntax error into a 500. The same construction is used for the `team` and `stadium` filters because the code was copied between handlers, so the defect is repeated. Execution turned the prediction into D-14 with a failing case behind it.

### 5.2 Crosswalk to the second register

The executable half of the project keeps a second register, numbered DEF-01 onwards. One defect is one row here, so those entries were matched against the existing rows instead of being appended as new ones. Two of the eight were new to this register: the seat generator and the committed credential.

| Second register | Its title | This register | Basis for the match |
|----------|-------------|--------|---------------------|
| DEF-01 | Malformed search pattern returns 500 | D-14 | First execution defect; numbered D-14 in every document, and the DEF number is not used in this register |
| D-15 | Expired hold at confirmation returns 500 instead of 400 | D-04 | Same root cause: a stubbed intent id passed to the real refund call. Execution confirmed it and supplied the inventory check |
| D-16 | `Payment.status` cannot store `refunded` | D-04 | The second half of the same root cause, on FR-5.6. Kept as one row because one fix closes both |
| D-17 | Two confirmation endpoints with different oracles | D-05 | Same defect. Severity differs: the second register rates it 2, this report rates it S1 because a booking can be confirmed without payment |
| D-18 | Public promo check is case-sensitive | D-07 | Same defect, now confirmed by execution: `test10` returns 404 for a stored `TEST10` |
| D-19 | Unauthenticated endpoints expose other users' data | D-10 | Same defect, with the four routers named and a token-less request as evidence |
| D-20 | `generateShowSeats` cannot satisfy the Seat schema | D-15 | New to this register, added with the evidence from that register |
| SA-04 | Debug scripts carry a hardcoded Atlas URI | D-16 | New to this register. The second static analysis run found it; it was verified in the clone at `1d258a0` before the row was written |

## 6. Coverage

### 6.1 Requirement coverage

| Status | Count | Percentage of 48 |
|--------|-------|------------------|
| Covered and executed | 30 | 62 percent |
| Covered, not executed | 0 | 0 percent |
| Partial | 3 | 6 percent |
| Blocked | 2 | 4 percent |
| Not covered, justified | 13 | 27 percent |

The thirteen uncovered requirements and the reasons are listed in the traceability matrix, section 4. They are the identity lifecycle, three administrative behaviours, the parallel seat-lock API, the public promo check, the webhook, deleting bookings and the access-control rule that does not exist in writing.

### 6.2 Code coverage of the two chosen functions

Coverage was measured with c8 over V8 data, because Jest cannot instrument this project's native ESM build. Scope is `backend/src`, plus the one client module the catalogue exercises. "Before" is the run that executes the integration, system and acceptance cases only; "after" adds the component cases.

| Target | Metric | Before | After | Gap and why |
|-----------------|--------|--------|-------|-------------|
| `models/PromoCode.js` (holds `isValid` and `canBeUsedBy`) | statements | 87.67 percent | 100 percent | none |
| `models/PromoCode.js` | functions | 0 percent | 100 percent | before, neither method was ever called: no case outside the component level touched the model |
| `models/PromoCode.js` | branches | not reported for the file alone | 100 percent | none |
| `core/logic/seat-validation.ts` (client, holds `validateNoOverlaps`, `validateUniqueIds`, `validateAll`) | statements | 0 percent | 80 percent | `validateAll` is never called, and the early-return guards inside the two validators are not reached by a valid configuration |
| same | branches | 0 percent | 91.66 percent | as above |
| same | functions | 0 percent | 75 percent | `validateAll` |
| `backend/src` overall | statements / branches / functions | 41.59 / 66.46 / 13.81 percent | same | scope: 21 route groups, of which five features and identity are under test |

The statement figure before the component cases is the instructive one. 87.67 percent of `PromoCode.js` runs because the module is loaded and its top-level code executes, while 0 percent of its functions run. A reader looking at statements alone would conclude the promo rules were covered; the function counter and the uncovered lines (55 to 61 and 65 to 66, the two methods) are what show they were not. The same reading applies to the client module, where nothing imported it at all before TC-C-08 and TC-C-09.

Per file, after the full catalogue, for the modules the five features actually reach:

| File | Statements | Branches | Functions |
|------|------------|----------|-----------|
| `models/PromoCode.js` | 100 percent | 100 percent | 100 percent |
| `controllers/paymentController.js` | 53.61 percent | 23.52 percent | 25 percent |
| `controllers/bookingController.js` | 49.43 percent | 55.55 percent | 62.5 percent |
| `middleware/authMiddleware.js` | 65.3 percent | 40 percent | 50 percent |
| `utils/validators.js` | 67.4 percent | 100 percent | 22.22 percent |

The backend overall figure is low and should not be read as a testing failure. Thirteen of 48 requirements are out of scope by design, and the features they belong to (admin, analytics, trains, AI, reviews, stadiums) carry most of the untested code: those modules are imported by the app and never called by a test.

A caution that belongs in the conclusion: full branch coverage of these functions would not show that the rules are right. `validateNoOverlaps` compares seat centres with a 25-unit threshold that has no unit and no product decision behind it, so a suite can be complete against a rule nobody agreed.

## 7. Performance results

The experiment ran on 20 December 2026 with Locust 2.x in headless mode against the local API (`testing/performance/locustfile.py`; raw CSVs per run in `testing/performance/results/`). Six runs, two per load level, 15 seconds each. The load profile is read-heavy visitor traffic: `/api/events` at weight 5, seat-map availability at 3, `/api/shows` at 2, and one booking write at 1 that treats 400 "seat not available" as a business answer rather than a failure.

Login is deliberately outside the profile. `loginLimiter` allows five attempts per IP per 15 minutes (FR-1.7), so a load test that logged in would measure the rate limiter rather than the system; a token is injected instead.

### 7.1 Criteria, fixed before the run

| ID | Criterion |
|----|-----------|
| AC-P1 | p95 response time below 500 ms at 1 and 10 users, below 1500 ms at 30 users |
| AC-P2 | server error rate (5xx) below 1 percent at every level |
| AC-P3 | throughput grows with the user count, with no plateau below 30 users |
| AC-P4 | no single request takes longer than 5 s |

### 7.2 Results

| Load level | Run | Requests | Throughput (req/s) | p95 (ms) | Failures |
|------------|-----|----------|--------------------|----------|----------|
| 1 user | 1 | 30 | 2.0 | 23 | 0 |
| 1 user | 2 | 35 | 2.4 | 18 | 0 |
| 10 users | 1 | 330 | 22.3 | 24 | 0 |
| 10 users | 2 | 311 | 21.0 | 25 | 0 |
| 30 users | 1 | 921 | 62.1 | 61 | 0 |
| 30 users | 2 | 960 | 64.6 | 47 | 0 |
| **Total** | **6 runs** | **2587** | | | **0** |

Per endpoint at 30 users, run 1:

| Endpoint | Requests | Mean (ms) | Max (ms) |
|---------------------------|----------|-----------|----------|
| `GET /api/events` | 362 | 17.6 | 264 |
| `GET /api/bookings/available/:showId` | 235 | 19.1 | 206 |
| `GET /api/shows` | 167 | 22.1 | 287 |
| `POST /api/bookings` | 52 | 20.2 | 115 |

![Throughput and p95 response time at 1, 10 and 30 concurrent users, two runs per level](fig_throughput.png)

*Figure 7.1. Throughput (left axis, blue) and p95 response time (right axis, red) against concurrent users. Generated from the six runs by `make_chart.py` beside the results folder.*

### 7.3 Criteria against results

| Criterion | Result | Evidence |
|-----------|--------|----------|
| AC-P1 | **Met** | worst p95 is 61 ms at 30 users against 1500 ms; 24 and 25 ms at 10 users against 500 ms |
| AC-P2 | **Met** | zero failures and zero 5xx in 2587 requests over six runs |
| AC-P3 | **Met** | 2.0 to 22 req/s to 62 req/s; no plateau below 30 users |
| AC-P4 | **Met** | slowest single request in the whole experiment was 287 ms, on `/api/shows` |

**Interpretation.** Throughput rises roughly in proportion to the user count, so the single core is the limit and not the application. The only response time that leaves the tens of milliseconds is `/api/shows` at 30 users, and it is the deliberately heavy payload (about 53 KB with populated events) that the client only requests on the events screen. The two runs agree closely at 10 and 30 users, within about 6 percent on throughput; the 1-user level varies more, 30 against 35 requests and p95 18 against 23 ms, because a 15-second run at one user yields only about 30 samples.

**Threats to validity.** The load generator and the system under test share one core, which inflates the numbers rather than flattering them. The runs are 15 seconds, long enough for 30 to 960 samples per level but short enough to miss slow drift, memory growth or connection leaks. The booking task consumes inventory, so the seat pool for a show drains as the run proceeds and later booking calls answer 400 as business rejections; that is why the booking endpoint shows only 52 requests at 30 users. Finally, absolute numbers describe this container, not a deployment.

**Deviation from the planned design.** The test plan called for three repeats per level and named per-endpoint thresholds. The run used two repeats and the four level-wide criteria above, fixed before it started. A third repeat would have tightened the spread and per-endpoint thresholds are finer than an aggregate p95, which can hide one slow endpoint inside a good average; both reduce precision, neither turns a met criterion into an unmet one. The deviation is recorded rather than smoothed over.

## 8. Static analysis and requirements review outcome

| Activity | Output | Findings | Fixed in this cycle | Deferred |
|----------|--------|----------|---------------------|----------|
| Static analysis (B) | CSC411-SA-01 | 9 genuine, 41 reviewed as not actionable | None in this cycle; D-13 fixed on a branch | D-01 to D-12 and D-14 to D-16 open |
| Dependency audit | `csc411_04c_npm_audit.txt` | 22 API, 55 client advisories | None; SA-04 is open with no upgrade in this cycle | All open, recorded as SA-04 |
| Requirements review (B) | CSC411-RV-01 | 21 items: 6 ambiguities, 6 contradictions, 4 missing rules, 5 untestable | 1 delivered on a branch (MR-01, the seat limit) | 20 open, 13 of them requirements out of scope by design |

## 9. Traceability status

The matrix CSC411-TM-01 is the single source for requirement to test to defect links. At the time of writing, 30 requirements are covered, 3 partially, 2 blocked and 13 uncovered with justification. The matrix is updated after each execution pass; the final version is attached to this report.

## 10. Residual risk and known limitations

These are true regardless of how the execution pass goes, and they belong in any release decision.

1. **The payment gateway is a stub.** No card is charged, every intent succeeds, and the client short-circuits the card form when it sees a mock intent id. A release recommendation on this build says nothing about real payment behaviour.
2. **The refund path is broken** (D-04). Two requirements (FR-5.4, FR-5.6) cannot be verified until it is fixed.
3. **Confirmation without payment is reachable** (D-05). A caller with a token can mark a booking paid.
4. **Admin creation is open** (D-06). Anyone who can reach the API can create an admin account.
5. **Several endpoints expose other users' data** (D-10). This is a security gap, not a cosmetic one.
6. **Vulnerable dependencies are shipped** (SA-04): 3 critical advisories in the API tree, 6 in the client.
7. **Thirteen requirements are untested** by design (traceability section 4).
8. **The environment is a single local machine.** No test ran against the deployed Render API, which did not respond on 20 December 2026, and the load generator shared the core with the API, so the performance numbers describe this container rather than a deployment.
9. **A database credential is committed in the repository** (D-16). Rotating it is the only real remedy; deleting the files does not.
10. **The seat-limit fix is not in the tested build.** D-13 is fixed and verified on `feature/server-seat-limit`; until it is merged, the delivered commit still accepts any number of seats from a caller that ignores the client.
11. **Multi-document transactions are disabled** in the booking code, so a partial write is possible under failure. Concurrency testing covers the common case, not every interleaving.

## 11. Go / No-go decision

### 11.1 Decision criteria

| # | Criterion | Threshold | Met |
|---|-----------|-----------|------------------------------|
| 1 | All planned cases executed | 30 of 30, or every gap justified in section 3 | **Met** - 30 of 30 executed; the single blocked case names its cause and is covered by the client suite |
| 2 | No open S1 defect on a journey in scope | zero open S1 | **Not met** - D-04, D-05 and D-06 are open S1 on in-scope journeys, and D-16 leaves the old database credential in the public git history |
| 3 | No open S2 defect in the five features without an agreed workaround | zero, or a written acceptance | **Not met as it stands** - D-02 and D-14 (one root cause), D-03 and D-10 are open S2; this needs a written acceptance or a fix before a release decision |
| 4 | Every in-scope requirement has a result | 100 percent of covered requirements | **Met** - all 30 covered requirements carry an execution result in the traceability matrix |
| 5 | Performance criteria met at all three load levels | section 7 thresholds | **Met** - AC-P1 to AC-P4 met at 1, 10 and 30 users; worst p95 61 ms, zero 5xx in 2587 requests, throughput rising to 62 req/s |
| 6 | CI green on the final commit, with a recorded red run | both evidence items attached | **Met** on the recorded runs - `.github/workflows/ci.yml`, a green run of 5 suites and 33 tests (32 pass, 1 skipped) and a controlled failing run that stopped at the failed assertion, both committed under `docs/ci/` and described in CSC411-CI-01. Hosted runs on GitHub Actions: green https://github.com/ZiadNader1/Tazkarty-Software-Testing/actions/runs/50588895158 (commit `2708152` on `main`, Success, 58 s, five projects, 33 tests, 32 passed, 1 skipped); controlled failure https://github.com/ZiadNader1/Tazkarty-Software-Testing/actions/runs/50589051832 (commit `209dbf5` on `ci-controlled-failure`, Failure, 50 s, 1 failed, 31 passed, 1 skipped, exit code 1) |
| 7 | Residual risk accepted in writing | signed by the test lead and the product owner | **Open** - the decision and its conditions are written in 11.2; the signature line is the one thing an agent cannot supply |

### 11.2 Decision

| Field | Value |
|-------|-------|
| Decision | **GO WITH CONDITIONS**, scoped to course use. This is the test lead's recommendation on the evidence in 11.1; it is not final until criterion 7 is signed |
| Conditions attached | Rotate or delete the old Atlas database user (D-16): the two scripts were cleaned in `a2cfb35` and now read `MONGO_URI`, but the repository is public and the credential is still in its history, so the rotation is what the exposure now rests on. Fix D-04 and D-05 before any real payment path is enabled. Fix or remove the admin registration route (D-06) before the API is exposed beyond a local network. Record a written acceptance for the open S2 defects (D-02 and D-14, one root cause; D-03; D-10) or fix them. Merge `feature/server-seat-limit` so D-13 stops being a fix that ships nowhere. Keep the payment stub disclosed for as long as it is a stub |
| Decided by | test lead (recommendation), to be countersigned by the product owner |
| Date | 20 December 2026 |

### 11.3 Recommendation already supported by the evidence

*This paragraph stays as written unless execution contradicts it.* The build is **not releasable as a real ticketing product**: payment is simulated, a booking can be confirmed without payment, an admin account can be created by anyone, and the refund path throws. It is, however, **fit as a teaching system under test**, and the release recommendation should be scoped to that: release for course use on a local network, with the payment stub disclosed and the open S1 defects listed as known.

## 12. Retrospective

### 12.1 What worked

- **Freezing the requirement IDs on day one.** 48 IDs, FR-1.1 to FR-7.4, used unchanged in every document and in the executable suite. The executable half of the work was written against the same set without a single ID that did not exist, so nothing had to be renumbered. The alternative, a late renumber, would have invalidated the trace in eight documents at once.
- **Writing the expected result and its justification in the design, before execution.** 28 of the 30 cases needed no interpretation when the results came back. The two that did, TC-I-08 and TC-C-10, were legible as a fail and a block rather than as an argument, because the expectation was already written down.
- **One register with one numbering, and a crosswalk when a second appeared.** When the executable half produced seven more defect IDs, five were the same defects under different names. Ten minutes of matching produced a crosswalk; appending them would have doubled the count and made the defect summary meaningless.
- **The boundary case existing before the implementation.** The TDD cycle that added the seat guard compared `>= 10` and refused a legal ten-seat booking. The case that caught it was written before the guard, which is the only reason the mistake lasted a minute rather than a sprint.
- **Reading coverage by function as well as by statement.** `PromoCode.js` reported 87.67 percent of statements covered while none of its functions had ever run. The number that mattered was 0 percent of functions.

### 12.2 What did not work

- **Two registers and two numbering schemes.** DEF-01 against D-14, two different `SA-nn` lists, and a severity scale that disagreed on one defect. Reconciling them cost three document edits, a crosswalk and a paragraph of explanation, all of which a shared register would have made unnecessary.
- **A toolchain that could not run in one place.** `typescript-eslint` would not install in the environment that built the pipeline, so the client was never linted there; Jest cannot instrument native ESM, so coverage needed c8 and a transpile step for the client logic module. Both were discovered mid-activity and each one reworked the approach after the work had started.
- **A performance plan that did not match the performance run.** The plan asked for three repeats per level and per-endpoint thresholds; the run delivered two repeats and level-wide criteria. The deviation is recorded in section 7 rather than hidden, but a plan written after the Locust script existed would have described the run that happened.
- **BDD that took three attempts to run green.** The first version failed on a step-sharing helper; the second built the request URL by joining a base ending in `/api` with a path starting in `/api`, so every request went to `/api/api/...` and Express answered 404, the step never resolved, and the suite hung instead of failing; the third drives the rule directly through the module the production code uses and passes in under a second. Two of the three failures were in the harness rather than the rule, and both cost time that one scenario run end to end would have saved.
- **A rule everyone believed was enforced.** The ten-seat limit existed in the client for the whole project; the API accepted any number of seats. D-13 was found by reading the code, not by a test, which is exactly the gap the requirement review is supposed to close and did not.

### 12.3 Per activity

| Activity | What I would keep | What I would change |
|----------|--------------------|----------------------|
| A Planning and risk analysis | The risk register's early-warning column: RK-01 (concurrency) and RK-05 (access control) both fired and both had a written response before they did | Give the schedule a stated date for the test basis freeze; the plan assumed documents would stop moving and they did not |
| B Static testing | Two configurations, one strict for review and one matching the repository, and reporting both | Run the repository's own configuration first, so the gap between the review's gate and the project's gate is visible from the start |
| C Test design | Decision tables and boundary sets written from the requirement text before the code was read | Write the white-box cases against the module the coverage tool will measure, not against the layer above it |
| D Levels and types | Four levels with an explicit rule for what belongs at each | Fix the load profile and the repeat count when the script is written, not when the report is |
| E Test-first development | Acceptance cases committed before any implementation; the red state quoted in the report | One BDD scenario through to green before the other two were written, and the request URL asserted before the scenario runs |
| F Defect management | One register, root cause per entry, and the crosswalk to the second register | Agree one numbering and one severity scale before either register has rows |
| G Automation and CI | Six stages, the runtime-module link, and a red run that stops before exporting a results table | Put the client build and its specs in the pipeline as a second job from the first commit |
| H Completion | Every measurement in the report traced to a file, and every TBD naming what would fill it | Start the completion report at the first execution pass instead of assembling it at the end |

### 12.4 Team observations

This submission names one member: the work was carried out solo, and the role names in the planning documents are hats rather than people. The artifacts show the division of work between those hats, the planning, design and reporting on one side and the executable suite, performance experiment, coverage and pipeline on the other. What the artifacts cannot show is how the load felt, which is what the reflection page is for; those paragraphs are the author's to write, and this section does not put words in them.

## 13. Appendices

| Appendix | Contents | File |
|----------|----------|------|
| A | Test plan | CSC411-TP-01 |
| B | Risk register | CSC411-RR-01 |
| C | Requirements review | CSC411-RV-01 |
| D | Static analysis report and raw output | CSC411-SA-01, `csc411_04a` to `csc411_04c` |
| E | Test design | CSC411-TD-01 |
| F | Test case catalogue with results | CSC411-TC-01 |
| G | Traceability matrix | CSC411-TM-01 |
| H | Test-first development | CSC411-TDD-01 |
| I | CI and automation | CSC411-CI-01 |
| J | CI evidence (green run, red run) | `docs/evidence/ci/` |
| K | Performance report and Locust output | `docs/evidence/performance/` |
| L | Defect evidence (screenshots, logs, database dumps) | `docs/evidence/defects/` |

