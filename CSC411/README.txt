CSC411 Software Testing - Tazkarty submission bundle
Prepared 20 December 2026. One member: Ziad Nader Mahfouz Uqab (320230146).

Contents
  docs/       Markdown sources and DOCX reading copies, one pair per document
  combined/   CSC411_Combined_Submission.pdf - every artifact in brief order, 76 pages
  approval/   the SUT approval package, DOCX and PDF
  evidence/   raw ESLint and npm audit output cited by the static analysis report
  figures/    the performance chart embedded in the completion report
  tools/      md2docx.py and assemble_submission.py, the scripts that build the DOCX and the combined PDF

Documents
  csc411_01_test_plan.md                         csc411_01_test_plan.docx
  csc411_02_risk_register.md                     csc411_02_risk_register.docx
  csc411_03_requirements_review.md               csc411_03_requirements_review.docx
  csc411_04_static_analysis_report.md            csc411_04_static_analysis_report.docx
  csc411_05_test_design.md                       csc411_05_test_design.docx
  csc411_06_test_case_catalogue.md               csc411_06_test_case_catalogue.docx
  csc411_07_traceability_matrix.md               csc411_07_traceability_matrix.docx
  csc411_08_completion_report.md                 csc411_08_completion_report.docx
  csc411_09_repository_readme.md                 csc411_09_repository_readme.docx
  csc411_10_reflection_template.md               csc411_10_reflection_template.docx
  csc411_11_assembly_checklist.md                csc411_11_assembly_checklist.docx
  csc411_CI_01_ci_and_automation.md              csc411_CI_01_ci_and_automation.docx
  csc411_TDD_01_test_first_development.md        csc411_TDD_01_test_first_development.docx

Rebuild
  python3 tools/md2docx.py docs/<name>.md      # one DOCX from one Markdown file
  python3 tools/assemble_submission.py          # the combined DOCX and PDF

Repository and CI
  Submission repository: https://github.com/ZiadNader1/Tazkarty-Software-Testing (private)
  Green run: https://github.com/ZiadNader1/Tazkarty-Software-Testing/actions/runs/50588895158
  Controlled-failure run: https://github.com/ZiadNader1/Tazkarty-Software-Testing/actions/runs/50589051832

Open items, stated in the documents themselves
  - go/no-go criterion 7 needs a signature (completion report 11.2)
  - the reflection page carries the author's three personal paragraphs unwritten
  - the repository is private; an instructor link needs it made public or an invitation
