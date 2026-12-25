/* Overload 2.0 · Phase 2 Round 3 · Signature Night Refined (owner's leading direction).
   Foundation: Round 2 E1. Required changes:
   - the COMPLETE Round 1 Soft Glass (05) Strength Block + week card, one card, under the greeting
   - the inline active-set editor (E1 workoutAlt), no bottom weight/reps dock
   - pencil icon for Correct, the same four action icons on iPhone and web
   - Round 1 Glass Performance brand row (mark + date) at the top of Today
   - Today order: brand, greeting, block card, workout card, goals/progress, recent
   Three small variations of the SAME direction: A Balanced, B Airy, C Layered.
   Sample data only (lib/data.js). No behaviour, prescription or baseline change. */
(() => {
  const D = OV.data;
  const SW = 1.6;
  const I = (n, s = 18, x = {}) => OV.icon(n, { size: s, sw: SW, ...x });
  const T = D.today, W = D.workout, EX = T.exercises;
  const [greetA, greetB] = (() => { const s = D.now.greeting, k = s.indexOf('. ') + 1; return [s.slice(0, k), s.slice(k + 1)]; })();
  const DELOAD_WHEN = 'Week 6 · Mon, Dec 21'; // Round 1 Soft Glass wording of D.plan.deloadLine
  const LAST_UPPER_B = D.recent.find((r) => r.session === 'Upper B').day; // Mon, Nov 30

  /* ---------- fragments ---------- */
  const ring = (pct, size, stroke, label, cls = '') => {
    const r = (size - stroke) / 2, C = 2 * Math.PI * r, off = C * (1 - pct / 100);
    return `<span class="ring ${cls}" style="width:${size}px;height:${size}px">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <circle class="ring-tr" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}"/>
        ${pct > 0 ? `<circle class="ring-fg" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}" stroke-linecap="round"
          stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>` : `<circle class="ring-st" cx="${size / 2}" cy="${stroke / 2}" r="${stroke / 2 + .6}"/>`}
      </svg>${label ? `<span class="ring-v">${label}</span>` : ''}</span>`;
  };
  const progTag = () => `<span class="tag-prog">${I('trending-up', 14, { sw: 2 })}<span>Progress</span></span>`;
  const callPhone = (ex) => {
    const c = ex.call;
    if (c.kind === 'progress') return `<div class="rec">${progTag()}<span class="rec-t">${c.short}</span></div>`;
    if (c.kind === 'gym') return `<div class="here">${I('map-pin', 14)}<span>${c.short}</span></div>`;
    return `<div class="hold">${c.short}</div>`; // a hold: no tag, no colour
  };
  const callDesk = (ex) => {
    const c = ex.call;
    if (c.kind === 'progress') return `<div class="rec">${progTag()}<span class="rec-t">${c.action}</span></div>`;
    if (c.kind === 'gym') return `<div class="here">${I('map-pin', 14)}<span>${c.action}</span></div>`;
    return `<div class="hold">${c.action}</div>`;
  };

  /* The complete Round 1 Soft Glass block + week card: title, week, 7 days with labels,
     today highlighted, divider, block segments, Deload tag and date. One card. */
  const segLabel = `Block progress: weeks 1 to 3 done, week 4 current, week 5 to come, week 6 deload`;
  const cal = (mode = 'phone') => `
<section class="card cal ${mode}" aria-label="${D.plan.name}, ${D.plan.weekLine}, this week">
  <div class="cal-h"><h2>${D.plan.name}</h2><span>${D.plan.weekLine}</span></div>
  <div class="days" role="list">${D.week.map((d) => `
    <button class="day ${d.state}" role="listitem" ${d.state === 'today' ? 'aria-current="date"' : ''} aria-label="${d.d} ${d.n}, ${d.label}${d.state === 'today' ? ', today' : ''}">
      <span class="dn">${d.d}</span><span class="dd">${d.n}</span><span class="dl">${d.label}</span></button>`).join('')}</div>
  <div class="cal-f">
    ${mode === 'desk'
      ? `<div class="segw"><div class="segs" role="img" aria-label="${segLabel}">${D.plan.weeksState.map((w) => `<i class="s-${w.state}"></i>`).join('')}</div>
         <div class="seglab" aria-hidden="true">${D.plan.weeksState.map((w) => `<span class="l-${w.state}">W${w.n}</span>`).join('')}</div></div>`
      : `<div class="segs" role="img" aria-label="${segLabel}">${D.plan.weeksState.map((w) => `<i class="s-${w.state}"></i>`).join('')}</div>`}
    <span class="tag-del">Deload</span><span class="del-when">${DELOAD_WHEN}</span>
  </div>
</section>`;

  const tabs = () => `<nav class="tabbar glass" aria-label="Main">${D.nav.iphone.map((t, i) => `
    <button class="tab ${i === 0 ? 'on' : ''}" ${i === 0 ? 'aria-current="page"' : ''}>${I(D.nav.icons[t], 22)}<span>${t}</span></button>`).join('')}</nav>`;

  // Same four action icons on iPhone and web. Correct is a pencil.
  const ACTS = [['arrow-left-right', 'Swap'], ['pencil', 'Correct'], ['circle-minus', "Didn't do"], ['circle-plus', 'Add exercise']];
  const acts = () => `<div class="acts" role="group" aria-label="Exercise actions">${ACTS.map(([i, l]) => `<button>${I(i, 20)}<span>${l}</span></button>`).join('')}</div>`;

  /* ---------- e1RM sparkline / chart ---------- */
  const chart = (Wd, H, id, axes = true) => {
    const pts = D.e1rm.points, L = axes ? 40 : 4, R = axes ? 22 : 10, Tp = axes ? 22 : 14, B = axes ? 30 : 6;
    const lo = 205, hi = 232, pw = Wd - L - R, ph = H - Tp - B;
    const x = (i) => L + (pw * i) / (pts.length - 1);
    const y = (v) => Tp + ph * (1 - (v - lo) / (hi - lo));
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
    const area = `${line} L${x(pts.length - 1).toFixed(1)},${Tp + ph} L${L},${Tp + ph} Z`;
    const lx = x(pts.length - 1), ly = y(pts[pts.length - 1].v);
    return `<svg class="chart" width="${Wd}" height="${H}" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Barbell Bench Press estimated 1RM by session, Oct 19 to Dec 3, from 210 to 228 lb">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="ch-f0"/><stop offset="1" class="ch-f1"/></linearGradient></defs>
      ${axes ? [210, 220, 230].map((t) => `<line class="ch-grid" x1="${L}" x2="${Wd - 6}" y1="${y(t)}" y2="${y(t)}"/><text class="ch-ax" x="${L - 10}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join('') : ''}
      ${axes ? pts.filter((p, i) => (i % 2 === 0 && i < pts.length - 2) || i === pts.length - 1).map((p) => `<text class="ch-ax" x="${x(pts.indexOf(p))}" y="${H - 8}" text-anchor="middle">${p.d}</text>`).join('') : ''}
      <path d="${area}" fill="url(#${id})"/>
      <path class="ch-line" d="${line}"/>
      <circle class="ch-halo" cx="${lx}" cy="${ly}" r="10"/><circle class="ch-last" cx="${lx}" cy="${ly}" r="4.5"/>
    </svg>`;
  };

  /* ---------- CSS ---------- */
  const VARS = {
    r3a: '--pad:16px;--gap:12px;--r:24px;--r2:16px;--greet:24px;--gw:300;--tw:500;--sess:30px;--exc:23px;--nw:450;--big:50px;--rp:7px;--ls:-.025em;',
    r3b: '--pad:18px;--gap:14px;--r:28px;--r2:20px;--greet:24px;--gw:250;--tw:400;--sess:31px;--exc:24px;--nw:300;--big:54px;--rp:7px;--ls:-.03em;',
    r3c: '--pad:14px;--gap:10px;--r:20px;--r2:12px;--greet:22px;--gw:400;--tw:550;--sess:28px;--exc:22px;--nw:500;--big:48px;--rp:6px;--ls:-.02em;',
  };
  const css = (id) => {
    const S = '.' + id;
    return `
${S}{${VARS[id]}
  --g0:#0d0f13; --c1:#171a20; --c2:#1f232b; --c3:#272c35; --c4:#30353f;
  --edge:rgba(255,255,255,.08); --edge2:rgba(255,255,255,.13); --hi:rgba(255,255,255,.06);
  --tx:#f2f4f8; --tx2:#9aa3b2;
  --acc:#1a66ff; --acc-tx:#6a9bff; --acc-soft:rgba(26,102,255,.16); --acc-edge:rgba(106,155,255,.55);
  --lit:0 0 0 1px rgba(106,155,255,.55), 0 0 0 4px rgba(26,102,255,.10), 0 14px 36px -14px rgba(26,102,255,.55);
  --prog-tx:#73d9a6; --prog-bg:#173226; --del-tx:#f2bf66; --del-bg:#3a2c10; --del-seg:#d99a2b;
  --glass:rgba(28,31,38,.72); --glass-rt:#1c1f26; --glass-edge:rgba(255,255,255,.10);
  --shadow:inset 0 1px 0 var(--hi), 0 0 0 1px var(--edge), 0 18px 40px -22px rgba(0,0,0,.85);
  --wash:radial-gradient(110% 42% at 50% -6%, rgba(26,102,255,.10), rgba(26,102,255,0) 60%);
  --toplight:linear-gradient(90deg, rgba(140,180,255,0), rgba(140,180,255,.55), rgba(140,180,255,0));
  --btn-glow:0 12px 28px -12px rgba(26,102,255,.85), inset 0 1px 0 rgba(255,255,255,.18);
  --today-glow:0 10px 22px -10px rgba(26,102,255,.95);
  --sel:rgba(26,102,255,.35);
  background:var(--g0); background-image:var(--wash); color:var(--tx);
  font-family:"Geist",-apple-system,system-ui,sans-serif; font-size:15px; line-height:1.35; letter-spacing:-.005em;
  font-variant-numeric:tabular-nums; font-feature-settings:"tnum" 1;
}
${S}[data-t=light]{
  --g0:#f3f5f9; --c1:#ffffff; --c2:#f4f6fa; --c3:#eceff4; --c4:#e1e5ec;
  --edge:rgba(12,18,32,.08); --edge2:rgba(12,18,32,.12); --hi:rgba(255,255,255,1);
  --tx:#0c1220; --tx2:#566074;
  --acc:#0159fd; --acc-tx:#0050e0; --acc-soft:rgba(1,89,253,.08); --acc-edge:rgba(1,89,253,.5);
  --lit:0 0 0 1px rgba(1,89,253,.55), 0 0 0 4px rgba(1,89,253,.07), 0 12px 28px -16px rgba(1,89,253,.40);
  --prog-tx:#1a7349; --prog-bg:#e3f3ea; --del-tx:#8a5a0b; --del-bg:#fcf1da; --del-seg:#d99a2b;
  --glass:rgba(255,255,255,.72); --glass-rt:#ffffff; --glass-edge:rgba(12,18,32,.09);
  --shadow:0 0 0 1px var(--edge), 0 1px 2px rgba(12,18,32,.04), 0 14px 32px -20px rgba(12,18,32,.30);
  --wash:radial-gradient(110% 40% at 50% -6%, rgba(1,89,253,.09), rgba(1,89,253,0) 62%);
  --toplight:linear-gradient(90deg, rgba(1,89,253,0), rgba(1,89,253,.30), rgba(1,89,253,0));
  --btn-glow:0 10px 22px -12px rgba(1,89,253,.6), inset 0 1px 0 rgba(255,255,255,.2);
  --today-glow:0 8px 18px -10px rgba(1,89,253,.7);
  --sel:rgba(1,89,253,.18);
}
${S} .ov-sb,${S} .ov-home{color:var(--tx)}
${S} button{background:none;border:0;padding:0;margin:0;cursor:pointer;color:inherit;font:inherit;text-align:inherit}
${S} h1,${S} h2,${S} h3,${S} p,${S} ul,${S} ol{margin:0;padding:0;list-style:none;font:inherit}
${S} .card{position:relative;background:var(--c1);border-radius:var(--r);box-shadow:var(--shadow)}
${S} .lit-top::before{content:"";position:absolute;left:28px;right:28px;top:0;height:1px;background:var(--toplight)}
${S} .glass{background:var(--glass);-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);box-shadow:inset 0 1px 0 var(--hi), 0 0 0 1px var(--glass-edge), 0 16px 36px -18px rgba(0,0,0,.6)}
${S}[data-t=light] .glass{box-shadow:inset 0 1px 0 rgba(255,255,255,.9), 0 0 0 1px var(--glass-edge), 0 12px 30px -18px rgba(12,18,32,.30)}
${S}[data-rt] .glass{background:var(--glass-rt);-webkit-backdrop-filter:none;backdrop-filter:none}

/* ring */
${S} .ring{position:relative;display:grid;place-items:center;flex:none}
${S} .ring svg{position:absolute;inset:0;overflow:visible}
${S} .ring-tr{stroke:var(--c4)}
${S} .ring-st{fill:var(--acc)}
${S} .ring-fg{stroke:var(--acc);filter:drop-shadow(0 0 4px rgba(26,102,255,.65))}
${S}[data-t=light] .ring-fg{filter:none}
${S} .ring-v{position:relative;display:flex;flex-direction:column;align-items:center;line-height:1}
${S} .ring-v b{font-size:17px;font-weight:500;letter-spacing:-.02em;color:var(--tx)}
${S} .ring-v i{font-style:normal;font-size:12px;font-weight:500;color:var(--tx2);margin-top:2px}

/* status */
${S} .tag-prog{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px 0 8px;border-radius:13px;background:var(--prog-bg);color:var(--prog-tx);font-size:13px;font-weight:600;flex:none}
${S} .rec{display:flex;align-items:center;gap:9px;white-space:nowrap}
${S} .rec-t{font-size:15px;font-weight:600;color:var(--tx)}
${S} .here{display:flex;align-items:center;gap:6px;font-size:13.5px;color:var(--tx2)}
${S} .hold{font-size:14px;color:var(--tx)}

/* ===== the combined Strength Block + week card (Round 1 Soft Glass, complete) ===== */
${S} .cal{padding:13px 14px 12px}
${S} .cal-h{display:flex;justify-content:space-between;align-items:baseline;padding:0 4px 8px}
${S} .cal-h h2{font-size:15px;font-weight:var(--tw);letter-spacing:-.01em}
${S} .cal-h span{font-size:14px;font-weight:500;color:var(--acc-tx)}
${S} .days{display:grid;grid-template-columns:repeat(7,1fr);gap:0;margin:0 -8px}
${S} .day{display:flex;flex-direction:column;align-items:center;padding:6px 0 7px;border-radius:15px;min-height:44px;width:100%}
${S} .day .dn{font-size:12px;font-weight:500;color:var(--tx2)}
${S} .day .dd{font-size:18px;line-height:23px;font-weight:500;color:var(--tx)}
${S} .day .dl{font-size:12px;font-weight:500;color:var(--tx2);white-space:nowrap;letter-spacing:-.035em}
${S} .day.planned .dl{color:var(--tx)}
${S} .day.rest .dd{color:var(--tx2);font-weight:400}
${S} .day.today{background:var(--acc);box-shadow:var(--today-glow), inset 0 1px 0 rgba(255,255,255,.18)}
${S} .day.today .dn,${S} .day.today .dd,${S} .day.today .dl{color:#fff}
${S} .day.today .dl{font-weight:600}
${S} .cal-f{display:flex;align-items:center;gap:10px;margin-top:10px;padding:10px 4px 0;border-top:1px solid var(--edge)}
${S} .segs{display:flex;gap:4px;flex:1}
${S} .segs i{flex:1;height:6px;border-radius:3px;background:var(--c4)}
${S} .segs .s-done{background:var(--acc);opacity:.42}
${S} .segs .s-current{background:var(--acc);box-shadow:0 0 10px rgba(26,102,255,.75)}
${S} .segs .s-deload{background:var(--del-seg);box-shadow:0 0 8px rgba(217,154,43,.45)}
${S}[data-t=light] .segs .s-current,${S}[data-t=light] .segs .s-deload{box-shadow:none}
${S}[data-t=light] .segs .s-done{opacity:.34}
${S} .tag-del{display:inline-flex;align-items:center;height:24px;padding:0 10px;border-radius:12px;background:var(--del-bg);color:var(--del-tx);font-size:13px;font-weight:600;flex:none;box-shadow:inset 0 0 0 1px rgba(217,154,43,.28)}
${S} .del-when{font-size:13px;font-weight:500;color:var(--tx2);white-space:nowrap}
/* desktop form of the same card */
${S} .cal.desk{padding:20px 22px 18px}
${S} .cal.desk .cal-h{padding:0 2px 14px}
${S} .cal.desk .cal-h h2{font-size:17px}
${S} .cal.desk .days{gap:8px;margin:0}
${S} .cal.desk .day{background:var(--c2);padding:10px 0 11px;border-radius:16px;box-shadow:inset 0 0 0 1px var(--edge)}
${S}[data-t=light] .cal.desk .day{background:var(--c2)}
${S} .cal.desk .day.today{background:var(--acc);box-shadow:var(--today-glow)}
${S} .cal.desk .day .dd{font-size:20px;line-height:26px}
${S} .cal.desk .day .dl{font-size:13px;letter-spacing:-.01em}
${S} .cal.desk .cal-f{margin-top:16px;padding:14px 2px 0;gap:14px;align-items:flex-start}
${S} .cal.desk .segw{flex:1}
${S} .cal.desk .segs i{height:8px;border-radius:4px}
${S} .seglab{display:flex;gap:4px;margin-top:6px}
${S} .seglab span{flex:1;font-size:12px;font-weight:500;color:var(--tx2)}
${S} .seglab .l-current{color:var(--acc-tx);font-weight:600}
${S} .seglab .l-deload{color:var(--del-tx);font-weight:600}
${S} .cal.desk .tag-del{margin-top:-8px}
${S} .cal.desk .del-when{margin-top:-4px}

/* buttons */
${S} .btn-p{display:flex;align-items:center;justify-content:center;gap:9px;height:52px;border-radius:26px;background:var(--acc);color:#fff;font-size:17px;font-weight:600;letter-spacing:-.005em;box-shadow:var(--btn-glow);width:100%}
${S} .btn-q{display:inline-flex;align-items:center;gap:7px;height:44px;padding:0 12px;border-radius:22px;font-size:14px;font-weight:500;color:var(--tx2)}
${S} .btn-q .ov-i{color:var(--tx2)}
${S} .btn-s{display:inline-flex;align-items:center;gap:7px;height:44px;padding:0 14px;border-radius:22px;font-size:14px;font-weight:500;color:var(--tx);box-shadow:inset 0 0 0 1px var(--edge2);white-space:nowrap}
${S} .btn-s .ov-i{color:var(--tx2)}

/* ================= iPhone · Today ================= */
${S} .t-scroll{position:absolute;inset:54px 0 0;padding:0 16px}
${S} .t-in{display:flex;flex-direction:column;gap:var(--gap)}
${S} .br{padding:6px 4px 0}
${S} .br-row{display:flex;align-items:center;gap:10px;height:28px}
${S} .br-date{font-size:14px;font-weight:500;color:var(--tx2)}
${S} .greet{margin-top:6px;font-size:var(--greet);line-height:30px;font-weight:var(--gw);letter-spacing:var(--ls);color:var(--tx);white-space:nowrap}
${S} .greet span{color:var(--tx2)}
${S} .hero{padding:16px var(--pad) 2px}
${S} .hero-h{display:flex;justify-content:space-between;align-items:flex-start;padding:0 2px 8px}
${S} .gym{display:flex;align-items:center;gap:6px;font-size:14px;font-weight:500;color:var(--acc-tx)}
${S} .sess{font-size:var(--sess);line-height:34px;font-weight:var(--tw);letter-spacing:var(--ls);margin-top:2px}
${S} .meta{font-size:13.5px;color:var(--tx2);margin-top:2px}
${S} .exl{border-top:1px solid var(--edge)}
${S} .ex{padding:var(--rp) 2px;border-bottom:1px solid var(--edge)}
${S} .ex:last-child{border-bottom:0}
${S} .ex-a{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:3px}
${S} .exn{font-size:15.5px;font-weight:500;letter-spacing:-.01em;white-space:nowrap}
${S} .exs{font-size:13.5px;color:var(--tx2);white-space:nowrap}
${S} .ex .rec{margin-top:4px}
${S} .gmini{display:flex;align-items:center;gap:8px;margin-top:6px;font-size:13px;color:var(--tx2)}
${S} .gmini b{font-weight:600;color:var(--acc-tx)}
${S} .hero .btn-p{margin-top:10px}
${S} .sched{display:flex;justify-content:center;gap:6px;margin-top:2px}
${S} .sec{display:flex;justify-content:space-between;align-items:baseline;padding:8px 4px 0;font-size:17px;font-weight:var(--tw);letter-spacing:-.01em}
${S} .sec a{font-size:14px;font-weight:500;color:var(--acc-tx);text-decoration:none}
${S} .goal{display:flex;align-items:center;gap:14px;padding:14px var(--pad) 14px}
${S} .goal .g-l{font-size:12.5px;color:var(--tx2);font-weight:500}
${S} .goal .g-v{font-size:18px;font-weight:var(--tw);margin-top:1px}
${S} .goal .g-s{font-size:13px;color:var(--tx2);margin-top:2px}
${S} .trend{padding:14px var(--pad) 10px}
${S} .tr-h{display:flex;justify-content:space-between;align-items:flex-start}
${S} .tr-h .k{font-size:12.5px;color:var(--tx2);font-weight:500;white-space:nowrap}
${S} .tr-h .v{font-size:22px;font-weight:var(--tw);letter-spacing:-.02em;margin-top:1px}
${S} .tr-h .v small{font-size:13px;color:var(--tx2);font-weight:500;margin-left:3px;letter-spacing:0}
${S} .tr-h .chg{font-size:13px;font-weight:600;color:var(--prog-tx);background:var(--prog-bg);border-radius:12px;padding:3px 9px;margin-top:2px;white-space:nowrap}
${S} .trend .chart{margin-top:4px}
${S} .recent{padding:4px var(--pad)}
${S} .rr{display:flex;justify-content:space-between;align-items:center;min-height:52px;border-top:1px solid var(--edge)}
${S} .rr:first-child{border-top:0}
${S} .rr b{font-size:15px;font-weight:500;display:block}
${S} .rr .g{font-size:13px;color:var(--tx2)}
${S} .rr .r{text-align:right;font-size:13px;color:var(--tx2)}
/* pinned header when scrolled */
${S} .pin{position:absolute;z-index:30;top:0;left:0;right:0;height:100px;padding:54px 20px 0;display:flex;align-items:center;gap:10px;border-radius:0}
${S} .pin b{font-size:17px;font-weight:600}
${S} .pin span{margin-left:auto;font-size:14px;color:var(--tx2);font-weight:500}

/* floating tab bar */
${S} .tabbar{position:absolute;z-index:20;left:14px;right:14px;bottom:20px;height:64px;border-radius:32px;display:flex;padding:5px}
${S} .tab{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:27px;color:var(--tx2);font-size:12px;font-weight:500;text-align:center}
${S} .tab.on{color:var(--acc-tx);background:var(--acc-soft);box-shadow:inset 0 0 0 1px rgba(106,155,255,.22), 0 0 18px -6px rgba(26,102,255,.6)}
${S}[data-t=light] .tab.on{box-shadow:inset 0 0 0 1px rgba(1,89,253,.14)}
${S}[data-rt] .tab.on{background:var(--c3)}

/* ================= iPhone · Workout ================= */
${S} .wh{position:absolute;z-index:30;top:56px;left:0;right:0;height:48px;display:flex;align-items:center;justify-content:space-between;padding:0 12px}
${S} .wh-fade{position:absolute;z-index:29;top:0;left:0;right:0;height:118px;background:linear-gradient(180deg,var(--g0) 86%,rgba(13,15,19,0))}
${S}[data-t=light] .wh-fade{background:linear-gradient(180deg,var(--g0) 86%,rgba(243,245,249,0))}
${S} .cap{height:44px;border-radius:22px;display:grid;place-items:center;color:var(--tx)}
${S} .cap.round{width:44px}
${S} .cap.fin{padding:0 18px;font-size:16px;font-weight:600;color:var(--acc-tx)}
${S} .wh-t{text-align:center;line-height:1.25}
${S} .wh-t b{display:block;font-size:16px;font-weight:600}
${S} .wh-t span{font-size:13px;color:var(--tx2)}
${S} .w-scroll{position:absolute;inset:108px 0 0;padding:0 16px}
${S} .pos{display:flex;align-items:center;justify-content:space-between;height:40px;padding:0 4px}
${S} .pos-l{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:500;color:var(--tx2)}
${S} .dots{display:flex;gap:4px;align-items:center}
${S} .dots i{width:6px;height:6px;border-radius:3px;background:var(--c4)}
${S} .dots i.on{width:18px;background:var(--acc);box-shadow:0 0 8px rgba(26,102,255,.7)}
${S}[data-t=light] .dots i.on{box-shadow:none}
${S} .pos .btn-q{margin-right:-10px;color:var(--tx)}
${S} .pager{position:relative;margin-right:10px}
${S} .peek{position:absolute;top:10px;bottom:10px;left:calc(100% + 10px);width:40px;border-radius:24px 0 0 24px;background:var(--c1);box-shadow:var(--shadow);opacity:.7}
${S} .exc{padding:16px 14px 10px}
${S} .exc-h{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:0 4px}
${S} .exc-n{font-size:var(--exc);line-height:28px;font-weight:var(--tw);letter-spacing:-.022em}
${S} .exc-t{font-size:13.5px;color:var(--tx2);margin-top:3px}
${S} .exc-t b{color:var(--tx);font-weight:500}
${S} .wrec{margin-top:10px;padding:12px 14px;border-radius:var(--r2);background:var(--c2);box-shadow:inset 0 0 0 1px var(--edge)}
${S} .wrec .rec-t{font-size:16px}
${S} .wrec-e{font-size:13.5px;line-height:18px;color:var(--tx2);margin-top:6px}
${S} .last{display:flex;align-items:center;gap:7px;margin:8px 4px 0;font-size:13.5px;color:var(--tx2)}
${S} .sets{margin-top:6px;display:flex;flex-direction:column;gap:2px}
${S} .set{display:flex;align-items:center;height:44px;padding:0 12px;border-radius:var(--r2)}
${S} .set .sn{width:56px;font-size:13.5px;font-weight:500;color:var(--tx2)}
${S} .set .sv{flex:1;font-size:18px;font-weight:500;letter-spacing:-.01em}
${S} .set .sv small{font-size:13.5px;font-weight:400;color:var(--tx2);margin:0 2px 0 3px}
${S} .set .st{display:flex;align-items:center;gap:5px;font-size:13.5px;font-weight:500;color:var(--tx2)}
${S} .set.done .st{color:var(--tx)}
${S} .set.done .st .ov-i{color:var(--acc-tx)}
${S} .set.up .sv{color:var(--tx2);font-weight:400}

/* inline active-set editor (inside the exercise card) */
${S} .cur{position:relative;margin:2px 0;padding:10px 10px 10px;border-radius:calc(var(--r2) + 4px);background:var(--c2);box-shadow:var(--lit)}
${S}[data-t=light] .cur{background:#fff}
${S} .cur::after{content:"";position:absolute;left:24px;right:24px;top:0;height:1px;background:var(--toplight)}
${S} .cur-h{display:flex;justify-content:space-between;align-items:center;padding:0 4px;font-size:13.5px}
${S} .cur-h b{color:var(--acc-tx);font-weight:600}
${S} .cur-h span{color:var(--tx2)}
${S} .cur-g{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:2px}
${S} .fld-v{position:relative;display:flex;align-items:baseline;justify-content:center;gap:5px;height:62px;margin:0 8px 6px;border-radius:14px}
${S} .fld-v::after{content:"";position:absolute;left:22%;right:22%;bottom:3px;height:1px;background:var(--edge2)}
${S} .fld-v .big{font-size:var(--big);line-height:60px;font-weight:var(--nw);letter-spacing:-.04em;color:var(--tx)}
${S} .fld-v .u{font-size:15px;font-weight:500;color:var(--tx2)}
${S} .fld-g.focus .fld-v{background:var(--c1);box-shadow:0 0 0 1.5px var(--acc-edge)}
${S}[data-t=light] .fld-g.focus .fld-v{background:var(--c2)}
${S} .fld-g.focus .fld-v::after{display:none}
${S} .sel{display:inline-block;line-height:1;background:var(--sel);border-radius:8px;padding:4px 3px 2px}
${S} .caret{display:inline-block;width:2px;height:46px;background:var(--acc);margin-left:2px;vertical-align:-4px;border-radius:1px}
${S} .cap2{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;height:44px;border-radius:22px;background:var(--c3);box-shadow:inset 0 0 0 1px var(--edge)}
${S}[data-t=light] .cap2{background:var(--c2)}
${S} .cap2 > button:not(.chip){width:44px;height:44px;display:grid;place-items:center;border-radius:22px;color:var(--tx)}
${S} .cap2 .mid{justify-self:center;white-space:nowrap;font-size:13.5px;font-weight:500;color:var(--tx2)}
${S} .chip{justify-self:center;display:inline-flex;align-items:center;gap:2px;height:32px;padding:0 7px 0 10px;border-radius:16px;background:var(--c4);color:var(--tx);font-size:13.5px;white-space:nowrap;font-weight:600;box-shadow:inset 0 0 0 1px var(--edge2)}
${S}[data-t=light] .chip{background:#fff}
${S} .chip .ov-i{color:var(--tx2)}
${S} .acts{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:8px}
${S} .acts button{min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;border-radius:18px;font-size:12.5px;font-weight:500;color:var(--tx2);text-align:center}
${S} .acts .ov-i{color:var(--tx)}
${S} .upnext{display:flex;align-items:center;gap:10px;width:100%;margin-top:6px;padding:12px 14px 12px 18px;border-radius:22px;background:var(--c1);box-shadow:var(--shadow);text-align:left}
${S} .un-c{flex:1;display:flex;flex-direction:column;gap:1px}
${S} .un-l{font-size:12.5px;font-weight:500;color:var(--tx2)}
${S} .un-n{font-size:15.5px;font-weight:500;color:var(--tx);white-space:nowrap}
${S} .un-d{font-size:13px;color:var(--tx2);white-space:nowrap}
${S} .upnext > .ov-i{color:var(--tx2)}
${S} .log{height:56px;border-radius:28px;font-size:17px}
${S} .log .x{font-weight:500}
${S} .log .sep{width:1px;height:20px;background:rgba(255,255,255,.35)}
${S} .alt-bot{position:absolute;z-index:25;left:0;right:0;bottom:0;height:118px;padding:28px 14px 0;background:linear-gradient(180deg, rgba(13,15,19,0), var(--g0) 34%)}
${S}[data-t=light] .alt-bot{background:linear-gradient(180deg, rgba(243,245,249,0), var(--g0) 34%)}
${S}[data-rt] .alt-bot{background:var(--g0);height:100px;padding-top:12px;box-shadow:0 -1px 0 var(--edge)}
/* keyboard open */
${S} .kb-log{position:absolute;z-index:46;left:0;right:0;bottom:${OV.KEYBOARD_H}px;padding:8px 14px 8px;background:var(--g0);box-shadow:0 -1px 0 var(--edge)}
${S} .kb-log .log{height:50px;border-radius:25px;font-size:16px}

/* ================= Desktop · Today ================= */
${S} .dsk{position:absolute;inset:0;display:grid;grid-template-columns:236px 1fr 360px}
${S} .sb{background:var(--c1);box-shadow:1px 0 0 var(--edge);display:flex;flex-direction:column;padding:24px 14px 18px;z-index:2}
${S}[data-t=light] .sb{background:#fafbfd}
${S} .sb-brand{display:flex;align-items:center;gap:10px;padding:0 10px 28px;font-size:17px;font-weight:600;letter-spacing:-.015em}
${S} .sb-nav{display:flex;flex-direction:column;gap:2px}
${S} .sb-i{display:flex;align-items:center;gap:12px;height:42px;padding:0 12px;border-radius:21px;font-size:14.5px;font-weight:500;color:var(--tx2);width:100%}
${S} .sb-i .ov-i{color:var(--tx2)}
${S} .sb-i.on{background:var(--c2);color:var(--tx);box-shadow:var(--lit)}
${S}[data-t=light] .sb-i.on{background:#fff}
${S} .sb-i.on .ov-i{color:var(--acc-tx)}
${S} .sb-sp{flex:1}
${S} .sb-acct{display:flex;align-items:center;gap:10px;padding:14px 10px 0;margin-top:10px;border-top:1px solid var(--edge)}
${S} .av{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--c3);box-shadow:0 0 0 1px var(--edge2);font-size:13px;font-weight:600;color:var(--tx);flex:none}
${S} .sb-acct b{display:block;font-size:14px;font-weight:500}
${S} .sb-acct span{font-size:12.5px;color:var(--tx2)}
${S} .mn{padding:30px 32px 0;overflow:hidden;display:flex;flex-direction:column;gap:16px}
${S} .mn-date{display:flex;align-items:center;gap:10px;font-size:14px;font-weight:500;color:var(--tx2)}
${S} .mn-greet{font-size:32px;line-height:38px;font-weight:var(--gw);letter-spacing:var(--ls);margin-top:6px;white-space:nowrap}
${S} .mn-greet span{color:var(--tx2)}
${S} .dhero{padding:20px 24px 6px}
${S} .dhero-h{display:flex;align-items:center;gap:18px;padding-bottom:14px}
${S} .dhero-h .sess{font-size:30px;line-height:34px}
${S} .dhero-a{margin-left:auto;display:flex;align-items:center;gap:6px}
${S} .dhero-h .meta{white-space:nowrap}
${S} .dfoot{display:flex;align-items:center;gap:8px;padding:12px 0 12px;border-top:1px solid var(--edge)}
${S} .dfoot span{margin-left:8px;font-size:13px;color:var(--tx2)}
${S} .dhero-a .btn-p{white-space:nowrap;width:auto;height:48px;padding:0 24px 0 20px;border-radius:24px;font-size:16px;margin-left:6px}
${S} .tb-h,${S} .tb-r{display:grid;grid-template-columns:24px 230px 76px 1fr;align-items:center;gap:14px}
${S} .tb-h{height:32px;font-size:12.5px;font-weight:500;color:var(--tx2);border-top:1px solid var(--edge);border-bottom:1px solid var(--edge)}
${S} .tb-r{min-height:62px;padding:9px 0;border-bottom:1px solid var(--edge)}
${S} .tb-r:last-of-type{border-bottom:0}
${S} .tb-r .ix{font-size:13px;color:var(--tx2)}
${S} .tb-r .nm b{display:block;font-size:15px;font-weight:500}
${S} .tb-r .nm span{font-size:12.5px;color:var(--tx2)}
${S} .tb-r .sr{font-size:14px}
${S} .tb-r .ev{display:block;font-size:12.5px;color:var(--tx2);margin-top:4px}
${S} .tb-r .rec-t{font-size:14.5px}
${S} .rl{padding:30px 24px 0 8px;overflow:hidden;display:flex;flex-direction:column;gap:14px}
${S} .rl .card{padding:18px 20px}
${S} .sec-h{display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:500;color:var(--tx2);margin-bottom:12px}
${S} .sec-h a{font-size:13px;font-weight:500;color:var(--acc-tx);text-decoration:none}
${S} .gl + .gl{margin-top:16px}
${S} .gl-t{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px}
${S} .gl-t b{font-size:14.5px;font-weight:500}
${S} .gl-t .pct{font-size:16px;font-weight:500}
${S} .bar{height:6px;border-radius:3px;background:var(--c4);overflow:hidden}
${S} .bar i{display:block;height:100%;border-radius:3px;background:var(--acc)}
${S} .gl-s{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;color:var(--tx2);margin-top:7px}
${S} .rl .tr-h{flex-direction:column;align-items:flex-start;gap:6px}
${S} .rl .trend .chart{margin-top:8px}
${S} .rl .rr{min-height:46px}
${S} .rl .rr b{font-size:14px}
${S} .rl .rr .g,${S} .rl .rr .r{font-size:12.5px}
${S} .chart{display:block;overflow:visible}
${S} .ch-grid{stroke:var(--edge2);stroke-width:1}
${S} .ch-ax{fill:currentColor;color:var(--tx2);font-size:12px;font-family:inherit}
${S} .ch-line{fill:none;stroke:var(--acc-tx);stroke-width:2.25;stroke-linejoin:round}
${S}[data-t=light] .ch-line{stroke:var(--acc)}
${S} .ch-last{fill:var(--acc);stroke:var(--c1);stroke-width:2}
${S} .ch-halo{fill:var(--acc);opacity:.2}
${S} .ch-f0{stop-color:var(--acc);stop-opacity:.22}
${S}[data-t=light] .ch-f0{stop-opacity:.10}
${S} .ch-f1{stop-color:var(--acc);stop-opacity:0}

/* ================= Desktop · Workout ================= */
${S} .dw{position:absolute;inset:0;display:grid;grid-template-columns:72px 1fr}
${S} .rail{background:var(--c1);box-shadow:1px 0 0 var(--edge);display:flex;flex-direction:column;align-items:center;padding:22px 0 18px;gap:6px;z-index:2}
${S}[data-t=light] .rail{background:#fafbfd}
${S} .rail .mk{padding-bottom:18px}
${S} .ri{width:44px;height:44px;border-radius:22px;display:grid;place-items:center;color:var(--tx2)}
${S} .ri.on{background:var(--c2);box-shadow:var(--lit);color:var(--acc-tx)}
${S}[data-t=light] .ri.on{background:#fff}
${S} .dwm{padding:22px 32px 0;display:flex;flex-direction:column;gap:20px;overflow:hidden}
${S} .dwt{display:flex;align-items:center;gap:16px}
${S} .dwt-t b{display:block;font-size:22px;font-weight:var(--tw);letter-spacing:-.02em}
${S} .dwt-t span{font-size:13.5px;color:var(--tx2)}
${S} .dwt-p{margin-left:auto;display:flex;align-items:center;gap:10px;font-size:13.5px;color:var(--tx2)}
${S} .dwt-p b{color:var(--tx);font-weight:500}
${S} .btn-s.fin{color:var(--acc-tx);font-weight:600;padding:0 18px}
${S} .dwg{display:grid;grid-template-columns:288px minmax(0,1fr) 320px;gap:20px;align-items:start}
${S} .xl{padding:10px}
${S} .xl-h{display:flex;justify-content:space-between;padding:8px 10px 10px;font-size:13px;font-weight:500;color:var(--tx2)}
${S} .xi{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:8px 12px;border-radius:var(--r2);text-align:left}
${S} .xi .n{width:26px;height:26px;border-radius:13px;display:grid;place-items:center;font-size:12.5px;font-weight:600;color:var(--tx2);box-shadow:inset 0 0 0 1px var(--edge2);flex:none}
${S} .xi .t{flex:1}
${S} .xi .t b{display:block;font-size:14.5px;font-weight:500}
${S} .xi .t span{font-size:12.5px;color:var(--tx2)}
${S} .xi .c{font-size:12.5px;color:var(--tx2);white-space:nowrap}
${S} .xi.on{background:var(--c2);box-shadow:var(--lit)}
${S}[data-t=light] .xi.on{background:#fff}
${S} .xi.on .n{background:var(--acc);color:#fff;box-shadow:none}
${S} .xl-add{display:flex;align-items:center;gap:10px;width:100%;height:48px;margin-top:4px;padding:0 12px;border-radius:var(--r2);font-size:14px;font-weight:500;color:var(--tx);border-top:1px solid var(--edge)}
${S} .xl-add .ov-i{color:var(--tx2)}
${S} .dexc{padding:22px 24px 16px}
${S} .dexc .exc-h{padding:0}
${S} .dexc .exc-n{font-size:26px;line-height:32px}
${S} .dexc .sets{margin-top:10px}
${S} .dacts{display:flex;gap:6px;margin-top:12px;padding-top:12px;border-top:1px solid var(--edge)}
${S} .dacts .btn-s{box-shadow:none;color:var(--tx2)}
${S} .dacts .btn-s .ov-i{color:var(--tx)}
${S} .dcur{padding:12px 14px 14px}
${S} .dcur .cur-g{grid-template-columns:1fr 1fr;gap:12px;margin-top:6px}
${S} .dcur .fld-v{height:58px}
${S} .dcur .fld-v .big{font-size:calc(var(--big) - 6px)}
${S} .dcur .log{margin-top:12px;height:52px}
${S} .rc{display:flex;flex-direction:column;gap:14px}
${S} .rc .card{padding:16px 18px}
${S} .rc .upnext{margin:0;box-shadow:var(--shadow)}
${S} .wp{display:flex;align-items:center;gap:14px}
${S} .wp .k{font-size:12.5px;color:var(--tx2);font-weight:500}
${S} .wp .v{font-size:18px;font-weight:var(--tw)}
${S} .wp .s{font-size:13px;color:var(--tx2)}
${S} .lt-r{display:flex;justify-content:space-between;font-size:13.5px;padding:9px 0;border-top:1px solid var(--edge)}
${S} .lt-r:first-of-type{border-top:0}
${S} .lt-r span{color:var(--tx2)}
${VARIANT_CSS[id](S)}
`;
  };

  /* Per-variation surface and type adjustments (spacing/type values live in VARS). */
  const VARIANT_CSS = {
    r3a: () => '',
    // B Airy: flatter surfaces, no light lines, softer edges, selection by tint not glow, lighter type.
    r3b: (S) => `
${S}{--g0:#0b0c0f;--c1:#1a1d23;--c2:#22262e;--shadow:0 30px 60px -36px rgba(0,0,0,.9);--wash:none;--lit:0 0 0 1px rgba(106,155,255,.45);--btn-glow:0 10px 24px -14px rgba(26,102,255,.7)}
${S}[data-t=light]{--g0:#f6f7fa;--wash:none;--shadow:0 1px 2px rgba(12,18,32,.03), 0 18px 40px -26px rgba(12,18,32,.22);--lit:0 0 0 1px rgba(1,89,253,.45)}
${S} .lit-top::before,${S} .cur::after{display:none}
${S} .cal{padding:15px 16px 14px}
${S} .cur{background:var(--acc-soft)}
${S}[data-t=light] .cur{background:rgba(1,89,253,.05)}
${S} .cur .cap2{background:var(--c1)}
${S}[data-t=light] .cur .cap2{background:#fff}
${S} .wrec{background:transparent;box-shadow:inset 0 0 0 1px var(--edge2)}
${S} .exn,${S} .un-n,${S} .rr b{font-weight:400}
${S} .rec-t{font-weight:500}
${S} .day.today{box-shadow:none}
${S} .segs .s-current,${S} .segs .s-deload{box-shadow:none}
${S} .tab.on{box-shadow:none}
${S} .ex{padding:8px 2px}
${S} .exl,${S} .ex,${S} .cal-f{border-color:rgba(255,255,255,.06)}
${S}[data-t=light] .exl,${S}[data-t=light] .ex,${S}[data-t=light] .cal-f{border-color:rgba(12,18,32,.06)}
${S} .gym,${S} .cal-h span{font-weight:400}`,
    // C Layered: gradient card surfaces, hairline borders, inset panels, stronger edge-light, uppercase micro labels.
    r3c: (S) => `
${S}{--g0:#090a0d;--c1:#14171d;--c1t:#20242d;--shadow:inset 0 1px 0 rgba(255,255,255,.07), 0 0 0 1px rgba(255,255,255,.10), 0 22px 44px -24px rgba(0,0,0,.95);--toplight:linear-gradient(90deg, rgba(140,180,255,0), rgba(160,195,255,.8), rgba(140,180,255,0))}
${S}[data-t=light]{--c1t:#ffffff;--shadow:0 0 0 1px rgba(12,18,32,.10), 0 1px 2px rgba(12,18,32,.05), 0 16px 32px -22px rgba(12,18,32,.34)}
${S} .card{background:linear-gradient(180deg,var(--c1t),var(--c1) 46%)}
${S}[data-t=light] .card{background:#fff}
${S}[data-t=light]{--g0:#eef1f6}
${S} .cal-f{border-top-style:dashed}
${S} .cal-h h2,${S} .sec,${S} .un-l,${S} .goal .g-l,${S} .tr-h .k,${S} .pos-l span:last-child,${S} .cur-h b,${S} .sec-h{text-transform:uppercase;letter-spacing:.06em;font-size:12px;font-weight:600}
${S} .cal-h h2{color:var(--tx)}
${S} .sec{font-size:12px;color:var(--tx2);padding-top:10px}
${S} .sec a{text-transform:none;letter-spacing:0;font-size:13.5px}
${S} .exl,${S} .ex{border-color:var(--edge2)}
${S} .wrec{background:var(--c2);box-shadow:inset 0 0 0 1px var(--edge2), inset 0 1px 0 var(--hi)}
${S} .cur{background:linear-gradient(180deg,#252a33,var(--c2))}
${S}[data-t=light] .cur{background:#fff}
${S} .cap2{box-shadow:inset 0 0 0 1px var(--edge2), inset 0 1px 0 var(--hi)}
${S} .upnext{background:linear-gradient(180deg,var(--c1t),var(--c1))}
${S}[data-t=light] .upnext{background:#fff}
${S} .day{border-radius:12px}`,
  };

  /* ---------- iPhone · Today ---------- */
  const goals = () => D.goals.map((g) => `
    <section class="card goal" aria-label="Goal, ${g.lift}">
      ${ring(g.pct, 52, 4, `<b>${g.pct}</b><i>%</i>`)}
      <div><div class="g-l">Goal · ${g.lift}</div><div class="g-v">${g.target}</div><div class="g-s">${g.current}${g.gym ? ' · ' + g.gym : ''}</div></div>
    </section>`).join('');

  const hero = () => `
  <section class="card hero lit-top" aria-label="Today's workout">
    <div class="hero-h">
      <div>
        <div class="gym">${I('map-pin', 15)}<span>${T.gym}</span></div>
        <h2 class="sess">${T.session}</h2>
        <div class="meta">${T.exerciseCount} exercises · last trained ${LAST_UPPER_B}</div>
      </div>
      <div role="img" aria-label="0 of ${T.setCount} sets logged">${ring(0, 56, 4, `<b>0</b><i>of ${T.setCount}</i>`)}</div>
    </div>
    <ol class="exl">${EX.map((ex) => `
      <li class="ex">
        <div class="ex-a"><span class="exn">${ex.name}</span><span class="exs">${ex.sets} × ${ex.reps}</span></div>
        ${callPhone(ex)}
      </li>`).join('')}</ol>
    <button class="btn-p">${I('play', 17, { fill: 'currentColor' })}Start workout</button>
    <div class="sched" role="group" aria-label="This week's schedule">
      <button class="btn-q">${I('calendar-sync', 17)}${D.schedule.today.actions[0]}</button>
      <button class="btn-q">${I('skip-forward', 17)}${D.schedule.today.actions[1]}</button>
    </div>
  </section>`;

  const todayBody = () => `
  <div class="t-in">
    <header class="br">
      <div class="br-row">${OV.mark(22)}<span class="br-date">${D.now.weekday}, ${D.now.date}</span></div>
      <h1 class="greet">${greetA} <span>${greetB}</span></h1>
    </header>
    ${cal()}
    ${hero()}
    <h2 class="sec">Goals <a href="#">All goals</a></h2>
    ${goals()}
    <section class="card trend" aria-label="Bench Press estimated 1RM">
      <div class="tr-h"><div><div class="k">Bench Press · estimated 1RM</div><div class="v">${D.e1rm.e1rm}<small>lb</small></div></div><span class="chg">${D.e1rm.change}</span></div>
      ${chart(326, 74, 'spk-' + Math.random().toString(36).slice(2, 7), false)}
    </section>
    <h2 class="sec">Recent <a href="#">History</a></h2>
    <section class="card recent" aria-label="Recent workouts">
      ${D.recent.map((r) => `<div class="rr"><div><b>${r.session}</b><span class="g">${r.gym}</span></div><div class="r">${r.day}<br>${r.sets} sets</div></div>`).join('')}
    </section>
    <div style="height:110px"></div>
  </div>`;

  const today = () => `${OV.statusBar()}
<main class="t-scroll">${todayBody()}</main>
${tabs()}
${OV.homeIndicator()}`;

  const todayScrolled = () => `${OV.statusBar()}
<header class="pin glass" aria-label="Today">${OV.mark(20)}<b>Today</b><span>${D.now.short}</span></header>
<main class="t-scroll" style="top:0;padding-top:0"><div style="transform:translateY(-404px)">${todayBody()}</div></main>
${tabs()}
${OV.homeIndicator()}`;

  /* ---------- iPhone · Workout ---------- */
  const wHead = () => `
<header class="wh">
  <button class="cap round glass" aria-label="Back to Today">${I('chevron-left', 22)}</button>
  <div class="wh-t"><b>${W.session}</b><span>${W.gym} · ${W.started}</span></div>
  <button class="cap fin glass">Finish</button>
</header>`;
  const wPos = () => `
<div class="pos">
  <div class="pos-l"><span class="dots" aria-hidden="true">${D.workoutExercises.map((e, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</span><span>Exercise ${W.exerciseIndex} of ${W.exerciseTotal}</span></div>
  <button class="btn-q" aria-label="All exercises, 1 of 4">${I('list-ordered', 18)}<span>All exercises</span></button>
</div>`;
  const wTop = () => `
    <div class="exc-h">
      <div><h1 class="exc-n">${W.exercise}</h1><div class="exc-t">Target <b>${W.target}</b></div></div>
      <div role="img" aria-label="${W.setsDone} of 3 sets done">${ring(33, 48, 3.5, `<b>${W.setsDone}</b><i>of 3</i>`)}</div>
    </div>
    <div class="wrec">
      <div class="rec">${progTag()}<span class="rec-t">${EX[0].call.action}</span></div>
      <p class="wrec-e">${EX[0].call.evidence}</p>
    </div>
    <p class="last">${I('history', 15)}<span>${W.previous}</span></p>`;
  const setDone = () => `<li class="set done"><span class="sn">Set 1</span><span class="sv">185<small>lb</small>× 8</span><span class="st">${I('check', 16, { sw: 2.2 })}Done</span></li>`;
  const setUp = () => `<li class="set up"><span class="sn">Set 3</span><span class="sv">185<small>lb</small>× –</span><span class="st">Next</span></li>`;

  /** The inline editor. o.step ('5' | '2.5'), o.focus (weight field focused with selection + caret). */
  const editor = (o = {}) => {
    const step = o.step || '5';
    const wv = o.focus ? `<span class="big"><span class="sel">185</span><i class="caret" aria-hidden="true"></i></span>` : `<span class="big">185</span>`;
    return `
        <li class="cur" aria-current="step" aria-label="Set 2, current">
          <div class="cur-h"><b>Set 2 · Now</b><span>${o.focus ? 'Type a weight' : 'Pre-filled from set 1'}</span></div>
          <div class="cur-g">
            <div class="fld-g ${o.focus ? 'focus' : ''}" role="group" aria-label="Weight">
              <div class="fld-v" role="textbox" aria-label="Weight, 185 lb" tabindex="0">${wv}<span class="u">lb</span></div>
              <div class="cap2"><button aria-label="Minus ${step} lb">${I('minus', 20)}</button><button class="chip" aria-label="Weight step ${step} lb, change step">± ${step} lb${I('chevron-down', 14)}</button><button aria-label="Plus ${step} lb">${I('plus', 20)}</button></div>
            </div>
            <div class="fld-g" role="group" aria-label="Reps">
              <div class="fld-v" role="textbox" aria-label="Reps, 8" tabindex="0"><span class="big">8</span><span class="u">reps</span></div>
              <div class="cap2"><button aria-label="Minus 1 rep">${I('minus', 20)}</button><span class="mid">± 1 rep</span><button aria-label="Plus 1 rep">${I('plus', 20)}</button></div>
            </div>
          </div>
        </li>`;
  };
  const exCard = (o = {}) => `
  <div class="pager">
    <article class="card exc lit-top" aria-label="Exercise 1 of 4, ${W.exercise}">
      ${wTop()}
      <ol class="sets">${setDone()}${editor(o)}${setUp()}</ol>
    </article>
    <div class="peek" aria-hidden="true"></div>
  </div>`;
  const wNext = () => `
<button class="upnext" aria-label="Up next: ${W.next.name}, ${W.next.detail}">
  <span class="un-c"><span class="un-l">Up next</span><span class="un-n">${W.next.name}</span></span>
  <span class="un-d">${W.next.detail}</span>${I('chevron-right', 18)}
</button>`;
  const logBtn = () => `<button class="btn-p log">${I('check', 20, { sw: 2.2 })}Log set 2<span class="sep" aria-hidden="true"></span><span class="x">185 × 8</span></button>`;

  const workout = () => `${OV.statusBar()}
${wHead()}
<main class="w-scroll">${wPos()}${exCard()}${acts()}${wNext()}</main>
<div class="alt-bot">${logBtn()}</div>
${OV.homeIndicator()}`;

  const workoutKb = () => `${OV.statusBar()}
<div class="wh-fade" aria-hidden="true"></div>
${wHead()}
<main class="w-scroll"><div style="transform:translateY(-196px)">${wPos()}${exCard({ focus: true })}${acts()}${wNext()}</div></main>
<div class="kb-log">${logBtn()}</div>
${OV.keyboard({ decimal: true })}`;

  /* ---------- Desktop · Today ---------- */
  const sidebar = () => {
    const navItem = (n, on) => `<button class="sb-i ${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''}>${I(D.nav.icons[n], 19)}${n}</button>`;
    return `<aside class="sb" aria-label="Navigation">
  <div class="sb-brand">${OV.mark(26)}<span>Overload</span></div>
  <nav class="sb-nav">${D.nav.web.map((n, i) => navItem(n, i === 0)).join('')}</nav>
  <div class="sb-sp"></div>
  <div class="sb-nav"><button class="sb-i">${I('settings', 19)}Settings</button><button class="sb-i">${I('circle-question-mark', 19)}Help</button></div>
  <div class="sb-acct"><div class="av" aria-hidden="true">${D.user.initials}</div><div><b>${D.user.first}</b><span>${D.user.username}</span></div></div>
</aside>`;
  };
  const desktop = () => `<div class="dsk">
${sidebar()}
<main class="mn">
  <header>
    <div class="mn-date">${D.now.weekday}, ${D.now.date}</div>
    <h1 class="mn-greet">${greetA} <span>${greetB}</span></h1>
  </header>
  ${cal('desk')}
  <section class="card dhero lit-top" aria-label="Today's workout">
    <div class="dhero-h">
      <div role="img" aria-label="0 of ${T.setCount} sets logged">${ring(0, 56, 4, `<b>0</b><i>of ${T.setCount}</i>`)}</div>
      <div>
        <div class="gym">${I('map-pin', 15)}<span>${T.gym}</span></div>
        <h2 class="sess">${T.session}</h2>
        <div class="meta">${T.exerciseCount} exercises · last trained ${LAST_UPPER_B}</div>
      </div>
      <div class="dhero-a">
        <button class="btn-p">${I('play', 16, { fill: 'currentColor' })}Start workout</button>
      </div>
    </div>
    <div class="tb-h"><span></span><span>Exercise</span><span>Target</span><span>Today's call</span></div>
    ${EX.map((ex, i) => `<div class="tb-r">
      <span class="ix">${i + 1}</span>
      <div class="nm"><b>${ex.name}</b><span>${ex.muscle} · Last ${ex.last}</span></div>
      <span class="sr">${ex.sets} × ${ex.reps}</span>
      <div>${callDesk(ex)}<span class="ev">${ex.call.evidence}</span></div>
    </div>`).join('')}
    <div class="dfoot" role="group" aria-label="This week's schedule">
      <button class="btn-s">${I('calendar-sync', 17)}${D.schedule.today.actions[0]}</button>
      <button class="btn-s">${I('skip-forward', 17)}${D.schedule.today.actions[1]}</button>
      <span>Changes this week only; each asks first</span>
    </div>
  </section>
</main>
<aside class="rl" aria-label="Goals, progress and recent workouts">
  <section class="card" aria-label="Goals">
    <div class="sec-h"><span>Goals</span><a href="#">All goals</a></div>
    ${D.goals.map((g) => `<div class="gl">
      <div class="gl-t"><b>${g.lift}</b><span class="pct">${g.pct}%</span></div>
      <div class="bar"><i style="width:${g.pct}%"></i></div>
      <div class="gl-s"><span>${g.target}${g.gym ? ' · ' + g.gym : ''}</span><span>${g.current.replace(/ of .*/, '')}</span></div>
    </div>`).join('')}
  </section>
  <section class="card trend" aria-label="Bench Press estimated 1RM">
    <div class="tr-h"><div><div class="k">Bench Press · estimated 1RM</div><div class="v">${D.e1rm.e1rm}<small>lb</small></div></div><span class="chg">${D.e1rm.change}</span></div>
    ${chart(278, 150, 'dch-' + Math.random().toString(36).slice(2, 7), true)}
  </section>
  <section class="card" aria-label="Recent workouts">
    <div class="sec-h"><span>Recent</span><a href="#">History</a></div>
    ${D.recent.map((r) => `<div class="rr"><div><b>${r.session}</b><span class="g">${r.gym}</span></div><div class="r">${r.day}<br>${r.sets} sets</div></div>`).join('')}
  </section>
</aside>
</div>`;

  /* ---------- Desktop · Workout ---------- */
  const deskWorkout = () => `<div class="dw">
<nav class="rail" aria-label="Navigation">
  <div class="mk">${OV.mark(26)}</div>
  ${D.nav.web.map((n, i) => `<button class="ri ${i === 0 ? 'on' : ''}" aria-label="${n}" ${i === 0 ? 'aria-current="page"' : ''}>${I(D.nav.icons[n], 20)}</button>`).join('')}
</nav>
<main class="dwm">
  <header class="dwt">
    <button class="btn-s">${I('chevron-left', 18)}Today</button>
    <div class="dwt-t"><b>${W.session}</b><span>${W.gym} · started ${W.started}</span></div>
    <div class="dwt-p"><div role="img" aria-label="${W.setsDone} of ${W.setsTotal} sets logged">${ring(Math.round(100 * W.setsDone / W.setsTotal), 40, 3.5, '')}</div><span><b>${W.setsDone} of ${W.setsTotal}</b> sets</span></div>
    <button class="btn-s fin">Finish workout</button>
  </header>
  <div class="dwg">
    <section class="card xl" aria-label="Exercises">
      <div class="xl-h"><span>Exercises</span><span>${W.exerciseIndex} of ${W.exerciseTotal}</span></div>
      ${D.workoutExercises.map((e, i) => `<button class="xi ${e.state === 'current' ? 'on' : ''}" ${e.state === 'current' ? 'aria-current="step"' : ''}>
        <span class="n">${i + 1}</span><span class="t"><b>${e.name}</b><span>${e.target}${e.here ? ' · ' + e.here : ''}</span></span><span class="c">${e.done} of ${e.total}</span></button>`).join('')}
      <button class="xl-add">${I('circle-plus', 18)}Add exercise</button>
    </section>
    <article class="card exc dexc lit-top" aria-label="${W.exercise}">
      ${wTop()}
      <ol class="sets">${setDone()}
        <li class="cur dcur" aria-current="step" aria-label="Set 2, current">
          <div class="cur-h"><b>Set 2 · Now</b><span>Pre-filled from set 1 · type or step</span></div>
          <div class="cur-g">
            <div class="fld-g" role="group" aria-label="Weight">
              <div class="fld-v" role="textbox" aria-label="Weight, 185 lb" tabindex="0"><span class="big">185</span><span class="u">lb</span></div>
              <div class="cap2"><button aria-label="Minus 5 lb">${I('minus', 20)}</button><button class="chip" aria-label="Weight step 5 lb, change step">± 5 lb${I('chevron-down', 14)}</button><button aria-label="Plus 5 lb">${I('plus', 20)}</button></div>
            </div>
            <div class="fld-g" role="group" aria-label="Reps">
              <div class="fld-v" role="textbox" aria-label="Reps, 8" tabindex="0"><span class="big">8</span><span class="u">reps</span></div>
              <div class="cap2"><button aria-label="Minus 1 rep">${I('minus', 20)}</button><span class="mid">± 1 rep</span><button aria-label="Plus 1 rep">${I('plus', 20)}</button></div>
            </div>
          </div>
          ${logBtn()}
        </li>
        ${setUp()}
      </ol>
      <div class="dacts" role="group" aria-label="Exercise actions">${ACTS.slice(0, 3).map(([i, l]) => `<button class="btn-s">${I(i, 18)}${l}</button>`).join('')}</div>
    </article>
    <aside class="rc" aria-label="Up next and progress">
      <button class="upnext" aria-label="Up next: ${W.next.name}, ${W.next.detail}"><span class="un-c"><span class="un-l">Up next</span><span class="un-n">${W.next.name}</span><span class="un-d">${W.next.detail}</span></span>${I('chevron-right', 18)}</button>
      <section class="card" aria-label="Workout progress"><div class="wp">${ring(Math.round(100 * W.setsDone / W.setsTotal), 52, 4, `<b>${W.setsDone}</b><i>of ${W.setsTotal}</i>`)}<div><div class="k">This workout</div><div class="v">${W.setsDone} of ${W.setsTotal} sets</div><div class="s">${W.exerciseTotal} exercises · started ${W.started}</div></div></div></section>
      <section class="card" aria-label="Goal"><div class="wp">${ring(D.goals[0].pct, 52, 4, `<b>${D.goals[0].pct}</b><i>%</i>`)}<div><div class="k">Goal · Bench Press</div><div class="v">${D.goals[0].target}</div><div class="s">${D.goals[0].current}</div></div></div></section>
      <section class="card" aria-label="Bench Press history">
        <div class="sec-h"><span>Bench Press history</span></div>
        <div class="lt-r"><span>Dec 3 · Northside</span><b>180 × 8, 8, 8</b></div>
        <div class="lt-r"><span>Best set</span><b>${D.e1rm.best}</b></div>
        <div class="lt-r"><span>Estimated 1RM</span><b>${D.e1rm.e1rm} lb</b></div>
      </section>
    </aside>
  </div>
</main>
</div>`;

  /* ---------- registration: three variations of one direction ---------- */
  const COMMON = {
    kind: 'concept', primaryTheme: 'dark', glass: true, fonts: ['Geist:wght@200..700'],
    labels: { todayScrolled: 'iPhone · Today, scrolled', workoutKb: 'iPhone · Workout, number pad open' },
  };
  const NOTES = {
    r3a: {
      summary: 'E1 as the owner chose it, with the five required changes and nothing else. The default for comparison.',
      spacing: 'Cards 24px radius, 16px inner padding, 12px between cards. Today: brand row ends y 88, greeting y 124, block card y 136 to 292, workout card y 304 to 752, so Swap day and Skip workout sit just above the tab bar.',
      surface: 'Layered charcoal (#0d0f13 ground, #171a20 cards, #1f232b panels) with one soft shadow and a thin blue-white light line on the workout card and on the current set. Selection is a lit blue edge; today in the block card is a solid blue pill as in Round 1.',
      type: 'Geist. Greeting 24px Light (300) on one line; titles 500 (Upper B 30px, Bench Press 23px); body 400; set-entry numerals 50px at 450.',
    },
    r3b: {
      summary: 'Same layout and content, more air and a lighter hand: larger radii, flatter cards, no light lines or glows, thinner type.',
      spacing: 'Cards 28px radius, 18px inner padding, 14px between cards. The extra space pushes Swap day and Skip workout to the very bottom edge of the first screen, partly under the tab bar (see trade-offs).',
      surface: 'Flatter: a single hairline edge and a long soft shadow, no top light line, no glows on the today pill, the current block week or the active tab. The current set is a faint blue tint with a thin blue edge rather than a lit charcoal panel.',
      type: 'Geist. Greeting at 250, titles at 400 (Upper B 31px), exercise names at 400, set-entry numerals 54px at 300.',
    },
    r3c: {
      summary: 'Same layout and content, tighter and more dimensional: crisper surfaces, firmer type and small uppercase section labels.',
      spacing: 'Cards 20px radius, 14px inner padding, 10px between cards. The most content fits above the tab bar.',
      surface: 'Cards carry a subtle top-to-bottom gradient and a brighter hairline edge; inner panels (recommendation, current set, steppers) are inset with their own hairline and top highlight; a stronger light line on the workout card. The block card divider is dashed.',
      type: 'Geist. Greeting 22px Regular (400); titles 550 (Upper B 28px); section labels in 12px uppercase with tracking ("STRENGTH BLOCK 2", "UP NEXT", "GOALS"); set-entry numerals 48px at 500.',
    },
  };
  const TRADE = {
    r3a: { strengths: ['Closest to what the owner selected; nothing new to learn', 'Everything on the first Today screen, including Swap day and Skip workout', 'Lit edges make today, the current set and the active tab read as one idea'], tradeoffs: ['Light lines and glows can wash out at low brightness', 'Today is full: goals and progress start below the fold'] },
    r3b: { strengths: ['Calmest and most premium-feeling; the lightest type of the three', 'Least visual noise around the numerals'], tradeoffs: ['Swap day and Skip workout sit at the bottom edge of the first screen, partly behind the tab bar until you scroll a little', 'Thin 250–300 weights need care at small sizes and low brightness; the numerals stay large', 'Without glows, the current set relies on a tint and a thin edge'] },
    r3c: { strengths: ['Densest; the clearest separation between surfaces', 'Uppercase labels give quick section landmarks'], tradeoffs: ['Heaviest of the three; drifts away from the lighter type the owner asked for', 'More lines and gradients: busier at a glance', 'Uppercase labels are slower to read for some people'] },
  };

  const META = {
    r3a: { num: 'A', name: 'Balanced', tagline: 'E1 as selected, with the required changes. The reference variation.', order: ['today', 'todayScrolled', 'workout', 'workoutKb', 'desktop', 'deskWorkout'], screens: { today, todayScrolled, workout, workoutKb, desktop, deskWorkout } },
    r3b: { num: 'B', name: 'Airy', tagline: 'More space, flatter surfaces, lighter type.', order: ['today', 'workout', 'workoutKb'], screens: { today, workout, workoutKb } },
    r3c: { num: 'C', name: 'Layered', tagline: 'Tighter, crisper surfaces, firmer type, uppercase labels.', order: ['today', 'workout', 'workoutKb'], screens: { today, workout, workoutKb } },
  };
  for (const id of ['r3a', 'r3b', 'r3c']) {
    OV.register({ id, ...COMMON, ...META[id], recipe: 'Signature Night Refined', css: css(id), notes: { ...NOTES[id], ...TRADE[id] } });
  }

  /* ---------- close-ups (in the A variation unless labelled) ---------- */
  const wrap = (id, theme, html, style = '') => `<div class="${id} cx-pane" data-t="${theme}" style="${style}">${html}</div>`;
  const cxCss = `
.r3x{background:#e9eaee;color:#111;font-family:"Geist",system-ui,sans-serif;padding:36px 40px}
.r3x[data-t=dark]{background:#08090b;color:#eef0f4}
.r3x .cx-t{font-size:26px;font-weight:500;letter-spacing:-.02em;margin:0}
.r3x .cx-s{font-size:14px;color:#4d5563;margin:4px 0 0}
.r3x[data-t=dark] .cx-s{color:#a0a8b6}
.r3x .cx-row{display:flex;gap:28px;align-items:flex-start;margin-top:26px}
.r3x .cx-lab{font-size:13px;font-weight:600;margin:0 0 10px;color:#2a303a}
.r3x[data-t=dark] .cx-lab{color:#c9cfd9}
.r3x .cx-lab em{font-style:normal;font-weight:500;color:#4d5563}
.r3x[data-t=dark] .cx-lab em{color:#a0a8b6}
.r3x .cx-pane{border-radius:22px;padding:18px 16px;background-image:none}
.r3x .cx-k{transform-origin:0 0}
.r3x .cx-ref{position:relative;overflow:hidden;border-radius:22px}
.r3x .cx-ref img{position:absolute;display:block}
.r3x .cx-list{margin:0;padding:0;list-style:none;font-size:14px;line-height:1.5}
.r3x .cx-list li{display:flex;gap:8px;padding:5px 0;border-bottom:1px solid rgba(0,0,0,.08)}
.r3x[data-t=dark] .cx-list li{border-color:rgba(255,255,255,.09)}
.r3x .cx-list .ov-i{color:#1a7349;margin-top:2px}
.r3x[data-t=dark] .cx-list .ov-i{color:#73d9a6}
.r3x .cx-note{font-size:13px;color:#4d5563;margin:10px 0 0;max-width:62ch;line-height:1.45}
.r3x[data-t=dark] .cx-note{color:#a0a8b6}
.r3x .menu{position:absolute;z-index:5;left:44px;top:206px;width:230px;border-radius:18px;padding:6px}
.r3x .menu .mi{display:flex;align-items:center;justify-content:space-between;height:44px;padding:0 14px;border-radius:12px;font-size:15px;font-weight:500;color:var(--tx)}
.r3x .menu .mi.on{background:var(--acc-soft);color:var(--acc-tx)}
.r3x .menu .mh{font-size:12.5px;color:var(--tx2);padding:8px 14px 6px;font-weight:500;line-height:1.35}
.r3x .ic-row{display:flex;gap:6px}
.r3x .ic-row.ph .acts{width:358px;margin:0}
`;
  const refCrop = (theme, k) => {
    // Round 1 Soft Glass Today (390 × 844 at 2×): the block + week card spans x 16–374, y 537–699.
    const w = 358, h = 162;
    return `<div class="cx-ref" style="width:${w * k}px;height:${h * k}px"><img src="ref/c05-today-${theme}.png" alt="Round 1 Soft Glass Minimal, Strength Block and week card (reference)" style="width:${390 * k}px;left:${-16 * k}px;top:${-537 * k}px"></div>`;
  };
  const scaled = (k, w, h, inner) => `<div style="width:${w * k}px;height:${h * k}px"><div class="cx-k" style="width:${w}px;transform:scale(${k})">${inner}</div></div>`;
  const PARTS = ['Strength Block 2 title', 'Week 4 of 6 indicator', 'Seven days, today highlighted (solid blue, as Round 1)', 'Day numbers and planned workout labels', 'Blue weekly progress segments (done, current, to come)', 'Amber Deload segment and Deload tag', 'Deload date: Week 6 · Mon, Dec 21', 'All of it in one card, directly under the greeting'];

  const calendarBoard = (theme) => `
<h1 class="cx-t">Strength Block and week card · close-up</h1>
<p class="cx-s">The complete Round 1 Soft Glass component, rebuilt in Signature Night. Left: a crop of the Round 1 artboard (${theme}). Right: Round 3. Both at 1.5×.</p>
<div class="cx-row">
  <div><p class="cx-lab">Round 1 · Soft Glass Minimal <em>reference</em></p>${refCrop(theme, 1.5)}</div>
  <div><p class="cx-lab">Round 3 · A Balanced</p>${scaled(1.5, 358, 162, wrap('r3a', theme, cal(), 'padding:0;background:transparent'))}</div>
</div>
<div class="cx-row">
  <div><p class="cx-lab">B Airy <em>1×</em></p>${wrap('r3b', theme, cal(), 'width:390px;padding:16px')}</div>
  <div><p class="cx-lab">C Layered <em>1×</em></p>${wrap('r3c', theme, cal(), 'width:390px;padding:16px')}</div>
  <div style="flex:1"><p class="cx-lab">Everything the component must contain</p><ul class="cx-list">${PARTS.map((p) => `<li>${OV.icon('check', { size: 16, sw: 2.4 })}<span>${p}</span></li>`).join('')}</ul>
  <p class="cx-note">Changes from Round 1 are material only: Geist instead of Soft Glass's type, Signature Night's charcoal card and edge, 12px minimum labels (Round 1 used 10–11px), a soft glow on today, the current week and the deload segment in dark. Structure, order and wording are unchanged.</p></div>
</div>
<div class="cx-row">
  <div><p class="cx-lab">Desktop web · the same card, laid out for width <em>1×</em></p>${wrap('r3a', theme, cal('desk'), 'width:860px;padding:16px')}</div>
</div>`;

  const miniCard = (o) => `<article class="card exc" style="padding:12px 12px 10px"><ol class="sets">${setDone()}${editor(o)}${setUp()}</ol></article>`;
  const stepMenu = () => `<div class="menu glass" role="menu" aria-label="Weight step">
    <div class="mh">Step for − and +<br>Barbell: 5 lb suggested</div>
    ${['2.5', '5', '10'].map((s) => `<div class="mi ${s === '5' ? 'on' : ''}" role="menuitemradio" aria-checked="${s === '5'}"><span>${s} lb</span>${s === '5' ? OV.icon('check', { size: 18, sw: 2.2 }) : ''}</div>`).join('')}
  </div>`;
  const loggingBoard = (theme) => `
<h1 class="cx-t">Inline set editor · close-up</h1>
<p class="cx-s">The current set opens inside the exercise card. Shown at 1.25× in the A variation. Same sample set throughout (185 lb × 8); nothing is logged until Log set.</p>
<div class="cx-row">
  <div><p class="cx-lab">1 · Current set, default step <em>5 lb</em></p>${scaled(1.25, 358, 260, wrap('r3a', theme, miniCard({}), 'padding:0;background:transparent'))}</div>
  <div style="position:relative"><p class="cx-lab">2 · Tap the step chip: choose 2.5, 5 or 10 lb</p>${scaled(1.25, 358, 412, wrap('r3a', theme, miniCard({}) + stepMenu(), 'padding:0;background:transparent;position:relative'))}</div>
</div>
<div class="cx-row">
  <div><p class="cx-lab">3 · After choosing 2.5 lb <em>the chip and −/+ labels change; the value does not</em></p>${scaled(1.25, 358, 260, wrap('r3a', theme, miniCard({ step: '2.5' }), 'padding:0;background:transparent'))}</div>
  <div><p class="cx-lab">4 · Tap the number to type <em>value selected, number pad with decimal</em></p>${scaled(1.25, 358, 260, wrap('r3a', theme, miniCard({ focus: true }), 'padding:0;background:transparent'))}</div>
</div>
<div class="cx-row">
  <div><p class="cx-lab">Exercise actions on iPhone <em>Correct is a pencil</em></p>${wrap('r3a', theme, acts(), 'width:390px;padding:10px 16px')}</div>
  <div><p class="cx-lab">The same four on desktop web</p>${wrap('r3a', theme, `<div class="ic-row">${ACTS.map(([i, l]) => `<button class="btn-s">${I(i, 18)}${l}</button>`).join('')}</div>`, 'padding:14px 16px')}</div>
</div>
<p class="cx-note">The step is a UX proposal only: it changes what one tap on − or + does. Typing any weight (two decimals, as today) always works. The engine's +5 lb recommendation and its load step are unchanged; nothing here changes training or gym-baseline logic. Bodyweight exercises show reps only.</p>`;

  OV.register({
    id: 'r3x', num: 'Close-ups', name: 'Components at full size', kind: 'study', primaryTheme: 'dark', glass: true,
    fonts: ['Geist:wght@200..700'], css: cxCss,
    tagline: 'The combined block and week card against the Round 1 reference, and the inline set editor in four states',
    order: ['calendar', 'logging'],
    sizes: { calendar: [1400, 1140], logging: [1400, 1340] },
    labels: { calendar: 'Close-up · Strength Block and week card', logging: 'Close-up · Inline set editor and actions' },
    screens: { calendar: calendarBoard, logging: loggingBoard },
    notes: {},
  });
})();
