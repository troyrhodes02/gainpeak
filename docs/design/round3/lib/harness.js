/* Overload 2.0 design gallery harness: concept registry, artboard frames,
   shared helpers (icons, logo mark, status bar), and a contrast audit. */
window.OV = window.OV || {};
OV.concepts = [];
OV.register = (c) => { OV.concepts.push(c); };
OV.get = (id) => OV.concepts.find((c) => c.id === id);
if (OV.ICONS && OV.ICONS["rotate-ccw-clock"]) OV.ICONS.history = OV.ICONS["rotate-ccw-clock"];

OV.SIZES = { today: [390, 844], workout: [390, 844], desktop: [1440, 900], deskWorkout: [1440, 900], laptop: [1024, 768] };
OV.SCREENS = [
  { id: "today", label: "iPhone · Today" },
  { id: "workout", label: "iPhone · Active workout" },
  { id: "desktop", label: "Desktop web · Today" },
  { id: "deskWorkout", label: "Desktop web · Workout" },
  { id: "laptop", label: "Web at 1024 · Today" },
];
/** Size of one board: a study may declare its own sizes. */
OV.sizeOf = (c, screen) => (c.sizes && c.sizes[screen]) || OV.SIZES[screen] || [390, 844];
/** Ordered screen ids of a concept or study. */
OV.screensOf = (c) => c.order || Object.keys(c.screens);
/** Human label of a board. */
OV.labelOf = (c, screen) => (c.labels && c.labels[screen]) || (OV.SCREENS.find((x) => x.id === screen) || { label: screen }).label;

/** Inline lucide icon. opts: size (px), sw (stroke width), fill, cls, label (makes it role=img). */
OV.icon = (name, o = {}) => {
  const size = o.size || 20, sw = o.sw || 1.75;
  const body = OV.ICONS[name] || OV.ICONS.circle;
  const a11y = o.label ? `role="img" aria-label="${o.label}"` : `aria-hidden="true"`;
  return `<svg class="ov-i ${o.cls || ""}" ${a11y} width="${size}" height="${size}" viewBox="0 0 24 24" fill="${o.fill || "none"}" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
};

/** The shipped Overload mark (electric-blue geometric glyph). Never recolour or redraw it. */
OV.mark = (size = 22) => `<img class="ov-mark" src="assets/overload-mark.png" width="${size}" height="${size}" alt="" style="display:block;width:${size}px;height:${size}px">`;

/** iPhone status bar (54px tall, Dynamic Island area). Uses currentColor. */
OV.statusBar = () => `
<div class="ov-sb" aria-hidden="true">
  <span class="ov-sb-time">9:41</span>
  <span class="ov-sb-island"></span>
  <span class="ov-sb-right">
    <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor"/><rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor"/><rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor"/></svg>
    <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.1-1.2A10.2 10.2 0 0 0 8 .6 10.2 10.2 0 0 0 .9 3.4L2 4.6a8.6 8.6 0 0 1 6-2.4Zm0 3.3c1.4 0 2.7.5 3.7 1.4l1.1-1.2A7 7 0 0 0 8 3.9a7 7 0 0 0-4.8 1.8l1.1 1.2c1-.9 2.3-1.4 3.7-1.4Zm0 3.3c.6 0 1.1.2 1.5.6L8 11 6.5 9.4c.4-.4.9-.6 1.5-.6Z" fill="currentColor"/></svg>
    <svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2" fill="currentColor"/><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill="currentColor" opacity=".45"/></svg>
  </span>
</div>`;

/** iOS number pad, drawn for keyboard-open states. Absolutely positioned at the
    bottom of a phone artboard: 44px accessory bar + 216px keys + 34px home zone
    = 294px. o.decimal adds the "." key (weight); o.accessory is the bar's HTML
    (default: field arrows and Done). Theme follows the artboard's data-t. */
OV.KEYBOARD_H = 294;
OV.keyboard = (o = {}) => {
  const keys = [["1", ""], ["2", "ABC"], ["3", "DEF"], ["4", "GHI"], ["5", "JKL"], ["6", "MNO"], ["7", "PQRS"], ["8", "TUV"], ["9", "WXYZ"]];
  const acc = o.accessory || `<span class="ov-kb-arrows"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span><span class="ov-kb-done">Done</span>`;
  return `<div class="ov-kb" aria-hidden="true"><div class="ov-kb-acc">${acc}</div><div class="ov-kb-keys">${keys
    .map(([n, l]) => `<span class="ov-kb-k"><b>${n}</b><i>${l}</i></span>`)
    .join("")}<span class="ov-kb-k ov-kb-fn">${o.decimal ? "<b>.</b>" : ""}</span><span class="ov-kb-k"><b>0</b><i></i></span><span class="ov-kb-k ov-kb-fn"><svg width="23" height="17" viewBox="0 0 23 17"><path d="M7.2 1h13.3A1.5 1.5 0 0 1 22 2.5v12a1.5 1.5 0 0 1-1.5 1.5H7.2a1.5 1.5 0 0 1-1.1-.5L1.4 9.6a1.5 1.5 0 0 1 0-2.2l4.7-5.9A1.5 1.5 0 0 1 7.2 1Z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m10.5 5.5 6 6m0-6-6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span></div></div>`;
};

/** iPhone home indicator (34px zone at the bottom). */
OV.homeIndicator = () => `<div class="ov-home" aria-hidden="true"><span></span></div>`;

/** Build one artboard element (HTML string). */
OV.artboard = (c, screen, theme, o = {}) => {
  const [w, h] = OV.sizeOf(c, screen);
  const kind = w > 600 ? "desk" : "phone";
  let inner;
  try { inner = c.screens[screen](theme, o); }
  catch (e) { inner = `<div style="padding:24px;color:#b42318;font:14px system-ui">Render error in ${c.id}/${screen}: ${String(e && e.message || e)}</div>`; console.error(e); }
  return `<div class="ov-ab ov-${kind} ${c.id}" data-t="${theme}" ${o.rt ? "data-rt" : ""} data-screen="${screen}" style="width:${w}px;height:${h}px">${inner}</div>`;
};

/** Load every registered concept's Google Fonts in one <link>. */
OV.loadFonts = () => {
  const fams = [...new Set(OV.concepts.flatMap((c) => c.fonts || []))];
  if (!fams.length) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?" + fams.map((f) => "family=" + f).join("&") + "&display=swap";
  document.head.appendChild(l);
};

/** Inject every concept's scoped CSS once. */
OV.injectCSS = () => {
  for (const c of OV.concepts) {
    if (document.getElementById("css-" + c.id)) continue;
    const s = document.createElement("style");
    s.id = "css-" + c.id;
    s.textContent = c.css || "";
    document.head.appendChild(s);
  }
};

/* ---------- contrast audit (approximate; translucent layers composited over ancestors) ---------- */
OV.contrast = (() => {
  const parse = (s) => {
    const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const over = (top, base) => ({
    r: top.r * top.a + base.r * (1 - top.a), g: top.g * top.a + base.g * (1 - top.a), b: top.b * top.a + base.b * (1 - top.a), a: 1,
  });
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  function bgOf(el, stopAt) {
    const chain = []; let gradient = false;
    for (let n = el; n && n !== stopAt.parentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage && cs.backgroundImage !== "none" && !cs.backgroundImage.startsWith("url")) gradient = true;
      const c = parse(cs.backgroundColor);
      if (c && c.a > 0) { chain.push(c); if (c.a >= 1) break; }
    }
    let base = { r: 255, g: 255, b: 255, a: 1 };
    if (chain.length && chain[chain.length - 1].a >= 1) base = chain.pop();
    for (let i = chain.length - 1; i >= 0; i--) base = over(chain[i], base);
    return { bg: base, gradient };
  }
  function audit(root) {
    const out = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    while (walker.nextNode()) {
      const t = walker.currentNode; const txt = t.textContent.trim();
      if (!txt) continue; const el = t.parentElement; if (seen.has(el)) continue; seen.add(el);
      if (el.closest("[aria-hidden=true]") || el.closest(".ov-sb")) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) continue;
      const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
      let fg = parse(cs.color); if (!fg) continue;
      let op = 1; for (let n = el; n && n !== root.parentElement; n = n.parentElement) op *= +getComputedStyle(n).opacity;
      const { bg, gradient } = bgOf(el, root);
      fg = over({ ...fg, a: fg.a * op }, bg);
      const size = parseFloat(cs.fontSize), weight = +cs.fontWeight || 400;
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      const need = large ? 3 : 4.5;
      const rt = ratio(fg, bg);
      out.push({ text: txt.slice(0, 40), ratio: Math.round(rt * 100) / 100, size, weight, need, pass: rt >= need, gradient });
    }
    return out;
  }
  return { audit, ratio };
})();
