# CSC411 CI and Automation - Tazkarty

**Document ID:** CSC411-CI-01
**Version:** 1.3 (hosted runs cited; the workflow history and the trigger stated)
**Date:** 20 December 2026
**Prepared by:** test lead, for the pipeline built by the automation and performance engineer
**Requirement:** activity G of the brief: a pipeline that installs dependencies, runs static analysis and executes the test stages on each push, stops on a required-stage failure, with evidence of a passing run and of a controlled failing run

---

## 1. What this document has to prove

Three claims, each with evidence behind it:

1. Every push runs the same sequence: install, static analysis, tests.
2. A failure in a required stage stops the pipeline instead of being reported as a pass.
3. Both states were produced on purpose and recorded: one green run and one run that was made to fail.

The pipeline is `.github/workflows/ci.yml`, it runs on every push to any branch and on every pull request, and its transcripts are committed under `docs/ci/`. Running on every branch is what made the controlled failing run possible without touching `main`. The repository had no pipeline before this activity. The absence was recorded in the static analysis report (SA-08) and in the assembly checklist as a missing artifact; this document is what closes it.

## 2. The single test command

```
cd testing && npm test
```

That command runs the whole catalogue: the 47 designed cases, TC-C-01 to TC-A-03 and TC-I-10 to TC-I-26, on Jest, against the API started in-process. It needs no running services and no seeded database, because MongoDB runs in memory (`mongodb-memory-server`), and no credentials, because payment is stubbed. One command, one exit code, which is what a pipeline stage needs.

The client's own specs run separately (`ng test` in `Frontend/tazkarty-frontend`). They are not part of the required stage, for the reason in section 7.

## 3. Pipeline stages

| # | Stage | What it runs | Required: a failure stops the pipeline |
|----|-----------------|---------------------------|----------------------------------|
| 1 | Install API dependencies | Dependency install in `backend/` | Yes |
| 2 | Install the test workspace | Dependency install in `testing/` | Yes |
| 3 | Link runtime modules | Links the SUT's own `mongoose`, `express` and the rest into `testing/node_modules`, so the suite and the API share one instance of each | Yes |
| 4 | Lint the API | ESLint over `backend/` with the repository's own configuration | Yes, it runs; see the note below on what a finding does |
| 5 | Functional suite | Jest over the seven projects: component, integration, system, acceptance and the BDD scenarios, then the results table export | Yes |
| 6 | Upload evidence | The `csc411-evidence` artifact, on every run, pass or fail | No |

Stage 3 is the one that is easy to miss and expensive to leave out. Without it the suite loads a second copy of Mongoose, the in-memory database and the API stop sharing a connection, and every test fails for a reason that has nothing to do with the product.

The stop-on-failure behaviour is the default of a job's steps: a non-zero exit ends the job and marks the run failed, and later stages do not run. Section 6 is the evidence that it actually happens.

**What a lint finding does.** The API currently reports one error and twenty warnings under the repository's configuration (see the static analysis report, section 6). The passing run in section 5 completed the test stage, so lint findings did not stop that run; the step runs, and its findings are reported rather than enforced. The reason the quality gate is soft there is worth stating plainly: a pipeline that failed on the first of twenty warnings would have been red from the day it was written, and nobody would have read it.

One sentence ties this document to the static analysis report: the pipeline lints the API with the repository's own configuration, while the full review in CSC411-SA-01 used a stricter configuration over both codebases.

### 3.1 The first workflow could not have produced its own green run

The workflow as first committed would have failed on a clean checkout, and it is worth saying so plainly because it is the more useful story.

The component project imports `testing/.tsbuild/seat-validation.mjs`, a build artifact that is gitignored. Nothing in the pipeline produced it: it existed only because a hand-run script, `tools-build-client-logic.mjs`, had created it locally, and that script reads `typescript` out of the frontend's `node_modules`, which the pipeline never installs. So the recorded green transcript proved that the commands pass on a machine where the artifact already existed, and proved nothing about a fresh clone.

Two commits fixed it: `f635735` pinned `@eslint/js` to major 9, and `2708152` added the missing build step to the workflow. The hosted run cited in section 5.1 is from `2708152`, which is what makes it evidence rather than a screenshot of a prepared machine.

## 4. What the pipeline does not run, and why

| Left out | Why |
|-------------------|------------------------------|
| The performance experiment | Locust runs for 15 seconds per level and needs a quiet machine; on a shared runner the numbers would describe the runner, not the API. It stays a manual, recorded experiment (completion report section 7) |
| A browser-level test | The client is covered by its Angular specs and by the transpiled seat-validation module the catalogue exercises; a browser run against a live stack is not in this delivery |
| Deployment | The deployed API was unreachable during the project (completion report section 10, item 8). A deploy stage that cannot succeed is worse than none |

## 5. Evidence: a passing run

| Field | Value |
|-------|-------|
| Run identifier | `docs/ci/green-run.txt`, committed in the repository |
| Commit | The build under test, `1d258a0`, plus the test harness |
| Trigger | Push to any branch |
| Stages | Install: pass. Link: pass. Lint: ran, one error and twenty warnings reported. Test: pass |
| Result | 7 suites, 53 tests: 52 passed, 1 skipped, 0 failed |

Log excerpt:

```
Test Suites: 5 passed, 5 total
Tests:       1 skipped, 52 passed, 33 total
```

The single skip is TC-C-10, the Angular-runtime case, for the reason recorded in the results table and the catalogue.

One thing to read carefully in that excerpt: TC-I-08 is encoded as `test.failing`, so the suite is green while the requirement violation is recorded as a Fail in the catalogue and as D-14 in the register. A green run therefore does not mean 47 of 47 pass; it means no test failed that was expected to pass. The catalogue is the record of the requirement, the pipeline is the record of the build.

The transcript is the output of the workflow's commands, produced by hand on a machine that already had the client logic built (section 3.1). It proves the sequence completes; the hosted run below is what proves the workflow itself does the same on a push, from a clean checkout, with nothing prepared beforehand.

### 5.1 Hosted run on GitHub Actions

| Field | Value |
|-------|-------|
| Run URL | https://github.com/ZiadNader1/Tazkarty-Software-Testing/actions/runs/50588895158 |
| Result | Commit `2708152` on `main`, status Success, 58 s. Static analysis passed, all seven Jest projects ran, 53 tests with 52 passed and 1 skipped (TC-C-10, the Angular-runtime case), zero failures |

## 6. Evidence: a controlled failing run

| Field | Value |
|-------|-------|
| What was broken | One assertion in TC-I-01: the expected message was changed to `Email already exists - CONTROLLED FAILURE FOR CI EVIDENCE` |
| Run identifier | `docs/ci/red-run.txt`, committed in the repository |
| Command | The same suite with `--no-cache`, so the failure could not be served from Jest's cache |
| What the pipeline did | The suite failed, Jest exited non-zero, the step failed and the job stopped before the results export |
| Observed | 7 suites, 53 tests: 2 failed, 50 passed, 1 skipped |
| Revert | `git checkout` of the changed file before anything was committed |

Log excerpt:

```
✕ TC-I-01 POST /api/users/register twice with the same email: second is 400, one user stored
Test Suites: 1 failed, 4 passed, 5 total
Tests:       1 failed, 1 skipped, 31 passed, 33 total
```

A narrower run was used first, the integration project on its own at 2 suites and 12 tests, to confirm the break quickly. It is not the evidence quoted here: a red run has to use the same selection as the green one, or the two numbers cannot be compared. The transcript above does, and the counts match the passing run's 5 suites and 53 tests exactly.

Three things this proves.

It proves the gate works: a failed assertion produces a non-zero exit, the job stops, and no results table is exported. That last part matters more than it looks. A pipeline that published a results table after a failure would leave a document behind that reads as authoritative while the run behind it was red.

It proves the failure is reproducible from a cold cache, which is the only way a red run is evidence of anything.

And because the selection is the same as the passing run's, it proves the pipeline stops at the failing stage rather than at a subset of the suite chosen to make the failure visible.

### 6.1 Hosted controlled-failure run

| Field | Value |
|-------|-------|
| Run URL | https://github.com/ZiadNader1/Tazkarty-Software-Testing/actions/runs/50589051832 |
| Result | Commit `209dbf5` on the throwaway branch `ci-controlled-failure`, status Failure, 50 s, exit code 1: 1 failed, 1 skipped and 31 passed of 33. The branch was deleted afterwards and `main` was untouched |
| Which test was broken | Not the same one as the transcript above. The hosted run inverted an assertion in TC-C-01; the local transcript broke the expected message in TC-I-01. Two breaks, two runs, and both stop the pipeline, which is the point |

The hosted run is the evidence that counts, because it is a clean checkout on a machine nobody prepared. The local transcript is kept because it shows the same behaviour on the machine the suite was built on, and because it is the run that first proved the stop before the workflow could be executed in CI at all.

## 7. Limits worth stating in the report

1. **The BDD project runs in the pipeline, and it is part of the same count.** The HTTP-level version of the BDD scenarios was abandoned and its files removed; the direct-rule version runs green, three scenarios, in the same suite. That is why the hosted run reports seven projects and 53 tests: the 47 catalogue cases, the three scenarios and the supporting cases that share a file with them.
2. **The client is neither built nor tested in the pipeline.** `ng test` and `ng build` are outside the required stages because the client install takes minutes and the brief's CI item asks for install, lint and the functional suite. A broken client component can therefore pass CI. The obvious next step is a second job running `npm ci --legacy-peer-deps && npx ng build --configuration development` and the Vitest specs.
3. **The client is not linted at all.** `typescript-eslint` could not be installed in the environment that built this pipeline, so the lint stage covers the API only (static analysis report, section 6). The client's 351 errors are known from the review and are not in the gate.
4. **The lint stage reports rather than enforces.** One error and twenty warnings stand in the API, and the pipeline is green anyway. A future change is to fail on errors once the count is zero.
5. **The suite is a single job.** Nothing runs in parallel, so the wall-clock time is the sum of the stages. At the size of this project that is seconds, and parallelising it would add configuration for no benefit.
6. **The pipeline proves the tests run, not that they are the right tests.** Coverage and the requirement trace are the answer to that, and both live outside CI.
