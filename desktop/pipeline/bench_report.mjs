#!/usr/bin/env node
/* APEVERSE DESKTOP - merge interleaved benchmark rounds into desktop/docs/BENCHMARK.md (+ exports/bench_summary.json).
   Medians across rounds; every round's value is listed so variance is visible. */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const exp = path.join(root, 'exports'), docs = path.join(root, 'docs'); fs.mkdirSync(docs, { recursive: true });
const J = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch (e) { return null } };
const med = a => { const s = a.filter(x => x != null && isFinite(x)).sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null };
const r1 = x => x == null ? '–' : Math.round(x * 10) / 10;
const files = fs.existsSync(exp) ? fs.readdirSync(exp) : [];
const groups = {};      // key -> {world, edition, gfx, runs: []}
const add = (world, edition, gfx, run) => { const k = [world, edition, gfx].join('|'); (groups[k] = groups[k] || { world, edition, gfx, runs: [] }).runs.push(run) };
for (const f of files) {
  let m = f.match(/^bench_browser_(.+)_(medium|high|low)(?:_r(\d+))?\.json$/);
  if (m) { const x = J(path.join(exp, f)); if (!x) continue;
    for (const [rend, r] of Object.entries(x.renderers || {})) add(m[1], rend === 'three' ? 'Browser · Three.js (stable renderer)' : 'Browser · Babylon 3.0 (experimental)', m[2], {
      round: m[3] || '1', fps: r.avg_fps, low1: Math.min(...r.views.map(v => v.low1_fps)), p95: Math.max(...r.views.map(v => v.p95_ms)), draws: r.views.reduce((a, v) => a + v.draw_calls, 0) / r.views.length,
      tris: r.views.reduce((a, v) => a + v.triangles, 0) / r.views.length, ttp: x.time_to_playable_ms / 1000, mem: r.js_heap_mb || x.js_heap_mb, memNote: 'JS heap' }) }
  m = f.match(/^bench_godot_(.+?)(?:_r(\d+))?$/);
  if (m && fs.statSync(path.join(exp, f)).isDirectory()) { const g = J(path.join(exp, f, 'bench.json')); if (!g) continue;
    for (const [p, r] of Object.entries(g.presets || {})) add(m[1], 'Desktop · Godot 4.7 (Vulkan Forward+)', p, {
      round: m[2] || '1', fps: r.avg_fps, low1: Math.min(...r.views.map(v => v.low1_fps)), p95: Math.max(...r.views.map(v => v.p95_ms)), draws: r.views.reduce((a, v) => a + v.draw_calls, 0) / r.views.length,
      tris: r.views.reduce((a, v) => a + v.primitives, 0) / r.views.length, ttp: g.time_to_playable_ms / 1000, mem: g.process_rss_mb, vram: r.video_mem_mb, gpu: med(r.views.map(v => v.gpu_ms)), sim: med(r.views.map(v => v.sim_ms)), memNote: 'process working set' }) }
}
const order = { low: 0, medium: 1, high: 2, ultra: 3 };
const rows = Object.values(groups).sort((a, b) => a.world.localeCompare(b.world) || order[a.gfx] - order[b.gfx] || a.edition.localeCompare(b.edition));
let md = `# Apeverse Desktop vs browser: benchmark\n\nGenerated ${new Date().toISOString()} by \`desktop/pipeline/bench_report.mjs\` from \`desktop/exports\`.\n\n`;
md += `Method: same laptop (i7-12700H, Intel Iris Xe, 16 GB), same window size, same viewpoints (Ape Town: the 3.0 suite's 4 views; other worlds: the first 4 public places), same light (15:00). Browser and desktop runs are **interleaved** over rounds and each run holds the shared GPU lock. Values are **medians across rounds**; every round is listed in brackets. Browser runs are headless Chrome on the GPU (the existing test infrastructure); desktop runs are a normal window kept on top.\n\n`;
md += '| World | Edition / renderer | Graphics | Avg FPS (rounds) | Worst 1% low | Worst p95 frame | Draw calls | Primitives | Time to playable | Memory |\n|---|---|---|---|---|---|---|---|---|---|\n';
for (const g of rows) { const R = g.runs.sort((a, b) => a.round - b.round);
  md += `| ${g.world} | ${g.edition} | ${g.gfx} | **${r1(med(R.map(x => x.fps)))}** (${R.map(x => r1(x.fps)).join(', ')}) | ${r1(med(R.map(x => x.low1)))} | ${r1(med(R.map(x => x.p95)))} ms | ${Math.round(med(R.map(x => x.draws)))} | ${Math.round(med(R.map(x => x.tris)) / 1000)}k | ${r1(med(R.map(x => x.ttp)))} s | ${r1(med(R.map(x => x.mem)))} MB ${R[0].memNote}${R[0].vram != null ? `, ${r1(med(R.map(x => x.vram)))} MB VRAM, GPU ${r1(med(R.map(x => x.gpu)))} ms, sim ${r1(med(R.map(x => x.sim)))} ms` : ''} |\n` }
fs.writeFileSync(path.join(docs, 'BENCHMARK.md'), md);
fs.writeFileSync(path.join(exp, 'bench_summary.json'), JSON.stringify(rows, null, 1));
console.log(md);
