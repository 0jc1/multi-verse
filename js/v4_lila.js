/* APEVERSE 4.0 - v4_lila.js : LILA, the owner's tiny black-and-tan dachshund, your companion everywhere in the Apeverse and the guide of
   the gameplay demo (owner's request 2026-12-01; Lucy, the phone/home AI, becomes an optional purchase - see v4_lucy.js).
   THE DOG (procedural, no image or model files):
     - real dachshund proportions: long low body (~0.46 m), deep chest, short slightly crooked front legs, long muzzle, big soft ears,
       tapering tail; black glossy coat with the classic tan points (eyebrow dots, muzzle, chest, lower legs, under the tail), wet nose,
       glossy eyes with catch-lights; ~0.22 m at the shoulder.
     - lofted smooth meshes (not spheres), vertex-coloured with subtle coat variation; ~20 parts on pivots, one material + eyes.
     - procedural animation: lateral walk, bounding run with spine flex, ears that swing on springs, tail wag driven by mood,
       head that tracks you, sniffing, head tilt, sit, lie down, play bow, happy wiggle + hop, fetch with a ball in her mouth.
   THE COMPANION (AV.lila): follows you (walks, trots, runs to catch up), sits when you stop, lies down when you wait, rides along
   when you drive and hops out when you get off, follows you through portals and trains.  Every minute or two she DISCOVERS
   something nearby - preferably a person with a job or mission for you (mission system: AV.mis), otherwise a shop or activity - runs
   there, barks and wags; the card lets you set a GPS route to it.  E near her: pet, treat, fetch, sit.  Settings: AV.S.lila.off.
   AV.lila = { rig, state, show(), hide(), discover(), pet(), fetch(), sit(), stats } */
'use strict';
(function (AV) {
const tr = AV.tr, TAU = Math.PI * 2, $ = id => document.getElementById(id);
const LI = AV.lila = { state: 'follow', stats: { built: 0, discovered: 0, pets: 0, fetches: 0, teleports: 0, err: null }, rig: null };
const S = () => { const s = AV.S; if (!s) return null; s.lila = s.lila || { name: 'Lila', mood: .8, seen: {} }; return s.lila };
const lin = h => new THREE.Color(h).convertSRGBToLinear();
const BLACK = 0x17120e, BLACK2 = 0x221a14, TAN = 0xb06a32, TAN2 = 0xc8844a, PINK = 0x8a4a48;
/* ---------- geometry: a lofted tube along +z, rings = ellipses ---------- */
function loft(n, seg, ring, col) {   /* ring(t) -> [cx, cy, z, rx, ry]; col(t, ang, x, y, z) -> hex */
  const pos = [], cl = [], idx = [], c = new THREE.Color();
  for (let i = 0; i <= n; i++) { const t = i / n, [cx, cy, z, rx, ry] = ring(t);
    for (let j = 0; j < seg; j++) { const a = j / seg * TAU, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; pos.push(x, y, z); c.set(col(t, a, x, y, z)); const v = .93 + .07 * Math.sin(i * 7.1 + j * 3.3); c.convertSRGBToLinear().multiplyScalar(v); cl.push(c.r, c.g, c.b) } }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, d = a + seg, e = b + seg; idx.push(a, b, d, b, e, d) }   /* outward-facing (CCW seen from outside) */
  for (const [ri, flip] of [[0, true], [n, false]]) { const [cx, cy, z] = ring(ri / n), ci = pos.length / 3; pos.push(cx, cy, z); c.set(col(ri / n, 0, cx, cy, z)).convertSRGBToLinear(); cl.push(c.r, c.g, c.b);
    for (let j = 0; j < seg; j++) { const a = ri * seg + j, b = ri * seg + (j + 1) % seg; if (flip) idx.push(ci, b, a); else idx.push(ci, a, b) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals(); return g }
const ell = (rx, ry, rz, col, seg) => { const g = new THREE.SphereGeometry(1, seg || 12, (seg || 12) * .75 | 0); g.scale(rx, ry, rz); const c = lin(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g };
function merge(list) {   /* [geometry, matrix] -> one geometry (positions, normals, colors, index) */
  let nv = 0, ni = 0; for (const [g] of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni); let vo = 0, io = 0; const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const [g, m] of list) { const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; nm.getNormalMatrix(m || new THREE.Matrix4());
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); P.set([v.x, v.y, v.z], (vo + i) * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.set([v.x, v.y, v.z], (vo + i) * 3); C.set([c.getX(i), c.getY(i), c.getZ(i)], (vo + i) * 3) }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[io++] = g.index.getX(i) + vo; else for (let i = 0; i < p.count; i++) I[io++] = i + vo; vo += p.count }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3)); out.setIndex(new THREE.BufferAttribute(I, 1)); return out }
const M4 = (x, y, z, rx, ry, rz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(1, 1, 1));

/* ---------- the rig ---------- */
function build() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: 0 }); mat.userData.lin = 1; mat.userData.noFreeze = true;
  const eyeM = new THREE.MeshStandardMaterial({ color: lin(0x0a0605), roughness: .06, metalness: 0 }); eyeM.userData.lin = 1;
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff }); shine.userData.lin = 1;
  const mesh = (geo, m, name) => { const o = new THREE.Mesh(geo, m || mat); o.name = 'lila_' + name; o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; return o };
  const R = { root: new THREE.Group(), legs: [] }; R.root.name = 'lila';
  /* body pivot sits at hip height; chest and rump flex */
  const body = R.body = new THREE.Group(); body.position.y = .17; R.root.add(body);
  const bodyGeo = loft(22, 18, t => { const z = -.22 + t * .44, s = Math.sin(Math.PI * Math.min(1, t * 1.08)); const deep = .066 + .03 * Math.max(0, t - .3) / .7; return [0, -.006 - .012 * t * t + .01 * (1 - s), z, .052 + .022 * s, deep * (.55 + .45 * s) + .012] },
    (t, a, x, y) => { const under = Math.sin(a) < -.45; if (t > .72 && under && Math.abs(x) < .045) return TAN; if (t < .1 && Math.sin(a) < -.2) return TAN; return Math.sin(a) > .6 ? BLACK2 : BLACK });
  body.add(mesh(bodyGeo, mat, 'body'));
  /* neck + head */
  const neck = R.neck = new THREE.Group(); neck.position.set(0, .03, .2); body.add(neck);
  { const nk = mesh(loft(8, 14, t => [0, 0, t * .1, .045 - t * .008, .05 - t * .01], (t, a, x) => Math.sin(a) < -.3 && Math.abs(x) < .03 ? TAN : BLACK), mat, 'neck'); nk.rotation.x = -.85; nk.position.y = .01; neck.add(nk) }
  const head = R.head = new THREE.Group(); head.position.set(0, .095, .06); neck.add(head);
  head.add(mesh(loft(16, 16, t => { const z = -.035 + t * .18, sk = Math.max(0, 1 - t * 1.9); return [0, .012 * sk - .006 * t, z, .022 + .03 * sk + .004 * (1 - t), .02 + .03 * sk] },
    (t, a, x, y) => (t > .42 && Math.sin(a) < .25) ? (t > .9 ? 0x6a3a1e : TAN) : (t > .55 && Math.sin(a) < .55 ? TAN2 : BLACK)), mat, 'head'));
  const nose = mesh(ell(.014, .011, .011, 0x0c0908), eyeM, 'nose'); nose.position.set(0, .002, .146); head.add(nose);
  const jaw = R.jaw = new THREE.Group(); jaw.position.set(0, -.016, .02); head.add(jaw);
  jaw.add(mesh(loft(8, 10, t => [0, -.006, t * .11, .016 - t * .006, .008], () => TAN), mat, 'jaw'));
  const tongue = R.tongue = mesh(ell(.009, .003, .02, PINK), mat, 'tongue'); tongue.position.set(0, -.008, .1); tongue.visible = false; jaw.add(tongue);
  for (const sx of [-1, 1]) { const e = mesh(ell(.0105, .0105, .008, 0x0a0605, 10), eyeM, 'eye'); e.position.set(sx * .029, .019, .045); head.add(e);
    const h = new THREE.Mesh(new THREE.SphereGeometry(.003, 6, 4), shine); h.position.set(sx * .031, .023, .052); h.name = 'lila_glint'; head.add(h);
    const brow = mesh(ell(.007, .005, .005, TAN2), mat, 'brow'); brow.position.set(sx * .026, .034, .042); head.add(brow);
    /* ears: long soft flaps on a pivot at the top of the skull */
    const ear = new THREE.Group(); ear.position.set(sx * .042, .03, .0); head.add(ear);
    { const em = mesh(loft(10, 10, t => [sx * (.004 + .004 * Math.sin(t * 3)), .004 * Math.sin(t * Math.PI), t * .085, .007, .024 + .012 * Math.sin(t * Math.PI * .9)], (t) => t > .9 ? BLACK2 : BLACK), mat, 'ear'); em.rotation.set(Math.PI / 2, 0, 0); ear.add(em) }
    R[sx < 0 ? 'earL' : 'earR'] = ear }
  /* legs: hip pivot -> upper, knee pivot -> lower + paw */
  for (const [lx, lz, front] of [[-.043, .16, 1], [.043, .16, 1], [-.042, -.17, 0], [.042, -.17, 0]]) {
    const hip = new THREE.Group(); hip.position.set(lx, -.03, lz); body.add(hip);
    { const um = mesh(loft(6, 10, t => [front ? lx * .25 * t : 0, front ? 0 : .008 * Math.sin(t * Math.PI), t * .065, .021 - t * .006, .024 - t * .007], (t) => (t > .65 && front) ? TAN : BLACK), mat, 'upper'); um.rotation.x = Math.PI / 2; hip.add(um) }
    const knee = new THREE.Group(); knee.position.set(front ? lx * .25 : 0, -.065, 0); hip.add(knee);
    { const lm = mesh(loft(5, 9, t => [0, 0, t * .055, .014 - t * .002, .015 - t * .002], () => TAN), mat, 'lower'); lm.rotation.x = Math.PI / 2; knee.add(lm) }
    const paw = mesh(ell(.017, .009, .022, TAN), mat, 'paw'); paw.position.set(front ? lx * .25 : 0, -.058, .006); knee.add(paw);
    R.legs.push({ hip, knee, front, side: lx < 0 ? -1 : 1 }) }
  /* tail: three tapering segments */
  let parent = body, z = -.215; R.tail = [];
  for (let i = 0; i < 3; i++) { const g = new THREE.Group(); g.position.set(0, i ? 0 : .025, i ? -.055 : z); parent.add(g); const r0 = .016 - i * .004;
    g.add(mesh(loft(5, 8, t => [0, 0, -t * .06, r0 - t * .004, r0 - t * .004], (t, a) => (i === 0 && Math.sin(a) < -.3) ? TAN : BLACK), mat, 'tail')); R.tail.push(g); parent = g }
  /* collar with a little tag */
  const collar = mesh(loft(2, 16, t => [0, .028 + t * .004, .2 + t * .012, .05, .054], () => 0xff4ad2), mat, 'collar'); body.add(collar);
  const tag = mesh(ell(.008, .008, .003, 0xffd23a), eyeM, 'tag'); tag.position.set(0, -.03, .216); body.add(tag);
  /* fetch ball */
  const ball = R.ball = mesh(ell(.026, .026, .026, 0xc8e83a), mat, 'ball'); ball.visible = false;
  R.mat = mat; LI.stats.built++; return R }

/* ---------- animation ---------- */
const A = { ph: 0, wag: 0, earV: [0, 0], earA: [0, 0], lastY: 0, sit: 0, lie: 0, bow: 0, hop: 0, tilt: 0, sniff: 0, look: 0, pant: 0, happy: 0 };
const ease = (cur, to, k, dt) => cur + (to - cur) * Math.min(1, k * dt);
function animate(R, dt, v, t) {
  const run = Math.min(1, Math.max(0, (v - 1.6) / 1.4)), walk = Math.min(1, v / .5);
  A.ph += dt * (v > .05 ? (2.4 + v * 1.55) * TAU : 0);
  const st = LI.state; A.sit = ease(A.sit, st === 'sit' ? 1 : 0, 6, dt); A.lie = ease(A.lie, st === 'lie' ? 1 : 0, 3, dt); A.bow = ease(A.bow, st === 'bow' ? 1 : 0, 8, dt); A.sniff = ease(A.sniff, st === 'sniff' ? 1 : 0, 6, dt);
  const rest = Math.max(A.sit, A.lie, A.bow), moveW = walk * (1 - rest);
  /* body: bob, bound flex, sit/lie/bow pose */
  const bob = Math.abs(Math.sin(A.ph)) * (.006 + .022 * run) * moveW;
  R.body.position.y = .17 + bob - .045 * A.lie - .012 * A.sit - .02 * A.bow + A.hop;
  R.body.rotation.x = -.42 * A.sit + .2 * A.bow + Math.sin(A.ph) * .09 * run * moveW;
  R.body.position.z = -.03 * A.sit;
  R.root.rotation.z = Math.sin(t * 20) * .05 * A.happy;   /* happy wiggle */
  /* legs */
  for (const L of R.legs) { let off; if (run > .5) off = L.front ? (L.side < 0 ? 0 : .12) : (L.side < 0 ? .5 : .62); else off = L.front ? (L.side < 0 ? .25 : .75) : (L.side < 0 ? 0 : .5);
    const p = A.ph + off * TAU, sw = (.55 + .35 * run) * moveW; let hipA = Math.sin(p) * sw, kneeA = Math.max(0, -Math.cos(p)) * (.7 + .4 * run) * moveW * (L.front ? -1 : 1);
    if (!L.front) { hipA += -1.25 * A.sit - 1.3 * A.lie + .2 * A.bow; kneeA += 2.1 * A.sit + 2.2 * A.lie } else { hipA += .35 * A.sit - 1.35 * A.lie - 1.2 * A.bow; kneeA += -.25 * A.sit + .5 * A.lie + .6 * A.bow }
    L.hip.rotation.x = hipA; L.knee.rotation.x = kneeA }
  /* head: track the player, sniff the ground, tilt, look around */
  const P = LI._lookAt || AV.P, o = R.root, dx = P.x - o.position.x, dz = P.z - o.position.z, want = Math.atan2(dx, dz) - o.rotation.y;
  let rel = Math.atan2(Math.sin(want), Math.cos(want)); rel = Math.max(-.9, Math.min(.9, rel)) * (v < .3 ? 1 : .2);
  A.look = ease(A.look, rel, 4, dt); R.neck.rotation.y = A.look * .6; R.head.rotation.y = A.look * .4;
  R.neck.rotation.x = .55 * A.sniff + .5 * A.lie - .25 * A.sit + .35 * A.bow - .15 * run + Math.sin(t * 9) * .05 * A.sniff;
  R.head.rotation.x = .25 * A.sniff - .2 * A.sit + Math.sin(t * 14) * .06 * A.sniff; R.head.rotation.z = A.tilt; A.tilt = ease(A.tilt, 0, 1.5, dt);
  /* jaw / tongue: panting after running or when happy */
  A.pant = ease(A.pant, run > .3 || A.happy > .3 ? 1 : 0, 1.2, dt); R.jaw.rotation.x = A.pant * (.22 + .08 * Math.sin(t * 16)); R.tongue.visible = A.pant > .35;
  /* ears: damped springs pushed by bounce, turns and the head */
  const vy = (R.body.position.y - A.lastY) / Math.max(dt, 1e-3); A.lastY = R.body.position.y;
  for (let k = 0; k < 2; k++) { const target = -.1 - .35 * run + .25 * A.sniff, f = (target - A.earA[k]) * 120 - A.earV[k] * 9 - vy * 9 + (k ? 1 : -1) * (LI._turn || 0) * 12; A.earV[k] += f * dt; A.earA[k] += A.earV[k] * dt;
    const ear = k ? R.earR : R.earL; ear.rotation.x = A.earA[k]; ear.rotation.z = (k ? -1 : 1) * (.12 + .1 * Math.abs(A.earV[k]) * .05) }
  /* tail: wag speed and height from mood */
  const mood = (S() && S().mood) || .7, wagF = 6 + 10 * Math.max(mood, A.happy), amp = (.35 + .5 * Math.max(mood - .3, A.happy)) * (1 - .6 * A.lie);
  A.wag += dt * wagF; const up = .5 - .5 * run + .25 * A.happy - .6 * A.sit;
  R.tail.forEach((s, i) => { s.rotation.y = Math.sin(A.wag - i * .7) * amp * (1 - .45 * run); s.rotation.x = i ? -.1 : -up }) ;
  A.hop = Math.max(0, A.hop - dt * .4); A.happy = Math.max(0, A.happy - dt * .25) }

/* ---------- placing her in the world ---------- */
const D = { x: 0, z: 0, yaw: 0, v: 0, tx: null, tz: null, idleT: 0, nextDisc: 50, stuck: 0, W: null, poi: null, barkT: 0, fetch: null, sitT: 0 };
const ground = (W, x, z) => { const y = W.surface(x, z); return y == null ? null : y };
function spawnNear(W, behind) { const P = AV.P; for (let k = 0; k < 12; k++) { const a = P.yaw + (behind ? 0 : Math.PI) + (k % 2 ? 1 : -1) * k * .35, d = 1.6 + (k > 6 ? 1 : 0), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (ground(W, x, z) !== null && AV.isFree(W, x, z, .2)) { D.x = x; D.z = z; return true } } D.x = P.x; D.z = P.z + .8; return false }
LI.show = function () { const W = AV.W; if (!W || !W.ctx || (S() && S().off)) return; if (!LI.rig) try { LI.rig = build() } catch (e) { LI.stats.err = String(e); console.warn('lila', e); return }
  const R = LI.rig; if (R.root.parent !== W.ctx.group) { if (R.root.parent) R.root.parent.remove(R.root); W.ctx.group.add(R.root); W.ctx.group.add(R.ball); spawnNear(W, true); D.yaw = AV.P.yaw; D.W = W; attachT(W) } R.root.visible = true };
LI.hide = function () { const R = LI.rig; if (R && R.root.parent) R.root.parent.remove(R.root) };
/* her own interaction point (follows her) */
let T = null;
function attachT(W) { T = { x: D.x, z: D.z, r: 1.6, lila: true, label: () => D.alert ? '🐾 ' + tr('Follow Lila → ', 'Seguir a Lila → ') + D.alert.c.label : '🐾 ' + (S().name || 'Lila') + tr(' (pet, treat, fetch, sit)', ' (acariciar, premio, pelota, sentada)'), fn: () => (D.alert ? LI.answer('go') : LI.menu()), show: () => !AV.drive && !!LI.rig && !!LI.rig.root.parent }; W.T.push(T) }
const bark = (n) => { if (!AV.audio || !AV.audio.blip) return; for (let i = 0; i < (n || 1); i++) setTimeout(() => { AV.audio.blip(720 + Math.random() * 120, .07, 'square', .05); setTimeout(() => AV.audio.blip(520, .06, 'sawtooth', .04), 50) }, i * 230) };
LI.bark = bark;
LI.menu = function () { const nm = esc(S().name || 'Lila'), p = AV.panel('cmp', '<h3>🐾 ' + nm + '</h3><p>' + tr('Your tiny black-and-tan dachshund. She goes everywhere with you and sniffs out jobs, friends and things to do.', 'Tu pequeña salchicha negra y fuego. Va contigo a todas partes y olfatea trabajos, amigos y cosas que hacer.') + '</p><div class="lwBtns">' +
  '<button data-l="pet">🤲 ' + tr('Pet her', 'Acariciarla') + '</button><button data-l="treat">🦴 ' + tr('Give a treat', 'Darle un premio') + '</button><button data-l="fetch">🎾 ' + tr('Play fetch', 'Tirar la pelota') + '</button><button data-l="sit">🪑 ' + tr('Sit!', '¡Sienta!') + '</button><button data-l="find">👃 ' + tr('Find something to do', 'Busca algo que hacer') + '</button><button data-l="savedPanel">🔖 ' + tr('Saved sniffs', 'Olfateos guardados') + ' (' + later().length + ')</button>' + '<p style="margin:8px 0 2px;font-size:13px">' + tr('She goes sniffing on her own:', 'Olfatea por su cuenta:') + ' <select id="v5LF"><option value="1">' + tr('often', 'a menudo') + '</option><option value="0.5">' + tr('sometimes', 'a veces') + '</option><option value="0">' + tr('only when I ask', 'solo si se lo pido') + '</option></select> <label><input id="v5LM" type="checkbox"' + (S().marker !== false ? ' checked' : '') + '> ' + tr('GPS marker', 'Marcador GPS') + '</label></p>' + '<button data-close>' + tr('Close', 'Cerrar') + '</button></div>');
  p.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { AV.closePanel('cmp'); LI[b.dataset.l]() }); const fs = p.querySelector('#v5LF'); if (fs) { fs.value = String(freq()); fs.onchange = () => LI.setFreq(+fs.value) } const mk = p.querySelector('#v5LM'); if (mk) mk.onchange = () => { S().marker = mk.checked; AV.save && AV.save() } };
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const emit = (e, d) => { try { AV.mis && AV.mis.emit && AV.mis.emit(e, d) } catch (x) { } };
LI.pet = function () { LI.stats.pets++; emit('lila_pet'); A.happy = 1; A.hop = .06; A.tilt = .35; LI.state = 'follow'; const s = S(); s.mood = Math.min(1, (s.mood || .7) + .08); bark(1); AV.toast('🐾 ' + tr('Lila wiggles from nose to tail.', 'Lila se menea de la nariz a la cola.')) };
LI.treat = function () { A.happy = 1; A.hop = .08; LI.state = 'sit'; D.sitT = 4; if ((S().mood || .7) > .95 && Math.random() < .45) setTimeout(() => { if (LI.state === 'sit') LI.zoomies() }, 2600); const s = S(); s.mood = 1; bark(2); AV.toast('🦴 ' + tr('Sit… good girl! Treat gone in one crunch.', 'Sienta… ¡buena chica! El premio desaparece de un mordisco.')) };
LI.sit = function () { LI.state = 'sit'; D.sitT = 10; A.tilt = -.3; AV.toast('🐕 ' + tr('Lila sits and looks up at you.', 'Lila se sienta y te mira.')) };
LI.fetch = function () { const W = AV.W, R = LI.rig; if (!W || !R) return; const P = AV.P; let d = 11; let bx, bz; for (; d > 3; d -= 2) { bx = P.x - Math.sin(P.yaw) * d; bz = P.z - Math.cos(P.yaw) * d; if (ground(W, bx, bz) !== null && AV.isFree(W, bx, bz, .2)) break }
  if (d <= 3) return AV.toast(tr('No room to throw here.', 'Aquí no hay sitio para tirarla.')); LI.stats.fetches++; D.fetch = { x0: P.x, z0: P.z, x: bx, z: bz, t: 0, phase: 'fly' }; R.ball.visible = true; LI.state = 'bow'; bark(2) };
LI.find = () => LI.discover(true);
LI.release = function () { D.sitT = 0; LI.state = 'follow' };
LI.stay = function (st, secs) { LI.state = st || 'stand'; D.sitT = secs || 8 };   /* hold a pose (photos, tricks, cut-scenes) */
/* ---------- discovery 5.0: she ALERTS you, then LEADS you there, and the place is named when you arrive ----------
   Owner's playtest: "when the game says Lila found something I frequently cannot tell what she discovered or where I should go".
   Flow:  sniff -> ALERT (she stops, points her nose at it, a small card names it with distance + direction; nothing modal)
          E (or "Follow her") -> LEAD: she trots ahead along a real route, stops and looks back if you fall behind, a soft paw
             beacon floats over the spot, optional GPS marker (her menu: Map marker on/off)
          you arrive -> ARRIVAL card: what it is + its own action button (talk / enter / play), "Good girl!" treat
          "Later" or simply ignoring the alert -> saved in "Lila's saved sniffs" (her menu, the 🔍 Find panel and the map)
          "Not now" -> dropped for today, and she waits longer before the next one (2 x "not now" in a row = she only sniffs when asked)
   Her frequency (menu): often / sometimes / only when I ask.  Global interruption budget: AV.interrupt (v5_opps.js). */
const KIND = { mis: ['❗', 'someone with a job for you', 'alguien con un trabajo para ti'], shop: ['🛍️', 'a shop or service', 'una tienda o servicio'], act: ['🎯', 'something to do', 'algo que hacer'], place: ['🟡', 'a place worth a look', 'un lugar que merece la pena'] };
const kindOf = lab => /shop|store|buy|menu|café|cafe|bar|market|eat|drink|order|records|bakery|tienda|comprar|carta|mercado|pedir|bebe|come/i.test(lab) ? 'shop' : /play|game|court|pool|karaoke|dance|ride|swim|dive|jam|dj|photo|skate|arcade|jugar|bailar|bucear|partida/i.test(lab) ? 'act' : 'place';
const dirWord = (dx, dz) => { const P = AV.P, a = Math.atan2(dx, dz), rel = Math.atan2(Math.sin(a - P.yaw - Math.PI), Math.cos(a - P.yaw - Math.PI)), d = Math.abs(rel); return d < .5 ? tr('straight ahead', 'todo recto') : d > 2.6 ? tr('behind you', 'detrás de ti') : rel > 0 ? tr('to your left', 'a tu izquierda') : tr('to your right', 'a tu derecha') };
const freq = () => { const f = S().freq; return f == null ? 1 : f };   /* 1 often, .5 sometimes, 0 only when asked */
const later = () => (S().later = S().later || []);
const keyOf = (w, c) => w + ':' + Math.round(c.x) + ',' + Math.round(c.z);
function candidates(W, fresh) { const P = AV.P, seen = S().seen || (S().seen = {}), M = AV.mis, cands = [], ok = c => !fresh || !seen[keyOf(W.id, c)];
  if (M && M.defs) for (const id of Object.keys(M.defs)) { const d = M.defs[id]; if (d.w && d.w !== W.id) continue; let av = false; try { av = M.available(id) } catch (e) { } if (!av) continue;
    const giver = typeof d.giver === 'string' ? d.giver : null; const t = W.T.find(t => t.npc && giver && t.npc.id === giver); if (!t) continue; const dd = Math.hypot(t.x - P.x, t.z - P.z); if (dd < 4 || dd > 60) continue;
    const c = { x: t.x, z: t.z, d: dd, kind: 'mis', id, who: giver, label: (AV.NPCS[giver] && AV.NPCS[giver].name || giver) + ': ' + (d.title ? (Array.isArray(d.title) ? tr(d.title[0], d.title[1]) : d.title) : '') }; if (ok(c)) cands.push(c) }
  if (!cands.length) for (const t of W.T) { if (t.npc || t.lwCrime || t.lila || t.being || !isFinite(t.x)) continue; if (t.show) { try { if (!t.show()) continue } catch (e) { continue } } let lab = ''; try { lab = typeof t.label === 'function' ? t.label() : (t.label || '') } catch (e) { } if (!lab || /Steal|Robar|Leave|Salir|go in|Entrar|portal|Portal/i.test(lab)) continue;
    const dd = Math.hypot(t.x - P.x, t.z - P.z); if (dd < 6 || dd > 45) continue; const label = lab.replace(/^E\s*[—:-]\s*/, ''), c = { x: t.x, z: t.z, d: dd, kind: kindOf(label), label }; if (ok(c)) cands.push(c) }
  return cands }
LI.discover = function (asked) { const W = AV.W; if (!W || AV.drive) return false; const cands = candidates(W, true);
  if (!cands.length) { if (asked) { LI.state = 'sniff'; setTimeout(() => { if (LI.state === 'sniff') LI.state = 'follow' }, 2500); AV.toast('👃 ' + tr('Lila sniffs around… nothing new right here. Try another street!', 'Lila olfatea… aquí no hay nada nuevo. ¡Prueba otra calle!')) } return false }
  cands.sort((a, b) => (a.kind === b.kind ? a.d - b.d : a.kind === 'mis' ? -1 : b.kind === 'mis' ? 1 : a.d - b.d)); const c = cands[Math.floor(Math.random() * Math.min(3, cands.length))];
  c.w = W.id; S().seen[keyOf(W.id, c)] = AV.S.day; LI.stats.discovered++; bark(1);
  if (asked) LI.lead(c); else alertFor(c); return c };
/* ALERT: she stops, points, a small card; E = follow */
let card = null;
function cardEl() { if (card) return card; const css = document.createElement('style'); css.textContent = '#v5Lila{position:fixed;left:50%;bottom:205px;transform:translateX(-50%);z-index:40;max-width:min(520px,92vw);background:rgba(24,16,10,.88);color:#fff;border:1px solid #c8844a;border-radius:12px;padding:9px 12px;font:14px/1.35 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.4);display:none}#v5Lila b{color:#ffcf8a}#v5Lila .k{opacity:.75;font-size:12px}#v5Lila .row{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}#v5Lila button{background:#3a2616;color:#fff;border:1px solid #c8844a;border-radius:8px;padding:4px 9px;font:13px system-ui,sans-serif;cursor:pointer}#v5Lila button:hover{background:#5a3a20}';
  document.head.appendChild(css); card = document.createElement('div'); card.id = 'v5Lila'; document.body.appendChild(card); return card }
function hideCard() { if (card) card.style.display = 'none' }
function alertFor(c) { D.alert = { c, t: 0 }; LI.state = 'point'; D.sitT = 0; A.tilt = .3; A.happy = .5;
  const k = KIND[c.kind] || KIND.place, P = AV.P, el = cardEl(), dist = Math.round(Math.hypot(c.x - P.x, c.z - P.z));
  el.innerHTML = '🐾 <b>' + esc(S().name || 'Lila') + tr(' caught a scent', ' ha olido algo') + '</b> — ' + k[0] + ' ' + tr(k[1], k[2]) + ': <b>' + esc(c.label) + '</b> · ' + dist + ' m ' + dirWord(c.x - P.x, c.z - P.z) +
    '<div class="row"><button data-a="go">🐾 ' + tr('Follow her (E)', 'Seguirla (E)') + '</button><button data-a="later">🔖 ' + tr('Later', 'Luego') + '</button><button data-a="no">✕ ' + tr('Not now', 'Ahora no') + '</button></div><div class="k">' + tr('Ignore it and she saves it for later.', 'Si lo ignoras, lo guarda para luego.') + '</div>';
  el.style.display = 'block'; el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => LI.answer(b.dataset.a));
  AV.interrupt && AV.interrupt.note('lila') }
LI.answer = function (a) { const al = D.alert; if (!al) return; D.alert = null; hideCard(); LI.state = 'follow'; const c = al.c;
  if (a === 'go') { S().noStreak = 0; LI.lead(c) }
  else if (a === 'later' || a === 'ignore') { LI.saveLater(c); if (a === 'later') AV.toast('🔖 ' + tr('Saved in Lila’s sniffs (her menu, 🔍 Find, map).', 'Guardado en los olfateos de Lila (su menú, 🔍 Buscar, mapa).')) }
  else { S().noStreak = (S().noStreak || 0) + 1; D.nextDisc = Math.max(D.nextDisc, 240 * S().noStreak); AV.interrupt && AV.interrupt.declined('lila');
    if (S().noStreak >= 2 && freq() > 0) { S().freq = 0; AV.toast('🐾 ' + tr('Got it: Lila will only go sniffing when you ask (her menu changes this).', 'Entendido: Lila solo olfateará cuando se lo pidas (en su menú puedes cambiarlo).')) } }
  AV.save && AV.save() };
LI.saveLater = function (c) { const L = later(), w = c.w || (AV.W && AV.W.id), k = keyOf(w, c); if (L.some(x => keyOf(x.w, x) === k)) return; L.unshift({ w, x: Math.round(c.x * 10) / 10, z: Math.round(c.z * 10) / 10, kind: c.kind, label: c.label, id: c.id || null, who: c.who || null, day: AV.S.day }); if (L.length > 12) L.length = 12; AV.save && AV.save() };
LI.forget = function (i) { later().splice(i, 1); AV.save && AV.save() };
/* LEAD: route, beacon, optional marker */
let beacon = null;
function beaconAt(x, z) { const W = AV.W; if (!W || !W.ctx) return; if (!beacon) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xffcf8a, transparent: true, opacity: .85, depthWrite: false }), pad = new THREE.Mesh(new THREE.CircleGeometry(.32, 20), m);
    pad.rotation.x = -Math.PI / 2; g.add(pad); for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.CircleGeometry(.13, 14), m); t.rotation.x = -Math.PI / 2; t.position.set((i - 1.5) * .2, 0, -.36 - (i === 0 || i === 3 ? 0 : .1)); g.add(t) }
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.25, 40), new THREE.MeshBasicMaterial({ color: 0xffcf8a, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.name = 'ring';
    beacon = { g, ring, paw: g }; beacon.root = new THREE.Group(); beacon.root.add(g); beacon.root.add(ring); g.rotation.x = Math.PI / 2; g.rotation.order = 'YXZ' }
  if (beacon.root.parent !== W.ctx.group) W.ctx.group.add(beacon.root); const y = ground(W, x, z) || 0; beacon.root.position.set(x, y, z); beacon.y0 = y; beacon.root.visible = true }
function beaconOff() { if (beacon && beacon.root.parent) beacon.root.parent.remove(beacon.root) }
LI.lead = function (c) { const W = AV.W; if (!W) return; if (c.w && c.w !== W.id) { AV.toast('🐾 ' + tr('That sniff is in another world: ', 'Ese olfateo está en otro mundo: ') + c.w); return }
  let path = [[c.x, c.z]]; try { if (AV.path && AV.path.route) path = AV.path.route(W, { x: D.x, z: D.z }, { x: c.x, z: c.z }) || path } catch (e) { }
  D.lead = { c, path: path.slice(), wait: 0, barkT: 0, t: 0 }; D.poi = null; LI.state = 'lead'; D.sitT = 0; A.happy = .8; bark(2); beaconAt(c.x, c.z);
  if (S().marker !== false && AV.minimap && AV.minimap.setDest) { const t0 = AV.toast; AV.toast = () => { }; try { AV.minimap.setDest(c.x, c.z, '🐾 ' + c.label) } finally { AV.toast = t0 } }
  AV.toast('🐾 ' + tr('Follow Lila → ', 'Sigue a Lila → ') + c.label); LI.lastFound = c };
LI.stopLead = function () { D.lead = null; beaconOff(); if (LI.state === 'lead') LI.state = 'follow' };
/* ARRIVAL: you are there together */
function arrive(c) { const W = AV.W; D.lead = null; beaconOff(); bark(3); if (c.gig) { A.happy = 1; LI.state = 'sit'; D.sitT = 5; return } emit('lila_found', c.kind); A.happy = 1; A.hop = .06; LI.state = 'sit'; D.sitT = 7; LI.stats.arrivals = (LI.stats.arrivals || 0) + 1;
  const L = later(), k = keyOf(W.id, c), i = L.findIndex(x => keyOf(x.w, x) === k); if (i >= 0) L.splice(i, 1);
  if (AV.minimap && AV.minimap.dest && /^🐾/.test(AV.minimap.dest.name || '')) AV.minimap.clearDest();
  let t = null; for (const x of W.T) { if (x.lila || !isFinite(x.x)) continue; const d = Math.hypot(x.x - c.x, x.z - c.z); if (d < 2.5 && (!t || d < t.d)) t = { t: x, d } } t = t && t.t;
  if (!t && c.who) t = W.T.find(x => x.npc && x.npc.id === c.who); let act = '';
  try { act = t ? (typeof t.label === 'function' ? t.label() : t.label || '') : '' } catch (e) { } act = String(act).replace(/^E\s*[—:-]\s*/, '');
  const k2 = KIND[c.kind] || KIND.place, p = AV.panel('cmp', '<h3>🐾 ' + tr('Here it is!', '¡Aquí está!') + '</h3><p>' + k2[0] + ' <b>' + esc(c.label) + '</b></p><p>' + (c.kind === 'mis' ? tr('Lila sits right next to them, wagging: they have a job for you.', 'Lila se sienta a su lado moviendo la cola: tienen un trabajo para ti.') : tr('Lila sits by it, tail going, very proud of herself.', 'Lila se sienta al lado, moviendo la cola, muy orgullosa.')) + '</p><div class="lwBtns">' +
    (t ? '<button data-v="do">▶ ' + esc(act || tr('Have a look', 'Echar un vistazo')) + '</button>' : '') + '<button data-v="treat">🦴 ' + tr('Good girl! (treat)', '¡Buena chica! (premio)') + '</button><button data-close>' + tr('Close', 'Cerrar') + '</button></div>');
  const b = p.querySelector('[data-v="do"]'); if (b) b.onclick = () => { AV.closePanel('cmp'); try { t.fn() } catch (e) { console.warn(e) } };
  const tb = p.querySelector('[data-v="treat"]'); if (tb) tb.onclick = () => { AV.closePanel('cmp'); LI.treat() } }
LI._arrive = arrive;
/* her saved sniffs */
LI.savedPanel = function () { const L = later(), w = AV.W && AV.W.id, P = AV.P, nm = id => { const d = AV.worldDefs && AV.worldDefs[id]; return d && d.name ? (Array.isArray(d.name) ? tr(d.name[0], d.name[1]) : d.name) : id };
  const rows = L.map((c, i) => '<div style="margin:5px 0">' + (KIND[c.kind] || KIND.place)[0] + ' <b>' + esc(c.label) + '</b> <span style="opacity:.7">· ' + (c.w === w ? Math.round(Math.hypot(c.x - P.x, c.z - P.z)) + ' m' : esc(nm(c.w))) + '</span><br>' + (c.w === w ? '<button data-g="' + i + '">🐾 ' + tr('Take me there', 'Llévame') + '</button> ' : '') + '<button data-f="' + i + '">✕ ' + tr('Forget', 'Olvidar') + '</button></div>').join('');
  const p = AV.panel('cmp', '<h3>🔖 ' + tr('Lila’s saved sniffs', 'Olfateos guardados de Lila') + '</h3>' + (rows || '<p>' + tr('Nothing saved. When she finds something and you are busy, it lands here.', 'Nada guardado. Si encuentra algo y estás ocupado, aparece aquí.') + '</p>') + '<div class="lwBtns"><button data-close>' + tr('Close', 'Cerrar') + '</button></div>');
  p.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { AV.closePanel('cmp'); const c = L[+b.dataset.g]; if (c) LI.lead(c) });
  p.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { LI.forget(+b.dataset.f); LI.savedPanel() }) };
LI.setFreq = f => { S().freq = f; S().noStreak = 0; AV.save && AV.save() };

/* ---------- per frame ---------- */
const tick = dt => { const W = AV.W; dt = Math.min(dt || .016, .1); if (!W || !AV.running || !W.ctx) return; const s = S(); if (!s) return;
  if (s.off) { LI.hide(); return } if (!LI.rig || LI.rig.root.parent !== W.ctx.group) { if (!AV.drive) LI.show(); if (!LI.rig || LI.rig.root.parent !== W.ctx.group) return }
  const R = LI.rig, P = AV.P, t = AV.now();
  if (AV.drive) { R.root.visible = false; D.rode = true; return } if (D.rode) { D.rode = false; D.after = 3.5; spawnNear(W, false); LI.state = 'follow'; A.hop = .06; bark(1) } if (D.after > 0) { D.after -= dt; if (Math.hypot(P.x - D.x, P.z - D.z) > 3) spawnNear(W, false) } R.root.visible = true;
  const pd = Math.hypot(P.x - D.x, P.z - D.z), pv = Math.hypot(P.vx || 0, P.vz || 0);
  if (pd > (LI.state === 'explore' ? 90 : 32)) { spawnNear(W, true); LI.stats.teleports++ }
  /* decide where to go */
  let tx = null, tz = null, stopAt = 0, want = 0;
  if (D.fetch) { const f = D.fetch; f.t += dt;
    if (f.phase === 'fly') { const k = Math.min(1, f.t / .9); R.ball.position.set(f.x0 + (f.x - f.x0) * k, (ground(W, f.x, f.z) || 0) + .05 + Math.sin(k * Math.PI) * 2.2, f.z0 + (f.z - f.z0) * k); if (k >= 1) { f.phase = 'chase'; LI.state = 'follow' } else LI.state = 'bow' }
    if (f.phase === 'chase') { tx = f.x; tz = f.z; stopAt = .15; want = 6; if (Math.hypot(D.x - f.x, D.z - f.z) < .3) { f.phase = 'back'; A.happy = 1 } }
    if (f.phase === 'back') { tx = P.x; tz = P.z; stopAt = 1.1; want = 5; R.root.updateMatrixWorld(true); R.ball.position.copy(new THREE.Vector3(0, -.012, .125).applyMatrix4(R.head.matrixWorld));
      if (pd < 1.3) { f.phase = 'drop'; f.t = 0; LI.state = 'sit'; D.sitT = 2 } }
    if (f.phase === 'drop') { R.ball.position.y = Math.max((ground(W, D.x, D.z) || 0) + .03, R.ball.position.y - dt * 2); if (f.t > .6) { D.fetch = null; R.ball.visible = false; bark(1); A.happy = 1; emit('lila_fetch'); AV.toast('🎾 ' + tr('Lila drops the ball at your feet. Again?', 'Lila deja la pelota a tus pies. ¿Otra vez?')) } } }
  else if (LI.state === 'lead' && D.lead) { const L = D.lead, c = L.c; L.t += dt; while (L.path.length > 1 && Math.hypot(L.path[0][0] - D.x, L.path[0][1] - D.z) < 1.6) L.path.shift();
    const dTgt = Math.hypot(D.x - c.x, D.z - c.z), pT = Math.hypot(P.x - c.x, P.z - c.z);
    if (pT < 4.5 && dTgt < 6) { arrive(c) }
    else if (pd > 9 && dTgt > 2) { /* you fell behind: stop, look back, bark now and then */ want = 0; LI._lookAt = null; L.wait += dt; L.barkT -= dt; if (L.barkT <= 0) { L.barkT = 4; bark(1); A.tilt = .35 } if (L.wait > 90 || pd > 70) { LI.stopLead(); LI.saveLater(c); AV.toast('🔖 ' + tr('Lila gave up waiting and saved it for later.', 'Lila se cansó de esperar y lo guardó para luego.')) } }
    else { L.wait = 0; const wp = L.path[0] || [c.x, c.z]; tx = wp[0]; tz = wp[1]; stopAt = L.path.length > 1 ? .2 : 1.1; want = Math.max(2.2, Math.min(6, pv + (pd < 4 ? 1.4 : .4))); if (dTgt < 1.4) want = 0 } }
  else if (LI.state === 'point' && D.alert) { const c = D.alert.c; D.alert.t += dt; LI._lookAt = { x: c.x, z: c.z }; want = 0; tx = null;
    if (D.alert.t > 16 || pd > 25) { LI._lookAt = null; LI.answer('ignore') } }
  else if (LI.state === 'greet' && D.greet) { const g = D.greet; g.t += dt; tx = g.x; tz = g.z; stopAt = .9; want = 3.2; if (g.t > 9 || pd > 14) { D.greet = null; LI.state = 'follow' } else if (Math.hypot(D.x - g.x, D.z - g.z) < 1.2) { if (!g.sat) { g.sat = 1; A.happy = 1; A.tilt = .3; bark(1); LI._lookAt = { x: g.lx, z: g.lz } } want = 0; if (g.t > 6) { D.greet = null; LI._lookAt = null; LI.state = 'follow' } } }
  else if (LI.state === 'zoom' && D.zoom > 0) { D.zoom -= dt; const a = AV.now() * 2.6; tx = P.x + Math.sin(a) * 2.4; tz = P.z + Math.cos(a) * 2.4; stopAt = .1; want = 6.5; A.happy = 1; if (D.zoom <= 0) LI.state = 'follow' }
  else if (LI.state === 'explore' && D.poi) { tx = D.poi.x; tz = D.poi.z; stopAt = 1.2; want = 4.5; if (Math.hypot(D.x - tx, D.z - tz) < 1.5) { const c = D.poi; D.poi = null; arrive(c) } else if (pd > 80) { D.poi = null; LI.state = 'follow' } }
  else { const side = .9, back = 1.5, a = P.yaw; tx = P.x + Math.sin(a) * back + Math.cos(a) * side; tz = P.z + Math.cos(a) * back - Math.sin(a) * side; stopAt = .35;
    const d0 = Math.hypot(tx - D.x, tz - D.z); want = d0 < .6 ? 0 : Math.min(6.2, .8 + d0 * 1.4) }
  /* states while she is not moving */
  if (D.sitT > 0) { D.sitT -= dt; if (D.sitT <= 0 && /^(sit|stand|lie|bow|sniff)$/.test(LI.state)) LI.state = 'follow' }
  const busy = /^(explore|lead|point|greet|zoom)$/.test(LI.state); if (!busy) LI._lookAt = null;
  if (pv < .2 && !D.fetch && !busy) D.idleT += dt; else D.idleT = 0;
  if (!D.fetch && !busy && D.sitT <= 0) LI.state = D.idleT > 26 ? 'lie' : D.idleT > 4 ? 'sit' : (Math.sin(t * .37) > .985 && want < .5 ? 'sniff' : (LI.state === 'sniff' && want < .5 ? 'sniff' : 'follow'));
  if (/^(sit|lie|bow|stand)$/.test(LI.state)) { if (!D.fetch && want > 2.5 && (D.sitT <= 0 || pd > 8)) { D.sitT = 0; LI.state = 'follow' } else if (false) LI.state = 'follow'; else want = 0 }
  /* move */
  let v = 0; if (tx != null && want > 0) { const dx = tx - D.x, dz = tz - D.z, d = Math.hypot(dx, dz); if (d > stopAt) { v = Math.min(want, d * 3); const step = Math.min(d - stopAt, v * dt), nx = D.x + dx / d * step, nz = D.z + dz / d * step;
      if (ground(W, nx, nz) !== null && AV.isFree(W, nx, nz, .15)) { D.x = nx; D.z = nz; D.stuck = 0 } else if (ground(W, D.x + dx / d * step, D.z) !== null && AV.isFree(W, D.x + dx / d * step, D.z, .15)) { D.x += dx / d * step } else if (ground(W, D.x, D.z + dz / d * step) !== null && AV.isFree(W, D.x, D.z + dz / d * step, .15)) { D.z += dz / d * step } else { D.stuck += dt; v = 0; if (D.stuck > 2.5) { D.stuck = 0; LI.stats.teleports++; if (LI.state === 'explore' && D.poi) { const c = D.poi; for (let k = 0; k < 10; k++) { const a = k * .63, x = c.x + Math.sin(a) * 1.3, z = c.z + Math.cos(a) * 1.3; if (ground(W, x, z) !== null && AV.isFree(W, x, z, .15)) { D.x = x; D.z = z; break } } } else spawnNear(W, true) } }
      const ty = Math.atan2(dx, dz); let dy = ty - D.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); LI._turn = dy; D.yaw += dy * Math.min(1, dt * 7) } }
  else { /* turn to face you (or what she is pointing at) while resting */ const lk = LI._lookAt || P, ty = Math.atan2(lk.x - D.x, lk.z - D.z); let dy = ty - D.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); LI._turn = dy * .3; if (Math.abs(dy) > .5 && LI.state !== 'lie') D.yaw += dy * Math.min(1, dt * 2.5) }
  D.v = ease(D.v, v, 8, dt); const gy = ground(W, D.x, D.z); R.root.position.set(D.x, gy == null ? R.root.position.y : gy, D.z); R.root.rotation.y = D.yaw;
  animate(R, dt, D.v, t); if (T) { T.x = D.x; T.z = D.z }
  /* discovery timer (on foot, no panel open, not in a guided step that moves her) */
  if (beacon && beacon.root.parent) { const b = beacon, k = AV.S.set && AV.S.set.reduce ? 0 : 1; b.g.position.y = 1.6 + Math.sin(t * 2) * .12 * k; b.g.rotation.y = t * .8 * k; b.ring.scale.setScalar(1 + Math.sin(t * 1.4) * .08 * k) }
  if (!LI.hold && !D.fetch && !busy && !(AV.blocking && AV.blocking())) { D.nextDisc -= dt * freq(); if (D.nextDisc <= 0) { D.nextDisc = 80 + Math.random() * 70; if ((pv > .3 || D.idleT < 30) && (!AV.interrupt || AV.interrupt.ok('lila'))) LI.discover(false) }
    /* being a dog: say hello to someone nearby while you stand around, zoomies when she is very happy */
    D.socT = (D.socT || 25) - dt; if (D.socT <= 0 && D.idleT > 5 && D.idleT < 40) { D.socT = 35 + Math.random() * 40; const n = W.T.find(x => (x.npc || x.being) && isFinite(x.x) && Math.hypot(x.x - P.x, x.z - P.z) < 7 && Math.hypot(x.x - P.x, x.z - P.z) > 1.5);
      if (n) { const a = Math.atan2(P.x - n.x, P.z - n.z); D.greet = { x: n.x + Math.sin(a) * .9, z: n.z + Math.cos(a) * .9, lx: n.x, lz: n.z, t: 0 }; LI.state = 'greet'; LI.stats.greets = (LI.stats.greets || 0) + 1 } } } };
LI.zoomies = function (secs) { D.zoom = secs || 3.2; LI.state = 'zoom'; bark(2) };
(AV.frameFns = AV.frameFns || []).push(tick);
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); D.fetch = null; D.poi = null; if (D.alert) { LI.saveLater(D.alert.c); D.alert = null; hideCard() } D.lead = null; D.greet = null; beacon = null; LI._lookAt = null; LI.state = 'follow'; if (LI.rig) { LI.rig.ball.visible = false; if (LI.rig.root.parent) LI.rig.root.parent.remove(LI.rig.root); if (LI.rig.ball.parent) LI.rig.ball.parent.remove(LI.rig.ball) } T = null; setTimeout(() => { if (AV.W === W && !AV.drive) { LI.show(); A.hop = .07; A.happy = .7 } }, 900) } }
})(window.AV);
