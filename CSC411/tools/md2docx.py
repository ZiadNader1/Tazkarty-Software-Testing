#!/usr/bin/env python3
"""Convert the CSC411 markdown artefacts to styled DOCX (consistent with the approval package)."""
import re
import sys
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

NAVY = RGBColor(0x1F, 0x38, 0x64)
SLATE = RGBColor(0x33, 0x41, 0x55)
GREY = RGBColor(0x5A, 0x67, 0x78)
HDR_FILL = "1F3864"
ALT_FILL = "EEF2F7"
TOTAL_W = 17.0  # cm usable width


def new_doc():
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21.0), Cm(29.7)
    sec.top_margin, sec.bottom_margin = Cm(1.9), Cm(1.8)
    sec.left_margin, sec.right_margin = Cm(1.9), Cm(1.9)
    st = doc.styles["Normal"]
    st.font.name = "Calibri"
    st.font.size = Pt(9.8)
    st.font.color.rgb = SLATE
    st.paragraph_format.space_after = Pt(5)
    st.paragraph_format.line_spacing = 1.1
    for name, size, before, after in [("Heading 1", 18, 0, 8), ("Heading 2", 13, 14, 5),
                                      ("Heading 3", 11, 10, 3), ("Heading 4", 10, 8, 2)]:
        s = doc.styles[name]
        s.font.name = "Calibri"
        s.font.size = Pt(size)
        s.font.bold = True
        s.font.color.rgb = NAVY
        s.paragraph_format.space_before = Pt(before)
        s.paragraph_format.space_after = Pt(after)
        s.paragraph_format.keep_with_next = True
    return doc


def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    tcPr.append(shd)


def fix_widths(t, widths):
    tbl = t._tbl
    tblPr = tbl.tblPr
    for el in tblPr.findall(qn("w:tblLayout")):
        tblPr.remove(el)
    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    tblPr.append(layout)
    grid = tbl.find(qn("w:tblGrid"))
    if grid is not None:
        tbl.remove(grid)
    grid = OxmlElement("w:tblGrid")
    for w in widths:
        gc = OxmlElement("w:gridCol")
        gc.set(qn("w:w"), str(int(Cm(w).twips)))
        grid.append(gc)
    tbl.insert(list(tbl).index(tblPr) + 1, grid)
    for row in t.rows:
        for i, cell in enumerate(row.cells):
            cell.width = Cm(widths[i])


def hrule(doc):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(4)
    pPr = p._p.get_or_add_pPr()
    pbdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "6")
    bottom.set(qn("w:color"), "1F3864")
    pbdr.append(bottom)
    pPr.append(pbdr)
    return p


def no_split(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement("w:cantSplit")
    el.set(qn("w:val"), "true")
    trPr.append(el)


INLINE = re.compile(r"(\*\*.+?\*\*|`.+?`|\*[^*]+?\*)")


def add_inline(par, text, size=9.8, color=SLATE, bold_all=False):
    for piece in INLINE.split(text):
        if not piece:
            continue
        if piece.startswith("**") and piece.endswith("**") and len(piece) > 4:
            r = par.add_run(piece[2:-2]); r.bold = True
        elif piece.startswith("`") and piece.endswith("`") and len(piece) > 2:
            r = par.add_run(piece[1:-1]); r.font.name = "Consolas"; r.font.size = Pt(size - 0.6)
        elif piece.startswith("*") and piece.endswith("*") and len(piece) > 2:
            r = par.add_run(piece[1:-1]); r.italic = True
        else:
            r = par.add_run(piece)
        r.font.size = Pt(size)
        r.font.color.rgb = color
        if bold_all:
            r.bold = True


def is_table_row(line):
    return line.strip().startswith("|") and line.strip().endswith("|")


def split_row(line):
    cells = [c.strip() for c in line.strip().strip("|").split("|")]
    return cells


def add_table(doc, rows, sep):
    header = rows[0]
    body = rows[1:]
    ncol = len(header)
    # widths from the dash runs in the separator line
    dashes = [len(x) for x in re.findall(r":?-+:?", sep)]
    if len(dashes) != ncol or sum(dashes) == 0:
        dashes = [10] * ncol
    total = sum(dashes)
    widths = [max(1.35, TOTAL_W * d / total) for d in dashes]
    scale = TOTAL_W / sum(widths)
    widths = [w * scale for w in widths]

    t = doc.add_table(rows=1, cols=ncol)
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    hdr = t.rows[0]
    if len(body) > 6:
        trPr = hdr._tr.get_or_add_trPr()
        el = OxmlElement("w:tblHeader")
        el.set(qn("w:val"), "true")
        trPr.append(el)
    for i, h in enumerate(header):
        c = hdr.cells[i]
        c.text = ""
        p = c.paragraphs[0]
        p.paragraph_format.space_after = Pt(1)
        p.paragraph_format.space_before = Pt(1)
        r = p.add_run(h.replace("**", ""))
        r.bold = True
        r.font.size = Pt(8.4)
        r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        p.paragraph_format.keep_with_next = True
        shade(c, HDR_FILL)
    for j, row in enumerate(body):
        cells = t.add_row().cells
        for i in range(ncol):
            val = row[i] if i < len(row) else ""
            c = cells[i]
            c.text = ""
            p = c.paragraphs[0]
            p.paragraph_format.space_after = Pt(1)
            p.paragraph_format.space_before = Pt(1)
            p.paragraph_format.line_spacing = 1.0
            add_inline(p, val, size=8.2)
            if j % 2 == 1:
                shade(c, ALT_FILL)
    for r in t.rows[1:]:
        no_split(r)
    fix_widths(t, widths)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)



def _new_list_numid(doc):
    """Create a fresh numbering instance for an ordered list so each list restarts at 1."""
    try:
        numbering = doc.part.numbering_part.element
    except Exception:
        return None
    abs_id = None
    style = doc.styles["List Number"]
    ppr = style.element.find(qn("w:pPr"))
    if ppr is not None:
        numpr = ppr.find(qn("w:numPr"))
        if numpr is not None:
            nid = numpr.find(qn("w:numId"))
            if nid is not None:
                style_num_id = nid.get(qn("w:val"))
                for num in numbering.findall(qn("w:num")):
                    if num.get(qn("w:numId")) == style_num_id:
                        a = num.find(qn("w:abstractNumId"))
                        if a is not None:
                            abs_id = a.get(qn("w:val"))
    if abs_id is None:
        return None
    used = [int(n.get(qn("w:numId"))) for n in numbering.findall(qn("w:num"))]
    new_id = max(used) + 1
    num = OxmlElement("w:num")
    num.set(qn("w:numId"), str(new_id))
    a = OxmlElement("w:abstractNumId")
    a.set(qn("w:val"), abs_id)
    num.append(a)
    ov = OxmlElement("w:lvlOverride")
    ov.set(qn("w:ilvl"), "0")
    so = OxmlElement("w:startOverride")
    so.set(qn("w:val"), "1")
    ov.append(so)
    num.append(ov)
    numbering.append(num)
    return new_id


def render_lines(doc, lines):
    """Append the rendered markdown in `lines` to an existing document `doc`."""
    i = 0
    first_h1 = True
    in_code = False
    code_buf = []
    ol_num_id = None
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()
        if not re.match(r"^\d+\.\s+", stripped):
            ol_num_id = None

        m_img = re.match(r"^!\[(.*?)\]\((.+?)\)\s*$", stripped)
        if m_img:
            import os
            path = m_img.group(2)
            if not os.path.isabs(path):
                path = os.path.join(os.getcwd(), path)
            if os.path.exists(path):
                doc.add_picture(path, width=Cm(15.6))
                doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
            else:
                doc.add_paragraph("[missing figure: %s]" % m_img.group(2))
            i += 1
            continue

        if stripped.startswith("```"):
            if in_code:
                p = doc.add_paragraph()
                p.paragraph_format.space_after = Pt(6)
                r = p.add_run("\n".join(code_buf))
                r.font.name = "Consolas"
                r.font.size = Pt(7.8)
                r.font.color.rgb = SLATE
                pPr = p._p.get_or_add_pPr()
                shd = OxmlElement("w:shd")
                shd.set(qn("w:val"), "clear")
                shd.set(qn("w:color"), "auto")
                shd.set(qn("w:fill"), "F4F6F8")
                pPr.append(shd)
                code_buf = []
                in_code = False
            else:
                in_code = True
            i += 1
            continue
        if in_code:
            code_buf.append(line)
            i += 1
            continue

        if is_table_row(line) and i + 1 < len(lines) and re.match(r"^\|[\s:|-]+\|$", lines[i + 1].strip()):
            sep = lines[i + 1].strip()
            rows = [split_row(line)]
            j = i + 2
            while j < len(lines) and is_table_row(lines[j]):
                rows.append(split_row(lines[j]))
                j += 1
            add_table(doc, rows, sep)
            i = j
            continue

        if not stripped:
            i += 1
            continue

        if stripped == "<!-- pagebreak -->":
            doc.add_page_break()
            i += 1
            continue

        if stripped.startswith("#### "):
            doc.add_heading(re.sub(r"[`*]", "", stripped[5:]), level=4)
        elif stripped.startswith("### "):
            doc.add_heading(re.sub(r"[`*]", "", stripped[4:]), level=3)
        elif stripped.startswith("## "):
            doc.add_heading(re.sub(r"[`*]", "", stripped[3:]), level=2)
        elif stripped.startswith("# "):
            h = doc.add_heading(re.sub(r"[`*]", "", stripped[2:]), level=1)
            if first_h1:
                first_h1 = False
        elif stripped in ("---", "***", "___"):
            hrule(doc)
        elif re.match(r"^[-*]\s+", stripped):
            text = re.sub(r"^[-*]\s+", "", stripped)
            indent = len(line) - len(line.lstrip())
            p = doc.add_paragraph(style="List Bullet")
            p.paragraph_format.left_indent = Cm(0.6 + 0.4 * (indent // 2))
            p.paragraph_format.space_after = Pt(2)
            add_inline(p, text)
        elif re.match(r"^\d+\.\s+", stripped):
            text = re.sub(r"^\d+\.\s+", "", stripped)
            p = doc.add_paragraph(style="List Number")
            p.paragraph_format.left_indent = Cm(0.6)
            p.paragraph_format.space_after = Pt(2)
            if ol_num_id is None:
                ol_num_id = _new_list_numid(doc)
            if ol_num_id is not None:
                ppr = p._p.get_or_add_pPr()
                numpr = ppr.get_or_add_numPr()
                numpr.get_or_add_ilvl().val = 0
                numpr.get_or_add_numId().val = ol_num_id
            add_inline(p, text)
        else:
            p = doc.add_paragraph()
            add_inline(p, stripped)
        i += 1

    return doc


def convert(md_path, docx_path):
    lines = open(md_path, encoding="utf-8").read().splitlines()
    doc = new_doc()
    render_lines(doc, lines)
    doc.save(docx_path)
    return docx_path


if __name__ == "__main__":
    for path in sys.argv[1:]:
        out = path.replace(".md", ".docx")
        convert(path, out)
        print("wrote", out)
