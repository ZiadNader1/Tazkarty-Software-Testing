# Individual Reflection - CSC411 Software Testing

**Document ID:** CSC411-RF-01
**Version:** 1.2
**Date:** 20 December 2026
**Project:** Tazkarty - Smart AI Ticket Reservation System, commit `1d258a0`

This is the individual reflection of Ziad Nader Mahfouz Uqab, who carried the work out alone. Section 1 is drawn from the submitted artifacts, sections 2 to 4 are his account of the work, and section 5 lists the files behind every claim.

---

## Page 1 - Ziad Nader Mahfouz Uqab (320230146)

**Role:** requirements owner, test lead, test analyst, automation and performance engineer (the work was carried out solo; the role names come from the brief's artifact list).

### 1. Contribution (pre-filled from the submitted artifacts)

Produced the numbered requirement set FR-1.1 to FR-7.4 (48 requirements) in the SUT approval package, grounded in the backend routes, controllers, models and validation code at commit `1d258a0`. Wrote the test plan (CSC411-TP-01), risk register (CSC411-RR-01, 12 risks), requirements review (CSC411-RV-01, 21 findings), static analysis report (CSC411-SA-01, 9 genuine findings plus the raw ESLint and npm audit output, and a comparison with the repository's own lint run), test design (CSC411-TD-01, 17 equivalence partitions, 4 boundary sets, 2 decision-table sets, 3 state models, 2 white-box analyses), test case catalogue (CSC411-TC-01, 47 cases, all with an execution result), traceability matrix (CSC411-TM-01, 48 requirements, defect register D-01 to D-16 plus D-21 and D-21 in one sequence), the test-first development document (CSC411-TDD-01, three cycles and three BDD scenarios), the CI and automation document (CSC411-CI-01, a green run and a controlled failing run), the completion report (CSC411-CR-01), this repository's README (CSC411-RM-01), this reflection page and the assembly checklist (CSC411-AC-01).

### 2. Contribution in my own words

I did all of it, and the part that took the longest was not the testing. It was getting the system to run the same way twice: a local MongoDB that behaved differently from the seeded fixture, a payment path that is stubbed in one place and real in another, and a suite that passed on my machine for reasons that had nothing to do with the code. Writing the 48 requirements from the routes and controllers was slow but straightforward; making the environment honest enough that a result meant something took most of the time. The artifact I would call mine rather than the project's is the requirement set, because every other document points back at it, and because writing it forced me to read the whole backend before I tested any of it.

### 3. Challenges

The hardest problem was the pipeline. It went green, and the green run was not real: the component project imports a build artifact that nothing in the workflow produced, and the script that made it read TypeScript out of the frontend's `node_modules`, which the workflow never installed. So the recorded run proved that the commands worked on a machine where I had already prepared things, not that the workflow worked. Finding that meant reading the failing step instead of the passing summary, and the fix was two small commits: pin `@eslint/js` to major 9, and add the missing build step. The lesson cost me an afternoon and it is the one I would keep: a green run from a prepared machine is not evidence, and I should have run the workflow from a clean clone on the first day rather than trusting the transcript.

The second one was smaller and just as annoying: a BDD step built its URL by joining a base that already ended in `/api` with a path that started with `/api`, so every request went to `/api/api/...` and Express answered 404. The step never resolved, so the project hung instead of failing, and nothing told me why.

### 4. Lessons learned

Two things I did not know before this project. First, coverage by function and coverage by statement tell different stories: a file can report 87 percent of statements covered while none of its functions ever runs, and I would not have looked at the function counter if the module had not been chosen as a white-box target. Second, a boundary case written before the implementation catches mistakes that review does not: the first version of the seat-limit guard compared `>= 10` and refused a legal ten-seat booking, and the test that caught it existed before the guard did.

If I started again, I would write the pipeline and one end-to-end test in the first week, on a clean clone, before writing any document. Almost everything that went wrong later came from trusting something that had been prepared by hand.

### 5. Links to my work

Every file below also has a `.docx` reading copy with the same base name.

| Artifact | File | Document ID |
| --- | --- | --- |
| Requirement set | SUT approval package, section 3 | (no ID) |
| Test plan | `02_Test_Plan.md` | CSC411-TP-01 |
| Risk register | `03_Risk_Register.md` | CSC411-RR-01 |
| Requirements review | `04_Requirements_Review.md` | CSC411-RV-01 |
| Static analysis report | `05_Static_Analysis_Report.md` + `evidence/` | CSC411-SA-01 |
| Test design | `06_Test_Design.md` | CSC411-TD-01 |
| Test case catalogue | `07_Test_Case_Catalogue.md` | CSC411-TC-01 |
| Traceability matrix | `08_Traceability_Matrix.md` | CSC411-TM-01 |
| Test-first development | `TDD_01_Test_First_Development.md` | CSC411-TDD-01 |
| CI and automation | `CI_01_CI_and_Automation.md` | CSC411-CI-01 |
| Completion report | `09_Completion_Report.md` | CSC411-CR-01 |
| Repository README | `README.md` | CSC411-RM-01 |
| Assembly checklist | `11_Assembly_Checklist.md` | CSC411-AC-01 |

**Signed:** ______________________  **Date:** ____________
