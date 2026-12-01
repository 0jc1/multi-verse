/* APEVERSE master 4.0 - graphics probes for the integration bug list (headless, one GPU run):
     1. the stray blue quad in the Wat Chedi Luang sky: raycast a grid over the top of the view and name every object hit;
     2. black frames on High: read the canvas at the END of every game frame (a microtask queued from the last render call, so it runs
        after the game's rAF callback and before compositing) for ~150 frames per view, count near-black frames.
   node tools/tests/bg_run.mjs --owner master -- --suite tools/tests/probe_master_gfx.js --gpu --w 1536 --h 864 --port 8124 --step-timeout 600 --out <dir> */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const look = (x, z, tx, tz, p) => { const P = AV.P; P.x = x; P.z = z; P.y = (AV.W.surface && AV.W.surface(x, z)) || 0; P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = p || 0 };
  const KEY = 'apeverse_master_probe', Q = window.__G4_Q || 'High';
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const shut = () => { AV.closeChat && AV.closeChat(); for (let k = 0; k < 6 && AV.modals && AV.modals.length; k++) AV.closeTop(); AV.focus = null };
  step('setup: Chiang Mai, ' + Q, async c => {
    c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = KEY;
    const f = AV.fresh(); f.world = 'chiang_mai'; f.time = 10 * 60 + 30; f.set = Object.assign({}, f.set || {}, { gq: Q }); if ($('gq')) $('gq').value = Q; AV.boot.begin(f);
    c('in Chiang Mai', await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0', 240000));
    if (AV.g4 && AV.g4.ready) await until(() => AV.g4.ready(), 120000);
    c('renderer', true, (AV.bab && AV.bab.on ? 'Babylon' : 'Three r' + THREE.REVISION) + ' · ' + AV.S.set.gq + ' · ' + JSON.stringify(AV.g4 && AV.g4.status()));
    const st = document.createElement('style'); st.textContent = 'body > *:not(canvas):not(#bcv):not(:has(canvas)) { visibility: hidden !important }'; document.head.appendChild(st) });
  const wat = () => { shut(); AV.S.time = 10.5 * 60; look(-12, -3, -28, 22, .1) };
  step('sky patch: Wat Chedi Luang view', async c => { wat(); await sleep(4000); wat(); await sleep(800) }, 'wat_view');
  step('sky patch: raycast the upper sky', async c => {
    wat(); await sleep(300); AV.cam.updateMatrixWorld(); const rc = new THREE.Raycaster(), hits = new Map();
    for (let y = .3; y <= 1.0; y += .05) for (let x = -1; x <= 1; x += .05) { rc.setFromCamera(new THREE.Vector2(x, y), AV.cam);
      const hs = rc.intersectObjects(AV.scene.children, true).filter(h => h.object !== (AV.kit && AV.kit.dome) && h.object.visible);
      const h = hs[0]; if (!h) continue; const o = h.object; let k = hits.get(o); if (!k) { const ch = []; let p = o; while (p && ch.length < 6) { ch.push((p.name || p.type) + (p.userData && Object.keys(p.userData).length ? '{' + Object.keys(p.userData).slice(0, 4).join(',') + '}' : '')); p = p.parent }
        const m = Array.isArray(o.material) ? o.material[0] : o.material; o.geometry.computeBoundingBox && o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox;
        k = { n: 0, chain: ch.join(' < '), mat: m ? m.type + ' #' + (m.color ? m.color.getHexString() : '-') + (m.map ? ' map' : '') + (m.side ? ' side' + m.side : '') + (m.transparent ? ' transp' : '') : '-', dist: h.distance.toFixed(1), pt: h.point.toArray().map(v => v.toFixed(1)).join(','), bb: bb ? bb.min.toArray().map(v => v.toFixed(0)) + ' .. ' + bb.max.toArray().map(v => v.toFixed(0)) : '', pos: o.getWorldPosition(new THREE.Vector3()).toArray().map(v => v.toFixed(0)).join(',') }; hits.set(o, k) } k.n++ }
    const rows = [...hits.values()].filter(k => +k.pt.split(',')[1] > 12).sort((a, b) => b.n - a.n);
    c('objects hit above 12 m', true, rows.length + ' :: ' + rows.slice(0, 12).map(k => k.n + 'x ' + k.chain + ' [' + k.mat + '] d' + k.dist + ' at ' + k.pt + ' pos ' + k.pos + ' bb ' + k.bb).join(' || '));
    const all = [...hits.values()].sort((a, b) => b.n - a.n); c('all objects hit (top 8)', true, all.slice(0, 8).map(k => k.n + 'x ' + k.chain + ' [' + k.mat + '] at ' + k.pt).join(' || ')) });
  /* which object draws the patch: hide candidates one by one and watch the patch pixels (top centre of the view) */
  const endFrame = () => new Promise(ok => { const R = AV.R, R0 = R.render; let q = false; R.render = function () { const r = R0.apply(this, arguments); if (!q) { q = true; queueMicrotask(() => { R.render = R0; const cv = document.createElement('canvas'), W = R.domElement.width, H = R.domElement.height; cv.width = 64; cv.height = 36; const x = cv.getContext('2d'); x.drawImage(R.domElement, 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data;
      /* blue pixels in the upper sky band (top 15 %), x 40-70 % */ let n = 0; for (let yy = 0; yy < 6; yy++) for (let xx = 25; xx < 45; xx++) { const i = (yy * 64 + xx) * 4; if (d[i + 2] > d[i] + 40 && d[i + 2] > 120) n++ } ok(n) }) } return r }; setTimeout(() => { R.render = R0; ok(-1) }, 4000) });
  const blue = async () => { let best = -1; for (let i = 0; i < 4; i++) { const n = await endFrame(); if (n > best) best = n } return best };
  step('sky patch: find the object (toggle visibility)', async c => { wat(); await sleep(1500); wat(); const base = await blue(); c('blue patch pixels in view', base > 0, base + ' of 120 sampled');
    if (base <= 0) return; const found = [];
    const probe = async (list, depth) => { for (const o of list) { if (!o.visible) continue; o.visible = false; wat(); const n = await blue(); o.visible = true;
        if (n < base * .3) { const m = o.material && (Array.isArray(o.material) ? o.material[0] : o.material); found.push('  '.repeat(depth) + (o.name || o.type) + ' ' + JSON.stringify(Object.keys(o.userData || {})) + (m ? ' [' + m.type + (m.color ? ' #' + m.color.getHexString() : '') + (m.map ? ' map:' + (m.map.image && (m.map.image.width + 'x' + m.map.image.height)) : '') + ']' : '') + ' children ' + o.children.length + ' frustumCulled ' + o.frustumCulled + (o.isInstancedMesh ? ' instanced ' + o.count : '') + ' -> ' + n);
          if (depth < 4 && o.children.length && o.children.length < 400) await probe(o.children.slice(), depth + 1) } } };
    await probe(AV.scene.children.slice(), 0); c('objects whose hiding removes the patch', found.length > 0, found.join(' || ')) }, 'wat_view_after_toggle');
  /* end-of-frame canvas reads */
  const frames = n => new Promise(ok => { const R = AV.R, R0 = R.render, out = []; let queued = false, rec = [];
    const stat = () => { const cv = document.createElement('canvas'); cv.width = 48; cv.height = 27; const x = cv.getContext('2d'); x.drawImage(R.domElement, 0, 0, 48, 27); const d = x.getImageData(0, 0, 48, 27).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; return s / (d.length / 4) };
    R.render = function (sc, cm) { const r = R0.apply(this, arguments); rec.push((sc === AV.scene ? 'S' : (sc && sc.type) || '?') + (cm === AV.cam ? 'c' : '') + (R.getRenderTarget() ? 'rt' : 'SCREEN'));
      if (!queued) { queued = true; queueMicrotask(() => { queued = false; try { out.push({ m: stat(), seq: rec.slice(-6).join(' ') }) } catch (e) { out.push({ err: String(e) }) } rec = []; if (out.length >= n) { R.render = R0; ok(out) } }) } return r };
    setTimeout(() => { R.render = R0; ok(out) }, 30000) });
  for (const [lab, hr, a, b, p] of [['wat_chedi_luang', 10.5, [-12, -3], [-28, 22], .1], ['hostel_street', 15.5, [44, 42], [4, 46], .03], ['hostel_night', 21.5, [44, 42], [4, 46], .03]])
    step('black frames on ' + Q + ': ' + lab, async c => { shut(); AV.S.time = hr * 60; look(a[0], a[1], b[0], b[1], p); await sleep(3000); const f = await frames(150);
      const dark = f.filter(x => x.m != null && x.m < 3), errsN = f.filter(x => x.err).length, ms = f.filter(x => x.m != null).map(x => x.m).sort((u, v) => u - v);
      c('frames read', f.length > 50, f.length + ' frames · errors ' + errsN + ' · mean lum min/med/max ' + (ms.length ? [ms[0], ms[ms.length >> 1], ms[ms.length - 1]].map(v => v.toFixed(0)).join('/') : '-'));
      c('no near-black frames', !dark.length, dark.length + ' dark' + (dark.length ? ' · seq of first: ' + dark[0].seq : '') + ' · normal seq: ' + (f.find(x => x.m >= 3) || {}).seq) }, 'frames_' + lab);
  step('summary', async c => { c('no JS errors', !errs().length, errs().slice(-3).join(' | ')); try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '_bak') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e) }) } return { checks, shot: s.shot || null } } };
})();
