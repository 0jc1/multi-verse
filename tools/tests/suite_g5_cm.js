/* APEVERSE 5.0 G5 - Chiang Mai + Vienna gameplay-view checks for the G5 milestone: the 7-ELEVAPE storefront, Pineapple Express,
   Nuni's bar (white walls), live traffic with the G5 fleet, Vienna's parked cars, FPS on Medium, JS errors. Works with --query g5=0 too.
     node tools/tests/bg_run.mjs --owner graphics5 -- --suite tools/tests/suite_g5_cm.js --gpu --w 1536 --h 864 --port 8125 --step-timeout 600 --out docs/shots_g5/cm_after */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const look = (x, z, tx, tz, p) => { const P = AV.P; P.x = x; P.z = z; P.y = (AV.W.surface && AV.W.surface(x, z)) || 0; P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = p || 0 };
  const fps = async n => { const f = []; for (let i = 0; i < n; i++) { await sleep(1000); f.push(Math.round(AV.fps || 0)) } f.sort((a, b) => a - b); return f[f.length >> 1] };
  const shut = () => { AV.closeChat && AV.closeChat(); for (let k = 0; k < 6 && AV.modals && AV.modals.length; k++) AV.closeTop(); AV.focus = null };
  const hold = async (t, x, z, tx, tz, p, ms) => { shut(); AV.S.time = t * 60; look(x, z, tx, tz, p); await sleep(ms || 2500); AV.S.time = t * 60; look(x, z, tx, tz, p); shut(); await sleep(600) };
  const KEY = 'apeverse_g5_cm_test', R = {};
  step('setup: Chiang Mai, Medium (' + (/g5=0/.test(location.search) ? 'G5 OFF' : 'G5 on') + ')', async c => { c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = KEY;
    const f = AV.fresh(); f.world = 'chiang_mai'; f.time = 12 * 60; f.set = Object.assign({}, f.set || {}, { gq: 'Medium' }); if ($('gq')) $('gq').value = 'Medium'; AV.boot.begin(f);
    c('in Chiang Mai', await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0', 240000)); AV.save = () => { };
    if (AV.mis) for (const id of Object.keys((AV.mis.st && AV.mis.st().a) || {})) try { AV.mis.abandon && AV.mis.abandon(id) } catch (e) { }
    if (AV.g4 && AV.g4.ready) await until(() => AV.g4.ready(), 120000); if (AV.wormhole && AV.wormhole.setMode) AV.wormhole.setMode('instant');
    const st = document.createElement('style'); st.textContent = 'body > *:not(canvas):not(#bcv):not(:has(canvas)) { visibility: hidden !important }'; document.head.appendChild(st);
    c('G5', true, JSON.stringify({ veh: AV.g5 && AV.g5.veh ? AV.g5.veh.on : false, signs: AV.g5 && AV.g5.sign ? AV.g5.sign.by : null, stores: AV.g5 && AV.g5.cm ? AV.g5.cm.stores : null, photo: AV.g5 && AV.g5.cm ? AV.g5.cm.photo : null })); await sleep(3000) });
  step('7-ELEVAPE storefront', async c => { const L = AV.LW && AV.LW.stores && AV.LW.stores.list || []; c('stores built', L.length > 0, L.length + ' stores'); let pick = null; for (const s of L) { const o = s.o, nx = Math.sin(o.ry), nz = Math.cos(o.ry), sx = Math.cos(o.ry), sz = -Math.sin(o.ry); for (const d of [7.5, 6.5, 8.5, 5.5, 9.5]) for (const sd of [2.5, 0, -2.5]) { const x = o.x + nx * ((o.d || 7) / 2 + d) + sx * sd, z = o.z + nz * ((o.d || 7) / 2 + d) + sz * sd; if (!pick && AV.W.surface(x, z) !== null && AV.isFree(AV.W, x, z, .6)) pick = [x, z, o.x, o.z] } if (pick) break }
    if (!pick) return c('free viewpoint', false); R.s711 = pick; await hold(12, ...R.s711, .08); c('view', true, JSON.stringify(R.s711.map(v => +v.toFixed(1)))) }, 'g5cm_711_day');
  step('7-ELEVAPE at night', async c => { if (!R.s711) return c('skipped', true); await hold(21, ...R.s711, .08, 3500); c('ok', true) }, 'g5cm_711_night');
  step('Pineapple Express entrance', async c => { const sg = AV.g5 && AV.g5.cm && AV.g5.cm.signs.pineapple_express; const p = sg || { x: 214.2, y: 4.15, z: -6.92, ry: 0 }; R.px = [p.x + 2.5, p.z + 9, p.x, p.z]; await hold(19, ...R.px, .14, 3000); c('view', true, JSON.stringify(p)) }, 'g5cm_pineapple');
  step("Nuni's bar inside (walls)", async c => { await hold(20.5, 46.5, 50.4, 46.5, 62, -.02, 3500); c('ok', true) }, 'g5cm_nuni_inside');
  step('traffic on Moon Muang Rd (G5 fleet)', async c => { if (AV.gta) AV.gta.cfg.traffic = true; await hold(12, 44, 30, 44, 60, .02, 6000); const cars = (AV.gta && AV.gta.cars || []).filter(q => q.lane).length; R.fps = await fps(5); c('cars driving', cars > 0, cars + ' cars · FPS ' + R.fps + ' (Iris Xe laptop, headless)') }, 'g5cm_traffic');
  step('hostel street FPS (Medium)', async c => { await hold(15.5, 44, 42, 4, 46, .03, 3000); const f = await fps(6), ri = AV.R.info.render; c('median FPS', f > 0, f + ' · calls ' + ri.calls + ' · tris ' + ri.triangles + ' · heap ' + (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : '?') + ' MB') }, 'g5cm_hostel_street');
  step('Vienna: parked cars', async c => { AV.S.time = 12 * 60; AV.enterWorld('vienna'); c('arrived', await until(() => AV.W && AV.W.id === 'vienna' && AV.running && $('fade').style.opacity === '0', 300000)); await sleep(4000);
    let im = null; AV.W.ctx.group.traverse(o => { if (!im && o.isInstancedMesh && /^parked_/.test(o.name) && o.count > 2) im = o }); let p = null;
    if (im) { const m = new THREE.Matrix4(); im.getMatrixAt(1, m); p = new THREE.Vector3().setFromMatrixPosition(m) } else { let best = null; AV.W.ctx.group.traverse(o => { if (o.isMesh && o.geometry && o.material && o.material.metalness === .5 && o.material.vertexColors) best = o }); if (best) { best.geometry.computeBoundingBox(); p = best.geometry.boundingBox.getCenter(new THREE.Vector3()) } }
    c('parked cars found', !!p, im ? 'G5 instanced ' + im.name + ' x' + im.count : 'old merged boxes'); if (!p) return; R.vie = [p.x + 5.5, p.z + 4.5, p.x, p.z]; await hold(12, ...R.vie, -.05, 3000) }, 'g5cm_vienna_parked');
  step('no JS errors', async c => { const e = errs(); c('no errors', e.length === 0, e.slice(0, 5).join(' | ')); try { localStorage.removeItem(KEY) } catch (x) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
