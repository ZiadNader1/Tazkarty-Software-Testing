# Final Assembly Checklist - CSC411 Software Testing

**Document ID:** CSC411-AC-01
**Version:** 1.2
**Date:** 20 December 2026
**Project:** Tazkarty - Smart AI Ticket Reservation System, commit `1d258a0`
**Hard deadline:** 10:15 EET, 20 December 2026

This is the working checklist for putting the submission together. It names every artifact the brief asks for, the file that satisfies it, and its state. Status words mean exactly this: **Ready** means the file exists, has been read back after conversion and needs no further work; **Waiting** means the file exists and is complete except for the named execution data; **Missing** means no file exists yet; **Verify** means the artifact may or may not be in the brief and must be checked against the brief's submission table before the zip is closed.

---

## 1. Artifact status

| # | Artifact (brief) | File(s) that satisfy it | Doc ID | Status |
| --- | ------------------ | ------------------ | ---------- | ------ |
| 1 | SUT approval package: description, architecture diagram, numbered requirements, testing scope | `01_SUT_Approval_Package.docx` and `.pdf`; `architecture.png`, `.svg`, `.dot`; source `draw_architecture.py` | none assigned | **Ready** |
| 2 | Test plan | `02_Test_Plan.md` and `.docx` | CSC411-TP-01 | **Ready** |
| 3 | Risk register: 10 or more risks with likelihood, impact, priority and testing response | `03_Risk_Register.md` and `.docx` | CSC411-RR-01 | **Ready** |
| 4 | Requirements review | `04_Requirements_Review.md` and `.docx` | CSC411-RV-01 | **Ready** |
| 5 | Static analysis report: tool output saved, genuine findings separated from noise | `05_Static_Analysis_Report.md` and `.docx`; `evidence/04a_eslint_backend.txt`, `04b_eslint_frontend.txt`, `04c_npm_audit.txt` | CSC411-SA-01 | **Ready** |
| 6 | Test design: EP, BVA, decision table, state model with invalid transitions | `06_Test_Design.md` and `.docx` | CSC411-TD-01 | **Ready** |
| 7 | Test case catalogue: TC-C, TC-I, TC-S, TC-A IDs with requirement, technique, inputs, expected result | `07_Test_Case_Catalogue.md` and `.docx` | CSC411-TC-01 | **Ready** - all 30 cases carry an Actual and a Status |
| 8 | Traceability matrix: requirements to tests to defects | `08_Traceability_Matrix.md` and `.docx` | CSC411-TM-01 | **Ready** - results, defect register to D-15 and the crosswalk are in |
| 9 | Test-first development: ATDD cases committed first, three red-green-refactor cycles, BDD scenarios | `TDD_01_Test_First_Development.md` and `.docx` | CSC411-TDD-01 | **Ready** - three BDD scenarios passing, branch merged into main |
| 10 | CI and automation: pipeline stages, single test command, evidence of a passing and a controlled failing run | `CI_01_CI_and_Automation.md` and `.docx`; `.github/workflows/ci.yml`; `docs/ci/green-run.txt`, `docs/ci/red-run.txt` | CSC411-CI-01 | **Ready** - both transcripts are in and the limits are stated |
| 11 | Completion report with go/no-go and retrospective | `09_Completion_Report.md` and `.docx` | CSC411-CR-01 | **Ready** - every section written; only the signature is outside the document |
| 12 | Executable test suite | in the repository under `testing/` | - | **In the repository, not in this document set** |
| 13 | Project README: version, setup, dependencies, single test command, team, layout | `09_repository_readme.md`, to be filed as `README.md` at the repository root | CSC411-RM-01 | **Ready** - the team table names one member and says plainly that the brief asks for two to three |
| 14 | Individual reflections, one page per student | `10_Reflection_Template.md` and `.docx` | CSC411-RF-01 | **Ready except his own paragraphs** - page 1 is filled from the evidence, page 2 is held blank for a possible second member |
| 15 | Requirement ID freeze across every artifact | all documents | - | **Ready** - FR-1.1 to FR-7.4 unchanged; defects continue D-01 to D-15 |

### 1.1 Notes, one per row

1. 48 requirements FR-1.1 to FR-7.4. The diagram source is included so the figure can be regenerated rather than redrawn.
2. Five pages: five test levels, entry and exit criteria, schedule, environment, configuration management.
3. 12 risks RK-01 to RK-12, priority P = L x I, plus an early warning column.
4. 21 findings across ambiguity, contradiction, missing requirement and untestable.
5. Nine genuine findings SA-01 to SA-09. Raw tool output is attached unedited and the ESLint configuration is reproduced in the appendix, so the run repeats. Section 6 compares this run with the repository's own lint run and explains why the counts differ.
6. 17 equivalence partitions, 4 boundary value sets, decision tables R1-R7 and K1-K5, 3 state models, 2 white-box analyses.
7. 30 cases written, and every row now carries an Actual and a Status: 28 pass, one fail (TC-I-08, D-14) and one blocked (TC-C-10, Angular runtime).
8. 48 requirements mapped, each with an execution result where a case exists. The defect table holds D-01 to D-15: thirteen from the requirements review and static analysis, D-14 from execution, D-15 from building the suite. Section 3.1 crosswalks the second register's numbering.
9. Three acceptance cases committed before any implementation, three cycles, three BDD scenarios passing. The red states are named with their commits; the abandoned HTTP version is recorded with the reason it failed (a doubled /api prefix in the step URL).
10. Six stages: install the API, install the test workspace, link the runtime modules, lint the API, run the functional suite, upload the evidence. Both runs are recorded; the controlled failing run stops at the failed assertion and exports no results table.
11. Every section is written: execution, defects, coverage, performance, TDD, CI, the go/no-go decision with its conditions and the retrospective. The signature criterion 7 asks for and the author's reflection paragraphs are the only items left.
12. The automation and performance engineer holds the suite in the repository under `testing/`; it is not reproduced in this document set. The repository at `1d258a0` has 57 Angular unit specs and no backend test script, so the command only exists on the branch that adds the harness.
13. There is no `.github/workflows` directory at commit `1d258a0`; the pipeline is the one CSC411-CI-01 describes.
14. The single test command is stated as the command that exists today, not the one that will exist later. The team table names the one member and states that the work was carried out solo against a brief that asks for two to three.
15. Page 1 is pre-filled for Ziad Nader Mahfouz Uqab and his three personal paragraphs are his to write. Page 2 is held blank in case a second member joins, and must stay blank rather than carry a name that did not do the work.
16. Every document cites FR-1.1 to FR-7.4 and nothing else. Any ID in another document that is not in the approved set is a defect in the submission, not a new requirement.

## 2. What must be checked against the brief before the zip closes

The checklist above follows the artifact list this project was built to. Two rows are marked **Verify** in spirit rather than in the table because the brief's own submission table has not been re-read while writing this: whether the brief asks for a CI pipeline as a submitted artifact or only as evidence inside the test plan, and whether it asks for a single combined report in addition to the separate documents. Open the brief's submission table and check both before submission; if it asks for a combined report, the eight documents concatenate in ID order with no editing.

---

## 3. Pre-submission steps, in order

1. **Freeze the requirement IDs.** Diff the requirement list in document 1 against every other document. Any ID in another document that is not in the approved set is a defect in the submission, not a new requirement. Do not renumber to make them match.
2. **Execution columns** are filled in the catalogue (Actual, Status) and the matrix (Result), and the execution defects continue from D-14; the second register's numbering is crosswalked in the matrix, section 3.1.
3. **Finish the completion report**: execution summary, defect summary by severity, coverage against the 48 requirements, performance results, go/no-go decision against the criteria already written, retrospective.
4. **Reflections**: page 1 is filled from the evidence; the three personal paragraphs are the author's to write. Page 2 stays blank.
5. **Regenerate every DOCX from its Markdown** with `python3 md2docx.py csc411_0*.md` so the DOCX matches the final text. Never edit a DOCX directly; the next conversion would overwrite it.
6. **Render each DOCX to PDF** (`soffice --headless --convert-to pdf`) and read the pages: tables not split mid-row, no literal Markdown characters left in headings, no orphaned table header at a page foot.
7. **Assemble the folder** as `CSC411/docs/`, `CSC411/evidence/`, `CSC411/tools/`, matching section 7 of the README, and zip it with the repository link in the README.
8. **Check the cover of each document** for the date, version and document ID, and that the author line matches the solo submission rather than implying colleagues.
9. **Final read of the go/no-go section** by someone who did not write it, so the decision reads as a judgement on evidence rather than a summary of effort.

---

## 4. Risks to the submission itself

| Risk | Effect if it happens | Mitigation |
| --- | --- | --- |
| Execution results arrive after the deadline | Catalogue, matrix and completion report ship with empty execution columns | Submit what exists at 10:15 and say in the completion report that execution data was not available at submission time; an honest skeleton beats a fabricated result |
| The automation suite references requirement IDs that are not in the approved set | The matrix no longer traces cleanly and the submission looks inconsistent | Report the mismatched IDs to the test lead; map them to the approved set or drop them, never renumber the approved set |
| The brief asks for two to three members and the submission names one | README section 6 and the reflection page state it plainly rather than filling a table with names | Nothing to collect; the note in the README and the blank second page are the honest form of it |
| A DOCX is edited by hand after conversion | Next conversion silently reverts the change | All edits go into the Markdown, then re-convert |
| Deployed API still unreachable | No environment evidence from the deployed system | Already handled: the test plan records the local instance as the reference environment and RK-08 carries the consequence |

---

## 5. Definition of done

The submission is ready when every row in section 1 reads **Ready**, the four steps in section 3 that concern execution data are complete, and one person has read the completion report end to end and agrees the go/no-go decision follows from the numbers above it.
