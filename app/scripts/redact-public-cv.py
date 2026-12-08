"""Redact personal contact/referee details in the existing CV, retaining original layout."""
import json, re, pathlib
import fitz
root = pathlib.Path(__file__).resolve().parents[2]
path = root / "app/public/assets/Rakat_Bin_Ashraf.pdf"
data = json.loads((root / "portfolio-data.json").read_text())
owner_email = next(c["items"][0]["email"] for c in data if c["section"] == "profile").lower()
phone = re.compile(r"(?<![\w\d])(?:\+?880[\s().-]*)?0?1[3-9](?:[\s().-]*\d){8}(?!\d)")
email = re.compile(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}")
reference = re.compile(r"^\s*(references?|referees?)\s*:?\s*$", re.I)
doc = fitz.open(path)
assert any(p.get_text().strip() for p in doc), "CV has no searchable text; owner review required"
counts = {"phone": 0, "other_email": 0, "reference_lines": 0, "links": 0, "private_address": 0}
# The existing CV uses a three-column terminal reference section. Match the known
# heading or any surviving name, including after an earlier partial redaction.
ref_names = re.compile(r"\b(?:Momenul\s+Haque|Samran\s+Rahman|Kazi\s+Hasib)\b", re.I)
for page in doc:
    lines = []
    for block in page.get_text("rawdict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            chars = [ch for span in line.get("spans", []) for ch in span.get("chars", [])]
            if chars:
                lines.append(("".join(ch["c"] for ch in chars), chars, fitz.Rect(line["bbox"])))
    headings = [rect for line, _, rect in lines if reference.fullmatch(line) or ref_names.search(line)]
    # All references are below the last professional section in this CV.
    if headings:
        y = min(h.y0 for h in headings) - 2
        page.add_redact_annot(fitz.Rect(0, y, page.rect.width, page.rect.height), fill=(1, 1, 1))
        counts["reference_lines"] += sum(rect.y0 >= y for _, _, rect in lines)
    for line, _, rect in lines:
        if re.match(r"^\s*(?:address|phone)\s*:", line, re.I) or re.search(r"H/20|Hatemkha|Boalia", line, re.I):
            page.add_redact_annot(fitz.Rect(118, rect.y0, page.rect.width - 20, rect.y1), fill=(1, 1, 1))
            counts["private_address"] += 1
    for line, chars, rect in lines:
        # CV references are a terminal section; limit removal to its column.
        if any(rect.y0 >= h.y0 - 1 and rect.x0 >= h.x0 - 10 and rect.x0 <= h.x0 + 45 for h in headings):
            page.add_redact_annot(rect, fill=(1, 1, 1))
            counts["reference_lines"] += 1
            continue
        matches = [(m, "phone") for m in phone.finditer(line)]
        matches += [(m, "other_email") for m in email.finditer(line) if m.group().lower() != owner_email]
        for m, label in matches:
            box = fitz.Rect(chars[m.start()]["bbox"])
            for ch in chars[m.start()+1:m.end()]:
                box |= fitz.Rect(ch["bbox"])
            page.add_redact_annot(box, fill=(1, 1, 1))
            counts[label] += 1
    for link in page.get_links():
        uri = str(link.get("uri", ""))
        if uri.lower().startswith("tel:") or (uri.lower().startswith("mailto:") and owner_email not in uri.lower()):
            page.delete_link(link)
            counts["links"] += 1
    page.apply_redactions(images=0, graphics=0, text=0)
if any(counts.values()):
    temp = path.with_suffix(".redacted.pdf")
    doc.save(temp, garbage=4, deflate=True)
    doc.close()
    temp.replace(path)
else:
    doc.close()
with fitz.open(path) as verified:
    text = "\n".join(p.get_text() for p in verified)
    assert re.search(r"r\s*a\s*k\s*a\s*t", text, re.I), "CV identity missing after redaction"
    assert not phone.search(text), "Private phone remains in CV; owner review required"
    assert not any(m.group().lower() != owner_email for m in email.finditer(text)), "Non-owner email remains in CV"
    assert not any(reference.fullmatch(line) for line in text.splitlines()), "Reference heading remains; owner review required"
    assert not ref_names.search(text), "Referee name remains"
    assert not re.search(r"H/20|Hatemkha|Boalia", text, re.I), "Street address remains"
    qa = root / "qa-evidence"
    qa.mkdir(exist_ok=True)
    for i, page in enumerate(verified):
        page.get_pixmap(matrix=fitz.Matrix(1.6, 1.6), alpha=False).save(qa / f"public-cv-{i+1}.png")
print("CV privacy audit:", json.dumps(counts))
