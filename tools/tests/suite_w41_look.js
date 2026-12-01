/* APEVERSE 4.1 (world-building agent) - fixed-viewpoint LOOK suite for Milestone 1 (Chiang Mai venues).
   The same street-level viewpoints before and after, by day and by night, plus the city map (T).  Run it on the frozen "before" copy
   and on the branch with different --out folders and compare the PNGs side by side.  It only places the camera: no gameplay checks.
   node tools/tests/run_tests.mjs --suite tools/tests/suite_w41_look.js --query engine=three --w 1280 --h 720 --port 8132 --step-timeout 900 --out <dir> */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const look = (x, z, tx, tz, p) => { const P = AV.P; P.x = x; P.z = z; P.y = AV.W.surface(x, z) || 0; P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = p || 0 };
  const frames = async n => { const f0 = AV.R && AV.R.info && AV.R.info.render ? AV.R.info.render.frame : 0; await until(() => (AV.R.info.render.frame - f0) >= n, 120000) };
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  /* [label, hour, from, to, pitch] */
  const VIEWS = [
    ['pine_street_day', 16.5, [214.2, 2.5], [214.2, -24], .02], ['pine_passage_night', 21.5, [214.2, -5], [214.2, -26], .02], ['pine_garden_night', 21.5, [217.5, -21], [226, -44], .05],
    ['pine_old_plot_day', 16.5, [204, -2.5], [204, 16], .02], ['nuni_front_night', 21.5, [46.5, 39.5], [46.5, 56], .03], ['nuni_inside_night', 21.5, [46.5, 52], [46.5, 61], .1],
    ['reggae_alley_night', 21.5, [2.6, -31.4], [24, -31.4], .02], ['reggae_garden_night', 21.5, [21, -23], [38, -39], .06], ['basement_lane_night', 21.5, [172, -9], [167, -38], .02],
    ['moonbeam_path_night', 21.5, [289, -43], [302, -82], .03]];
  step('setup: Chiang Mai, Medium', async c => {
    c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = 'apeverse_w41_look_test';
    const f = AV.fresh(); f.world = 'chiang_mai'; f.time = 16 * 60 + 30; $('gq') && ($('gq').value = 'Medium'); f.set = Object.assign({}, f.set || {}, { gq: 'Medium' }); AV.boot.begin(f);
    c('in Chiang Mai', await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0', 300000));
    if (AV.life) AV.life.off = true; await sleep(4000); c('w41 present', true, AV.w41 ? JSON.stringify(AV.w41.stats || {}) : 'not present (before)') });
  for (const [lab, hour, from, to, pitch] of VIEWS) step('view ' + lab, async c => { AV.S.time = Math.round(hour * 60); look(from[0], from[1], to[0], to[1], pitch); await frames(6); await sleep(1500); look(from[0], from[1], to[0], to[1], pitch); await frames(3); const fl = []; for (let i = 0; i < 4; i++) { await sleep(1000); fl.push(Math.round(AV.fps || 0)) } fl.sort((a, b) => a - b); const ri = AV.R && AV.R.info && AV.R.info.render; c('rendered', true, JSON.stringify({ x: from[0], z: from[1], hour, fps: fl[2], calls: ri && ri.calls, tris: ri && ri.triangles })) }, 'w41_' + lab);
  step('city map (T)', async c => { AV.S.time = 16 * 60 + 30; look(46.5, 42, 46.5, 60, 0); await frames(2); const k = (d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: 'KeyT', key: 't', bubbles: true })); k(1); await sleep(80); k(0); await sleep(2500); c('map open', true) }, 'w41_city_map');
  step('done', async c => { const k = (d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: 'KeyT', key: 't', bubbles: true })); k(1); await sleep(80); k(0); c('no JS errors', !errs().length, errs().slice(-4).join(' | ')); try { localStorage.removeItem('apeverse_w41_look_test') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, p, d) => checks.push({ n: s.name + ': ' + n, pass: !!p, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e) }) } return { checks, shot: s.shot } } };
})();
