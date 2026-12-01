/* APEVERSE 5.0 media - m5_screens.js : video screens that PLAY whenever you can see them (billboards, bar TVs, club walls,
   gallery loops), cheaply enough for an Iris Xe laptop.
   - One <video> per FILE, shared by every screen showing it (a pool). Decoders are capped (desktop 5, phone 2); screens are ranked by
     how big they look (area / distance^2), visible = in front of the screen, inside the camera frustum, within its range.
   - A visible screen over the cap first tries to show something that is already decoding; otherwise it shows a shared animated
     "APEVERSE TV" card (still moving, no decoder).
   - Texture uploads are rate-limited by distance (every frame up close, ~15 fps mid-range, ~6 fps far) and far screens of HD files get
     a 384-px downscaled copy instead of the full 1080p upload (lower-resolution distant playback).
   - Lazy: nothing is fetched until a screen is visible (preload "metadata"); a video unused for 4 s is released (src removed).
   - Timeline memory: a released short loop resumes where it would be if it had kept playing; long items resume where they stopped
     (session + save: S.m5.vmem). Portal travel releases every video of the old world (AV.m5.onLeave).
   - Sound only from the screen the priority mixer picks (AV.m5.mix); every other screen plays muted.
   API: AV.m5.scr.add(group, { x, y, z, rotY, w, h?, items, name, audio: { near, far, prio } | null, frame, maxD, glow })  ->  screen
        AV.m5.scr.items(filter) -> catalogue entries with playable URLs;  AV.m5.scr.stats;  screen.setItems(list), screen.override(fn) */
'use strict';
(function (AV) {
const M5 = AV.m5; if (!M5) return;
const tr = AV.tr, clamp = (v, a, b) => v < a ? a : v > b ? b : v, phone = () => AV.device === 'phone';
const V = M5.scr = { list: [], pool: new Map(), stats: { decoders: 0, live: 0, shared: 0, idle: 0, lowres: 0, created: 0, released: 0, errors: 0, resumed: 0, visible: 0 }, cap: () => phone() ? 2 : 5 };
const LIB = 'assets/library/', url = f => f.startsWith(LIB) ? LIB + f.slice(LIB.length).split('/').map(encodeURIComponent).join('/') : f;
V.url = url;
/* catalogue entries -> playable items ({ file, title, dur, w, h, id }); missing files are skipped at runtime (error -> next item) */
V.items = fn => (AV.CATALOG || []).filter(fn).filter(c => /^(mp4|m4v|webm|mov)$/.test(c.ext) && !(c.hidden)).map(c => ({ id: c.id, file: url(c.file), title: c.title, dur: c.dur, w: c.w, h: c.h, kind: c.kind }));
const mem = () => { const S = AV.S; if (!S) return {}; S.m5 = S.m5 || {}; S.m5.vmem = S.m5.vmem || {}; return S.m5.vmem };

/* ---------- shared idle card (animated, one canvas for every idle screen) ---------- */
let IDLE = null;
function idleTex() { if (IDLE) return IDLE.t; const cv = document.createElement('canvas'); cv.width = 256; cv.height = 144; const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; IDLE = { cv, c: cv.getContext('2d'), t, last: 0 }; drawIdle(0); return t }
function drawIdle(time) { const { c } = IDLE, g = c.createLinearGradient(0, 0, 256, 144); g.addColorStop(0, '#16083a'); g.addColorStop(1, '#3a0a4a'); c.fillStyle = g; c.fillRect(0, 0, 256, 144);
  for (let i = 0; i < 7; i++) { const r = ((time * 30 + i * 22) % 154); c.strokeStyle = ['#ff6ad5', '#7ff0ff', '#ffe066'][i % 3]; c.globalAlpha = clamp(1 - r / 154, 0, 1) * .6; c.lineWidth = 3; c.beginPath(); c.arc(128, 72, r, 0, 6.283); c.stroke() }
  c.globalAlpha = 1; c.fillStyle = '#ffe066'; c.font = 'bold 20px Georgia'; c.textAlign = 'center'; c.fillText('APEVERSE TV', 128, 70); c.font = '12px Georgia'; c.fillStyle = '#e8dcc8'; c.fillText('♪ ' + tr('next screening soon', 'próxima proyección pronto'), 128, 92); IDLE.t.needsUpdate = true }

/* ---------- pool: one video per file ---------- */
function entry(item) {
  let e = V.pool.get(item.file); if (e) return e;
  const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.playsInline = true; v.muted = true; v.preload = 'metadata'; v.loop = false;
  e = { file: item.file, item, v, tex: null, low: null, users: new Set(), idleFor: 0, interval: 0, lastUp: 0, ready: false, graph: null, nearD: 1e9, err: false };
  const t = new THREE.VideoTexture(v); t.encoding = THREE.sRGBEncoding; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
  t.update = function () { const now = performance.now(); if (v.readyState >= 2 && now - e.lastUp >= e.interval) { e.lastUp = now; this.needsUpdate = true; V.stats.uploads = (V.stats.uploads || 0) + 1 } };   /* rate-limited uploads */
  e.tex = t;
  v.addEventListener('loadedmetadata', () => { const m = mem()[item.file], d = v.duration || item.dur || 0; let st = 0;
    if (m && d) { st = d < 900 ? (m.t + (Date.now() - m.at) / 1000) % d : Math.min(m.t, d - 2); V.stats.resumed++ }
    else if (d && d < 900 && V.list.filter(s => s.items.length === 1).some(s => s.items[0].file === item.file)) st = (Date.now() / 1000) % d;   /* a loop on a public screen looks like it was already running */
    try { if (st > 0) v.currentTime = st } catch (x) { } e.ready = true });
  v.addEventListener('ended', () => { remember(e); for (const s of [...e.users]) next(s) });
  v.addEventListener('error', () => { e.err = true; V.stats.errors++; for (const s of [...e.users]) { s.bad.add(item.file); next(s) } release(e) });
  v.src = item.file; const p = v.play(); p && p.catch && p.catch(() => { });
  V.pool.set(item.file, e); V.stats.created++; return e;
}
function remember(e) { const v = e.v; if (!v || !isFinite(v.currentTime) || !v.duration) return; mem()[e.file] = { t: v.currentTime >= v.duration - .5 ? 0 : v.currentTime, at: Date.now() } }
function release(e) { remember(e); for (const s of e.users) detach(s); e.users.clear(); try { if (e.graph) { e.graph.src.disconnect(); e.graph.g.disconnect(); e.graph.p.disconnect() } } catch (x) { }
  try { e.v.pause(); e.v.removeAttribute('src'); e.v.load() } catch (x) { } if (e.tex) e.tex.dispose(); if (e.low) e.low.t.dispose(); V.pool.delete(e.file); V.stats.released++ }
/* far + HD: draw into a small canvas (GPU downscale in the browser) and upload that */
function lowres(e) { if (!e.low) { const cv = document.createElement('canvas'), ar = (e.v.videoWidth || 16) / (e.v.videoHeight || 9); cv.width = 384; cv.height = Math.max(8, Math.round(384 / ar)); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; e.low = { cv, c: cv.getContext('2d'), t } } return e.low }

/* ---------- screens ---------- */
V.add = function (group, o) {
  const g = new THREE.Group(); g.position.set(o.x, o.y, o.z); g.rotation.y = o.rotY || 0; group.add(g);
  const w = o.w, h = o.h || w * 9 / 16;
  if (o.frame !== false) { const fm = AV.std(0x101016, .5); AV.mk(AV.G.box, fm, 0, 0, -.07, w + .24, h + .24, .1, g, false); if (o.glow) { const gm = AV.std(o.glow, .4, 0, o.glow, 1.3); for (const s of [-1, 1]) { AV.mk(AV.G.box, gm, 0, s * (h / 2 + .14), -.01, w + .3, .05, .04, g, false); AV.mk(AV.G.box, gm, s * (w / 2 + .14), 0, -.01, .05, h + .3, .04, g, false) } } }
  const mat = new THREE.MeshBasicMaterial({ map: idleTex(), toneMapped: false }), plane = new THREE.Mesh(AV.G.pln, mat); plane.scale.set(w, h, 1); plane.position.z = -.01; g.add(plane);
  const s = Math.sin(o.rotY || 0), c = Math.cos(o.rotY || 0);
  const sc = { id: o.id || 'scr' + V.list.length, name: o.name || '', g, mat, plane, w, h, x: o.x, y: o.y, z: o.z, nx: s, nz: c, items: (o.items || []).slice(), idx: 0, bad: new Set(), e: null, visT: 0, d: 1e9, maxD: o.maxD || 140, audio: o.audio || null, src: null, fit: o.fit !== false, kind: o.kind || 'screen', ov: null, cap: o.caption || null };
  if (sc.items.length > 1 && o.shuffle !== false) { sc.idx = Math.floor(Math.random() * sc.items.length) }
  if (sc.audio && M5.mix) sc.src = M5.mix.add({ id: sc.id, x: o.x + s * .3, z: o.z + c * .3, near: sc.audio.near || 4, far: sc.audio.far || 14, prio: sc.audio.prio || 1, on: () => !!(sc.e && sc.e.ready && !sc.e.v.paused) && !sc.ov && !AV.blocking(), gain: v => setAudio(sc, v) });
  sc.setItems = list => { sc.items = list.slice(); sc.idx = 0; sc.bad.clear(); detach(sc) };
  sc.override = fn => { sc.ov = fn; if (fn) detach(sc) };   /* e.g. karaoke: the screen draws something else meanwhile */
  V.list.push(sc); return sc;
};
function cur(s) { if (!s.items.length) return null; for (let k = 0; k < s.items.length; k++) { const it = s.items[(s.idx + k) % s.items.length]; if (!s.bad.has(it.file)) { s.idx = (s.idx + k) % s.items.length; return it } } return null }
function attach(s, e) { if (s.e === e) return; detach(s); s.e = e; e.users.add(s); fit(s) }
function detach(s) { if (!s.e) { return } s.e.users.delete(s); s.e = null; s.mat.map = idleTex(); s.mat.needsUpdate = true; s.plane.scale.set(s.w, s.h, 1) }
function fit(s) { const e = s.e; if (!e) return; const go = () => { if (s.e !== e) return; const ar = e.v.videoWidth && e.v.videoHeight ? e.v.videoWidth / e.v.videoHeight : 16 / 9; if (!s.fit) s.plane.scale.set(s.w, s.h, 1); else if (ar >= s.w / s.h) s.plane.scale.set(s.w, s.w / ar, 1); else s.plane.scale.set(s.h * ar, s.h, 1) }; if (e.v.videoWidth) go(); else e.v.addEventListener('loadedmetadata', go, { once: true }) }
function next(s) { if (s.items.length <= 1) { const e = s.e; if (e) { try { e.v.currentTime = 0; e.v.play().catch(() => { }) } catch (x) { } } return } detach(s); s.idx = (s.idx + 1) % s.items.length }
function setAudio(s, v) { const e = s.e, A = AV.audio; if (!e || !A || !A.ok || !M5.videoBus || AV.isFile) return;
  if (v > .005 && !e.graph) { try { const c = A.ctx, src = c.createMediaElementSource(e.v), g = c.createGain(), p = c.createPanner(); g.gain.value = 0; p.panningModel = phone() ? 'equalpower' : 'HRTF'; p.distanceModel = 'linear'; p.refDistance = 1; p.maxDistance = (s.audio.far || 14) + 4; p.rolloffFactor = .6; src.connect(g); g.connect(p); p.connect(M5.videoBus); e.graph = { src, g, p } } catch (x) { return } }
  if (!e.graph) return; const p = e.graph.p, t = A.ctx.currentTime; if (p.positionX) { p.positionX.value = s.x; p.positionY.value = s.y; p.positionZ.value = s.z } else p.setPosition(s.x, s.y, s.z);
  if (v > .005 && e.v.muted) e.v.muted = false; e.graph.g.gain.setTargetAtTime(v, t, .1); e.audible = v > .005 }

/* ---------- per-frame scheduling ---------- */
const FR = new THREE.Frustum(), PM = new THREE.Matrix4(), SPH = new THREE.Sphere(), VEC = new THREE.Vector3();
let acc = 0, idleAcc = 0;
AV.frameFns.push(dt => {
  if (!AV.W || !V.list.length) return; acc += dt; idleAcc += dt;
  if (IDLE && idleAcc > .12) { idleAcc = 0; drawIdle(performance.now() / 1000) }   /* ~8 fps for every idle screen together */
  if (acc >= .25) { acc = 0; schedule() }
  for (const e of V.pool.values()) { const v = e.v; if (e.low && e.useLow && v.readyState >= 2) { const now = performance.now(); if (now - e.lastUp >= e.interval) { e.lastUp = now; try { e.low.c.drawImage(v, 0, 0, e.low.cv.width, e.low.cv.height); e.low.t.needsUpdate = true } catch (x) { } } } }
});
function schedule() {
  const P = AV.P, cam = AV.cam; cam.updateMatrixWorld(); PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(PM);
  const vis = [];
  for (const s of V.list) { const dx = P.x - s.x, dz = P.z - s.z, d = Math.hypot(dx, dz); s.d = d; const front = (dx * s.nx + dz * s.nz) > -.5;
    s.g.getWorldPosition(VEC); SPH.center.copy(VEC); SPH.radius = Math.max(s.w, s.h) * .6;
    const see = !s.ov && front && d < s.maxD && FR.intersectsSphere(SPH) && s.g.visible !== false; s.visT = see ? 0 : s.visT + .25;
    if (s.ov) { try { s.ov(s) } catch (x) { } continue }
    if (see) vis.push(s); else if (s.e && s.visT > 2 && !(s.e.audible)) detach(s) }
  V.stats.visible = vis.length;
  vis.sort((a, b) => (b.w * b.h) / (b.d * b.d + 4) - (a.w * a.h) / (a.d * a.d + 4));
  const cap = V.cap(); let live = 0, shared = 0, idle = 0;
  for (const s of vis) { const it = cur(s); if (!it) continue;
    let e = V.pool.get(it.file);
    if (!e) { const dec = [...V.pool.values()].filter(x => x.users.size).length;
      if (dec < cap) e = entry(it);
      else { const k = s.items.findIndex(x => V.pool.has(x.file) && !s.bad.has(x.file)); if (k >= 0) { s.idx = k; e = V.pool.get(s.items[k].file); shared++ } } }
    if (e) { attach(s, e); live++ } else { detach(s); idle++ } }
  /* per-file upload rate + resolution from the nearest screen using it */
  let low = 0;
  for (const e of V.pool.values()) { let nd = 1e9; for (const s of e.users) nd = Math.min(nd, s.d); e.nearD = nd;
    if (!e.users.size) { e.idleFor += .25; if (e.idleFor > 4) release(e); continue } e.idleFor = 0;
    if (e.v.paused && e.ready) e.v.play().catch(() => { });
    e.interval = nd < 18 ? 0 : nd < 40 ? 66 : nd < 80 ? 150 : 300;
    const hd = (e.v.videoWidth || 0) >= 1200, useLow = hd && nd > 40; if (useLow !== !!e.useLow) { e.useLow = useLow; const tx = useLow ? lowres(e).t : e.tex; for (const s of e.users) { s.mat.map = tx; s.mat.needsUpdate = true } }
    else for (const s of e.users) { const tx = e.useLow ? e.low.t : e.tex; if (s.mat.map !== tx) { s.mat.map = tx; s.mat.needsUpdate = true } }
    if (e.useLow) low++;
    if (!e.audible && !e.v.muted) e.v.muted = true; }
  Object.assign(V.stats, { decoders: [...V.pool.values()].filter(x => x.users.size).length, live, shared, idle, lowres: low });
}
/* portal travel: every video of the old world is released (its time remembered) */
M5.onLeave.push(() => { for (const e of [...V.pool.values()]) release(e); V.list = []; IDLE = null });
V.state = () => ({ screens: V.list.length, pool: [...V.pool.values()].map(e => ({ f: e.file.split('/').pop(), users: e.users.size, t: +(e.v.currentTime || 0).toFixed(1), paused: e.v.paused, low: !!e.useLow, iv: e.interval, ready: e.ready, audible: !!e.audible })), stats: V.stats });
})(window.AV);
