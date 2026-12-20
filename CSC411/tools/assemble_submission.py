#!/usr/bin/env python3
"""Assemble the CSC411 submission into one document: cover, contents, then every
artifact in the order of the brief's submission table, each on a new page.

Usage:  python3 assemble_submission.py

Outputs (in /downloads):
  CSC411_Combined_Submission.docx
  CSC411_Combined_Submission.pdf

The document is rebuilt from the Markdown sources every time, so when the
execution results arrive the catalogue, matrix and completion report are edited
in their .md files and this script is run once. Page numbers in the contents
table are measured from a first render, then the document is rebuilt with them.
"""
import copy
import io
import os
import subprocess
import sys

sys.path.insert(0, "/downloads")
import md2docx
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.shared import Cm, Pt, RGBColor

NAVY = md2docx.NAVY
SLATE = md2docx.SLATE
GREY = md2docx.GREY
OUT_DOCX = "/downloads/CSC411_Combined_Submission.docx"
OUT_PDF = "/downloads/CSC411_Combined_Submission.pdf"

TITLE = "CSC411 Software Testing - Project Submission"
SUBTITLE = "Tazkarty - Smart AI Ticket Reservation System"
COMMIT = "1d258a0"
DATE = "20 December 2026"
TEAM = ("Submitted by: CSC411 team - Ziad Uqab (320230146) and team members "
        "listed in the project README, section 6")
COURSE = "CSC411 Software Testing - submitted for grading"

# (title, document id, source kind, path)
ARTIFACTS = [
    ("SUT Approval Package - system description, architecture, numbered requirements, testing scope",
     "no document ID assigned", "docx", "/downloads/Tazkarty_CSC411_SUT_Approval_Package.docx"),
    ("Test Plan", "CSC411-TP-01", "md", "/downloads/csc411_01_test_plan.md"),
    ("Risk Register", "CSC411-RR-01", "md", "/downloads/csc411_02_risk_register.md"),
    ("Requirements Review", "CSC411-RV-01", "md", "/downloads/csc411_03_requirements_review.md"),
    ("Static Analysis Report", "CSC411-SA-01", "md", "/downloads/csc411_04_static_analysis_report.md"),
    ("Test Design", "CSC411-TD-01", "md", "/downloads/csc411_05_test_design.md"),
    ("Test Case Catalogue", "CSC411-TC-01", "md", "/downloads/csc411_06_test_case_catalogue.md"),
    ("Traceability Matrix", "CSC411-TM-01", "md", "/downloads/csc411_07_traceability_matrix.md"),
    ("Test-First Development - ATDD cases, three red-green-refactor cycles, BDD scenarios",
     "CSC411-TDD-01", "md", "/downloads/csc411_TDD_01_test_first_development.md"),
    ("CI and Automation - pipeline stages, single test command, green and controlled failing run",
     "CSC411-CI-01", "md", "/downloads/csc411_CI_01_ci_and_automation.md"),
    ("Completion Report", "CSC411-CR-01", "md", "/downloads/csc411_08_completion_report.md"),
    ("Project README - version, setup, dependencies, test command, team, layout",
     "CSC411-RM-01", "md", "/downloads/csc411_09_repository_readme.md"),
    ("Individual Reflections", "CSC411-RF-01", "md", "/downloads/csc411_10_reflection_template.md"),
]


def banner_text(index, title):
    return "Artifact %d of %d - %s" % (index, len(ARTIFACTS), title)


def add_field(par, instr, placeholder="1"):
    fld = OxmlElement("w:fldSimple")
    fld.set(qn("w:instr"), instr)
    r = OxmlElement("w:r")
    rpr = OxmlElement("w:rPr")
    sz = OxmlElement("w:sz"); sz.set(qn("w:val"), "16"); rpr.append(sz)
    r.append(rpr)
    t = OxmlElement("w:t"); t.text = placeholder
    r.append(t)
    fld.append(r)
    par._p.append(fld)


def setup_page(doc):
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21.0), Cm(29.7)
    sec.top_margin, sec.bottom_margin = Cm(1.9), Cm(1.8)
    sec.left_margin, sec.right_margin = Cm(1.9), Cm(1.9)
    sec.different_first_page_header_footer = True
    p = sec.footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("CSC411 Software Testing - Tazkarty - page ")
    r.font.size = Pt(8); r.font.color.rgb = GREY
    add_field(p, "PAGE")
    r = p.add_run(" of ")
    r.font.size = Pt(8); r.font.color.rgb = GREY
    add_field(p, "NUMPAGES")


def cover(doc):
    for _ in range(3):
        doc.add_paragraph()
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(TITLE); r.bold = True; r.font.size = Pt(26); r.font.color.rgb = NAVY
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(SUBTITLE); r.font.size = Pt(15); r.font.color.rgb = SLATE
    doc.add_paragraph()
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("System under test at commit %s" % COMMIT); r.font.size = Pt(10.5); r.font.color.rgb = GREY
    for _ in range(6):
        doc.add_paragraph()

    rows = [
        ("Course", COURSE),
        ("Date", DATE),
        ("Team", TEAM),
        ("Contents", "%d artifacts, each starting on a new page and labelled with its document ID" % len(ARTIFACTS)),
        ("Repository", "ZiadNader1/Tazkarty-Smart-Ai-Ticket-reservation-system-"),
    ]
    t = doc.add_table(rows=0, cols=2)
    t.style = "Table Grid"
    t.autofit = False
    for k, v in rows:
        cells = t.add_row().cells
        cells[0].width = Cm(3.6); cells[1].width = Cm(13.4)
        p0 = cells[0].paragraphs[0]; p0.paragraph_format.space_after = Pt(2)
        r0 = p0.add_run(k); r0.bold = True; r0.font.size = Pt(9.5); r0.font.color.rgb = NAVY
        p1 = cells[1].paragraphs[0]; p1.paragraph_format.space_after = Pt(2)
        r1 = p1.add_run(v); r1.font.size = Pt(9.5); r1.font.color.rgb = SLATE
        md2docx.shade(cells[0], "EEF2F7")
    md2docx.fix_widths(t, [3.6, 13.4])

    doc.add_paragraph()
    p = doc.add_paragraph()
    r = p.add_run("How this document is assembled: the cover and this front matter are generated by "
                  "assemble_submission.py, which then renders every artifact from its Markdown source "
                  "(the approval package from its DOCX) into one file. Editing a document means editing "
                  "its source and running the script again, so the combined document cannot drift from "
                  "the individual artifacts.")
    r.font.size = Pt(8.5); r.font.color.rgb = GREY


def contents(doc, pages):
    doc.add_page_break()
    h = doc.add_heading("Contents", level=1)
    h.paragraph_format.space_after = Pt(10)

    t = doc.add_table(rows=1, cols=4)
    t.style = "Table Grid"
    t.autofit = False
    hdr = t.rows[0].cells
    for i, name in enumerate(["#", "Artifact", "Document ID", "Page"]):
        c = hdr[i]; c.text = ""
        p = c.paragraphs[0]; p.paragraph_format.space_after = Pt(1)
        r = p.add_run(name); r.bold = True; r.font.size = Pt(8.6)
        r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        md2docx.shade(c, md2docx.HDR_FILL)
    for n, (title, doc_id, kind, path) in enumerate(ARTIFACTS, start=1):
        cells = t.add_row().cells
        vals = [str(n), title, doc_id, str(pages.get(n, "")) if pages else ""]
        for i, v in enumerate(vals):
            c = cells[i]; c.text = ""
            p = c.paragraphs[0]
            p.paragraph_format.space_after = Pt(1); p.paragraph_format.line_spacing = 1.0
            r = p.add_run(v); r.font.size = Pt(8.4); r.font.color.rgb = SLATE
            if n % 2 == 0:
                md2docx.shade(c, md2docx.ALT_FILL)
    md2docx.fix_widths(t, [0.9, 9.6, 3.4, 1.4])

    doc.add_paragraph()
    p = doc.add_paragraph()
    r = p.add_run("The brief allows related documents to be combined in one repository as long as each is "
                  "clearly labelled. Every artifact below also exists as its own file with the same document ID; "
                  "this document is the reading copy, not a replacement for them.")
    r.font.size = Pt(8.5); r.font.color.rgb = GREY


def append_docx(target, path):
    """Copy the body of another DOCX into target, remapping embedded images."""
    src = Document(path)
    body = target.element.body
    sectPr = body.find(qn("w:sectPr"))
    for child in list(src.element.body):
        if child.tag == qn("w:sectPr"):
            continue
        new = copy.deepcopy(child)
        for blip in new.iter(qn("a:blip")):
            rid = blip.get(qn("r:embed"))
            if rid and rid in src.part.related_parts:
                part = src.part.related_parts[rid]
                if not hasattr(part, "blob"):
                    continue
                # re-add the bytes through the target package's own image
                # registry, so each artifact's images get unique part names
                new_rid, _image = target.part.get_or_add_image(io.BytesIO(part.blob))
                blip.set(qn("r:embed"), new_rid)
        if sectPr is not None:
            sectPr.addprevious(new)
        else:
            body.append(new)


def build(pages=None):
    doc = md2docx.new_doc()
    setup_page(doc)
    cover(doc)
    contents(doc, pages)

    for n, (title, doc_id, kind, path) in enumerate(ARTIFACTS, start=1):
        doc.add_page_break()
        # artifact banner
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run("CSC411 SUBMISSION" + ("  |  " + doc_id if doc_id else ""))
        r.font.size = Pt(7.5); r.bold = True; r.font.color.rgb = GREY
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(8)
        r = p.add_run(banner_text(n, title))
        r.font.size = Pt(9); r.bold = True; r.font.color.rgb = NAVY
        md2docx.hrule(doc)

        if kind == "md":
            lines = open(path, encoding="utf-8").read().splitlines()
            md2docx.render_lines(doc, lines)
        else:
            append_docx(doc, path)

    doc.save(OUT_DOCX)
    return OUT_DOCX


def to_pdf(docx_path):
    subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", "/downloads", docx_path],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=300)
    return OUT_PDF


def measure(pdf_path):
    txt = subprocess.run(["pdftotext", "-layout", pdf_path, "-"], capture_output=True, text=True, check=True).stdout
    pages = txt.split("\f")
    found = {}
    for n, (title, doc_id, kind, path) in enumerate(ARTIFACTS, start=1):
        needle = banner_text(n, title)[:60]
        for i, page in enumerate(pages, start=1):
            if needle in " ".join(page.split()):
                found[n] = i
                break
    return found


def main():
    build(None)
    to_pdf(OUT_DOCX)
    pages = measure(OUT_PDF)
    build(pages)
    to_pdf(OUT_DOCX)
    final = measure(OUT_PDF)
    total = subprocess.run(["pdfinfo", OUT_PDF], capture_output=True, text=True).stdout
    print("artifacts:", len(ARTIFACTS))
    for n, (title, doc_id, kind, path) in enumerate(ARTIFACTS, start=1):
        flag = "" if final.get(n) == pages.get(n) else "  (page moved after rebuild)"
        print("  %2d %-28s %-22s p.%s%s" % (n, title[:28], doc_id, final.get(n, "?"), flag))
    print([l for l in total.splitlines() if l.startswith("Pages")])


if __name__ == "__main__":
    main()
