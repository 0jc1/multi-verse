#!/usr/bin/env node
/* APEVERSE G4 - g4_compare_page.mjs : builds docs/shots_g4/compare.html, a before/after viewer (drag slider) for the suite_g4_cm views,
   with each view's FPS / draw calls / triangles from both results.json files.  node tools/tests/g4_compare_page.mjs [before] [after] */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), D = path.join(ROOT, 'docs/shots_g4'), B = process.argv[2] || 'before', A = process.argv[3] || 'after';
const read = d => { const out = {}; for (const c of JSON.parse(fs.readFileSync(path.join(D, d, 'results.json'), 'utf8'))) { if (/: rendered$/.test(c.n)) { const j = JSON.parse(c.d); out[j.view] = { fps: j.fps, calls: j.calls, tris: j.tris } } if (/median FPS/.test(c.n)) out._median = +String(c.d).split(' ')[0]; if (/FPS with each feature/.test(c.n)) out._ablation = c.d } return out };
const b = read(B), a = read(A), med = { before: b._median, after: a._median };
const LABEL = { hostel_street: ['Moon Muang Rd, Giant Hostel', '15:30'], big_blues_front: ['Big Blues bar front', '15:30'], ratchadamnoen: ['Ratchadamnoen Rd', '15:30'], tha_phae_gate: ['Tha Phae Gate', '17:36'], wat_chedi_luang: ['Wat Chedi Luang', '10:30'], old_city_lane: ['Old city lane', '10:30'], night_bazaar: ['Night Bazaar', '15:30'], ping_river: ['Ping River promenade', '17:48'], hostel_street_night: ['Moon Muang Rd at night', '21:30'] };
const views = Object.keys(LABEL).filter(v => b[v] && a[v] && fs.existsSync(path.join(D, B, 'cm_' + v + '.png')) && fs.existsSync(path.join(D, A, 'cm_' + v + '.png'))).map(v => ({ id: v, name: LABEL[v][0], time: LABEL[v][1], b: b[v], a: a[v] }));
const html = `<title>Chiang Mai G4 Before and After</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600&family=IBM+Plex+Mono:wght@400;500&display=swap">
<style>
/* Layout: one large comparison stage, view picker as a strip of place names, numbers for that view beside it. Palette: temple brick, moat teal, lamp amber. */
:root { --bg: #f5f2ee; --panel: #ffffff; --fg: #1f1b18; --muted: #6b625b; --line: #ddd5cc; --accent: #a8432a; --teal: #1f6b6b; --good: #2a7a4a; --bad: #b0412e;
  --f-body: "Sarabun", "Segoe UI", system-ui, sans-serif; --f-mono: "IBM Plex Mono", ui-monospace, Consolas, monospace }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #17191a; --panel: #202425; --fg: #ece7e1; --muted: #a49b93; --line: #343a3b; --accent: #e07a5a; --teal: #5ab4b0; --good: #6ac48a; --bad: #e8806a; color-scheme: dark } }
:root[data-theme="dark"] { --bg: #17191a; --panel: #202425; --fg: #ece7e1; --muted: #a49b93; --line: #343a3b; --accent: #e07a5a; --teal: #5ab4b0; --good: #6ac48a; --bad: #e8806a; color-scheme: dark }
body { background: var(--bg); color: var(--fg); font-family: var(--f-body); font-size: 15px; line-height: 1.55 }
.wrap { max-width: 1240px; margin: 0 auto; padding-block: 24px 48px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); display: grid; gap: 20px }
h1 { font-size: 1.7rem; margin: 0; text-wrap: balance; font-weight: 600 } .sub { color: var(--muted); margin: 4px 0 0; max-width: 70ch }
.picker { display: flex; flex-wrap: wrap; gap: 6px }
.picker button { font: inherit; font-size: .9rem; padding: 6px 12px; border-radius: 999px; border: 1px solid var(--line); background: var(--panel); color: var(--fg); cursor: pointer }
.picker button[aria-pressed="true"] { background: var(--accent); border-color: var(--accent); color: #fff }
.picker button:focus-visible, .stage:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px }
.main { display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 18px; align-items: start }
@media (max-width: 860px) { .main { grid-template-columns: minmax(0, 1fr) } }
.stage { position: relative; width: 100%; max-width: 100%; aspect-ratio: 16 / 9; overflow: hidden; border-radius: 8px; background: #000; user-select: none; touch-action: none; cursor: ew-resize }
.stage img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; max-width: none }
.stage .after { clip-path: inset(0 0 0 var(--cut, 50%)) }
.handle { position: absolute; top: 0; bottom: 0; left: var(--cut, 50%); width: 2px; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.35); pointer-events: none }
.tag { position: absolute; top: 10px; font: 500 .75rem var(--f-mono); letter-spacing: .06em; text-transform: uppercase; padding: 3px 8px; border-radius: 4px; background: rgba(0,0,0,.6); color: #fff }
.tag.l { left: 10px } .tag.r { right: 10px }
.side { background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 14px 16px; display: grid; gap: 10px }
.side h2 { font-size: 1.05rem; margin: 0 } .side .time { color: var(--muted); font: .85rem var(--f-mono) }
table { width: 100%; border-collapse: collapse; font: .85rem var(--f-mono); font-variant-numeric: tabular-nums }
th, td { text-align: right; padding: 4px 0; border-bottom: 1px solid var(--line) } th:first-child, td:first-child { text-align: left; color: var(--muted); font-weight: 400 }
.up { color: var(--good) } .down { color: var(--bad) }
.note { color: var(--muted); font-size: .85rem; margin: 0 }
.all { overflow-x: auto; background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 8px 14px }
.all table { min-width: 560px }
</style>
<div class="wrap">
  <header><h1>Chiang Mai, before and after the G4 graphics system</h1>
    <p class="sub">Same camera, same time of day, same Medium preset. Drag across the picture to compare. Frame rates are from the owner's Intel Iris Xe laptop, headless GPU, 1536×864. Median over all views: ${med.before} FPS before, ${med.after} FPS after.</p></header>
  <nav class="picker" id="picker" aria-label="Viewpoint"></nav>
  <div class="main">
    <div class="stage" id="stage" tabindex="0" aria-label="Before and after comparison; arrow keys move the divider">
      <img id="ib" alt="Before"><img id="ia" class="after" alt="After"><div class="handle"></div><span class="tag l">Before · d982870</span><span class="tag r">After · G4</span></div>
    <aside class="side" id="side"></aside>
  </div>
  <section class="all"><table id="all"><thead><tr><th>View</th><th>FPS before</th><th>FPS after</th><th>Draws before</th><th>Draws after</th><th>Triangles before</th><th>Triangles after</th></tr></thead><tbody></tbody></table></section>
  <p class="note">Triangles fell because far-away street props were still being drawn at zero size, and because district meshes are now split into 80 m tiles that the camera, the shadow pass and the fog can skip. Draw calls rose for the same reason (more, smaller pieces).</p>
</div>
<script>
const V = ${JSON.stringify(views)}, B = ${JSON.stringify(B)}, A = ${JSON.stringify(A)};
const M = n => (n / 1e6).toFixed(2) + ' M', d = (x, y, up) => { const k = (y - x) / x * 100, good = up ? k >= 0 : k <= 0; return '<span class="' + (good ? 'up' : 'down') + '">' + (k >= 0 ? '+' : '') + k.toFixed(0) + '%</span>' };
const st = document.getElementById('stage'), pk = document.getElementById('picker'), side = document.getElementById('side');
function show(i) { const v = V[i]; document.getElementById('ib').src = B + '/cm_' + v.id + '.png'; document.getElementById('ia').src = A + '/cm_' + v.id + '.png';
  [...pk.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  side.innerHTML = '<h2>' + v.name + '</h2><div class="time">' + v.time + ' · Medium</div><table><tr><th></th><th>Before</th><th>After</th></tr>' +
    '<tr><td>FPS</td><td>' + v.b.fps + '</td><td>' + v.a.fps + ' ' + d(v.b.fps, v.a.fps, true) + '</td></tr>' +
    '<tr><td>Draw calls</td><td>' + v.b.calls + '</td><td>' + v.a.calls + '</td></tr>' +
    '<tr><td>Triangles</td><td>' + M(v.b.tris) + '</td><td>' + M(v.a.tris) + ' ' + d(v.b.tris, v.a.tris, false) + '</td></tr></table>';
  try { localStorage.setItem('g4view', String(i)) } catch (e) { } }
V.forEach((v, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = v.name; b.onclick = () => show(i); pk.appendChild(b) });
document.querySelector('#all tbody').innerHTML = V.map(v => '<tr><td>' + v.name + '</td><td>' + v.b.fps + '</td><td>' + v.a.fps + '</td><td>' + v.b.calls + '</td><td>' + v.a.calls + '</td><td>' + M(v.b.tris) + '</td><td>' + M(v.a.tris) + '</td></tr>').join('');
const cut = x => { const r = st.getBoundingClientRect(); st.style.setProperty('--cut', Math.max(0, Math.min(100, (x - r.left) / r.width * 100)) + '%') };
let drag = false; st.addEventListener('pointerdown', e => { drag = true; st.setPointerCapture(e.pointerId); cut(e.clientX) }); st.addEventListener('pointermove', e => { if (drag) cut(e.clientX) }); st.addEventListener('pointerup', () => drag = false);
st.addEventListener('keydown', e => { const c = parseFloat(getComputedStyle(st).getPropertyValue('--cut')) || 50; if (e.key === 'ArrowLeft') st.style.setProperty('--cut', Math.max(0, c - 5) + '%'); if (e.key === 'ArrowRight') st.style.setProperty('--cut', Math.min(100, c + 5) + '%') });
let s0 = 0; try { s0 = +localStorage.getItem('g4view') || 0 } catch (e) { } show(Math.min(s0, V.length - 1));
</script>
`;
fs.writeFileSync(path.join(D, 'compare.html'), html); console.log('wrote', path.join(D, 'compare.html'), views.length, 'views');
