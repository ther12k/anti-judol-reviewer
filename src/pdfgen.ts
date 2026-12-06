// Minimal PDF writer for pipeline-generated dossiers (Phase 2 generate step).
// Uncompressed content streams, Helvetica — parseable by src/pdf.ts and by
// any standard reader. Text is sanitised to Latin-1 (Indonesian copy is
// ASCII-safe after transliteration of a few punctuation marks).

function sanitize(s: string): string {
  return s
    .replace(/[—–]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/→/g, "->")
    .replace(/•/g, "-")
    .replace(/[^\x20-\x7E\n]/g, "?");
}

function esc(s: string): string {
  return sanitize(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  for (const para of sanitize(text).split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      if (!word) continue;
      if ((line + " " + word).trim().length > width) {
        lines.push(line.trim());
        line = word;
      } else {
        line = (line + " " + word).trim();
      }
    }
    if (line.trim()) lines.push(line.trim());
    else if (para === "") lines.push("");
  }
  return lines;
}

export interface DossierPage {
  title: string;
  body: string;
}

/** Build a minimal multi-page A4 PDF. Returns the PDF bytes. */
export function buildDossierPdf(pages: DossierPage[], footer: string): Buffer {
  const pageObjs: string[] = [];
  const contentObjs: string[] = [];
  const n = pages.length;
  // Object numbering: 1 Catalog, 2 Pages, 3 Font regular, 4 Font bold,
  // then per page: page obj + content obj.
  const kids: string[] = [];
  const objects: string[] = [];
  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj`);
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] /Count ${n} >>\nendobj`);
  objects.push(`3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj`);
  objects.push(`4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj`);

  pages.forEach((page, i) => {
    const pageObj = 5 + i * 2;
    const contentObj = 6 + i * 2;
    kids.push(`${pageObj} 0 R`);
    objects.push(
      `${pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObj} 0 R >>\nendobj`,
    );
    const lines: string[] = [];
    lines.push("BT /F2 11 Tf 14 TL 56 800 Td");
    for (const l of wrap(page.title, 95)) lines.push(`(${esc(l)}) Tj T*`);
    lines.push("ET");
    lines.push("BT /F1 10 Tf 13 TL 56 770 Td");
    for (const l of wrap(page.body, 100)) lines.push(`(${esc(l)}) Tj T*`);
    lines.push("ET");
    lines.push(`BT /F1 8 Tf 10 TL 56 30 Td (${esc(footer)} -- Page ${i + 1}) Tj ET`);
    const stream = lines.join("\n");
    contentObjs.push(`${contentObj} 0 obj\n<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream\nendobj`);
  });

  const all = [...objects, ...contentObjs];
  // Reorder objects by number for a valid xref.
  const byNum = new Map<number, string>();
  for (const o of all) {
    const m = o.match(/^(\d+) 0 obj/);
    if (m) byNum.set(parseInt(m[1], 10), o);
  }
  const ordered = [...byNum.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const o of ordered) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += o + "\n";
  }
  const xrefPos = Buffer.byteLength(pdf);
  const count = ordered.length + 1;
  pdf += `xref\n0 ${count}\n0000000000 65535 f \n`;
  for (let i = 1; i < count; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  return Buffer.from(pdf, "latin1");
}
