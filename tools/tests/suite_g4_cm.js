/* APEVERSE G4 (graphics branch) - Chiang Mai fixed-viewpoint LOOK suite: before/after evidence + FPS + broken-screen checks.
   The same 9 viewpoints and times every run. Per view: median FPS, draw calls, triangles, heap, and an image check of the canvas
   (white screen / black screen / flat colour), plus the screenshot. Works on any build (old or new), any engine:
     node tools/tests/bg_run.mjs --owner graphics -- --suite tools/tests/suite_g4_cm.js --gpu --w 1536 --h 864 --port 8121 --step-timeout 400 --out docs/shots_g4/<run> [--query engine=three]
   Preset: window.__G4_Q = 'Low' | 'Medium' | 'High' | 'Ultra' (default Medium; builds without Ultra fall back to High).
   FPS from a --gpu run on the owner's laptop = "Iris Xe laptop (headless)"; without --gpu = SwiftShader, NOT a performance number. */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const look = (x, z, tx, tz, p) => { const P = AV.P; P.x = x; P.z = z; P.y = (AV.W.surface && AV.W.surface(x, z)) || 0; P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = p || 0 };
  const fps = async n => { const f = []; for (let i = 0; i < n; i++) { await sleep(1000); f.push(Math.round(AV.fps || 0)) } f.sort((a, b) => a - b); return f[f.length >> 1] };
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const Q = window.__G4_Q || 'Medium', KEY = 'apeverse_g4_look_test';
  /* image statistics of what is on screen (Babylon canvas if it draws, else the Three canvas, read inside the frame) */
  /* image statistics of what is on screen, read right AFTER the game's own frame is drawn (inside the same task, before the WebGL
     buffer is presented and cleared); a plain rAF can run before the game's render and read an empty buffer */
  const stats = src => { const w = 96, h = 54, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.drawImage(src, 0, 0, w, h);
    const d = c.getImageData(0, 0, w, h).data; let s = 0, s2 = 0, n = w * h, sat = 0; for (let i = 0; i < d.length; i += 4) { const l = .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; s += l; s2 += l * l; sat += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) }
    const m = s / n; return { mean: Math.round(m), std: Math.round(Math.sqrt(Math.max(0, s2 / n - m * m))), sat: Math.round(sat / n) } };
  const pix = () => new Promise(ok => { const bab = window.AV && AV.bab && AV.bab.on; if (bab) return requestAnimationFrame(() => { try { ok(stats(document.getElementById('bcv'))) } catch (e) { ok({ err: String(e) }) } });
    const X = AV.gfx, R0 = AV.R.render, G0 = X && X.render; let done = false; const fin = () => { if (done) return; done = true; AV.R.render = R0; if (X) X.render = G0; try { ok(stats(AV.R.domElement)) } catch (e) { ok({ err: String(e) }) } };
    if (X && G0) X.render = function () { const r = G0.apply(this, arguments); if (r) fin(); return r };
    AV.R.render = function (sc, cm) { const r = R0.apply(this, arguments); if (sc === AV.scene && cm === AV.cam && !AV.R.getRenderTarget() && !(X && X.active)) fin(); return r };
    setTimeout(() => { if (!done) { done = true; AV.R.render = R0; if (X) X.render = G0; ok({ err: 'no frame drawn in 3 s' }) } }, 3000) });
  const R = { views: [] };
  /* [label, hour, from[x,z], to[x,z], pitch]  (north = -z; Giant Hostel x 8..32 z 52..88 faces Moon Muang Rd z 44; Tha Phae Gate x ~132 z 0) */
  const VIEWS = [
    ['hostel_street', 15.5, [44, 42], [4, 46], .03],
    ['big_blues_front', 15.5, [17, 49], [17, 30], .02],
    ['ratchadamnoen', 15.5, [88, 2], [30, 0], .03],
    ['tha_phae_gate', 17.6, [172, 2], [128, 0], .04],
    ['wat_chedi_luang', 10.5, [-12, -3], [-28, 22], .1],
    ['old_city_lane', 10.5, [-30, -60], [-90, -60], .03],
    ['night_bazaar', 15.5, [175, 4], [198, 42], .03],
    ['ping_river', 17.8, [250, -70], [254, 20], .04],
    ['hostel_street_night', 21.5, [44, 42], [4, 46], .03]];
  step('setup: Chiang Mai, ' + Q + ', engine ' + (/engine=three/.test(location.search) ? 'three' : 'default'), async c => {
    c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = KEY;
    const f = AV.fresh(); f.world = 'chiang_mai'; f.time = 15 * 60 + 30; f.set = Object.assign({}, f.set || {}, { gq: Q }); if ($('gq')) { $('gq').value = Q; if ($('gq').value !== Q) { f.set.gq = 'High'; $('gq').value = 'High' } }
    try { AV.bab && AV.bab.gfx && AV.bab.gfx.set(Q.toLowerCase()) } catch (e) { } AV.boot.begin(f);
    c('in Chiang Mai', await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0', 240000));
    if (AV.bab && AV.bab.want) await until(() => AV.bab.on, 60000);
    if (AV.mis) for (const id of Object.keys((AV.mis.st && AV.mis.st().a) || {})) try { AV.mis.abandon && AV.mis.abandon(id) } catch (e) { }
    if (AV.g4 && AV.g4.ready) await until(() => AV.g4.ready(), 120000); if (AV.v4) await until(() => AV.v4.stats.done, 60000);
    c('renderer', true, (AV.bab && AV.bab.on ? 'Babylon ' + (AV.bab.stats.api || '') : 'Three.js r' + THREE.REVISION) + ' · preset ' + (AV.S.set.gq) + (AV.g4 ? ' · G4 ' + JSON.stringify(AV.g4.status()) : ' · no G4'));
    /* clean frames: hide the HUD / dialogs (everything that is not the game canvas); __G4_UI=1 keeps them */ if (!window.__G4_UI) { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas):not(#bcv):not(:has(canvas)) { visibility: hidden !important }'; document.head.appendChild(st) } await sleep(4000) });
  VIEWS.forEach(([lab, hr, a, b, p]) => step('view ' + lab, async c => {
    const shut = () => { AV.closeChat && AV.closeChat(); for (let k = 0; k < 6 && AV.modals && AV.modals.length; k++) AV.closeTop(); AV.focus = null }; shut(); AV.S.time = hr * 60; look(a[0], a[1], b[0], b[1], p); await sleep(4500); AV.S.time = hr * 60; look(a[0], a[1], b[0], b[1], p); await sleep(900); shut();
    const f = await fps(5); AV.S.time = hr * 60; look(a[0], a[1], b[0], b[1], p); shut(); await sleep(300); const im = await pix(), ri = AV.R.info.render;
    const st = { view: lab, fps: f, calls: AV.bab && AV.bab.on ? AV.bab.stats.draws : ri.calls, tris: AV.bab && AV.bab.on ? null : ri.triangles, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, img: im, g4: AV.g4 ? AV.g4.status() : null };
    R.views.push(st); c('rendered', f > 0, JSON.stringify(st));
    c('not a white / black / flat screen', !im.err && im.mean > 8 && im.mean < 245 && im.std > 6, JSON.stringify(im)) }, 'cm_' + lab));
  step('view cinematic third person (G4 camera)', async c => { if (!AV.LW || !AV.LW.toggleTP) return c('third person available', true, 'no avatar camera in this build');
    AV.S.time = 17.2 * 60; look(30, 43, -10, 45, .02); const t0 = AV.toast; AV.toast = () => { }; AV.LW.toggleTP(true); AV.toast = t0; await sleep(3500); AV.S.time = 17.2 * 60; look(30, 43, -10, 45, .02); await sleep(1200);
    const on = !!(AV.g4cam && AV.g4cam.on && AV.g4cam.on()), im = await pix(); c('third person camera on', AV.LW.avatar.tp, 'g4 cinematic ' + on + ' · fov ' + AV.cam.fov.toFixed(1) + ' · img ' + JSON.stringify(im));
    c('not a white / black / flat screen', !im.err && im.mean > 8 && im.mean < 245 && im.std > 6, JSON.stringify(im)) }, 'cm_cinematic_third_person');
  step('third person off again', async c => { if (AV.LW && AV.LW.avatar && AV.LW.avatar.tp) { const t0 = AV.toast; AV.toast = () => { }; AV.LW.toggleTP(false); AV.toast = t0 } c('first person restored', !(AV.LW && AV.LW.avatar && AV.LW.avatar.tp)) });
  step('probe: biggest triangle sources (hostel street)', async c => { look(44, 42, 4, 46, .03); await sleep(2500); const rows = []; AV.scene.traverseVisible(o => { if (!o.isMesh || !o.geometry) return; const g = o.geometry, n = (g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0)) / 3 * (o.isInstancedMesh ? o.count : 1); if (n > 20000) rows.push([Math.round(n), o.name || (o.parent && o.parent.name) || o.type, o.isInstancedMesh ? 'inst x' + o.count : '', o.castShadow ? 'shadow' : '']) });
    rows.sort((a, b) => b[0] - a[0]); const tot = rows.reduce((a, r) => a + r[0], 0); c('top triangle sources', true, 'sum ' + tot + ' :: ' + rows.slice(0, 14).map(r => r.join(' ')).join(' | ')) });
  step('probe: cost of each G4 feature (hostel street)', async c => { if (!AV.g4 || !AV.g4surf || !AV.g4surf.U) return c('G4 present', true, 'no G4 in this build');
    const out = {}, U = AV.g4surf.U, flo = [], aom = []; AV.W.ctx.group.traverse(o => { if (o.userData.g4flora) flo.push(o); if (o.userData.g4ao) aom.push(o) });
    const recompile = () => AV.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(x => x.needsUpdate = true) });
    const m = async k => { look(44, 42, 4, 46, .03); await sleep(1500); out[k] = await fps(4) };
    await m('all'); U.g4On.value = 0; await m('no_surface'); U.g4On.value = 1;
    AV.R.shadowMap.enabled = false; recompile(); await m('no_shadows'); AV.R.shadowMap.enabled = true; recompile();
    flo.forEach(o => o.visible = false); await m('no_flora'); flo.forEach(o => o.visible = true);
    aom.forEach(o => o.visible = false); await m('no_ao_pools'); aom.forEach(o => o.visible = true);
    if (AV.gfx && AV.gfx.active) { AV.gfx.active = false; await m('no_post'); AV.gfx.active = true }
    c('FPS with each feature switched off', true, JSON.stringify(out)) });
  step('probe: what lies under a street lamp (night pools / contact AO height)', async c => { const L = AV.W.ctx.g4lamps || []; if (!L.length) return c('lamps', true, 'none');
    const P = AV.P, l = L.map(a => [Math.hypot(a[0] - P.x, a[2] - P.z), a]).sort((a, b) => a[0] - b[0])[0][1], rc = new THREE.Raycaster(new THREE.Vector3(l[0] + 1.5, 30, l[2] + 1.5), new THREE.Vector3(0, -1, 0)), hits = []; AV.W.ctx.group.traverse(o => { if (!o.isMesh || !o.geometry || o.isSkinnedMesh) return; try { rc.intersectObject(o, false, hits) } catch (e) { } }); hits.sort((a, b) => a.distance - b.distance); hits.length = Math.min(6, hits.length);
    let pools = null; AV.W.ctx.group.traverse(o => { if (o.isInstancedMesh && o.material && o.material.blending === THREE.AdditiveBlending && !pools) pools = o });
    c('hits below a lamp', true, 'surface ' + AV.W.surface(l[0] + 1.5, l[2] + 1.5) + ' :: ' + hits.map(h => (h.object.name || h.object.type) + '@' + h.point.y.toFixed(2) + (h.object.material && h.object.material.transparent ? ' T' : '')).join(' | ') + ' :: pools ' + (pools ? pools.visible + ' op ' + pools.material.opacity.toFixed(2) + ' count ' + pools.count : 'none')); window.__pd = 0; if (pools) pools.onBeforeRender = () => window.__pd++;
    look(l[0] - 6, l[2] - 6, l[0], l[2], -.35); await sleep(2500); look(l[0] - 6, l[2] - 6, l[0], l[2], -.35); await sleep(600); c('pool mesh submitted for drawing', window.__pd > 0, 'onBeforeRender calls ' + window.__pd + ' · calls ' + AV.R.info.render.calls)}, 'probe_pools');
  step('summary', async c => { const a = R.views.map(v => v.fps).sort((x, y) => x - y); c('median FPS across views (' + Q + ')', true, a[a.length >> 1] + ' ' + JSON.stringify(a));
    c('no JS errors', !errs().length, errs().slice(-3).join(' | ')); try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '_bak') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
