// Minimal PDF text extractor: page -> text. Handles FlateDecode content
// streams, Tj / TJ operators, literal + hex strings, WinAnsi-ish bytes.
import { inflateSync } from "node:zlib";
import { readFileSync } from "node:fs";

export function ascii85Decode(data: Buffer): Buffer {
  let s = data.toString("latin1").replace(/\s/g, "");
  if (s.startsWith("<~")) s = s.slice(2);
  if (s.endsWith("~>")) s = s.slice(0, -2);
  const out: number[] = [];
  let group: number[] = [];
  const flush = (chars: number[], take: number) => {
    while (chars.length < 5) chars.push(117); // 'u' char code; digit is 117-33 = 84
    let v = 0;
    for (const c of chars) v = v * 85 + (c - 33);
    v >>>= 0;
    const bytes = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
    for (let i = 0; i < take; i++) out.push(bytes[i]);
  };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "z" && group.length === 0) {
      out.push(0, 0, 0, 0);
      continue;
    }
    group.push(c.charCodeAt(0));
    if (group.length === 5) {
      flush(group, 4);
      group = [];
    }
  }
  if (group.length > 1) flush(group, group.length - 1);
  return Buffer.from(out);
}

export function decodeStream(dict: string, data: Buffer): Buffer | null {
  let buf = data;
  if (/\/ASCII85Decode/.test(dict)) {
    try {
      buf = ascii85Decode(buf);
    } catch {
      return null;
    }
  }
  if (/\/FlateDecode/.test(dict)) {
    try {
      buf = inflateSync(buf);
    } catch {
      return null;
    }
  }
  return buf;
}

function decodeBytes(bytes: number[]): string {
  // WinAnsi / Latin-1 mapping is close enough for ASCII + common punctuation.
  return bytes.map((b) => String.fromCharCode(b)).join("");
}

function extractStrings(content: string): string {
  let out = "";
  let i = 0;
  const n = content.length;
  while (i < n) {
    const ch = content[i];
    if (ch === "(") {
      // literal string, honour escapes and nesting
      let depth = 1;
      let buf: number[] = [];
      i++;
      while (i < n && depth > 0) {
        const c = content[i];
        if (c === "\\" && i + 1 < n) {
          const nx = content[i + 1];
          if (nx === "n") buf.push(10);
          else if (nx === "r") buf.push(13);
          else if (nx === "t") buf.push(9);
          else if (nx === "(" || nx === ")" || nx === "\\") buf.push(nx.charCodeAt(0));
          else if (nx >= "0" && nx <= "7") {
            let oct = nx;
            let j = i + 2;
            while (j < n && j < i + 4 && content[j] >= "0" && content[j] <= "7") {
              oct += content[j];
              j++;
            }
            buf.push(parseInt(oct, 8));
            i = j - 1;
          } else buf.push(nx.charCodeAt(0));
          i += 2;
          continue;
        }
        if (c === "(") depth++;
        else if (c === ")") {
          depth--;
          if (depth === 0) {
            i++;
            break;
          }
        }
        if (depth > 0) buf.push(c.charCodeAt(0));
        i++;
      }
      out += decodeBytes(buf);
    } else if (ch === "<" && content[i + 1] !== "<") {
      // hex string
      let hex = "";
      i++;
      while (i < n && content[i] !== ">") {
        if (/[0-9a-fA-F]/.test(content[i])) hex += content[i];
        i++;
      }
      i++;
      const buf: number[] = [];
      for (let k = 0; k + 1 < hex.length; k += 2) buf.push(parseInt(hex.slice(k, k + 2), 16));
      out += decodeBytes(buf);
    } else if (ch === "T" && content.slice(i, i + 2) === "Tj") {
      out += " ";
      i += 2;
    } else if (ch === "T" && content.slice(i, i + 2) === "TJ") {
      out += " ";
      i += 2;
    } else if (ch === "T" && content[i + 1] === "d") {
      out += "\n";
      i += 2;
    } else {
      i++;
    }
  }
  return out;
}

export function extractPdfPages(buf: Buffer): { pages: string[]; pageCount: number } {
  const raw = buf.toString("latin1");
  // Page count from /Count (first /Type /Pages count) — fall back to /Count max.
  let pageCount = 0;
  const countRe = /\/Type\s*\/Pages[^>]*?\/Count\s+(\d+)/g;
  let m: RegExpExecArray | null;
  while ((m = countRe.exec(raw))) pageCount = Math.max(pageCount, parseInt(m[1], 10));

  // Page objects in document order: /Type /Page (not /Pages), each with /Contents ref.
  const pageObjRe = /(\d+)\s+(\d+)\s+obj((?:(?!endobj)[\s\S])*?)\/Type\s*\/Page(?!s)((?:(?!endobj)[\s\S])*?)endobj/g;
  const pages: { contents: number[] }[] = [];
  let pm: RegExpExecArray | null;
  while ((pm = pageObjRe.exec(raw))) {
    const body = pm[3] + pm[4];
    const cRe = /\/Contents\s+(?:\[([^\]]+)\]|(\d+)\s+\d+\s+R)/g;
    const refs: number[] = [];
    let cm: RegExpExecArray | null;
    while ((cm = cRe.exec(body))) {
      if (cm[1]) {
        for (const r of cm[1].match(/\d+\s+\d+\s+R/g) || []) refs.push(parseInt(r, 10));
      } else if (cm[2]) refs.push(parseInt(cm[2], 10));
    }
    pages.push({ contents: refs });
  }

  // Map object number -> stream index (streams appear in object order in most files).
  // Re-scan with object numbers attached.
  const objStreams = new Map<number, Buffer>();
  const objStreamRe = /(\d+)\s+(\d+)\s+obj((?:(?!endobj)[\s\S])*?)stream(?:\r\n|\n|\r)/g;
  let om: RegExpExecArray | null;
  while ((om = objStreamRe.exec(raw))) {
    const num = parseInt(om[1], 10);
    const dict = om[3];
    const start = om.index + om[0].length;
    const endMarker = raw.indexOf("endstream", start);
    if (endMarker < 0) continue;
    let data = Buffer.from(raw.slice(start, endMarker), "latin1");
    while (data.length && (data[data.length - 1] === 0x0a || data[data.length - 1] === 0x0d)) {
      data = data.subarray(0, data.length - 1);
    }
    const decoded = decodeStream(dict, data);
    if (decoded) objStreams.set(num, decoded);
  }

  const texts: string[] = [];
  for (const page of pages) {
    let t = "";
    for (const ref of page.contents) {
      const data = objStreams.get(ref);
      if (!data) continue;
      t += extractStrings(data.toString("latin1")) + "\n";
    }
    texts.push(t.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim());
  }
  if (pageCount === 0) pageCount = texts.length;
  return { pages: texts, pageCount };
}

export interface PageImageMap {
  /** false when no page objects could be found at all — per-page results are unreliable */
  parseOk: boolean;
  /** pageHasImage[i] = page i+1 contains at least one Image XObject */
  pageHasImage: boolean[];
  pageCount: number;
}

// --- Image XObject scan (pre-submit checker, 2026-12-06) ---
// A page "has an image" when one of its Resources /XObject entries resolves
// to an object with /Subtype /Image, directly or via one level of /Form
// XObject nesting. /Resources may be inherited from the /Pages node.
// Heuristic limits (documented, not hidden): inline images (BI…ID…EI in a
// content stream) are NOT detected, and dict scanning assumes Resources
// dicts contain no literal strings with "<<" inside. Dossiers built by
// src/pdfgen.ts and standard generators use XObjects, so this covers the
// rehearsal cases. Page order is file order — the same order extractPdfPages
// uses, so evidence_page N maps to the same page in both functions.

function balancedDict(s: string, start: number): string | null {
  if (s.slice(start, start + 2) !== "<<") return null;
  let depth = 0;
  let i = start;
  while (i < s.length - 1) {
    if (s[i] === "<" && s[i + 1] === "<") {
      depth++;
      i += 2;
      continue;
    }
    if (s[i] === ">" && s[i + 1] === ">") {
      depth--;
      i += 2;
      if (depth === 0) return s.slice(start, i);
      continue;
    }
    i++;
  }
  return null;
}

function dictAfterKey(body: string, key: string): string | null {
  const idx = body.indexOf(key);
  if (idx < 0) return null;
  let i = idx + key.length;
  while (i < body.length && /\s/.test(body[i])) i++;
  if (body.slice(i, i + 2) === "<<") return balancedDict(body, i);
  return null;
}

function refAfterKey(body: string, key: string): number | null {
  const idx = body.indexOf(key);
  if (idx < 0) return null;
  const m = body.slice(idx + key.length).match(/^\s*(\d+)\s+\d+\s+R/);
  return m ? parseInt(m[1], 10) : null;
}

function xobjectRefs(resourcesDict: string, objects: Map<number, string>): number[] {
  const refs: number[] = [];
  const idx = resourcesDict.indexOf("/XObject");
  if (idx < 0) return refs;
  let i = idx + "/XObject".length;
  while (i < resourcesDict.length && /\s/.test(resourcesDict[i])) i++;
  let dict: string | null = null;
  if (resourcesDict.slice(i, i + 2) === "<<") {
    dict = balancedDict(resourcesDict, i);
  } else {
    const ref = resourcesDict.slice(i).match(/^(\d+)\s+\d+\s+R/);
    if (ref) dict = objects.get(parseInt(ref[1], 10)) ?? null;
  }
  if (!dict) return refs;
  const refRe = /(\d+)\s+\d+\s+R/g;
  let m: RegExpExecArray | null;
  while ((m = refRe.exec(dict))) refs.push(parseInt(m[1], 10));
  return refs;
}

function resourcesDictForPage(
  pageBody: string,
  objects: Map<number, string>,
): string | null {
  const own = dictAfterKey(pageBody, "/Resources");
  if (own) return own;
  const ownRef = refAfterKey(pageBody, "/Resources");
  if (ownRef) {
    const d = objects.get(ownRef);
    if (d) return d;
  }
  // Inherited from the /Pages node.
  const parentRef = refAfterKey(pageBody, "/Parent");
  if (parentRef) {
    const parent = objects.get(parentRef);
    if (parent) {
      const inh = dictAfterKey(parent, "/Resources");
      if (inh) return inh;
      const inhRef = refAfterKey(parent, "/Resources");
      if (inhRef) return objects.get(inhRef) ?? null;
    }
  }
  return null;
}

function xobjectHasImage(
  ref: number,
  objects: Map<number, string>,
  depth: number,
): boolean {
  const dict = objects.get(ref);
  if (!dict) return false;
  if (/\/Subtype\s*\/Image\b/.test(dict)) return true;
  if (depth <= 0) return false;
  if (!/\/Subtype\s*\/Form\b/.test(dict)) return false;
  const res = dictAfterKey(dict, "/Resources") ?? (() => {
    const r = refAfterKey(dict, "/Resources");
    return r ? objects.get(r) ?? null : null;
  })();
  if (!res) return false;
  return xobjectRefs(res, objects).some((r) => xobjectHasImage(r, objects, depth - 1));
}

export function pageImageMap(buf: Buffer): PageImageMap {
  const raw = buf.toString("latin1");
  // Object dicts: text between "N 0 obj" and the first "stream" / "endobj".
  const objects = new Map<number, string>();
  const headerRe = /(\d+)\s+\d+\s+obj/g;
  let hm: RegExpExecArray | null;
  while ((hm = headerRe.exec(raw))) {
    const num = parseInt(hm[1], 10);
    const start = hm.index + hm[0].length;
    const endStream = raw.indexOf("stream", start);
    const endObj = raw.indexOf("endobj", start);
    const end = endStream >= 0 && (endObj < 0 || endStream < endObj) ? endStream : endObj;
    if (end < 0) continue;
    objects.set(num, raw.slice(start, end));
  }

  // Page objects in document order (same order extractPdfPages uses).
  const pageObjRe = /(\d+)\s+(\d+)\s+obj((?:(?!endobj)[\s\S])*?)\/Type\s*\/Page(?!s)((?:(?!endobj)[\s\S])*?)endobj/g;
  const pageBodies: string[] = [];
  let pm: RegExpExecArray | null;
  while ((pm = pageObjRe.exec(raw))) pageBodies.push(pm[3] + pm[4]);

  let pageCount = 0;
  const countRe = /\/Type\s*\/Pages[^>]*?\/Count\s+(\d+)/g;
  let cm: RegExpExecArray | null;
  while ((cm = countRe.exec(raw))) pageCount = Math.max(pageCount, parseInt(cm[1], 10));
  if (pageCount === 0) pageCount = pageBodies.length;

  const pageHasImage = pageBodies.map((body) => {
    const res = resourcesDictForPage(body, objects);
    if (!res) return false;
    return xobjectRefs(res, objects).some((r) => xobjectHasImage(r, objects, 1));
  });
  return { parseOk: pageBodies.length > 0, pageHasImage, pageCount };
}

// CLI test: bun src/pdf.ts <file.pdf> [page]
if (import.meta.main) {
  const file = process.argv[2];
  const page = process.argv[3] ? parseInt(process.argv[3], 10) : 0;
  const buf = readFileSync(file);
  const { pages, pageCount } = extractPdfPages(buf);
  console.log("pageCount:", pageCount, "extracted:", pages.length);
  if (page > 0) console.log("--- page", page, "---\n" + (pages[page - 1] ?? "(none)"));
  else pages.forEach((t, i) => console.log("--- page", i + 1, "len", t.length, "---\n" + t.slice(0, 400)));
}
