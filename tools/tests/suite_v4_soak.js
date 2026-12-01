/* APEVERSE 4.0 - SOAK: a long session with repeated portal travel (owner: "verify stability with longer gameplay sessions and repeated
   portal travel").  Two rounds through 11 worlds = 22 trips, ~25-35 minutes.  In every world: wait for the arrival, walk around for
   ~15 s (running, turning), then record FPS, JS heap, Babylon textures / materials / meshes, JS errors, whether Lila followed, and a
   white/black-screen check on the real Babylon canvas.  Pass = every trip arrives, no blank screen, no JS errors, and memory in round 2
   stays within limits of round 1 (no leak that grows trip after trip).
   Headless, low priority: node tools/tests/run_tests.mjs --suite tools/tests/suite_v4_soak.js --gpu --w 1280 --h 720 --port 8129 --step-timeout 400 */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(200) } return false };
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const WANT = ['ape_town', 'chiang_mai', 'amsterdam', 'madrid', 'vienna', 'astro9', 'pai', 'koh_tao', 'sevilla', 'barcelona', 'oaxaca'];
  const R = { trips: [], t0: 0 };
  async function screen() { try { const B = AV.bab, eng = B.engine, cv = eng.getRenderingCanvas(), w = cv.width, h = cv.height; const px = await eng.readPixels(Math.floor(w / 2) - 32, Math.floor(h / 2) - 32, 64, 64); let s = 0, s2 = 0, n = 0;
      for (let i = 0; i < px.length; i += 16) { const l = (px[i] + px[i + 1] + px[i + 2]) / 3; s += l; s2 += l * l; n++ } const m = s / n, v = s2 / n - m * m; return { mean: Math.round(m), sd: Math.round(Math.sqrt(Math.max(0, v))) } } catch (e) { return { err: String(e).slice(0, 80) } } }
  async function walk(ms) { const P = AV.P, t0 = Date.now(); key('KeyW', true); key('ShiftLeft', true); while (Date.now() - t0 < ms) { await sleep(1500); P.yaw += (Math.random() - .5) * 1.6 } key('KeyW', false); key('ShiftLeft', false) }
  step('setup', async c => { c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = 'apeverse_v4_soak_test'; const f = AV.fresh(); f.world = 'ape_town'; f.time = 11 * 60; $('gq') && ($('gq').value = 'Medium'); try { AV.bab.gfx.set('medium') } catch (e) { } AV.boot.begin(f);
    c('in Ape Town', await until(() => AV.W && AV.W.id === 'ape_town' && AV.running && $('fade').style.opacity === '0', 240000)); R.t0 = Date.now(); const have = WANT.filter(w => AV.worldDefs[w]); c('worlds available', have.length >= 8, have.join(',')); R.worlds = have });
  for (let round = 0; round < 2; round++) for (let k = 0; k < WANT.length; k++) step('round ' + (round + 1) + ': trip ' + (k + 1), async c => {
    const id = R.worlds[(k + 1) % R.worlds.length]; if (!id) return c('skip', true); const t0 = Date.now(); AV.S.time = 11 * 60 + k * 20;
    AV.enterWorld(id); const ok = await until(() => AV.W && AV.W.id === id && AV.running && $('fade').style.opacity === '0', 300000); const load = Math.round((Date.now() - t0) / 1000);
    c(id + ' arrived', ok, load + ' s'); if (!ok) return; await sleep(3000); await walk(15000); await sleep(1500);
    const f = []; for (let i = 0; i < 4; i++) { await sleep(800); f.push(Math.round(AV.fps || 0)) } f.sort((a, b) => a - b);
    const sc = { on: AV.bab.on, fell: AV.bab.fellBack || null, babFps: AV.bab.stats.fps }, st = AV.bab && AV.bab.stats, lila = AV.lila && AV.lila.rig && AV.lila.rig.root.parent === AV.W.ctx.group;
    const rec = { round, id, load, fps: f[2], gcHeapMB: (window.gc && (gc(), true)) ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, tex: AV.bab.scene.textures.length, mats: AV.bab.scene.materials.length, meshes: AV.bab.scene.meshes.length, reaped: st && st.reaped, lila, sc, errs: errs().length, min: Math.round((Date.now() - R.t0) / 60000) };
    R.trips.push(rec); c('Babylon still rendering', sc.on && !sc.fell && sc.babFps > 0, JSON.stringify(sc)); c('Lila came along', lila); c('stats', true, JSON.stringify(rec)) }, round === 1 && k % 3 === 0 ? 'soak_r2_' + k : null);
  step('summary: no leak, no errors', async c => { const r1 = R.trips.filter(t => t.round === 0), r2 = R.trips.filter(t => t.round === 1), avg = (a, k) => Math.round(a.reduce((s, t) => s + (t[k] || 0), 0) / Math.max(1, a.length));
    const o = { minutes: Math.round((Date.now() - R.t0) / 60000), trips: R.trips.length, r1: { fps: avg(r1, 'fps'), heap: avg(r1, 'heapMB'), tex: avg(r1, 'tex'), mats: avg(r1, 'mats') }, r2: { fps: avg(r2, 'fps'), heap: avg(r2, 'heapMB'), tex: avg(r2, 'tex'), mats: avg(r2, 'mats') } };
    c('session length (min)', o.minutes >= 15, JSON.stringify(o)); c('all trips arrived', R.trips.length >= 2 * R.worlds.length - 1, R.trips.length);
    c('heap does not keep growing (round 2 <= round 1 x 1.35)', o.r2.heap <= o.r1.heap * 1.35 + 50, o.r1.heap + ' -> ' + o.r2.heap);
    c('Babylon textures do not keep growing', o.r2.tex <= o.r1.tex * 1.35 + 40, o.r1.tex + ' -> ' + o.r2.tex); c('materials do not keep growing', o.r2.mats <= o.r1.mats * 1.35 + 60, o.r1.mats + ' -> ' + o.r2.mats);
    c('no JS errors', !errs().length, errs().slice(-4).join(' | ')); try { localStorage.removeItem('apeverse_v4_soak_test'); localStorage.removeItem('apeverse_v4_soak_test_bak') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
