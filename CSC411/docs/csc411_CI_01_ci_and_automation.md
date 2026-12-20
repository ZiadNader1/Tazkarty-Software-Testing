# CSC411 CI and Automation - Tazkarty

**Document ID:** CSC411-CI-01
**Version:** 1.1 (red run corrected to the full selection)
**Date:** 20 December 2026
**Prepared by:** test lead, for the pipeline built by the automation and performance engineer
**Requirement:** activity G of the brief: a pipeline that installs dependencies, runs static analysis and executes the test stages on each push, stops on a required-stage failure, with evidence of a passing run and of a controlled failing run

---

## 1. What this document has to prove

Three claims, each with evidence behind it:

1. Every push runs the same sequence: install, static analysis, tests.
2. A failure in a required stage stops the pipeline instead of being reported as a pass.
3. Both states were produced on purpose and recorded: one green run and one run that was made to fail.

The pipeline is `.github/workflows/ci.yml`, it runs on every push and every pull request, and its evidence is committed under `docs/ci/`. The repository had no pipeline before this activity. The absence was recorded in the static analysis report (SA-08) and in the assembly checklist as a missing artifact; this document is what closes it.

## 2. The single test command

```
cd testing && npm test
```

That command runs the whole catalogue: the 30 designed cases, TC-C-01 to TC-A-03, on Jest, against the API started in-process. It needs no running services and no seeded database, because MongoDB runs in memory (`mongodb-memory-server`), and no credentials, because payment is stubbed. One command, one exit code, which is what a pipeline stage needs.

The client's own specs run separately (`ng test` in `Frontend/tazkarty-frontend`). They are not part of the required stage, for the reason in section 7.

## 3. Pipeline stages

| # | Stage | What it runs | Required: a failure stops the pipeline |
|----|-----------------|---------------------------|----------------------------------|
| 1 | Install API dependencies | Dependency install in `backend/` | Yes |
| 2 | Install the test workspace | Dependency install in `testing/` | Yes |
| 3 | Link runtime modules | Links the SUT's own `mongoose`, `express` and the rest into `testing/node_modules`, so the suite and the API share one instance of each | Yes |
| 4 | Lint the API | ESLint over `backend/` with the repository's own configuration | Yes, it runs; see the note below on what a finding does |
| 5 | Functional suite | Jest with `--selectProjects component integration system acceptance`, then the results table export | Yes |
| 6 | Upload evidence | The `csc411-evidence` artifact, on every run, pass or fail | No |

Stage 3 is the one that is easy to miss and expensive to leave out. Without it the suite loads a second copy of Mongoose, the in-memory database and the API stop sharing a connection, and every test fails for a reason that has nothing to do with the product.

The stop-on-failure behaviour is the default of a job's steps: a non-zero exit ends the job and marks the run failed, and later stages do not run. Section 6 is the evidence that it actually happens.

**What a lint finding does.** The API currently reports one error and twenty warnings under the repository's configuration (see the static analysis report, section 6). The passing run in section 5 completed the test stage, so lint findings did not stop that run; the step runs, and its findings are reported rather than enforced. The reason the quality gate is soft there is worth stating plainly: a pipeline that failed on the first of twenty warnings would have been red from the day it was written, and nobody would have read it.

One sentence ties this document to the static analysis report: the pipeline lints the API with the repository's own configuration, while the full review in CSC411-SA-01 used a stricter configuration over both codebases.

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
| Trigger | The workflow's own commands, run on this build |
| Stages | Install: pass. Link: pass. Lint: ran, one error and twenty warnings reported. Test: pass |
| Result | 5 suites, 33 tests: 32 passed, 1 skipped, 0 failed |

Log excerpt:

```
Test Suites: 5 passed, 5 total
Tests:       1 skipped, 32 passed, 33 total
```

The single skip is TC-C-10, the Angular-runtime case, for the reason recorded in the results table and the catalogue.

One thing to read carefully in that excerpt: TC-I-08 is encoded as `test.failing`, so the suite is green while the requirement violation is recorded as a Fail in the catalogue and as D-14 in the register. A green run therefore does not mean 30 of 30 pass; it means no test failed that was expected to pass. The catalogue is the record of the requirement, the pipeline is the record of the build.

The transcript is the output of the workflow's commands, not a screenshot of a hosted run. What it proves is that the sequence completes on this build; the workflow file is what puts the same sequence on every push.

## 6. Evidence: a controlled failing run

| Field | Value |
|-------|-------|
| What was broken | One assertion in TC-I-01: the expected message was changed to `Email already exists - CONTROLLED FAILURE FOR CI EVIDENCE` |
| Run identifier | `docs/ci/red-run.txt`, committed in the repository |
| Command | The same suite with `--no-cache`, so the failure could not be served from Jest's cache |
| What the pipeline did | The suite failed, Jest exited non-zero, the step failed and the job stopped before the results export |
| Observed | 5 suites, 33 tests: 1 failed, 31 passed, 1 skipped |
| Revert | `git checkout` of the changed file before anything was committed |

Log excerpt:

```
✕ TC-I-01 POST /api/users/register twice with the same email: second is 400, one user stored
Test Suites: 1 failed, 4 passed, 5 total
Tests:       1 failed, 1 skipped, 31 passed, 33 total
```

A narrower run was used first, the integration project on its own at 2 suites and 12 tests, to confirm the break quickly. It is not the evidence quoted here: a red run has to use the same selection as the green one, or the two numbers cannot be compared. The transcript above does, and the counts match the passing run's 5 suites and 33 tests exactly.

Three things this proves.

It proves the gate works: a failed assertion produces a non-zero exit, the job stops, and no results table is exported. That last part matters more than it looks. A pipeline that published a results table after a failure would leave a document behind that reads as authoritative while the run behind it was red.

It proves the failure is reproducible from a cold cache, which is the only way a red run is evidence of anything.

And because the selection is the same as the passing run's, it proves the pipeline stops at the failing stage rather than at a subset of the suite chosen to make the failure visible.

## 7. Limits worth stating in the report

1. **The BDD project does not run in the pipeline.** The jest-cucumber project does not complete yet (it hangs on an open handle; see CSC411-TDD-01, section 5), so it is excluded from the selection rather than allowed to fail the build. The three scenarios are recorded as written and unexecuted.
2. **The client is neither built nor tested in the pipeline.** `ng test` and `ng build` are outside the required stages because the client install takes minutes and the brief's CI item asks for install, lint and the functional suite. A broken client component can therefore pass CI. The obvious next step is a second job running `npm ci --legacy-peer-deps && npx ng build --configuration development` and the Vitest specs.
3. **The client is not linted at all.** `typescript-eslint` could not be installed in the environment that built this pipeline, so the lint stage covers the API only (static analysis report, section 6). The client's 351 errors are known from the review and are not in the gate.
4. **The lint stage reports rather than enforces.** One error and twenty warnings stand in the API, and the pipeline is green anyway. A future change is to fail on errors once the count is zero.
5. **The suite is a single job.** Nothing runs in parallel, so the wall-clock time is the sum of the stages. At the size of this project that is seconds, and parallelising it would add configuration for no benefit.
6. **The pipeline proves the tests run, not that they are the right tests.** Coverage and the requirement trace are the answer to that, and both live outside CI.
