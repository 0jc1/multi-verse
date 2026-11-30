/* APEVERSE 3.2 - gta_police.js : GTA-style pursuit on top of lw_police.js (wanted stars, officers on foot, arrest, hospital).
   - Pursuit cars: 2 ★ one unit, 3 ★ two, 4 ★ three, 5 ★ four (x the city's police strength).  They route over the city's road graph
     (the street-life lanes, or Madrid's grid) and switch to direct pursuit when they see you; they rubber-band back in if you
     get far ahead.  Light bars flash red / blue, the nearest one carries the siren.
   - They RAM: a hit wears your vehicle down (smoke, then the engine dies) and knocks your speed; ramming them back adds a star.
   - Boxed in: stopped (or nearly) with a unit within 7 m for 2.5 s while riding = BUSTED.
   - 4 ★+: officers on foot open fire when they have a line of sight (tracers + muzzle flash, non-graphic; ~7-12 ❤ per hit, harder
     to hit you at speed).  5 ★: the pursuit cars shoot too, and a helicopter follows you with a searchlight (it keeps spotting you
     unless you are indoors).  4 ★+: roadblocks (two cars across the road ahead of you).
   - BUSTED -> released at the city's police station (a real walk-in building with a front desk), fine paid, stolen rides impounded.
     KNOCKED OUT (health 0) -> the hospital, as before.
   LW.pursuit = { units, roadblocks, heli, stats }, LW.station[worldId] = { W, name, front, counter } */
'use strict';
(function (AV) {
const tr = AV.tr, LW = AV.LW, PO = LW && LW.police, G = AV.gta, CY = AV.city;
if (!LW || !PO || !G) { console.warn('gta_police: missing deps'); return }
const L = LW.L, say = LW.say, TAU = Math.PI * 2;
const PU = LW.pursuit = { units: [], rb: [], heli: null, stats: { units: 0, rams: 0, shots: 0, hits: 0, roadblocks: 0, busts: 0, routes: 0 } };
LW.station = LW.station || {};
const STR = { amsterdam: 1, madrid: 1, barcelona: 1, sevilla: 1, cadiz: .9, paris: 1.1, vienna: 1.1, tokyo: 1.3, chiang_mai: .8, pai: .6, koh_tao: .6, rio: 1, oaxaca: .9, ape_town: .7, astro9: 1.2, chefchaouen: .8 };
const POLCOL = { amsterdam: 0xf2f2f2, madrid: 0xf2f2f2, chiang_mai: 0x2a2a3a, pai: 0x2a2a3a, koh_tao: 0x2a2a3a, tokyo: 0xf2f2f2, ape_town: 0x6a2a8a, paris: 0xf2f2f2, vienna: 0xf2f2f2 };
const STN = { amsterdam: 'Politiebureau Centrum', madrid: 'Comisaría Centro', barcelona: 'Comissaria Mossos', sevilla: 'Comisaría Triana', cadiz: 'Comisaría de Cádiz', chiang_mai: 'สถานีตำรวจ Chang Phueak', pai: 'Pai Police Box', koh_tao: 'Koh Tao Police', tokyo: '交番 Shibuya Koban', paris: 'Commissariat du 6e', vienna: 'Polizeiinspektion Innere Stadt', rio: 'Delegacia Copacabana', oaxaca: 'Policía Municipal', ape_town: 'Ape Patrol HQ', chefchaouen: 'Commissariat Chefchaouen', astro9: 'Station Security Deck' };
const want = s => s < 2 ? 0 : Math.max(1, Math.round([0, 0, 1, 2, 3, 4][s] * (STR[AV.W && AV.W.id] || 1)));
const net = () => G.net || (AV.traffic && AV.traffic.net) || null;
const blip = (f, d, w, v) => AV.audio && AV.audio.blip && AV.audio.blip(f, d, w, v);
const riding = () => AV.act && AV.act.cur && AV.act.cur.id === 'ride';
/* line of sight on the ground plane (walls block) */
function los(W, x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 2); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (W.surface(x, z) === null || !AV.isFree(W, x, z, .05)) return false } return true }
PU.los = los;

/* ---------- route over the road graph (Dijkstra on the junction nodes) ---------- */
function nearestNode(N, x, z) { let b = null, bd = 1e9; for (const n of N.nodes) { if (!n.out.length) continue; const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; b = n } } return b }
function route(N, a, b) { if (!a || !b) return null; if (a === b) return [b]; PU.stats.routes++; const dist = new Map([[a, 0]]), prev = new Map(), open = [a], done = new Set();
  while (open.length) { let bi = 0; for (let i = 1; i < open.length; i++) if (dist.get(open[i]) < dist.get(open[bi])) bi = i; const n = open.splice(bi, 1)[0]; if (n === b) break; if (done.has(n)) continue; done.add(n);
    for (const l of n.out) { const m = l.b, nd = dist.get(n) + (l.L || Math.hypot(m.x - n.x, m.z - n.z)); if (nd < (dist.has(m) ? dist.get(m) : 1e18)) { dist.set(m, nd); prev.set(m, n); open.push(m) } } }
  if (!prev.has(b)) return null; const out = []; for (let n = b; n && n !== a; n = prev.get(n)) out.unshift(n); return out }

/* ---------- pursuit units ---------- */
let mat = null;
function mkUnit(W) { const P = AV.P, N = net(); let sp = null;
  if (N) { const cand = N.nodes.filter(n => n.out.length && Math.hypot(n.x - P.x, n.z - P.z) > 55 && Math.hypot(n.x - P.x, n.z - P.z) < 120); if (cand.length) { const behind = cand.filter(n => (-Math.sin(P.yaw) * (n.x - P.x) - Math.cos(P.yaw) * (n.z - P.z)) < 0); const pool = behind.length ? behind : cand, n = pool[(Math.random() * pool.length) | 0]; sp = [n.x, n.z] } }
  if (!sp) { const a = Math.random() * TAU; sp = AV.safeSpot(W, P.x + Math.cos(a) * 60, P.z + Math.sin(a) * 60) }
  mat = mat || CY.vehMat(null); const g = new THREE.Group(), col = POLCOL[W.id] || 0xf2f2f2, body = new THREE.Mesh(G.policeGeo(col), mat); g.add(body);
  const red = new THREE.Mesh(AV.G.box, new THREE.MeshBasicMaterial({ color: 0xff2030 })), blue = new THREE.Mesh(AV.G.box, new THREE.MeshBasicMaterial({ color: 0x2050ff })); red.scale.set(.52, .14, .32); blue.scale.copy(red.scale); red.position.set(-.32, 1.62, -.25); blue.position.set(.32, 1.62, -.25); g.add(red); g.add(blue);
  g.position.set(sp[0], W.surface(sp[0], sp[1]) || 0, sp[1]); W.ctx.group.add(g); const u = { g, red, blue, W, x: sp[0], z: sp[1], yaw: Math.atan2(P.x - sp[0], P.z - sp[1]), v: 0, r: 2.3, rt: null, rtT: -9, stuck: 0, rev: 0, ram: 0, shotT: 0, id: PU.stats.units++ };
  G.blockers.push(u); return u }
function dropUnit(u) { u.g.parent && u.g.parent.remove(u.g); const i = G.blockers.indexOf(u); if (i >= 0) G.blockers.splice(i, 1); if (u.siren) stopSiren(u.siren) }
function stopSiren(sr) { try { sr.s && sr.s.stop(); sr.g && sr.g.disconnect() } catch (e) { } }
function sync() { const W = AV.W; if (!W || !W.ctx) return; const n = want(PO.stars);
  while (PU.units.length > n) dropUnit(PU.units.pop());
  while (PU.units.length < n) PU.units.push(mkUnit(W));
  if (PO.stars >= 5 && !PU.heli) PU.heli = mkHeli(W); if (PO.stars < 5 && PU.heli) { PU.heli.g.parent && PU.heli.g.parent.remove(PU.heli.g); PU.heli = null }
  if (PO.stars < 4) clearRB() }
PU.clear = () => { for (const u of PU.units) dropUnit(u); PU.units.length = 0; clearRB(); if (PU.heli) { PU.heli.g.parent && PU.heli.g.parent.remove(PU.heli.g); PU.heli = null } };

function driveUnit(u, dt, now) { const W = u.W, P = AV.P, dx = P.x - u.x, dz = P.z - u.z, d = Math.hypot(dx, dz), N = net();
  if (d > 150) { /* rubber band: reappear on a street 60-110 m away, out of sight */ const nu = mkUnit(W); u.x = nu.x; u.z = nu.z; u.yaw = nu.yaw; dropUnit(nu); G.blockers.push(u); u.rt = null; u.v = 6; }
  const sees = d < 60 && los(W, u.x, u.z, P.x, P.z); u.sees = sees;
  let tx = P.x, tz = P.z;
  if (!sees || d > 40) { if (N && now - u.rtT > 1.2) { u.rtT = now; u.rt = route(N, nearestNode(N, u.x, u.z), nearestNode(N, P.x, P.z)) }
    while (u.rt && u.rt.length && Math.hypot(u.rt[0].x - u.x, u.rt[0].z - u.z) < 6) u.rt.shift(); if (u.rt && u.rt.length) { tx = u.rt[0].x; tz = u.rt[0].z } }
  else if (riding()) { const s = AV.act.cur, lead = Math.min(1.2, d / 14); tx = P.x - Math.sin(P.yaw) * (s.v || 0) * lead; tz = P.z - Math.cos(P.yaw) * (s.v || 0) * lead }
  const hy = Math.atan2(tx - u.x, tz - u.z); let dy = hy - u.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU;
  const vmax = Math.min(19.5, 11.5 + PO.stars * 1.6), close = d < 9 && !riding() ? Math.max(0, (d - 5) * 1.5) : 1e9; let target = Math.min(vmax * (1 - Math.min(.7, Math.abs(dy) / 2.2)), close);
  if (u.rev > 0) { u.rev -= dt; u.v += (-4 - u.v) * Math.min(1, dt * 3); u.yaw -= Math.sign(dy || 1) * 1.4 * dt }
  else { u.yaw += Math.max(-2.3 * dt, Math.min(2.3 * dt, dy)); u.v += (target - u.v) * Math.min(1, dt * (target < u.v ? 3 : 1.4)) }
  const fx = Math.sin(u.yaw), fz = Math.cos(u.yaw), nx = u.x + fx * u.v * dt, nz = u.z + fz * u.v * dt, px = nx + fx * 2.3 * Math.sign(u.v || 1), pz = nz + fz * 2.3 * Math.sign(u.v || 1);
  const free = W.surface(px, pz) !== null && AV.isFree(W, px, pz, .35) && !G.blockAt(px, pz, .2);
  if (free) { u.x = nx; u.z = nz; u.stuck = Math.max(0, u.stuck - dt) } else { u.v *= .3; u.stuck += dt; if (u.stuck > .7 && u.rev <= 0) { u.rev = .9; u.stuck = 0; u.rt = null } }
  u.g.position.set(u.x, W.surface(u.x, u.z) || 0, u.z); u.g.rotation.y = u.yaw;
  const fl = Math.floor(now * 5) % 2; u.red.visible = !!fl; u.blue.visible = !fl; return d }

/* ---------- roadblocks ---------- */
let rbT = 0;
function clearRB() { for (const r of PU.rb) { r.g.parent && r.g.parent.remove(r.g); for (const c of r.cb) { const i = r.W.cols.indexOf(c); if (i >= 0) r.W.cols.splice(i, 1) } const i = G.blockers.indexOf(r); if (i >= 0) G.blockers.splice(i, 1) } PU.rb.length = 0 }
function roadblock(W, now) { const N = net(), P = AV.P; if (!N) return; const f = [-Math.sin(P.yaw), -Math.cos(P.yaw)];
  const cand = N.nodes.filter(n => { const dx = n.x - P.x, dz = n.z - P.z, d = Math.hypot(dx, dz); return n.out.length >= 2 && d > 60 && d < 120 && (dx * f[0] + dz * f[1]) / d > .65 }); if (!cand.length) return;
  const n = cand[(Math.random() * cand.length) | 0], ln = n.inn && n.inn.length ? n.inn[0] : n.out[0], ax = ln.dx || 1, az = ln.dz || 0, g = new THREE.Group(), cb = [], w = Math.min(ln.w || 10, 12);
  for (const sd of [-1, 1]) { const x = n.x - az * sd * w * .22, z = n.z + ax * sd * w * .22, m = new THREE.Mesh(G.policeGeo(POLCOL[W.id] || 0xf2f2f2), mat || (mat = CY.vehMat(null))); m.position.set(x, W.surface(x, z) || 0, z); m.rotation.y = Math.atan2(-az, ax) + (sd > 0 ? 0 : Math.PI); g.add(m); cb.push([x - 1.9, x + 1.9, z - 1.9, z + 1.9]) }
  for (let k = -2; k <= 2; k++) { const x = n.x - ax * 4 - az * k * 1.3, z = n.z - az * 4 + ax * k * 1.3, cone = new THREE.Mesh(new THREE.ConeGeometry(.22, .7, 8), new THREE.MeshStandardMaterial({ color: 0xff6a1a, roughness: .6 })); cone.position.set(x, (W.surface(x, z) || 0) + .35, z); g.add(cone) }
  W.ctx.group.add(g); for (const c of cb) W.cols.push(c); const r = { g, cb, W, x: n.x, z: n.z, r: w / 2, t: now }; PU.rb.push(r); G.blockers.push(r); PU.stats.roadblocks++; AV.toast('🚧 ' + tr('Roadblock ahead!', '¡Control policial delante!')) }

/* ---------- helicopter ---------- */
function mkHeli(W) { const K = AV.kit, M = K.M, B = K.BG, g = new THREE.Group(), body = new THREE.Mesh(K.merge([[B.sph, 0x1a2a5a, M(0, 0, 0, 1.3, 1.1, 2.2)], [B.sph, 0x8ad8ff, M(0, .25, 1.3, .9, .7, .9)], [B.cyl, 0x1a2a5a, M(0, .2, -3, .22, 3, .22, Math.PI / 2, 0, 0)], [B.box, 0x1a2a5a, M(0, .8, -4.4, .1, 1.2, .6)], [B.box, 0x2a2a2a, M(-.8, -1.2, 0, .1, .1, 2.6)], [B.box, 0x2a2a2a, M(.8, -1.2, 0, .1, .1, 2.6)], [B.box, 0xff2030, M(0, -1, -1.6, .2, .2, .2), 1]]), K.floraMat(0, { rough: .4 })); g.add(body);
  const rotor = new THREE.Mesh(AV.G.box, new THREE.MeshBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: .55 })); rotor.scale.set(9, .05, .3); rotor.position.y = 1.35; g.add(rotor);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(4, 34, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = -17; g.add(beam);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(4.2, 24), new THREE.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: .22, depthWrite: false })); spot.rotation.x = -Math.PI / 2; W.ctx.group.add(spot);
  const P = AV.P; g.position.set(P.x + 60, (P.y || 0) + 36, P.z + 60); W.ctx.group.add(g); AV.toast('🚁 ' + tr('Police helicopter overhead!', '¡Helicóptero de la policía encima!')); return { g, rotor, beam, spot, W } }

/* ---------- shooting (4 ★+) ---------- */
const tracers = [];
function shoot(W, x, y, z, now) { const P = AV.P, py = (P.y || 0) + 1.2, sp = riding() ? Math.abs(AV.act.cur.v || 0) : Math.hypot(P.vx || 0, P.vz || 0), d = Math.hypot(P.x - x, P.z - z);
  const hitP = (riding() ? .3 : .45) * (1 - Math.min(.6, sp / 25)) * (d < 10 ? 1.25 : d > 22 ? .7 : 1), hit = Math.random() < hitP; PU.stats.shots++;
  const mx = hit ? 0 : (Math.random() - .5) * 3, mz = hit ? 0 : (Math.random() - .5) * 3, g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, y, z), new THREE.Vector3(P.x + mx, py + (hit ? 0 : Math.random()), P.z + mz)]), ln = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .9 }));
  const fl = new THREE.Mesh(AV.G.sph || new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffd060 })); fl.scale.setScalar(.18); fl.position.set(x, y, z); W.ctx.group.add(ln); W.ctx.group.add(fl); tracers.push({ o: [ln, fl], t: now });
  blip(1400, .04, 'square', .07); if (G.panic && Math.random() < .5) G.panic(P.x, P.z, 30); blip(140, .09, 'sawtooth', .09); if (hit) { PU.stats.hits++; const dmg = 7 + Math.random() * 5; LW.hurt(dmg, L('shot by the police', 'disparo de la policía')); if (riding() && G.isCar(AV.act.cur.rec.kind)) G.vehHit(dmg * .5, 'shot'); const fx = document.getElementById('gtaHit'); if (fx) { fx.style.opacity = .55; setTimeout(() => fx.style.opacity = 0, 140) } } }
{ const d = document.createElement('div'); d.id = 'gtaHit'; d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:29;opacity:0;transition:opacity .15s;box-shadow:inset 0 0 120px 40px rgba(200,0,0,.8)'; document.body.appendChild(d) }

/* ---------- per frame ---------- */
let bust = 0, warnT = 0, ramN = 0;
AV.frameFns.push(dt => { if (!AV.running || !AV.W || LW.CFG.police === false) return; dt = Math.min(dt || .016, .05); const now = AV.now(), W = AV.W, P = AV.P;
  for (let i = tracers.length - 1; i >= 0; i--) if (now - tracers[i].t > .09) { for (const o of tracers[i].o) { o.parent && o.parent.remove(o); o.geometry && o.geometry !== AV.G.sph && o.geometry.dispose() } tracers.splice(i, 1) }
  if (want(PO.stars) !== PU.units.length || (PO.stars >= 5) !== !!PU.heli || (PO.stars < 4 && PU.rb.length)) sync(); if (!PO.stars) { bust = 0; return }
  let nearest = null, nd = 1e9, boxed = false;
  for (const u of PU.units) { if (u.W !== W) continue; const d = driveUnit(u, dt, now); if (d < nd) { nd = d; nearest = u } if (u.sees) PO.lastSeen = now;
    /* ramming (both ways) */
    if (d < 3.6 && now - u.ram > 1.4) { u.ram = now; if (riding()) { const s = AV.act.cur, rel = Math.abs(u.v) + Math.abs(s.v || 0); if (rel > 4) { PU.stats.rams++; G.vehHit(6 + rel * .9, 'ram'); s.v *= .45; if (!G.isCar(s.rec.kind)) LW.hurt(6 + rel * .4, L('rammed', 'embestida')); blip(80, .2, 'triangle', .25); if (Math.abs(s.v || 0) > Math.abs(u.v) + 2 && ++ramN % 2 === 0) LW.setStars(Math.min(5, PO.stars + 1)) } } else if (Math.abs(u.v) > 5) { LW.hurt(10 + Math.abs(u.v), L('hit by a police car', 'atropello policial')); P.vx += Math.sin(u.yaw) * 6; P.vz += Math.cos(u.yaw) * 6 } }
    if (d < 6.5 && Math.abs(u.v) < 4) boxed = true;
    if (PO.stars >= 5 && u.sees && d < 26 && now - u.shotT > 1.6 + Math.random()) { u.shotT = now; shoot(W, u.x, (W.surface(u.x, u.z) || 0) + 1.4, u.z, now) } }
  /* siren on the nearest unit (or lw_police's own) */
  for (const u of PU.units) if (u !== nearest && u.siren) { stopSiren(u.siren); u.siren = null }
  if (nearest && !nearest.siren && PO.mkSiren) nearest.siren = PO.mkSiren(); if (nearest && nearest.siren && nearest.siren.g) { const sr = nearest.siren; sr.g.gain.value = Math.max(0, .5 - nd / 120) * ((AV.S.set && AV.S.set.vv) == null ? 1 : AV.S.set.vv); if (sr.p) { const dx = nearest.x - P.x, dz = nearest.z - P.z, rx = dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw); sr.p.pan.value = Math.max(-1, Math.min(1, -rx / 30)) } }
  /* busted while riding: boxed in and stopped */
  const sp = riding() ? Math.abs(AV.act.cur.v || 0) : 9; if (riding() && boxed && sp < 1.3) { bust += dt; if (now - warnT > 1.2) { warnT = now; AV.toast('🚔 ' + tr('"Out of the vehicle! Now!"', '"¡Fuera del vehículo! ¡Ya!"')) } if (bust > 3) { bust = 0; PU.stats.busts++; LW.arrest(false); return } } else bust = Math.max(0, bust - dt * 2);
  /* officers on foot shoot at 4 ★+ */
  if (PO.stars >= 4) for (const c of PO.cops) { if (c.W !== W) continue; const g = c.g.position, d = Math.hypot(P.x - g.x, P.z - g.z); if (d < 28 && d > 2 && now - (c.shotT || 0) > 1.4 + Math.random() * .9 && los(W, g.x, g.z, P.x, P.z)) { c.shotT = now; shoot(W, g.x, (g.y || 0) + 1.3, g.z, now) } }
  /* roadblocks */
  if (PO.stars >= 4 && riding() && now - rbT > 22 && PU.rb.length < 2) { rbT = now; roadblock(W, now) } for (let i = PU.rb.length - 1; i >= 0; i--) { const r = PU.rb[i]; if (now - r.t > 45 || Math.hypot(r.x - P.x, r.z - P.z) > 200) { const k = PU.rb.splice(i, 1)[0]; k.g.parent && k.g.parent.remove(k.g); for (const c of k.cb) { const j = W.cols.indexOf(c); if (j >= 0) W.cols.splice(j, 1) } const j2 = G.blockers.indexOf(k); if (j2 >= 0) G.blockers.splice(j2, 1) } }
  /* helicopter */
  const H = PU.heli; if (H && H.W === W) { const hp = H.g.position, tx = P.x + Math.sin(now * .3) * 8, tz = P.z + Math.cos(now * .3) * 8; hp.x += (tx - hp.x) * Math.min(1, dt * .6); hp.z += (tz - hp.z) * Math.min(1, dt * .6); hp.y += ((P.y || 0) + 34 - hp.y) * Math.min(1, dt); H.g.rotation.y = Math.atan2(P.x - hp.x, P.z - hp.z); H.rotor.rotation.y += dt * 28;
    const ins = LW.enclosed && LW.enclosed(W, P.x, P.z); H.beam.visible = H.spot.visible = !ins; H.spot.position.set(hp.x + (P.x - hp.x) * .9, (W.surface(P.x, P.z) || 0) + .05, hp.z + (P.z - hp.z) * .9); if (!ins) PO.lastSeen = now; if ((H.bt = (H.bt || 0) - dt) <= 0) { H.bt = .32; blip(38, .2, 'sawtooth', .03) } } });
/* player's vehicle cannot drive through police units / roadblocks */
{ const db0 = AV.dynBlock; AV.dynBlock = (x, z, r) => { for (const u of PU.units) if (Math.hypot(u.x - x, u.z - z) < 1.9 + (r || 0)) { u.ram = Math.min(u.ram, AV.now() - 1.5); return true } return !!(db0 && db0(x, z, r)) } }

/* ---------- busted: overlay + station ---------- */
LW.onArrest = function () { PU.clear(); const ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:rgba(10,20,80,.45);color:#fff;font:bold 64px Georgia,serif;letter-spacing:8px;text-shadow:0 0 14px #000;pointer-events:none'; ov.textContent = tr('BUSTED', 'DETENIDO'); document.body.appendChild(ov); setTimeout(() => ov.remove(), 1700) };
function buildStation(W) { if (LW.station[W.id] && LW.station[W.id].W === W) return; const IN = LW.interiors; if (!IN) return; const ar = W.arrivals[W.defaultArrival] || W.arrivals.default || Object.values(W.arrivals)[0], name = STN[W.id] || (W.name + ' Police');
  const b = IN.build(W, { name, kind: 'police', x: ar.x - 22, z: ar.z - 16 }); if (!b) { PU.stats.noStation = (PU.stats.noStation || 0) + 1; return } LW.station[W.id] = { W, name, front: b.front, counter: b.counter };
  const t = W.T.find(t2 => t2.lwInside && Math.hypot(t2.x - b.counter[0], t2.z - b.counter[1]) < .5); if (t) { t.label = () => '🚔 ' + name + (PO.stars ? tr(': turn yourself in (half fine)', ': entregarte (media multa)') : tr(': front desk', ': mostrador')); t.fn = () => { if (PO.stars) return LW.surrender(); AV.toast('🚔 ' + tr('"Nothing to report? Keep your nose clean out there."', '"¿Nada que denunciar? Pórtate bien ahí fuera."')) } }
  /* a parked patrol car out front: stealing it is a 3-star crime */
  try { const sp = AV.safeSpot(W, b.front[0] + 4, b.front[1] + 3); if (AV.isFree(W, sp[0], sp[1], 1.2)) { const col = POLCOL[W.id] || 0xf2f2f2, g = new THREE.Mesh(G.policeGeo(col), mat || (mat = CY.vehMat(null))); g.position.set(sp[0], W.surface(sp[0], sp[1]) || 0, sp[1]); W.ctx.group.add(g); const cb = [sp[0] - 1.2, sp[0] + 1.2, sp[1] - 2.3, sp[1] + 2.3]; W.cols.push(cb); let gone = false;
      W.T.push({ x: sp[0] + 1.7, z: sp[1], r: 2.4, show: () => !gone && !(AV.act && AV.act.cur), label: () => '🎭 ' + tr('Steal the patrol car (+3 ★)', 'Robar el coche patrulla (+3 ★)'), fn: () => { gone = true; g.parent && g.parent.remove(g); const i = W.cols.indexOf(cb); if (i >= 0) W.cols.splice(i, 1); const rec = AV.veh.rent('police', sp[0], sp[1], Math.PI, { price: 0, col, stand: 'stolen', ride: true }); if (rec) { rec.stolen = true; rec.hp = 120 } const fw = LW._forceWitness; LW._forceWitness = true; LW.crime(3, L('stealing a police car', 'robar un coche patrulla')); LW._forceWitness = fw; if (AV.mis) AV.mis.emit('steal', 'police') }, gta: true }) } } catch (e) { console.warn('station car', e) } }
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); PU.units.length = 0; PU.rb.length = 0; PU.heli = null; bust = 0; if (!W || !W.ctx || LW.CFG.police === false) return; setTimeout(() => { if (AV.W !== W) return; try { buildStation(W) } catch (e) { console.warn('station', e) } }, 2900) } }
})(window.AV);
