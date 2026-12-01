/* APEVERSE master 4.0 - travel soak (short): 14 portal trips through the worlds, on the default renderer or ?engine=babylon.
   After every trip: forced GC (run_tests launches Chrome with --expose-gc), heap, FPS, renderer state (Babylon watchdog), and whether
   each DEPARTED world is really freed (WeakRefs to its W, W.ctx and scene group). For a world that stays alive, a breadth-first walk
   of the AV object graph names the property path that still holds it.
   node tools/tests/bg_run.mjs --owner master -- --suite tools/tests/suite_master_travel.js --gpu --w 1280 --h 720 --port 8126 --step-timeout 600 --out <dir> [--query engine=babylon] */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(200) } return false };
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const KEY = 'apeverse_master_travel', WANT = ['ape_town', 'chiang_mai', 'amsterdam', 'madrid', 'vienna', 'astro9', 'pai', 'koh_tao'], TRIPS = window.__TRIPS || 14;
  const R = { trips: [], gone: [] };
  const bab = () => !!(AV.bab && AV.bab.want);
  const gcNow = async () => { for (let i = 0; i < 3; i++) { if (window.gc) gc(); await sleep(300) } };
  async function walk(ms) { const P = AV.P, t0 = Date.now(); key('KeyW', true); key('ShiftLeft', true); while (Date.now() - t0 < ms) { await sleep(1200); P.yaw += (Math.random() - .5) * 1.6 } key('KeyW', false); key('ShiftLeft', false) }
  /* who still holds a departed world: BFS over plain JS objects reachable from AV (skips DOM, typed arrays, the live world) */
  function holders(targets, maxNodes) { const seen = new Set(), q = [[window.AV, 'AV']].concat(Object.keys(window).filter(k => k !== 'AV' && !/^on|^webkit/.test(k)).map(k => { let v; try { v = window[k] } catch (e) { } return [v, 'window.' + k] })), out = []; let n = 0; const live = AV.W;
    while (q.length && n < maxNodes && out.length < 6) { const [o, p] = q.shift(); if (!o || typeof o !== 'object' && typeof o !== 'function' || seen.has(o)) continue; seen.add(o); n++;
      for (const t of targets) if (o === t.obj) { out.push(t.label + ' <- ' + p); break }
      if (o === live || o === (live && live.ctx) || o instanceof Node || ArrayBuffer.isView(o) || o === window || o.isObject3D || o.isBufferGeometry || o.isMaterial || o.isTexture || o.isWebGLRenderTarget || o === AV.R) continue;
      try { if (o instanceof Map) { let i = 0; for (const [k, v] of o) { if (i++ > 2000) break; q.push([k, p + '.<key>']); q.push([v, p + '.get()']) } continue } if (o instanceof Set) { let i = 0; for (const v of o) { if (i++ > 2000) break; q.push([v, p + '.<item>']) } continue }
        const ks = Array.isArray(o) ? (o.length > 3000 ? [] : o.keys()) : Object.keys(o); for (const k of ks) { let v; try { v = o[k] } catch (e) { continue } if (v && (typeof v === 'object' || typeof v === 'function')) q.push([v, p + (Array.isArray(o) ? '[' + k + ']' : '.' + k)]) } } catch (e) { } }
    return { found: out, visited: n } }
  step('setup', async c => { c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = KEY; const f = AV.fresh(); f.world = 'ape_town'; f.time = 11 * 60; f.set = Object.assign({}, f.set || {}, { gq: 'Medium' }); AV.boot.begin(f);
    c('in Ape Town', await until(() => AV.W && AV.W.id === 'ape_town' && AV.running && $('fade').style.opacity === '0', 240000)); AV.save = () => { }; R.worlds = WANT.filter(w => AV.worldDefs[w]); c('worlds', R.worlds.length >= 6, R.worlds.join(','));
    if (bab()) c('Babylon on', await until(() => AV.bab.on, 60000)); c('gc exposed', !!window.gc); c('renderer', true, bab() ? 'Babylon' : 'Three r' + THREE.REVISION) });
  for (let k = 0; k < TRIPS; k++) step('trip ' + (k + 1), async c => {
    const id = R.worlds[(k + 1) % R.worlds.length], from = AV.W; R.gone.push({ id: from.id, trip: k + 1, W: new WeakRef(from), ctx: from.ctx && new WeakRef(from.ctx), g: from.ctx && from.ctx.group && new WeakRef(from.ctx.group) });
    const t0 = Date.now(); AV.S.time = 11 * 60 + k * 25; AV.enterWorld(id); const ok = await until(() => AV.W && AV.W.id === id && AV.running && $('fade').style.opacity === '0', 300000); const load = Math.round((Date.now() - t0) / 1000);
    c(id + ' arrived', ok, load + ' s'); if (!ok) return; await sleep(2500); await walk(6000); await sleep(4000);   /* the janitor runs 3 s after arrival, BB.sweep 5 s */
    const f = []; for (let i = 0; i < 3; i++) { await sleep(700); f.push(Math.round(AV.fps || 0)) } f.sort((a, b) => a - b); await gcNow();
    const alive = R.gone.filter(g => g.trip < k + 1).map(g => ({ id: g.id, trip: g.trip, W: !!g.W.deref(), ctx: !!(g.ctx && g.ctx.deref()), group: !!(g.g && g.g.deref()) })).filter(a => a.W || a.ctx || a.group);
    const rec = { trip: k + 1, id, load, fps: f[1], heapMB: Math.round(performance.memory.usedJSHeapSize / 1048576), aliveOld: alive.map(a => a.id + '#' + a.trip + (a.group ? '(scene)' : a.ctx ? '(ctx)' : '(W)')).join(' '),
      three: { geo: AV.R.info.memory.geometries, tex: AV.R.info.memory.textures }, bab: bab() ? { on: AV.bab.on, fell: AV.bab.fellBack || null, fps: AV.bab.stats.babFps, tex: AV.bab.scene ? AV.bab.scene.textures.length : null, stalls: AV.bab.stats.stalls || 0, longestStall: AV.bab.stats.longestStall || 0 } : null, errs: errs().length, frameFns: (AV.frameFns || []).length, scene: AV.scene.children.length };
    R.trips.push(rec); c('stats', true, JSON.stringify(rec));
    if (bab()) c('Babylon still rendering', AV.bab.on && !AV.bab.fellBack, JSON.stringify(rec.bab));
    c('older worlds freed (all but the last 2 trips)', !alive.some(a => a.trip < k), JSON.stringify(alive)) }, k === TRIPS - 1 ? 'travel_last' : null);
  step('who holds the departed worlds', async c => { await gcNow(); const alive = R.gone.filter(g => g.W.deref() || (g.ctx && g.ctx.deref()) || (g.g && g.g.deref())).slice(0, 4); const targets = [];
    for (const g of alive) { const W = g.W.deref(), x = g.ctx && g.ctx.deref(), gr = g.g && g.g.deref(); if (W) targets.push({ obj: W, label: g.id + '#' + g.trip + ' W' }); if (x) targets.push({ obj: x, label: g.id + '#' + g.trip + ' ctx' }); if (gr) targets.push({ obj: gr, label: g.id + '#' + g.trip + ' group' }) }
    const h = targets.length ? holders(targets, 400000) : { found: [], visited: 0 }; c('departed worlds still alive', true, alive.map(g => g.id + '#' + g.trip).join(' ') || 'none'); c('holder paths from AV', true, (h.found.join(' || ') || 'none found from AV (closure-held)') + ' · visited ' + h.visited) });
  step('summary', async c => { const t = R.trips, a = t.slice(0, 5), b = t.slice(-5), avg = (x, k) => Math.round(x.reduce((s, r) => s + (r[k] || 0), 0) / Math.max(1, x.length));
    c('all trips arrived', t.length === TRIPS, t.length); c('heap stays flat (last 5 <= first 5 x 1.3 + 60)', avg(b, 'heapMB') <= avg(a, 'heapMB') * 1.3 + 60, avg(a, 'heapMB') + ' MB -> ' + avg(b, 'heapMB') + ' MB · per trip ' + t.map(r => r.heapMB).join(','));
    c('FPS first 5 / last 5', true, avg(a, 'fps') + ' -> ' + avg(b, 'fps')); c('no JS errors', !errs().length, errs().slice(-4).join(' | ')); try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '_bak') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
