// Arena "HackArena 2026" design shell for the sim's server-rendered pages.
// Design tokens are verbatim from the extracted Arena source
// (/tmp/arena-a/embed2.html, first round; /tmp/arena-b/embed2.html,
// polished follow-up Option B — tokens identical, stat tiles tighter).
// Layout is rebuilt by hand from that source + the rendered preview
// (og-a.png): the Arena app itself is a minified React SPA with hardcoded
// mock data and a mock submit flow, so it cannot be wired to live data
// cleanly — see adoption-baseline-2026-12-06.md for the exact blockers.
// Every number rendered through this shell comes from the sim DB; this
// module only renders. No green anywhere (Rizky's rule); dark mode is
// black/grey only, accent becomes neutral white there, per the tokens.
// B fixes on top (2026-12-06): GLM 5.4 pink accent on stat values;
// Rizky's padding notes — wider tab bar, roomier gap strip / timeline /
// score-trace steps.

export function esc(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const THEME_INIT = `<script>(function(){try{var s=localStorage.getItem("ha26-theme");var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;if(d)document.documentElement.classList.add("dark")}catch(e){}})();</script>`;

export const CSS = `
:root{color-scheme:light;--canvas:#fff;--panel:#fff;--panel-2:#f6f6f7;--line:#e2e2e3;--line-strong:#c2c2c4;--ink:#1b1b1f;--ink-2:#3c3c43;--ink-muted:#62626a;--ink-faint:#74747c;--accent:#f06292;--accent-strong:#a3215a;--accent-soft:#f9d5e5;--accent-fg:#fff;--solid:#1b1b1f;--solid-fg:#fff;--glow:#f0629221;--sh-card:0 1px 2px #1b1b1f0a,0 1px 0 #1b1b1f05;--sh-pop:0 2px 6px #1b1b1f0f,0 20px 44px -14px #1b1b1f3d}
.dark{color-scheme:dark;--canvas:#0a0a0a;--panel:#131313;--panel-2:#1c1c1c;--line:#262626;--line-strong:#3d3d3d;--ink:#f5f5f5;--ink-2:#d4d4d4;--ink-muted:#a1a1a1;--ink-faint:#8c8c8c;--accent:#f5f5f5;--accent-strong:#f5f5f5;--accent-soft:#242424;--accent-fg:#0a0a0a;--solid:#f5f5f5;--solid-fg:#0a0a0a;--glow:#ffffff0e;--sh-card:0 0 0 1px #0000;--sh-pop:0 20px 44px -14px #000000e6}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%}
body{font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;background:var(--canvas);color:var(--ink);min-height:100vh}
a{color:var(--accent-strong);text-decoration:none}
a:hover{text-decoration:underline}
.tnum{font-variant-numeric:tabular-nums}
.muted{color:var(--ink-muted)}
.wrap{max-width:1120px;margin:0 auto;padding:0 20px 48px}
/* top bar */
.topbar{border-bottom:1px solid var(--line);background:var(--canvas)}
.topbar-in{max-width:1120px;margin:0 auto;padding:14px 20px;display:flex;align-items:center;gap:20px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;min-width:0}
.brand:hover{text-decoration:none}
.brand-mark{width:40px;height:40px;border-radius:12px;background:var(--accent);color:var(--accent-fg);display:flex;align-items:center;justify-content:center;flex-shrink:0}
.brand-mark svg{width:22px;height:22px}
.brand-name{font-weight:700;font-size:17px;line-height:1.15;letter-spacing:-.01em;color:var(--ink);white-space:nowrap}
.brand-sub{font-size:12.5px;color:var(--ink-muted);line-height:1.2;white-space:nowrap}
.tabs{display:flex;align-items:center;gap:6px;margin:0 auto;overflow-x:auto;scrollbar-width:none}
.tabs::-webkit-scrollbar{display:none}
.tab{display:inline-flex;align-items:center;gap:7px;padding:11px 18px;border-radius:999px;font-size:14.5px;font-weight:500;color:var(--ink-muted);white-space:nowrap;border:0;background:transparent;cursor:pointer}
@media(min-width:640px){.tab{padding:12px 20px}}
.tab:hover{text-decoration:none;color:var(--ink)}
.tab svg{width:17px;height:17px}
.tab.active{background:var(--accent-soft);color:var(--accent-strong);font-weight:600}
.topright{display:flex;align-items:center;gap:10px;margin-left:auto}
.team-chip{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:999px;padding:5px 12px 5px 5px;font-size:14px;font-weight:600;color:var(--ink)}
.team-chip:hover{text-decoration:none}
.team-av{width:28px;height:28px;border-radius:8px;background:var(--solid);color:var(--solid-fg);display:inline-flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:700}
.theme-toggle{display:inline-flex;border:1px solid var(--line);border-radius:999px;padding:3px;gap:2px;background:var(--panel)}
.theme-toggle button{border:0;background:transparent;color:var(--ink-muted);width:30px;height:30px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.theme-toggle button svg{width:16px;height:16px}
.theme-toggle button.on{background:var(--solid);color:var(--solid-fg)}
/* hero */
.hero{position:relative;overflow:hidden;border:1px solid var(--line);border-radius:24px;background:var(--panel);box-shadow:var(--sh-card);margin-top:22px}
.hero-glow{position:absolute;inset:0;background:radial-gradient(70% 90% at 88% 0%,var(--glow),transparent 70%);pointer-events:none}
.hero-in{position:relative;padding:28px 28px 24px}
.hero-team{display:flex;align-items:center;gap:14px}
.hero-av{width:56px;height:56px;border-radius:16px;background:var(--solid);color:var(--solid-fg);display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700;flex-shrink:0}
.hero-greet{font-size:14.5px;color:var(--ink-muted)}
.hero-name{font-size:24px;font-weight:700;letter-spacing:-.02em;line-height:1.2}
.hero-points{margin-top:26px;display:grid;gap:24px;grid-template-columns:auto minmax(0,1fr);align-items:end}
.hero-points-label{font-size:14.5px;font-weight:500;color:var(--ink-muted)}
.bignum{font-size:72px;font-weight:600;line-height:1;letter-spacing:-.05em;font-variant-numeric:tabular-nums}
@media(min-width:640px){.bignum{font-size:92px}}
.seg-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;font-size:14px}
.seg-head b{font-weight:600}
.seg-head .mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink-muted)}
.segments{margin-top:10px;display:grid;grid-template-columns:repeat(12,1fr);gap:4px}
.seg{height:10px;border-radius:999px;background:var(--line)}
.seg.on{background:var(--accent)}
.seg.held{background:var(--line-strong)}
.hero-note{margin-top:14px;font-size:14.5px;color:var(--ink-2)}
.hero-note b{font-weight:700;color:var(--ink)}
.gap-strip{margin-top:22px;border:1px solid var(--line);border-radius:18px;background:var(--panel);display:flex;align-items:center;gap:18px;padding:18px 20px;flex-wrap:wrap}
.gap-ring{flex-shrink:0}
.gap-text{min-width:0;flex:1}
.gap-title{font-size:16.5px;font-weight:700;letter-spacing:-.01em}
.gap-sub{font-size:13.5px;color:var(--ink-muted);margin-top:2px}
.btn-solid{display:inline-flex;align-items:center;gap:7px;background:var(--solid);color:var(--solid-fg);border:0;border-radius:999px;padding:11px 18px;font-size:14.5px;font-weight:600;cursor:pointer;white-space:nowrap}
.btn-solid:hover{text-decoration:none;opacity:.92}
.btn-ghost{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--ink);cursor:pointer;flex-shrink:0}
.btn-ghost svg{width:19px;height:19px}
.btn-ghost:hover{text-decoration:none}
/* stat cards — 4 across, 2×2 on mobile. Polished follow-up Option B:
   tighter, shorter tiles on mobile (p-3, 27px values, 11px subs, gap-2);
   GLM 5.4 note: values in accent (pink light / white dark) so Rank vs
   points scan apart. */
.statgrid{margin-top:16px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
@media(max-width:700px){.statgrid{grid-template-columns:repeat(2,1fr)}}
@media(min-width:640px){.statgrid{gap:12px}}
.stat{border:1px solid var(--line);border-radius:22px;background:var(--panel);box-shadow:var(--sh-card);padding:12px 14px}
@media(min-width:640px){.stat{padding:20px}}
.stat-label{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--ink-muted);font-weight:500}
@media(min-width:640px){.stat-label{font-size:14px}}
.stat-label svg{width:16px;height:16px;color:var(--accent)}
.stat-value{font-size:27px;font-weight:600;letter-spacing:-.03em;margin-top:4px;font-variant-numeric:tabular-nums;color:var(--accent)}
@media(min-width:640px){.stat-value{font-size:32px;margin-top:8px}}
.stat-sub{font-size:11px;line-height:1.35;color:var(--ink-muted);margin-top:4px}
@media(min-width:640px){.stat-sub{font-size:12px;margin-top:8px}}
/* generic cards, tables, forms */
.card{border:1px solid var(--line);border-radius:22px;background:var(--panel);box-shadow:var(--sh-card);padding:18px 20px;margin-top:16px}
.card h2{font-size:17px;letter-spacing:-.01em;margin-bottom:8px}
.card h3{font-size:15px;margin:14px 0 6px}
h1.page-title{font-size:24px;letter-spacing:-.02em;margin:22px 0 4px}
.page-sub{color:var(--ink-muted);font-size:14.5px}
.section-title{font-size:18px;font-weight:700;letter-spacing:-.01em;margin:26px 0 4px}
table{border-collapse:collapse;width:100%;margin:8px 0 4px;font-size:14px}
th{text-align:left;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--ink-muted);font-weight:600;padding:8px 10px;border-bottom:1px solid var(--line)}
td{padding:10px;border-bottom:1px solid var(--line);vertical-align:top}
tr:last-child td{border-bottom:0}
.pill{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;background:var(--panel-2);color:var(--ink-2)}
.badge{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:600}
.badge-counted{background:var(--accent-soft);color:var(--accent-strong)}
.badge-held{background:var(--panel-2);color:var(--ink-muted)}
.badge-other{background:var(--panel-2);color:var(--ink-faint)}
.row-own{background:var(--accent-soft)}
.pinned{position:sticky;bottom:12px;border:1px solid var(--line);border-radius:18px;background:var(--panel);box-shadow:var(--sh-pop);padding:14px 18px;margin-top:16px;font-size:14.5px}
input,select,textarea{font-size:15px;padding:9px 12px;border-radius:9px;border:1px solid var(--line-strong);background:var(--panel);color:var(--ink);width:100%;max-width:420px}
input[type=checkbox]{width:auto}
button{font-family:inherit}
pre{background:var(--panel-2);padding:18px;border-radius:12px;overflow:auto;font-size:13px;line-height:1.5;white-space:pre-wrap}
footer.site{margin-top:36px;padding-top:16px;border-top:1px solid var(--line);font-size:13px;color:var(--ink-muted);display:flex;gap:18px;flex-wrap:wrap}
footer.site a{color:var(--ink-muted)}
.tabpanel{display:none}
.tabpanel.show{display:block}
.empty{color:var(--ink-muted);font-size:14.5px;padding:10px 0}
.timeline-item{font-size:13.5px;color:var(--ink-muted);padding:9px 0;border-bottom:1px solid var(--line)}
.timeline-item:last-child{border-bottom:0}
.timeline-item b{color:var(--ink)}
`;

const ICONS = {
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  hand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6.5a1.5 1.5 0 0 0-3 0V11"/><path d="M15 10.5v-6a1.5 1.5 0 0 0-3 0v7"/><path d="M12 11.5V6a1.5 1.5 0 0 0-3 0v8"/><path d="M18 8a1.5 1.5 0 0 1 3 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a1.5 1.5 0 0 1 2.12-2.12L5 15.5"/></svg>',
  logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 3.5h11v17l-2.2-1.5-2.2 1.5-2.2-1.5-2.2 1.5-2.2-1.5z"/><path d="M9.4 11.2l1.9 1.9 3.5-3.9"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>',
};

export type TabKey = "overview" | "submissions" | "queue" | "leaderboard" | "";

/** Inline SVG icons (same set as the Arena design uses). */
export function icon(name: "trophy" | "check" | "hand" | "plus" | "grid" | "send" | "list"): string {
  return ICONS[name];
}

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: "overview", label: "Overview", icon: ICONS.grid },
  { key: "submissions", label: "Submissions", icon: ICONS.send },
  { key: "queue", label: "Queue", icon: ICONS.list },
  { key: "leaderboard", label: "Leaderboard", icon: ICONS.trophy },
];

export function verdictBadge(v: string): string {
  const cls = v === "DIHITUNG" ? "badge-counted" : v === "DITAHAN" ? "badge-held" : "badge-other";
  return `<span class="badge ${cls}">${esc(v)}</span>`;
}

export function fmtGap(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** WIB greeting, from the server clock. */
export function greeting(): string {
  const h = parseInt(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Jakarta" }).format(new Date()), 10);
  if (h < 11) return "Good morning";
  if (h < 15) return "Good afternoon";
  if (h < 19) return "Good evening";
  return "Good night";
}

/** Countdown ring for the 5-minute gap. `total` is the full gap (300 s). */
export function gapRing(remainingSec: number, totalSec = 300): string {
  const frac = Math.max(0, Math.min(1, remainingSec / totalSec));
  const C = 2 * Math.PI * 28;
  const off = (C * (1 - frac)).toFixed(1);
  return `<svg class="gap-ring" width="64" height="64" viewBox="0 0 64 64" role="img" aria-label="Gap ${fmtGap(remainingSec)}">
    <circle cx="32" cy="32" r="28" fill="none" stroke="var(--line)" stroke-width="5"/>
    <circle id="gap-arc" cx="32" cy="32" r="28" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round"
      stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off}" transform="rotate(-90 32 32)"/>
    <text x="32" y="36" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink)" font-family="inherit" data-gap-text>${fmtGap(remainingSec)}</text>
  </svg>`;
}

export function shell(opts: {
  title: string;
  body: string;
  active?: TabKey;
  onDashboard?: boolean;
  teamChipValue?: string | number;
}): string {
  const active = opts.active ?? "";
  const onDash = opts.onDashboard ?? false;
  const tabHref = (k: TabKey) => (onDash ? `#${k}` : `/dashboard#${k}`);
  const tabs = TABS.map(
    (t) =>
      `<a href="${tabHref(t.key)}" data-tab="${t.key}" class="tab${active === t.key ? " active" : ""}">${t.icon}${t.label}</a>`,
  ).join("");
  const chip = opts.teamChipValue !== undefined
    ? `<a class="team-chip" href="/dashboard"><span class="team-av">${esc(String(opts.teamChipValue))}</span>ther12k</a>`
    : "";
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(opts.title)} — HackArena 2026</title>
<meta name="description" content="Hackathon submission-testing dashboard for team ther12k: points, receipts, verdicts and the live leaderboard.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
${THEME_INIT}<style>${CSS}</style></head>
<body>
<header class="topbar"><div class="topbar-in">
<a class="brand" href="/"><span class="brand-mark">${ICONS.logo}</span><span><span class="brand-name">HackArena 2026</span><br><span class="brand-sub">Submission testing</span></span></a>
<nav class="tabs">${tabs}</nav>
<div class="topright">${chip}<span class="theme-toggle" role="group" aria-label="Theme"><button type="button" data-theme-btn="light" aria-label="Light mode">${ICONS.sun}</button><button type="button" data-theme-btn="dark" aria-label="Dark mode">${ICONS.moon}</button></span></div>
</div></header>
<main class="wrap">${opts.body}</main>
<footer class="wrap" style="padding-top:0"><div class="site" style="margin-top:0"><span>Simulasi IMPHNEN 303 — server latihan, bukan portal asli. Skor di sini skor latihan.</span><a href="/rules">Aturan &amp; Skor</a><a href="/receipts">Receipt</a><a href="/api/v1/teams/me">API: teams/me</a></div></footer>
<script>
(function(){
  // theme toggle (key ha26-theme, same as the Arena design)
  function applyTheme(d){document.documentElement.classList.toggle("dark",d);try{localStorage.setItem("ha26-theme",d?"dark":"light")}catch(e){}
    document.querySelectorAll("[data-theme-btn]").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-theme-btn")===(d?"dark":"light"))});}
  var saved=null;try{saved=localStorage.getItem("ha26-theme")}catch(e){}
  applyTheme(saved?saved==="dark":document.documentElement.classList.contains("dark"));
  document.querySelectorAll("[data-theme-btn]").forEach(function(b){b.addEventListener("click",function(){applyTheme(b.getAttribute("data-theme-btn")==="dark")})});
  // dashboard tabs: show the panel matching location.hash, default overview
  var panels=document.querySelectorAll("[data-panel]");
  function showTab(){
    if(!panels.length)return;
    var h=(location.hash||"#overview").replace("#","");
    if(!document.querySelector('[data-panel="'+h+'"]'))h="overview";
    panels.forEach(function(p){p.classList.toggle("show",p.getAttribute("data-panel")===h)});
    document.querySelectorAll("[data-tab]").forEach(function(t){t.classList.toggle("active",t.getAttribute("data-tab")===h)});
  }
  window.addEventListener("hashchange",showTab);showTab();
  // gap countdown: ticks from the server-rendered remaining seconds
  var gap=document.querySelector("[data-gap-seconds]");
  if(gap){
    var left=parseInt(gap.getAttribute("data-gap-seconds"),10)||0;
    var C=2*Math.PI*28, arc=document.getElementById("gap-arc"), txt=document.querySelector("[data-gap-text]"),
        title=document.querySelector("[data-gap-title]"), sub=document.querySelector("[data-gap-sub]");
    function tick(){
      var m=String(Math.floor(Math.max(0,left)/60)).padStart(2,"0"), s=String(Math.max(0,left)%60).padStart(2,"0");
      if(txt)txt.textContent=m+":"+s;
      if(arc)arc.setAttribute("stroke-dashoffset",(C*(1-Math.max(0,Math.min(1,left/300)))).toFixed(1));
      if(left<=0){
        if(title)title.textContent="Ready to submit";
        if(sub)sub.textContent="Gap 5 menit sudah lewat — kirim submisi berikutnya.";
        clearInterval(iv);return;
      }
      left--;
    }
    var iv=setInterval(tick,1000);
  }
})();
</script>
</body></html>`;
}
