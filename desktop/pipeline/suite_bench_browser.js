/* APEVERSE DESKTOP - browser side of the desktop-vs-browser comparison (same viewpoints, resolution and metrics as Godot --bench).
   Runs the browser build headless on the real GPU (through the shared GPU lock), own save key:
     boot -> New game (graphics = window.__DESK_GQ, default Medium) -> optional travel -> for each renderer (Three.js stable path,
     Babylon 3.0 path): 4 viewpoints x 5 s -> FPS (mean of frame deltas), p95 frame time, 1% low, draw calls, triangles, JS heap.
   Viewpoints: Ape Town = suite_bab1 VIEWS; other worlds = the first 4 public places, each looking at the next (desktop bench.gd does the same).
   Results go to the check details and to the receiver (desktop/exports/bench_browser_<world>_<gq>.json). */
window.APE_T = (() => {
  const steps = [], step = (name, fn, o) => steps.push(Object.assign({ name, fn }, o || {}));
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(100) } return false };
  const WORLD = window.__DESK_WORLD || 'ape_town', GQ = window.__DESK_GQ || 'Medium', HOLD = (window.__DESK_SECS || 5) * 1000;
  const RX = 'http://localhost:' + (window.__DESK_RX || 8198) + '/save?name=';
  const look = (x, z, tx, tz) => { const P = AV.P; P.x = x; P.z = z; P.y = AV.W.surface(x, z) || 0; P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = -0.05 };
  const views = () => { if (WORLD === 'ape_town') return [[0, 95, 0, 60], [0, 30, 0, 0], [-20, -40, -30, -70], [60, 0, 74, -10]];
    const P = (AV.W.places || []).filter(p => !/^(lw_in_|home_)/.test(p.id)); const out = []; for (let i = 0; i < 4 && i + 1 < P.length; i++) out.push([P[i].x, P[i].z, P[i + 1].x, P[i + 1].z]); return out };
  const R = { world: WORLD, gq: GQ, ua: navigator.userAgent, size: [innerWidth, innerHeight], dpr: devicePixelRatio, renderers: {} };
  const measure = async () => { const fr = []; let last = performance.now(); const t0 = last; let calls = 0, tris = 0, n = 0;
    while (performance.now() - t0 < HOLD) { await new Promise(r => requestAnimationFrame(r)); const now = performance.now(); fr.push(now - last); last = now;
      const info = AV.R && AV.R.info && AV.R.info.render; if (info) { calls += info.calls; tris += info.triangles } n++ }
    fr.sort((a, b) => a - b); const tot = fr.reduce((a, b) => a + b, 0);
    return { fps: +(1000 * fr.length / tot).toFixed(1), p95_ms: +fr[Math.floor(fr.length * 0.95)].toFixed(2), low1_fps: +(1000 / fr[Math.floor(fr.length * 0.99)]).toFixed(1), draw_calls: Math.round(calls / n), triangles: Math.round(tris / n) } };

  step('boot + new game (' + GQ + ')', async c => {
    c('page scripts loaded', await until(() => window.AV && AV.boot && $('bNew') && $('bNew').onclick, 180000)); R.t_boot_ms = Math.round(performance.now());
    AV.saveKey = 'apeverse_desktop_bench'; try { localStorage.removeItem('apeverse_desktop_bench') } catch (e) { } window.__BAB_API = 'webgl'; $('gq').value = GQ;
    const t0 = performance.now(); $('bNew').click(); c('game starts', await until(() => AV.W && AV.running, 120000));
    R.t_new_to_running_ms = Math.round(performance.now() - t0);
    if (WORLD !== AV.W.id) { const t1 = performance.now(); AV.travel(WORLD); c('travel', await until(() => AV.W.id === WORLD && AV.running, 120000)); R.t_travel_ms = Math.round(performance.now() - t1) }
    const N = AV.bab && AV.bab.native; const t2 = performance.now(); if (N && WORLD === 'ape_town') await until(() => N.state === 'baked', 90000); R.t_bake_ms = Math.round(performance.now() - t2);
    R.time_to_playable_ms = R.t_boot_ms + R.t_new_to_running_ms + (R.t_travel_ms || 0);
    R.js_heap_mb = performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null;
    c('load', true, JSON.stringify({ boot: R.t_boot_ms, newToRunning: R.t_new_to_running_ms, travel: R.t_travel_ms, bake: R.t_bake_ms, heapMB: R.js_heap_mb }));
    if (AV.S) AV.S.time = 15 * 60;   /* same light as the desktop run where the clock allows */ await sleep(4000) });
  for (const rend of ['three', 'babylon']) step('renderer ' + rend + ': 4 viewpoints', async c => {
    if (AV.bab && AV.bab.setOn) AV.bab.setOn(rend === 'babylon'); else if (rend === 'babylon') { c('babylon path not in this build', true); return }
    await sleep(3000); const out = [];
    for (const [i, v] of views().entries()) { look(...v); await sleep(1500); const m = await measure(); m.view = i + 1; out.push(m) }
    const avg = +(out.reduce((a, m) => a + m.fps, 0) / out.length).toFixed(1);
    R.renderers[rend] = { avg_fps: avg, views: out, js_heap_mb: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null };
    c('measured', true, JSON.stringify(R.renderers[rend])) }, { shot: 'browser_' + WORLD + '_' + GQ.toLowerCase() });
  step('save results', async c => { let ok = ''; try { const r = await fetch(RX + 'bench_browser_' + WORLD + '_' + GQ.toLowerCase() + (window.__DESK_TAG || '') + '.json', { method: 'POST', body: JSON.stringify(R, null, 1) }); ok = await r.text() } catch (e) { ok = String(e) }
    c('saved', /^ok/.test(ok), ok); try { localStorage.removeItem('apeverse_desktop_bench'); localStorage.removeItem('apeverse_desktop_bench_bak') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
