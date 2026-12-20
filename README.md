# Tazkarty | CSC411 verification project
Source https://github.com/ZiadNader1/Tazkarty-Smart-Ai-Ticket-reservation-system- at 1d258a01c5fc5c9e0924a6f01fad9263a81a76b1, backend 2.0.0 and Angular 21. Independent local Git history. The API, Angular application and original design notes are included. Legacy debug utilities, original deployment configuration, server uploads and unrelated screenshots are omitted. No external keys required. Use only a disposable local environment.

## Start here
Extract the ZIP. The directory contains a Git repository including hidden .git. Keep that folder. Run git log --oneline to verify. Do not use GitHub web file upload for submission because it loses history. Create an empty team repository, add it as origin, then push main with Git after reviewing the contents. Do not overwrite the original project.

Windows shortcut from extracted root in Command Prompt with Node 24, Git for Windows (default path) and Docker Desktop running Linux containers, ports 5000 and 27017 free

    qa\windows.cmd

This convenience wrapper has not been executed on Windows. The verified path is Bash on Linux with Node 24.24.0, npm, curl and MongoDB 7.0.14. Use Git Bash on Windows for the following commands. Start a fresh dedicated database, either with Docker

    docker run --rm -d --name taz-qa -p 127.0.0.1:27017:27017 mongo:7.0.14 --replSet qa --bind_ip_all

or use a local MongoDB binary in a dedicated terminal

    mongod --dbpath "$(mktemp -d)" --replSet qa --bind_ip 127.0.0.1

From the root install once and then run the functional suite with one command

    npm ci --prefix backend --ignore-scripts
    bash qa/run.sh

The harness initializes the qa replica, launches the API and stops it on exit. Every HTTP test deletes and reseeds events, shows, seats, users, promocodes, reviews, tickets, payments and notifications in tazkarty_qa. Never use a shared database. For an entirely fresh start stop the disposable container with docker stop taz-qa and recreate it. No .env needed. Test identities use short-lived fixture tokens. No real payments, mail or AI.

## View the application
After installation with the database running, while tests are stopped

    npm ci --prefix Frontend/tazkarty-frontend --ignore-scripts
    bash qa/demo.sh

Open http://localhost:4200 and http://localhost:5000 in a browser. Ctrl+C to stop. Local QA records are minimal and do not populate a full storefront. An empty catalog is expected before fixtures are created. Smoke evidence covers HTTP shell and API root only. The client is outside the automated API scope.

## Reproduce evidence
- bash qa/ci.sh runs a clean backend install, ESLint, functional stages and c8. CONTROLLED_FAILURE=1 bash qa/ci.sh intentionally stops after lint on the wrong expectation 81. Actual 80. CI workflow runs on push and manual dispatch. Attach hosted job URLs for normal and controlled runs after pushing. Current evidence is local only.
- bash qa/coverage.sh writes initial and final reports. Open qa/evidence/initial/index.html and final/index.html. Keep a copy of original evidence before reruns.
- python -m pip install locust==2.48.0 then bash qa/performance/run.sh with Python 3.12, from root. CSV and log files are replaced on rerun. Use a fresh database. Original timing was on standalone MongoDB before transactional tests, so use the supplied raw files for the reported comparison.
- qa/baseline.md and ATDD.md record expectations. qa/cases.csv is the test register and traceability matrix. qa/evidence/before.txt and component-before.txt show original failures. regression.txt and success-local.txt document confirmation. setup-retry.txt records a failed local database startup followed by a clean successful retry. controlled.txt records the intentional failure. qa/evidence/smoke.txt contains client title and API root.
- git log --oneline --reverse shows three red/green/refactor cycles. Agent-generated commits are identified as CSC411 QA. bfdaef1 contains proposed fixes. For the original tested API use git worktree add ../baseline 1e4d223 and install dependencies there. Run bash qa/diagnose.sh in that worktree for non-blocking HTTP diagnostics with fresh local Mongo; use node --test backend/qa/component.mjs for components.
- See qa/Report.pdf for decisions, risks and interpretation. No production deployment or remote repository change was performed.

## Team record
Names, IDs, actual contributions and individual reflections must come from the students. Complete qa/Individual.md separately for each of 2 or 3 members and update this section. Disclose tool assistance as required by your course.
