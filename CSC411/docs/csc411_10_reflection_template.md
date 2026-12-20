# Individual Reflection - CSC411 Software Testing

**Document ID:** CSC411-RF-01
**Version:** 1.0
**Date:** 20 December 2026
**Project:** Tazkarty - Smart AI Ticket Reservation System, commit `1d258a0`

**How to use this document.** Page 1 is the member of record for this submission, Ziad Nader Mahfouz Uqab, who carried the work out alone; page 2 is held blank in case a second member joins before the deadline, and must stay blank rather than be filled with a name that did not do the work. Each page has two parts: a part that is already filled in from what the submitted work itself proves (which artifacts exist, which tools were used, what each role produced), and a part only the student can write (what they personally did beyond the artifact list, what went wrong for them, what they learned). Write the second part in your own words, one paragraph per heading, 100 to 200 words each. Do not change the evidence part unless it is factually wrong; if it is, say so in your paragraph rather than deleting the line.

---

## Page 1 - Ziad Nader Mahfouz Uqab (320230146)

**Role:** requirements owner, test lead, test analyst, automation and performance engineer (the work was carried out solo; the role names come from the brief's artifact list).

### 1. Contribution (pre-filled from the submitted artifacts)

Produced the numbered requirement set FR-1.1 to FR-7.4 (48 requirements) in the SUT approval package, grounded in the backend routes, controllers, models and validation code at commit `1d258a0`. Wrote the test plan (CSC411-TP-01), risk register (CSC411-RR-01, 12 risks), requirements review (CSC411-RV-01, 21 findings), static analysis report (CSC411-SA-01, 9 genuine findings plus the raw ESLint and npm audit output, and a comparison with the repository's own lint run), test design (CSC411-TD-01, 17 equivalence partitions, 4 boundary sets, 2 decision-table sets, 3 state models, 2 white-box analyses), test case catalogue (CSC411-TC-01, 30 cases, all with an execution result), traceability matrix (CSC411-TM-01, 48 requirements, defect register D-01 to D-16 and the crosswalk to the executable half's numbering), the test-first development document (CSC411-TDD-01, three cycles and three BDD scenarios), the CI and automation document (CSC411-CI-01, a green run and a controlled failing run), the completion report (CSC411-CR-01), this repository's README (CSC411-RM-01), this reflection page and the assembly checklist (CSC411-AC-01).

### 2. Contribution in my own words

*Write here: what you actually spent the most time on, which artifact you consider yours rather than the project's, and one decision you made that changed the shape of the work.*

### 3. Challenges

*Write here: the hardest problem you hit and how you got past it. If a claim in the requirements or the design turned out to be wrong after you checked the code, say which one and what you did about it.*

### 4. Lessons learned

*Write here: one thing about testing you did not know before this project, and one thing you would do differently if you started again.*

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

<!-- pagebreak -->

## Page 2 - held for an additional member

**Role:** *(leave blank: this page exists only in case a second member joins before submission. A name that did not do the work is worse than an empty page, and the brief's team size is addressed in the README, section 6.)*

### 1. Contribution (pre-filled from the submitted artifacts)

*(to fill: the artifacts this member owns, copied from the same evidence table used on page 1. Delete any row that is not theirs; do not leave a row claiming work they did not do.)*

### 2. Contribution in my own words

*Write here: what you actually spent the most time on, which artifact you consider yours rather than the project's, and one decision you made that changed the shape of the work.*

### 3. Challenges

*Write here: the hardest problem you hit and how you got past it.*

### 4. Lessons learned

*Write here: one thing about testing you did not know before this project, and one thing you would do differently if you started again.*

### 5. Links to my work

Every file below also has a `.docx` reading copy with the same base name.

| Artifact | File | Document ID |
| --- | --- | --- |
| | | |

**Signed:** ______________________  **Date:** ____________

<!-- pagebreak -->

## Page 3 - *(member name)* (student ID)

Duplicate page 2 for each remaining member. The five headings are fixed by the brief: contribution, challenges, lessons learned, links to work, signature.

---

<!-- pagebreak -->

## Appendix - Evidence available to every member

Every claim in a reflection should be checkable against one of these. The table is the same for every page.

| Evidence | What it shows | Where it is |
| --- | --- | --- |
| Repository history | one author identity, `ZiadNader1 <ziad.320230146@ejust.edu.eg>`, commit `1d258a0` under test | `git log` |
| Requirement set | 48 numbered requirements, each traced to a file path in the backend or frontend | SUT approval package, section 3 |
| Test design | which technique was chosen for which input, and why | CSC411-TD-01 |
| Test catalogue | 30 cases with requirement reference, technique, inputs and expected result | CSC411-TC-01 |
| Static analysis raw output | ESLint 9.39.5 with typescript-eslint 8.76.0 and eslint-plugin-security; `npm audit` on both packages | `evidence/04a`, `04b`, `04c` |
| Existing unit specs | 57 spec files in the Angular client, run by `@angular/build:unit-test` | `Frontend/tazkarty-frontend/src` |
| Document build | Markdown to DOCX conversion with styled tables, `md2docx.py`, python-docx 1.2.0 | `tools/md2docx.py` |
| Page verification | every DOCX rendered to PDF with LibreOffice 7.3 and read page by page before submission | conversion step, reproducible |

Tools used across the project, for the tools paragraph of any reflection: ESLint, typescript-eslint, eslint-plugin-security, npm audit, the Angular unit-test builder, Git, LibreOffice, python-docx, and a static read of the Express and Angular source. No tool in this list was used to generate a claim that was not then checked against the code or against the tool's own output.
