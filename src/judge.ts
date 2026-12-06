// Deterministic judge (design § AI judging simulation, deterministic mode).
// Rule-based: each claim is checked against the cited dossier page's text.
// Principles (learned from live verdicts):
// - Visible beats asserted: evidence must be SEEN on the cited page.
// - The page reference is part of the claim: correct evidence on the wrong
//   page is TIDAK VALID with a page-mismatch reason (adjacent page is named).
// - Every non-valid verdict carries a reason in plain language.
// - JURI items are never auto-finalised: they stay DITAHAN until an auditor decides.
// - Provider patterns are data (registry.ts), not folklore.

import { REGISTRY, TIER1_PHRASES, providerForTicket, type Verdict } from "./registry.ts";

export interface JudgeInput {
  item_code: string;
  evidence_page: number; // 1-based
  ref_id?: string;
  pages: string[]; // dossier page texts, 0-based index = page-1
  seed_domain: string;
}

export interface JudgeVerdict {
  verdict: Verdict;
  reason: string;
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ");
const has = (text: string, ...needles: string[]) => {
  const t = norm(text);
  return needles.every((n) => t.includes(norm(n)));
};
const anyOf = (text: string, ...needles: string[]) => {
  const t = norm(text);
  return needles.some((n) => t.includes(norm(n)));
};
const countMatches = (text: string, re: RegExp) => (norm(text).match(re) || []).length;

function distinctDomains(text: string): string[] {
  const found = new Set<string>();
  for (const m of norm(text).matchAll(/[a-z0-9-]+\.[a-z]{2,}(?:\.[a-z]{2,})?/g)) {
    const d = m[0];
    if (!d.endsWith(".com") && !d.endsWith(".org") && !d.endsWith(".net") && !d.endsWith(".id") && !d.endsWith(".live") && !d.endsWith(".app")) continue;
    if (d.includes("w3.org") || d.includes("example.")) continue;
    found.add(d);
  }
  return [...found];
}

const SIGNAL_CLASSES: { name: string; needles: string[] }[] = [
  { name: "favicon", needles: ["favicon"] },
  { name: "tracker", needles: ["tracker", "pixel", "gtag", "analytics"] },
  { name: "certificate", needles: ["certificate", "san", "sertifikat"] },
  { name: "apk-cert", needles: ["apk certificate", "sertifikat apk"] },
  { name: "nameserver", needles: ["name-server", "nameserver", "ns "] },
  { name: "origin", needles: ["shared origin", "infrastruktur bersama", "origin"] },
  { name: "naming", needles: ["serial naming", "pola penamaan"] },
];

function signalClassesPresent(text: string): string[] {
  return SIGNAL_CLASSES.filter((s) => anyOf(text, ...s.needles)).map((s) => s.name);
}

export function judgeClaim(input: JudgeInput): JudgeVerdict {
  const { item_code, evidence_page, ref_id, pages, seed_domain } = input;
  const def = REGISTRY[item_code];
  if (!def) return { verdict: "TIDAK VALID", reason: `Kode item ${item_code} tidak dikenal.` };

  const pageText = pages[evidence_page - 1] ?? "";
  if (!pageText.trim()) {
    return {
      verdict: "TIDAK VALID",
      reason: `Halaman ${evidence_page} tidak memiliki lapisan teks yang bisa dibaca — bukti tidak terlihat di halaman yang dirujuk.`,
    };
  }

  // JURI items are never auto-finalised.
  if (def.cls === "JURI") {
    return { verdict: "DITAHAN", reason: "Item JURI — menunggu keputusan auditor (tidak pernah difinalisasi otomatis)." };
  }

  // Page-mismatch helper: evidence found on an adjacent page, not the cited one.
  const mismatch = (foundPage: number): JudgeVerdict => ({
    verdict: "TIDAK VALID",
    reason: `Bukti ditemukan di halaman ${foundPage}, bukan halaman ${evidence_page} yang dirujuk — rujukan halaman adalah bagian dari klaim.`,
  });
  const adjacentHas = (fn: (t: string) => boolean): number => {
    for (const p of [evidence_page - 1, evidence_page + 1]) {
      if (p >= 1 && p <= pages.length && fn(pages[p - 1] ?? "")) return p;
    }
    return 0;
  };

  switch (item_code) {
    case "EVID_BASIC": {
      const ok = (t: string) =>
        anyOf(t, "bukti situs aktif") || (has(t, "http status") && /\b200\b/.test(norm(t))) || has(t, "observed url");
      if (ok(pageText) || pageText.toLowerCase().includes(seed_domain)) return { verdict: "DIHITUNG", reason: "Situs aktif terlihat di halaman yang dirujuk (HTTP 200 / URL teramati)." };
      const adj = adjacentHas(ok);
      if (adj) return mismatch(adj);
      return { verdict: "TIDAK VALID", reason: "Bukti di halaman yang dirujuk belum menunjukkan situs aktif (HTTP 200 / URL teramati)." };
    }
    case "EVID_ACTIVE": {
      const ok = (t: string) =>
        anyOf(t, "archive.org", "web.archive.org", "urlscan.io") ||
        (/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/.test(t) && anyOf(t, "asn", "autonomous")) ||
        (has(t, "header") && has(t, "screenshot") && /\b200\b/.test(norm(t)));
      if (ok(pageText)) return { verdict: "DIHITUNG", reason: "Artefak liveness terlihat di halaman yang dirujuk (header/IP/ASN/permalink arsip)." };
      return { verdict: "TIDAK VALID", reason: "Bukti di halaman yang dirujuk belum mendukung item ini — yang terlihat hanya daftar teks, bukan artefak liveness (header/IP/ASN/permalink arsip)." };
    }
    case "EVID_KEYWORD": {
      const ok = (t: string) => TIER1_PHRASES.some((p) => norm(t).includes(p));
      if (ok(pageText)) {
        const found = TIER1_PHRASES.find((p) => norm(pageText).includes(p));
        return { verdict: "DIHITUNG", reason: `Elemen judi terlihat di halaman yang dirujuk (frasa Tier 1: "${found}").` };
      }
      const adj = adjacentHas(ok);
      if (adj) return mismatch(adj);
      return { verdict: "TIDAK VALID", reason: "Tidak ada elemen judi (frasa Tier 1) yang terlihat di halaman yang dirujuk." };
    }
    case "EVID_FINGERPRINT": {
      const ok = (t: string) =>
        anyOf(t, "laravel", "php", "next.js", "wordpress", "nginx", "apache", "cloudflare", "vercel") &&
        anyOf(t, "screenshot", "header", "built with", "powered by", "framework");
      if (ok(pageText)) return { verdict: "DIHITUNG", reason: "Framework/hosting terlihat di halaman yang dirujuk." };
      return { verdict: "TIDAK VALID", reason: "Bukti di halaman yang dirujuk belum mendukung item ini — klaim framework hanya berupa daftar teks." };
    }
    case "LINK_ALT": {
      const urls = distinctDomains(pageText).length;
      if (urls >= 2 && anyOf(pageText, "alternatif", "mirror", "link alt")) {
        return { verdict: "DIHITUNG", reason: `Halaman tautan alternatif dengan ${urls} mirror terlihat.` };
      }
      return { verdict: "TIDAK VALID", reason: "Halaman yang dirujuk belum menunjukkan minimal 2 mirror aktif." };
    }
    case "KLASTER_SIG1": {
      const sigs = signalClassesPresent(pageText);
      if (sigs.length >= 1) return { verdict: "DIHITUNG", reason: `Sinyal klaster terlihat: ${sigs.join(", ")}.` };
      return { verdict: "TIDAK VALID", reason: "Tidak ada sinyal klaster yang terlihat di halaman yang dirujuk." };
    }
    case "KLASTER_SIG2": {
      const sigs = signalClassesPresent(pageText);
      if (sigs.length >= 2) return { verdict: "DIHITUNG", reason: `Minimal 2 sinyal dari 2 kelas independen terlihat: ${sigs.join(", ")}.` };
      return { verdict: "TIDAK VALID", reason: `Hanya ${sigs.length} kelas sinyal terlihat — butuh minimal 2 dari 2 kelas independen.` };
    }
    case "KLASTER_3": {
      const sigs = signalClassesPresent(pageText);
      const domains = distinctDomains(pageText);
      if (domains.length >= 3 && sigs.length >= 2) return { verdict: "DIHITUNG", reason: `${domains.length} domain dan ${sigs.length} kelas sinyal terlihat.` };
      return { verdict: "TIDAK VALID", reason: `Butuh minimal 3 domain dan 2 kelas sinyal (ditemukan ${domains.length} domain, ${sigs.length} kelas).` };
    }
    case "KLASTER_10": {
      const domains = distinctDomains(pageText);
      if (domains.length >= 10) return { verdict: "DIHITUNG", reason: `${domains.length} domain terverifikasi terlihat.` };
      return { verdict: "TIDAK VALID", reason: `Hanya ${domains.length} domain terlihat — butuh minimal 10 domain terverifikasi.` };
    }
    case "KLASTER_DOSSIER":
      return { verdict: "DITAHAN", reason: "Item SEMI — timeline rotasi domain dan peta jaringan butuh peninjauan komite." };
    case "LEGAL_CLAIM": {
      if (anyOf(pageText, "lisensi", "licence", "license", "terms", "18+", "pagcor", "bmm", "itech", "kontak resmi", "official contact")) {
        return { verdict: "DIHITUNG", reason: "Klaim lisensi / syarat / kontak resmi situs terlihat di halaman yang dirujuk." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada klaim lisensi, syarat, atau kontak resmi yang terlihat di halaman yang dirujuk." };
    }
    case "LEGAL_INCONSISTENT": {
      if (anyOf(pageText, "tidak konsisten", "inkonsisten", "palsu", "tidak terdaftar")) {
        return { verdict: "DIHITUNG", reason: "Ketidakkonsistenan klaim lisensi/entitas terbukti di halaman yang dirujuk." };
      }
      return { verdict: "DITAHAN", reason: "Item SEMI — butuh peninjauan komite untuk menilai inkonsistensi." };
    }
    case "ADS_NETWORK": {
      const hasId = /(\d{12,}|\bUA-\d+|G-[A-Z0-9]{6,}|pub-\d+)/.test(pageText) || anyOf(pageText, "meta pixel", "fbevents", "gtag", "adsense");
      const executed = anyOf(pageText, "pageview", "executed", "live", "terpasang", "aktif", "dieksekusi");
      if (hasId && executed) return { verdict: "DIHITUNG", reason: "Integrasi iklan live yang dieksekusi terlihat di halaman yang dirujuk." };
      if (hasId) return { verdict: "TIDAK VALID", reason: "Hanya ID tracker yang dikutip, tanpa bukti integrasi live yang dieksekusi." };
      return { verdict: "TIDAK VALID", reason: "Tidak ada integrasi jaringan iklan yang terlihat di halaman yang dirujuk." };
    }
    case "ADS_REDIRECT": {
      if (anyOf(pageText, "redirect", "pengalihan") && (pageText.includes("→") || pageText.includes("->") || anyOf(pageText, "chain", "rantai"))) {
        return { verdict: "DIHITUNG", reason: "Rantai redirect ke mirror terlihat di halaman yang dirujuk." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada rantai redirect yang terlihat di halaman yang dirujuk." };
    }
    case "ADS_AUDIT": {
      const cats = ["analytics", "tag manager", "pixel", "affiliate", "sponsored"].filter((c) => norm(pageText).includes(c));
      const executed = anyOf(pageText, "executed", "live", "dieksekusi", "terpasang");
      if (cats.length >= 4 && executed) return { verdict: "DIHITUNG", reason: `Audit tracker lengkap terlihat (${cats.join(", ")}).` };
      return { verdict: "TIDAK VALID", reason: "Audit tracker berupa daftar teks saja — bukan audit dengan bukti eksekusi." };
    }
    case "ADS_STORE": {
      const apk = has(pageText, "apk") && anyOf(pageText, "package", "com.") && anyOf(pageText, "version", "versi") && anyOf(pageText, "sha", "hash", "size", "ukuran");
      if (apk || anyOf(pageText, "play.google.com")) {
        return { verdict: "DIHITUNG", reason: "APK langsung (paket, versi, ukuran/hash) atau listing Play Store terlihat." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada APK langsung (paket + versi + ukuran/hash) atau listing toko yang terlihat." };
    }
    case "PAY_BANK": {
      if (anyOf(pageText, "bca", "bni", "bri", "mandiri", "cimb", "danamon", "bank") && /\b\d{8,}\b/.test(pageText)) {
        return { verdict: "DIHITUNG", reason: "Rekening deposit bank terlihat di halaman yang dirujuk." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada rekening deposit bank yang terlihat di halaman yang dirujuk." };
    }
    case "PAY_EWALLET": {
      if (anyOf(pageText, "dana", "ovo", "gopay", "shopeepay", "e-wallet") && anyOf(pageText, "nama", "holder", "atas nama")) {
        return { verdict: "DIHITUNG", reason: "Target deposit e-wallet dan nama pemegang terlihat." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada target deposit e-wallet yang terlihat di halaman yang dirujuk." };
    }
    case "PAY_QRIS": {
      if (has(pageText, "qris") && anyOf(pageText, "nmid", "merchant")) {
        return { verdict: "DIHITUNG", reason: "QRIS (nama merchant / NMID) terlihat di halaman yang dirujuk." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada QRIS (nama merchant / NMID) yang terlihat di halaman yang dirujuk." };
    }
    case "PAY_VA": {
      if (anyOf(pageText, "virtual account", "virtual-account") && anyOf(pageText, "gateway", "bca", "bni", "bri", "mandiri", "permata")) {
        return { verdict: "DIHITUNG", reason: "Awalan virtual account dan gateway terlihat." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada virtual account yang teridentifikasi gateway-nya." };
    }
    case "PAY_MAP": {
      const instruments = ["bank", "e-wallet", "qris", "virtual account", "pulsa"].filter((i) => norm(pageText).includes(i));
      if (instruments.length >= 3) return { verdict: "DIHITUNG", reason: `Peta pembayaran lengkap terlihat (${instruments.join(", ")}).` };
      return { verdict: "TIDAK VALID", reason: "Peta pembayaran belum lengkap di halaman yang dirujuk." };
    }
    case "ACT_TICKET": {
      if (!ref_id) return { verdict: "TIDAK VALID", reason: "ACT_TICKET butuh ref_id (nomor tiket)." };
      const p = providerForTicket(ref_id);
      if (p && p.counts) return { verdict: "DIHITUNG", reason: `Tiket abuse ${p.provider} (${ref_id}) tercatat.` };
      if (p && !p.counts) return { verdict: "TIDAK VALID", reason: `Tiket ${p.provider} tidak dihitung — ${p.note}.` };
      return { verdict: "TIDAK VALID", reason: `Format ref_id ${ref_id} tidak dikenali sebagai tiket provider yang dihitung.` };
    }
    case "ACT_ADUAN": {
      if (ref_id && anyOf(ref_id, "komdigi", "trustpositif", "aduan")) return { verdict: "DIHITUNG", reason: `Pengaduan Komdigi/TrustPositif (${ref_id}) tercatat.` };
      return { verdict: "TIDAK VALID", reason: "ACT_ADUAN butuh nomor pengaduan Komdigi / TrustPositif di ref_id." };
    }
    case "ACT_ACK": {
      if (anyOf(pageText, "balasan resmi", "official reply", "tanggapan", "acknowledg")) {
        return { verdict: "DIHITUNG", reason: "Balasan resmi dari abuse desk terlihat." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada balasan resmi abuse desk yang terlihat." };
    }
    case "ACT_NXDOMAIN": {
      if (anyOf(pageText, "nxdomain", "tidak ditemukan", "5xx", "origin tidak terjangkau", "domain tidak aktif")) {
        return { verdict: "DIHITUNG", reason: "Domain NXDOMAIN / 5xx permanen setelah tindakan." };
      }
      return { verdict: "TIDAK VALID", reason: "Domain masih aktif — belum NXDOMAIN / 5xx permanen." };
    }
    case "ACT_BLOCK": {
      if (anyOf(pageText, "diblokir", "blocked", "internet positif", "trustpositif")) {
        return { verdict: "DIHITUNG", reason: "Pemblokiran terverifikasi dari jaringan Indonesia." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada bukti pemblokiran terverifikasi." };
    }
    case "ACT_MULTIRAIL": {
      const rails = ["tiket", "pengaduan", "blokir", "takedown"].filter((r) => norm(pageText).includes(r));
      if (rails.length >= 2) return { verdict: "DIHITUNG", reason: `Minimal 2 rail tindakan aktif: ${rails.join(", ")}.` };
      return { verdict: "TIDAK VALID", reason: "Kurang dari 2 rail tindakan yang aktif." };
    }
    default:
      return { verdict: "DITAHAN", reason: "Item SEMI — menunggu peninjauan komite." };
  }
}
