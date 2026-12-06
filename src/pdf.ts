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
