/* APEVERSE 4.0 - fixed-viewpoint LOOK suite for before/after graphics evidence (Milestone A baseline, Milestone B after).
   Ape Town at 15:30, Medium preset, Babylon on; the same 6 street-level viewpoints every run, median FPS + renderer stats per view.
   Baseline ('before'): prefix the suite with `window.__V4_BASE=1;` (4.0 props + surface detail off).
   Run the same suite before and after a graphics change with different --out folders and compare the PNGs side by side.
   node tools/tests/run_tests.mjs --suite tools/tests/suite_v4_look.js --gpu --headed --w 1536 --h 864 --port 8125 --step-timeout 400 --out <dir> */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const D2R = Math.PI / 180, pos = (th, r) => [Math.sin(th * D2R) * r, -Math.cos(th * D2R) * r];
  const look = (x, z, tx, tz, p) => { const P = AV.P; P.x = x; P.z = z; P.y = AV.W.surface(x, z) || 0; P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = p || 0 };
  const fps = async n => { const f = []; for (let i = 0; i < n; i++) { await sleep(1000); f.push(Math.round(AV.fps || 0)) } f.sort((a, b) => a - b); return f[f.length >> 1] };
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const R = { views: [] };
  /* [label, from, to, pitch] - street level, looking along a street */
  const VIEWS = [   /* the 4.0 showcase district (Canal Quarter) first; far districts after (a long run of 450 m+ teleports froze the laptop GPU, see report) */
    ['jungle_avenue', [128, 3], [170, -2], .02],
    ['canal_quay', [178, -20], [180, -60], .03],
    ['canal_square', [205, 6], [232, -4], .04],
    ['old_quarter_street', pos(4, 318), pos(0, 262), .03],
    ['music_district', pos(32, 318), pos(30, 255), .03],
    ['market_maze', pos(268, 318), pos(270, 262), .03]];
  step('setup: Ape Town, Medium, 15:30', async c => {
    c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = 'apeverse_v4_look_test';
    const f = AV.fresh(); f.world = 'ape_town'; f.time = 15 * 60 + 30; if (window.__V4_BASE) f.set = Object.assign({}, f.set || {}, { v4props: false, v4surf: false });   /* baseline: 4.0 props + surface detail off */ $('gq') && ($('gq').value = 'Medium'); try { AV.bab.gfx.set('medium') } catch (e) { } AV.boot.begin(f);
    c('in Ape Town', await until(() => AV.W && AV.W.id === 'ape_town' && AV.running && $('fade').style.opacity === '0', 240000));
    c('Babylon on', await until(() => AV.bab && AV.bab.on && AV.bab.gfx && AV.bab.gfx.ready, 90000));
    if (AV.mis) for (const id of Object.keys((AV.mis.st && AV.mis.st().a) || {})) try { AV.mis.abandon && AV.mis.abandon(id) } catch (e) { }
    await until(() => AV.bab.native && AV.bab.native.state === 'baked', 90000); if (AV.v4) await until(() => AV.v4.stats.done, 90000);
    c('4.0 dressing', true, AV.v4 ? JSON.stringify(AV.v4.stats) : 'not present (baseline)'); await sleep(3000) });
  VIEWS.forEach(([lab, a, b, p]) => step('view ' + lab, async c => {
    AV.S.time = 15 * 60 + 30; look(a[0], a[1], b[0], b[1], p); await sleep(4000); look(a[0], a[1], b[0], b[1], p); await sleep(800);
    const f = await fps(5), st = { view: lab, fps: f, ms: AV.bab && AV.bab.stats && AV.bab.stats.ms, calls: AV.bab && AV.bab.stats && (AV.bab.stats.draws || AV.bab.stats.calls), v4: AV.v4 ? AV.v4.near && AV.v4.near() : null, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, bab: AV.bab && AV.bab.stats && { meshes: AV.bab.stats.meshes, tex: AV.bab.stats.tex, geos: AV.bab.stats.geos, mats: AV.bab.stats.mats }, surf: AV.v4surf && AV.v4surf.stats.enabled };
    R.views.push(st); c('rendered', f > 0, JSON.stringify(st)) }, 'look_' + lab));
  step('summary', async c => { const a = R.views.map(v => v.fps).sort((x, y) => x - y); c('median FPS across views (laptop, Medium)', true, a[a.length >> 1] + ' ' + JSON.stringify(a));
    c('no JS errors', !errs().length, errs().slice(-3).join(' | ')); try { localStorage.removeItem('apeverse_v4_look_test'); localStorage.removeItem('apeverse_v4_look_test_bak') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
