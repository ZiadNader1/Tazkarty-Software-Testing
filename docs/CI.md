# Continuous integration (activity G)

Workflow: `.github/workflows/ci.yml`. It runs on every push and pull request and does five
things in order: install the backend dependencies, install the test workspace, link the backend
runtime modules into `testing/node_modules` (the suite imports `mongoose`, `express` and friends
from the SUT's own copy, so there is exactly one instance of each), run ESLint over the API, and
run the functional suite with `--selectProjects component integration system acceptance` and
export the results table. Evidence is uploaded as the `csc411-evidence` artefact on every run,
pass or fail.

One command, locally, runs the same thing:

```bash
cd testing
NODE_OPTIONS=--experimental-vm-modules npx jest --runInBand \
  --selectProjects component integration system acceptance
```

## Green run (the same commands, on this build)

`docs/ci/green-run.txt`:

```
Test Suites: 5 passed, 5 total
Tests:       1 skipped, 32 passed, 33 total
```

The single skip is TC-C-10, blocked for the reason recorded in the results table.

## Controlled failing run

To prove the pipeline actually stops on a failure, one assertion in TC-I-01 was changed on
purpose (the expected message became `Email already exists - CONTROLLED FAILURE FOR CI
EVIDENCE`), the same command was run with `--no-cache`, and the change was reverted with
`git checkout` before anything was committed.

`docs/ci/red-run.txt` is the **same selection as the green run** (component, integration,
system, acceptance):

```
✕ TC-I-01 POST /api/users/register twice with the same email: second is 400, one user stored
Test Suites: 1 failed, 4 passed, 5 total
Tests:       1 failed, 1 skipped, 31 passed, 33 total
```

The transcript in this file is the full-selection run. A narrower run (the integration project
alone, 2 suites and 12 tests) was used first to confirm the break quickly; it is not the
evidence quoted here, and quoting it would have overstated the result by comparing a partial
selection with the full one.

Jest exits non-zero, so the workflow step fails and the job stops before the results export,
which is the intended behaviour: a red suite must not produce a results table that looks
authoritative.

## What the workflow does not do yet

- It does not run the BDD project (the jest-cucumber project does not complete yet; see
  docs/TDD.md).
- It does not run the client unit tests (`ng test` with Vitest) or the client build, because the
  client install takes several minutes and the brief's CI item only asks for install, lint and
  the functional suite. Adding `npm ci --legacy-peer-deps && npx ng build --configuration
  development` as a second job is the obvious next step.
- It does not lint the client for the reason given in docs/STATIC_ANALYSIS.md.
