# Tazkarty - CSC411 Software Testing Project

**Document ID:** CSC411-RM-01
**Version:** 1.1 (test command updated: the suite is in the repository, on `main`)
**Date:** 20 December 2026
**Course:** CSC411 Software Testing
**System under test:** Tazkarty - Smart AI Ticket Reservation System
**Submission repository:** `ZiadNader1/Tazkarty-Software-Testing` (private; see the submission note in section 1)
**Commit under test:** `1d258a0` ("fix: update backend URL to new Render deployment") for the functional cycle; `main` additionally carries the merged seat-limit fix

This README is the entry point for the submitted project. It says what the system is, how to install and run it, the single command that runs the tests, who did what, and where every artifact in the submission lives. The testing documents themselves are listed in section 7 and each carries its own document ID.

---

## 1. System version

| Item | Value |
| --- | --- |
| Submission repository | `ZiadNader1/Tazkarty-Software-Testing` - the SUT at `1d258a0` plus the CSC411 harness, the workflow and this documentation set. **Private**: an instructor link needs the repository made public or an invitation |
| Commit under test | `1d258a0` (functional cycle); `main` HEAD includes the merged `feature/server-seat-limit` |
| Backend | `tazkarty-backend` 2.0.0 (ES modules, Express 4, Mongoose 7) |
| Frontend | `tazkarty-frontend` 0.0.0, Angular `^21.0.0`, CLI `^21.0.2`, Tailwind CSS |
| Database | MongoDB (compose file pins `mongo:6`; Atlas also supported) |
| Node runtime | Node 20.x (both Dockerfiles build on `node:20-alpine`) |
| Deployed API | Render instance configured in commit `1d258a0` - **did not answer on 20 Dec 2026** (two probes timed out at 20 s each) |
| Deployed client | https://tazkartyapp.netlify.app/ (answers, but not the test target) |

Testing was carried out against a local instance built from this commit, because the deployed API was unreachable. That decision and its consequences are recorded in the test plan (CSC411-TP-01, section 6) and in risk RK-08.

Two version discrepancies in the repository itself, recorded here so nobody is surprised by them: the root `README.md` badge says Angular 19 while `Frontend/tazkarty-frontend/package.json` pins Angular 21, and the same README says "MongoDB Latest" while `docker-compose.yml` pins `mongo:6`.

**Submission note on access.** The repository holding this submission and its CI is `ZiadNader1/Tazkarty-Software-Testing` and it is private. An instructor who needs to read it has two routes: make the repository public for the grading window, or invite the instructor account as a reader. The two CI runs cited in CSC411-CI-01 and in the completion report are in that repository and are covered by the same access: a private run URL answers 404 to anyone who is not signed in with access, so the run evidence is only as available as the repository is.

---

## 2. Prerequisites

- Node.js 20.x and npm 10.x
- MongoDB 6 or later, running locally or reachable as an Atlas URI
- Optional: Docker and Docker Compose (a compose file and a manual setup guide are in the repository)
- No Stripe account is needed: payment intents are stubbed in this build and always succeed (see section 8)

---

## 3. Setup

### 3.1 Backend

```bash
git clone https://github.com/ZiadNader1/Tazkarty-Software-Testing.git
cd Tazkarty-Software-Testing/backend
npm ci
cp .env.example .env      # the repository has no .env.example; create .env by hand, see 3.3
npm start                 # node server.js, listens on PORT (default 5000)
```

`npm run dev` runs the same server under nodemon.

### 3.2 Frontend

```bash
cd Frontend/tazkarty-frontend
npm ci
npm start                 # ng serve, http://localhost:4200
```

The production build is `npm run build`, which writes to `dist/`. `netlify.toml` at the repository root publishes `dist/browser`.

The test harness is a separate workspace in the same repository: `cd testing && npm ci` installs it, and section 5 gives the single command. The SUT source it tests is the `backend/` and `Frontend/` tree above, at commit `1d258a0` plus the merged seat-limit fix.

### 3.3 Environment variables

The backend reads the following variables through `process.env`. There is no `.env.example` in the repository, which is itself a finding (requirements review MR-06). This table is the replacement.

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGO_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Signs and verifies the 7-day auth tokens |
| `PORT` | no | API port, default 5000 |
| `NODE_ENV` | no | `development` or `production`; affects error detail returned to clients |
| `FRONTEND_URL` | no | Origin allowed by CORS |
| `SMTP_EMAIL`, `SMTP_PASSWORD`, `FROM_NAME` | for email | Verification and reset mail via nodemailer |
| `STRIPE_SECRET_KEY` | for payment paths | Stripe SDK key. The build stubs payment intents, so tests that exercise the stub do not need a real key; the two blocked cases in the traceability matrix do |
| `STRIPE_WEBHOOK_SECRET` | for webhook | Verifies the Stripe webhook signature |
| `HUGGING_FACE_API_KEY` | for the AI assistant | Called by the assistant feature. Note the repository also depends on the `openai` package, which the assistant code does not use |

### 3.4 Docker (optional)

```bash
docker compose up
```

Starts the backend on port 5000, the client on port 4200 and MongoDB on 27017, using the images `ziadnader1/tazkarty-backend` and `ziadnader1/tazkarty-frontend` and a named volume for the database. `docker-manual-setup.md` covers the same steps without Compose.

---

## 4. Dependencies

### 4.1 Runtime

| Side | Package | Version |
| --- | --- | --- |
| Backend | express | ^4.18.2 |
| Backend | mongoose | ^7.0.3 |
| Backend | jsonwebtoken | ^9.0.0 |
| Backend | bcryptjs | ^2.4.3 |
| Backend | socket.io | ^4.6.1 |
| Backend | stripe | ^14.10.0 |
| Backend | node-cron | ^3.0.3 |
| Backend | nodemailer | ^7.0.11 |
| Backend | multer, qrcode, uuid, cors, dotenv, express-rate-limit, openai | see `backend/package.json` |
| Frontend | @angular/core, @angular/cli | ^21.0.0 / ^21.0.2 |
| Frontend | tailwindcss | see `Frontend/tazkarty-frontend/package.json` |

The backend has 15 runtime dependencies and 1 development dependency (nodemon). The frontend has 14 runtime and 9 development dependencies. `npm audit` reports 22 advisories on the backend (3 critical, 13 high, 6 moderate) and 55 on the frontend (6 critical, 31 high, 17 moderate, 1 low); the full output and the analysis are in the static analysis report CSC411-SA-01.

### 4.2 Analysis and test tooling

These are the tools the CSC411 work used. They are not all committed to the repository; where a tool is external, the exact configuration is reproduced inside the report that used it.

| Tool | Version | Used for | Where the setup is recorded |
| --- | --- | --- | --- |
| ESLint | 9.39.5 | static analysis of backend and frontend | CSC411-SA-01 appendix (full `eslint.config.mjs`) |
| typescript-eslint | 8.76.0 | TypeScript parsing rules | CSC411-SA-01 |
| eslint-plugin-security | latest | security-oriented rules | CSC411-SA-01 |
| `npm audit` | npm 10 | dependency vulnerability scan | `evidence/csc411_04c_npm_audit.txt` |
| Angular unit-test builder | `@angular/build:unit-test` | runs the 57 existing spec files | `angular.json`, project `test` target |
| LibreOffice | 7.3 | DOCX to PDF conversion and page verification | not part of the deliverable |
| python-docx | 1.2.0 | document build script `md2docx.py` | `CSC411/tools/md2docx.py` |

---

## 5. The single test command

```bash
cd testing && npm test
```

That one command runs the whole CSC411 catalogue: the 30 designed cases (TC-C-01 to TC-A-03) plus the three BDD scenarios for the seat limit, on Jest, against the API started in-process. It needs no running services, no seeded database and no credentials: MongoDB runs in memory (`mongodb-memory-server`) and payment is stubbed. On `main` it reports 6 suites and 36 tests, 35 passed and 1 skipped, and the skip is TC-C-10, which needs the Angular runtime.

Two other commands exist and are not the single test command:

```bash
cd Frontend/tazkarty-frontend && npm test   # the 57 Angular spec files
cd testing && npm run coverage              # c8 coverage over backend/src
```

**What changed since the first version of this README.** The repository at `1d258a0` has no backend test script: `backend/package.json` defines only `dev` and `start`, and the only backend file with "test" in its name is `test-ai-connection.js`, a manual script that calls the AI provider. The CSC411 suite now lives in `testing/` on `main`, and the command above is the one the CI pipeline runs. The `testing/` directory is a self-contained workspace: it installs its own dependencies and links the backend's runtime modules into its own `node_modules`, so the API and the suite share one instance of Mongoose and Express.

---

## 6. Team members and contributions

| Member | Student ID | Role | Contributions (evidence) |
| --- | --- | --- | --- |
| Ziad Nader Mahfouz Uqab | 320230146 | Requirements owner, test lead, test analyst, automation and performance engineer | Numbered requirement set FR-1.1 to FR-7.4 and the SUT approval package; test plan; risk register; requirements review; static analysis report and its raw evidence; test design; test case catalogue; traceability matrix; test-first development document; CI and automation document; completion report; this README, the reflection page and the assembly checklist |

**The brief asks for a team of two to three members and this submission names one.** The work was carried out solo, by Ziad Nader Mahfouz Uqab (320230146). The documents use role names (test lead, test analyst, automation and performance engineer) because the brief's artifact list is written in those terms and the planning documents allocate work by role; those roles were all held by the same person. The repository history supports this: a single author identity, `ZiadNader1 <ziad.320230146@ejust.edu.eg>`, across the commits under test. The row above is grounded in the artifacts themselves rather than in a team's recollection, and no name has been invented to fill a table.

## 7. Repository layout and artifact index

```
Tazkarty-Smart-Ai-Ticket-reservation-system-/
├── backend/                       Express API
│   ├── server.js                  entry point, middleware stack, socket.io
│   └── src/
│       ├── controllers/           21 controllers (booking, payment, promoCode, seatLock, ...)
│       ├── models/                21 Mongoose models
│       ├── middleware/            auth, admin, rateLimiter, errorHandler
│       ├── routes/                route groups mounted under /api/*
│       ├── services/              stripeService, socketService
│       └── utils/                 validators.js and helpers
├── Frontend/tazkarty-frontend/    Angular 21 single-page client
│   └── src/app/
│       ├── core/                  guards, interceptors, services, seat-validation logic
│       ├── features/              events, booking, profile, admin, trains
│       ├── models/  shared/
│       └── app.routes.ts
├── Tazkarty-Documentation/        7 existing UML documents (use case, class, ERD, ...)
├── screenshots/                   UI captures
├── docker-compose.yml  docker-manual-setup.md  netlify.toml
└── CSC411/                        this project's submission (see table below)
```

| # | Artifact | File | Document ID |
| --- | --- | --- | --- |
| 0 | SUT approval package | `CSC411/docs/01_SUT_Approval_Package.docx` (+ `.pdf`) | titled "System Under Test: Approval Package", no document ID assigned |
| 0a | Architecture diagram | `CSC411/docs/architecture.png`, `.svg`, `.dot`, source `draw_architecture.py` | - |
| 1 | Test plan | `CSC411/docs/02_Test_Plan.md` / `.docx` | CSC411-TP-01 |
| 2 | Risk register | `CSC411/docs/03_Risk_Register.md` / `.docx` | CSC411-RR-01 |
| 3 | Requirements review | `CSC411/docs/04_Requirements_Review.md` / `.docx` | CSC411-RV-01 |
| 4 | Static analysis report | `CSC411/docs/05_Static_Analysis_Report.md` / `.docx` | CSC411-SA-01 |
| 4a | Raw static analysis output | `CSC411/evidence/04a_eslint_backend.txt`, `04b_eslint_frontend.txt`, `04c_npm_audit.txt` | - |
| 5 | Test design | `CSC411/docs/06_Test_Design.md` / `.docx` | CSC411-TD-01 |
| 6 | Test case catalogue | `CSC411/docs/07_Test_Case_Catalogue.md` / `.docx` | CSC411-TC-01 |
| 7 | Traceability matrix | `CSC411/docs/08_Traceability_Matrix.md` / `.docx` | CSC411-TM-01 |
| 8 | Test-first development | `CSC411/docs/TDD_01_Test_First_Development.md` / `.docx` | CSC411-TDD-01 |
| 9 | CI and automation | `CSC411/docs/CI_01_CI_and_Automation.md` / `.docx` | CSC411-CI-01 |
| 10 | Completion report | `CSC411/docs/09_Completion_Report.md` / `.docx` | CSC411-CR-01 |
| 11 | Individual reflections | `CSC411/docs/10_Reflections.md` / `.docx` | CSC411-RF-01 |
| 12 | Assembly checklist | `CSC411/docs/11_Assembly_Checklist.md` / `.docx` | CSC411-AC-01 |
| 13 | Document build scripts | `CSC411/tools/md2docx.py`, `CSC411/tools/assemble_submission.py` | - |

The delivered Markdown files carry a `csc411_` prefix and a sequence number, except the two activity documents, which are named after their document ID (`csc411_TDD_01_...`, `csc411_CI_01_...`) because they were written after the set was numbered; the table above gives the names they carry once filed into `CSC411/docs/`. Markdown is the editable source for every document; the DOCX is the reading copy generated from it by `md2docx.py`, so a correction is made once, in the Markdown, and re-converted.

---

## 8. Known limitations of the build under test

These are properties of the system, not of the tests, and each is traced to a requirement or a risk in the documents.

- Payment intents are stubbed and always succeed, so no card can actually be declined in this build (RK-03).
- `POST /api/bookings/confirm` books without verifying payment, so a ticket can be issued with no payment record (RK-04, requirements review CT-01).
- The payment schema enum does not include `refunded`, although the refund path writes it (RK-02).
- A refund against a real Stripe payment id throws a 500 in the mock path (RK-02).
- Seat holds are not atomic: there is no transaction and no unique index on (show, seat), so two simultaneous confirmations can both succeed (RK-01).
- The 10-seat limit per booking is enforced in the client only (MR-03).
- The deployed Render API was unreachable on 20 December 2026, so the deployed environment cannot be used as the reference environment (RK-08).
- There is no `.env.example`, and the root README's Angular version does not match `package.json` (MR-06).

---

## 9. Where to start reading

If you have five minutes: this README, then the test plan (CSC411-TP-01) for scope and strategy, then the traceability matrix (CSC411-TM-01) for the state of coverage.

If you are marking the work: the requirement set in the SUT approval package is the baseline every other document references, and the traceability matrix shows, per requirement, which test covers it, what the result was, and which defect it produced.
