/* APEVERSE 5.0 G5 - vehicle SHOWROOM: every fleet builder (CY.VB) lined up on Ratchadamnoen Rd (Chiang Mai), same cameras every run.
   Before / after from ONE build: run once with --query g5=0 (old fleet) and once without (G5 fleet).
     node tools/tests/bg_run.mjs --owner graphics5 -- --suite tools/tests/suite_g5_showroom.js --gpu --w 1536 --h 864 --port 8121 --step-timeout 400 --out docs/shots_g5/showroom_after */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const cam = (x, y, z, tx, ty, tz) => { const P = AV.P; P.x = x; P.z = z; P.y = y - 1.6; P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z)) };
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const KEY = 'apeverse_g5_showroom_test', G = [['cars', ['car', 'hatch', 'taxi', 'suv'], 48], ['utility', ['sport', 'van', 'pickup', 'songthaew'], 62], ['two_wheel', ['scooter', 'bicycle', 'tuktuk', 'scooter'], 40], ['big', ['bus'], 100]];
  const COLS = { car: 0xd8d8dc, hatch: 0xc83a2a, taxi: 0xff6ad0, suv: 0x2a2a2e, sport: 0xf0c030, van: 0xffffff, pickup: 0x2a4a8a, songthaew: 0xb81a1a, scooter: 0x2a6ad8, bicycle: 0x1a1a1a, tuktuk: 0x2a8a5a, bus: 0x2a8a4a };
  let shown = [];
  step('setup: Chiang Mai showroom (' + (/g5=0/.test(location.search) ? 'OLD fleet' : 'G5 fleet') + ')', async c => {
    c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = KEY;
    const f = AV.fresh(); f.world = 'chiang_mai'; f.time = 11 * 60; f.set = Object.assign({}, f.set || {}, { gq: 'Medium' }); if ($('gq')) $('gq').value = 'Medium'; AV.boot.begin(f);
    c('in Chiang Mai', await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0', 240000));
    if (AV.g4 && AV.g4.ready) await until(() => AV.g4.ready(), 120000);
    if (AV.gta) AV.gta.cfg.traffic = false;
    const st = document.createElement('style'); st.textContent = 'body > *:not(canvas):not(#bcv):not(:has(canvas)) { visibility: hidden !important }'; document.head.appendChild(st);
    const CY = AV.city, mat = CY.vehMat(AV.W.ctx); let n = 0;
    for (const [lab, kinds, gx] of G) kinds.forEach((k, i) => { if (!CY.VB[k]) return; const g = CY.VB[k](COLS[k], { rider: false }), m = new THREE.Mesh(g, mat), x = gx + (i - (kinds.length - 1) / 2) * (k === 'bus' ? 0 : 3.2), z = 1.5;
      m.position.set(x, (AV.W.surface(x, z) || 0), lab === 'two_wheel' ? -2.5 : z); m.rotation.y = k === 'bus' ? Math.PI / 2 + .35 : .55; m.castShadow = m.receiveShadow = true; AV.W.ctx.group.add(m); shown.push(m); n++ });
    c('vehicles placed', n > 10, n + ' meshes · g5 ' + JSON.stringify(AV.g5 && AV.g5.veh ? { on: AV.g5.veh.on, tris: AV.g5.veh.tris } : null));
    for (const k of AV.W.T || []) { } AV.S.time = 11 * 60; await sleep(3000) });
  G.forEach(([lab, kinds, gx]) => step('group ' + lab, async c => { AV.S.time = 11 * 60; const V = lab === 'big' ? [gx + 11, 2.6, -3, gx, 1.4, 1.5] : lab === 'two_wheel' ? [gx + 2.6, 1.7, 1.6, gx, .6, -2.5] : [gx + 4.5, 2.3, 9, gx, .8, 1.5]; cam(...V); await sleep(2500); AV.S.time = 11 * 60; cam(...V); await sleep(600);
    c('drawn', AV.R.info.render.calls > 0, 'calls ' + AV.R.info.render.calls + ' tris ' + AV.R.info.render.triangles) }, 'g5show_' + lab));
  step('close-up sedan front three-quarter', async c => { cam(48 - 4.8 + 2.6, 1.5, 5.2, 48 - 4.8, .7, 1.5); await sleep(1500); c('ok', true) }, 'g5show_closeup');
  step('night: lights', async c => { AV.S.time = 21.5 * 60; cam(52.5, 2.3, 9, 48, .8, 1.5); await sleep(3500); c('ok', true) }, 'g5show_night');
  step('no JS errors', async c => { const e = errs(); c('no errors', e.length === 0, e.slice(0, 5).join(' | ')); try { localStorage.removeItem(KEY) } catch (x) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
