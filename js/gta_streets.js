/* APEVERSE 3.2 - gta_streets.js : STREET LIFE. Living traffic in every city, steal anything on wheels, a GTA-style chase camera,
   vehicle damage.  (Madrid keeps its traffic-light grid from traffic.js; its cars can be stolen too.)
   - Road graph from each world's W.mapRoads (any angle): roads are split where they cross, endpoints snap into junctions, every
     edge is checked against walls / water before cars may use it.  Two lanes per edge (right-hand traffic; LEFT-hand in Thailand
     and Japan).  Dead ends get a U-turn.  Junctions are reserved first-come-first-served, so cars never drive through each other.
   - Cars follow the car ahead (any car in a cone in front, so turns and junctions work too), stop for you, your vehicle, crowds and
     ambient people, honk when you stand in the road.  A streaming pool (Low 10 / Medium 22 / High 34) lives in a bubble around you.
   - Regional fleets: tuk-tuks + red songthaews + scooters + pickups in Thailand, bikes + small cars in Amsterdam, psychedelic
     paint in Ape Town...  One instanced draw call per vehicle type.
   - STEAL ANYTHING: walk up to a car / scooter / bike in traffic (slower than ~25 km/h) -> "🎭 Jack it" (E): the driver jumps out
     and runs, you take the wheel.  Parked vehicles line the streets of every city -> "🎭 Steal it".  A carjack is always reported
     (the driver calls the police); a quiet steal only if someone sees it.  Cars +2 ★, two-wheelers +1 ★.
   - Chase camera (third person behind the vehicle, pulls in near walls); V while riding = first / third person.
   - Vehicle damage: crashes and police rams wear the vehicle down (smoke below 40 %); at 0 the engine dies and you bail out.
   AV.gta = { net, cars, parked, stats, cfg, jack(car), stealParked(p), vehHit(n) } */
'use strict';
(function (AV) {
const tr = AV.tr, LW = AV.LW, VEH = AV.veh, CY = AV.city, ACT = AV.act;
if (!LW || !VEH || !CY || !CY.VB || !ACT) { console.warn('gta_streets: missing deps'); return }
const L = LW.L, say = LW.say, TAU = Math.PI * 2;
const G = AV.gta = { stats: { jacks: 0, steals: 0, wrecks: 0 }, cfg: { chase: true, traffic: true }, net: null, cars: [], parked: [] };

/* ---------- extra drivable kinds (pickup, songthaew, police car) ---------- */
const K = VEH.KINDS;
K.pickup = K.pickup || { n: L('Pickup truck', 'Camioneta'), icon: '🛻', top: 14, boost: 16.5, acc: 3.9, brake: 9, turn: 1.12, eye: 1.55, back: -.3, horn: 'horn', engine: 'petrol' };
K.songthaew = K.songthaew || { n: L('Songthaew (red truck)', 'Songthaew (camioneta roja)'), icon: '🚐', top: 12, boost: 13.5, acc: 3.2, brake: 8, turn: 1.02, eye: 1.6, back: 0, horn: 'horn', engine: 'petrol' };
K.police = K.police || { n: L('Police car', 'Coche de policía'), icon: '🚓', top: 17.5, boost: 21, acc: 5.4, brake: 11, turn: 1.32, eye: 1.2, back: -.3, horn: 'horn', engine: 'petrol' };
Object.assign(VEH.REACH, { pickup: VEH.REACH.pickup || [2.35, 2.95, .86], songthaew: VEH.REACH.songthaew || [2.35, 3.25, .86], police: VEH.REACH.police || [2.05, 2.6, .78] });
VEH.extraGeo = VEH.extraGeo || {};
VEH.extraGeo.pickup = VEH.extraGeo.pickup || (col => CY.VB.pickup(col));
VEH.extraGeo.songthaew = VEH.extraGeo.songthaew || (col => CY.VB.songthaew(col));
VEH.extraGeo.police = VEH.extraGeo.police || (col => policeGeo(col));
/* police car: the sedan with a two-tone light bar, push bar and door stripe merged in (one geometry, used when you steal one) */
const PG = {};
function policeGeo(col) { const k = 'p' + col; if (PG[k]) return PG[k]; const car = CY.VB.car(col), M = AV.kit.M, B = AV.kit.BG.box, extra = AV.kit.merge([[B, 0x1a1a1e, M(0, 1.5, -.25, 1.2, .1, .34)], [B, 0xff2030, M(-.32, 1.6, -.25, .5, .12, .3), 1], [B, 0x2050ff, M(.32, 1.6, -.25, .5, .12, .3), 1], [B, 0x141414, M(0, .55, 2.32, 1.3, .32, .1)], [B, 0xf4f4f4, M(-.8, .72, .2, .03, .16, 3.4)], [B, 0xf4f4f4, M(.8, .72, .2, .03, .16, 3.4)]]);
  const ea = new Float32Array(extra.attributes.position.count); extra.setAttribute('aPaint', new THREE.BufferAttribute(ea, 1)); return PG[k] = concatGeo([car, extra]) }
/* concatenate non-indexed geometries that share the kit's attribute set (position, normal, color, aGlow, uv, aPaint) */
function concatGeo(gs) { const out = new THREE.BufferGeometry(); for (const name of Object.keys(gs[0].attributes)) { if (!gs.every(g => g.attributes[name])) continue; const sz = gs[0].attributes[name].itemSize, n = gs.reduce((a, g) => a + g.attributes[name].count, 0), arr = new Float32Array(n * sz); let o = 0; for (const g of gs) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length } out.setAttribute(name, new THREE.BufferAttribute(arr, sz)) } out.computeBoundingSphere(); return out }
G.concatGeo = concatGeo;
G.policeGeo = policeGeo;

/* ---------- regional fleets ---------- */
const PSY = [0xff4ad2, 0x7aff6a, 0x4ad8ff, 0xffd23a, 0xa04aff, 0xff7a2a, 0x2affc8];
const EU = [0xffffff, 0xe8e8ea, 0x2a2a2e, 0x8a1a1a, 0x1a3a6a, 0x8a8a8e, 0x3a5a3a, 0xc8b89a, 0x5a6a7a];
const FLEET = {
  thai: { side: -1, mix: [['scooter', .4, [0xc83a2a, 0x2a2a2e, 0xe8e4da, 0x2a6ad8, 0xf0c030]], ['tuktuk', .13, [0x2a8a5a, 0x1a4aa8, 0xd8302a, 0xf0c030]], ['songthaew', .13, [0xb81a1a]], ['pickup', .14, [0xe8e8ea, 0x2a4a8a, 0x8a8a8e, 0x1a1a1a]], ['car', .08, [0xffffff, 0x8a8a8e, 0x2a2a2e]], ['taxi', .06, [0xff6ad0, 0x2a8a5a]], ['suv', .06, [0xffffff, 0x2a2a2e]]] },
  ams: { side: 1, minW: 5.5, mix: [['bicycle', .3, [0x1a1a1a, 0x2a4a2a, 0x8a1a1a, 0xe8e4da]], ['hatch', .18, EU], ['car', .14, EU], ['taxi', .08, [0x1a1a1a, 0xf0f0f0]], ['van', .08, [0xffffff, 0xd8d0c0, 0x2a5a8a]], ['scooter', .14, [0x2a2a2e, 0xe8e4da, 0x6a9aba]], ['suv', .08, EU]], speed: [6.5, 9] },
  ape: { side: 1, mix: [['tuktuk', .22, PSY], ['scooter', .26, PSY], ['hatch', .14, PSY], ['sport', .08, PSY], ['van', .08, PSY], ['suv', .08, PSY], ['bicycle', .14, PSY]], speed: [6, 9.5] },
  eu: { side: 1, mix: [['car', .22, EU], ['hatch', .18, EU], ['suv', .1, EU], ['taxi', .07, [0xffffff, 0x1a1a1a, 0xf0c020]], ['van', .07, [0xffffff, 0xd8d0c0]], ['sport', .04, [0xc81a1a, 0x1a1a1a, 0xf0c020]], ['scooter', .18, [0xc83a2a, 0x2a2a2e, 0xe8e4da, 0x2a6ad8]], ['pickup', .04, [0xe8e8ea, 0x2a4a8a]], ['bicycle', .1, [0x1a1a1a, 0x2a6ad8]]] },
  jp: { side: -1, mix: [['hatch', .26, [0xffffff, 0xe8e8ea, 0x2a2a2e, 0x1a3a6a, 0xd8d0c0]], ['car', .14, [0xffffff, 0x2a2a2e]], ['taxi', .12, [0x1a1a1a, 0x2a6a3a, 0xf0c020]], ['van', .08, [0xffffff]], ['scooter', .22, [0x2a2a2e, 0xe8e4da]], ['bicycle', .18, [0xd8d8d8, 0x1a1a1a]]] },
  us: { side: 1, mix: [['taxi', .32, [0xf2c418]], ['car', .24, [0x2a2a2e, 0x8a1a1a, 0xe8e4da, 0x1a3a6a, 0x6a6a70, 0x3a5a3a]], ['suv', .1, [0x1a1a1a, 0xe8e4da, 0x5a3a2a]], ['van', .1, [0xffffff, 0xd8d0c0, 0x8a6a3a]], ['pickup', .06, [0x8a1a1a, 0xe8e8ea]], ['hatch', .1, [0x2a4a8a, 0xc8c8c8, 0x5a1a2a]], ['sport', .03, [0xc81a1a, 0x1a1a1a]], ['bicycle', .05, [0x1a1a1a, 0xd8d8d8]]], speed: [6.5, 10] },   /* 5.0: 1990s New York, yellow cabs everywhere */
  us25: { side: 1, mix: [['car', .6, [0x1a1a1a, 0x1a1a1a, 0x2a2a2e, 0x3a2a1a, 0x1a2a1a, 0x4a1a1a]], ['taxi', .12, [0xf2c418]], ['van', .16, [0x3a2a1a, 0x2a3a2a, 0xd8d0c0]], ['pickup', .08, [0x1a1a1a, 0x5a4a3a]], ['bicycle', .04, [0x1a1a1a]]], speed: [4.5, 7.5] },   /* 5.0: 1925 New York (dark sedans, delivery trucks) */
  us79: { side: 1, mix: [['taxi', .26, [0xf2c418]], ['car', .4, [0x6a4a2a, 0xc86a1a, 0x5a6a2a, 0x8a1a1a, 0xe8dcc0, 0x2a3a5a, 0x3a5a3a]], ['van', .14, [0xe8dcc0, 0x6a4a2a, 0x3a5a7a]], ['pickup', .1, [0x8a5a2a, 0xd8c8a0]], ['bicycle', .06, [0xd81a1a, 0x1a1a1a]]], speed: [6, 9.5] },   /* 5.0: late-1970s New York */
  latam: { side: 1, mix: [['car', .2, [0xffffff, 0xf0c030, 0x2a8a5a, 0xc83a2a, 0x2a6ad8, 0x2a2a2e]], ['hatch', .14, [0xffffff, 0x2a8a5a, 0xc83a2a]], ['taxi', .1, [0xf0c020, 0xffffff]], ['pickup', .18, [0xe8e8ea, 0xc83a2a, 0x2a4a8a]], ['van', .06, [0xffffff]], ['scooter', .22, [0xc83a2a, 0x2a2a2e]], ['bicycle', .1, [0x1a1a1a]]] }
};
const WF = { new_york: 'us', ny_1979: 'us79', ny_1925: 'us25', chiang_mai: 'thai', pai: 'thai', koh_tao: 'thai', amsterdam: 'ams', ape_town: 'ape', tokyo: 'jp', rio: 'latam', oaxaca: 'latam', paris: 'eu', barcelona: 'eu', vienna: 'eu', sevilla: 'eu', cadiz: 'eu', chefchaouen: 'eu', madrid: 'eu' };
const NOTRAFFIC = { astro9: 1, nimbus: 1 };
const fleetOf = W => FLEET[WF[W.id] || 'eu'];
const VLEN = { car: 4.5, pickup: 5.4, scooter: 1.9, bicycle: 1.8, tuktuk: 3, songthaew: 6.1, hatch: 4, suv: 4.6, van: 5.3, taxi: 4.6, sport: 4.5 }, VW = { car: .95, pickup: 1, songthaew: 1, tuktuk: .75, scooter: .4, bicycle: .35, hatch: .85, suv: .95, van: .97, taxi: .9, sport: .92 };
const TWO = { scooter: 1, bicycle: 1, escooter: 1, hover: 1, hoverbike: 1 };
G.isCar = k => !TWO[k];

/* ---------- road graph (any angle) ---------- */
function buildNet(W, fl) {
  const minW = fl.minW || 6.5, R = (W.mapRoads || []).filter(r => (r[4] || 6) >= minW && Math.hypot(r[2] - r[0], r[3] - r[1]) >= 6);
  const cuts = R.map(() => [0, 1]), EXT = 2.2;
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], b = R[j];
    const ax = a[2] - a[0], az = a[3] - a[1], bx = b[2] - b[0], bz = b[3] - b[1], la = Math.hypot(ax, az), lb = Math.hypot(bx, bz), den = ax * bz - az * bx; if (Math.abs(den) < 1e-6) continue;
    const t = ((b[0] - a[0]) * bz - (b[1] - a[1]) * bx) / den, u = ((b[0] - a[0]) * az - (b[1] - a[1]) * ax) / den, ea = EXT / la, eb = EXT / lb;
    if (t < -ea || t > 1 + ea || u < -eb || u > 1 + eb) continue; cuts[i].push(Math.max(0, Math.min(1, t))); cuts[j].push(Math.max(0, Math.min(1, u))) }
  const nodes = [], grid = new Map(), cell = 3, SN = 2.6;
  const node = (x, z) => { const gx = Math.floor(x / cell), gz = Math.floor(z / cell); for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const l = grid.get((gx + dx) + ',' + (gz + dz)); if (l) for (const n of l) if (Math.hypot(n.x - x, n.z - z) < SN) return n }
    const n = { x, z, out: [], inn: [], deg: 0, id: nodes.length, res: null, resT: 0 }; nodes.push(n); const k = gx + ',' + gz; (grid.get(k) || grid.set(k, []).get(k)).push(n); return n };
  const edges = [], seen = new Set(); let dropped = 0;
  R.forEach((r, i) => { const c = [...new Set(cuts[i].map(t => Math.round(t * 1000) / 1000))].sort((p, q) => p - q), L0 = Math.hypot(r[2] - r[0], r[3] - r[1]), w = r[4] || 8; let prev = null;
    for (const t of c) { const n = node(r[0] + (r[2] - r[0]) * t, r[1] + (r[3] - r[1]) * t); if (prev && prev !== n) { const key = Math.min(prev.id, n.id) + '-' + Math.max(prev.id, n.id), len = Math.hypot(n.x - prev.x, n.z - prev.z);
        if (!seen.has(key) && len > 3) { seen.add(key); if (edgeOk(W, prev, n, w)) edges.push({ a: prev, b: n, w, L: len }); else dropped++ } } prev = n } void L0 });
  /* lanes */
  const lanes = [];
  for (const e of edges) { e.a.deg++; e.b.deg++; for (const [p, q] of [[e.a, e.b], [e.b, e.a]]) { const dx = (q.x - p.x) / e.L, dz = (q.z - p.z) / e.L, off = Math.min(e.w / 4, 3.2) * fl.side; const ln = { a: p, b: q, L: e.L, dx, dz, rx: -dz, rz: dx, off, w: e.w, id: lanes.length }; lanes.push(ln); p.out.push(ln); q.inn.push(ln) } }
  /* keep connected pieces with at least 3 edges (tiny islands make cars loop on the spot) */
  const comp = new Map(); let ci = 0; for (const n of nodes) { if (comp.has(n) || !n.out.length) continue; const sz = []; const stack = [n]; comp.set(n, ci); while (stack.length) { const m = stack.pop(); sz.push(m); for (const l of m.out) if (!comp.has(l.b)) { comp.set(l.b, ci); stack.push(l.b) } } if (sz.length < 4) for (const m of sz) comp.set(m, -1); ci++ }
  const keep = lanes.filter(l => comp.get(l.a) >= 0); for (const n of nodes) { n.out = n.out.filter(l => keep.includes(l)); n.inn = n.inn.filter(l => keep.includes(l)) }
  for (const n of nodes) n.jr = Math.min(7, Math.max(2.5, ...n.out.map(l => l.w / 2 + .8), 0));
  return { nodes: nodes.filter(n => n.out.length), lanes: keep, edges: edges.length, dropped } }
/* an edge is usable if both lane lines are mostly on free ground (walls, water, fountains -> no) */
function edgeOk(W, a, b, w) { const L0 = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / L0, dz = (b.z - a.z) / L0, o = Math.min(w / 4, 3.2); let n = 0, bad = 0;
  for (let s = 2; s < L0 - 2; s += 3) for (const sd of [-1, 1]) { n++; const x = a.x + dx * s - dz * o * sd, z = a.z + dz * s + dx * o * sd; if (W.surface(x, z) === null || !AV.isFree(W, x, z, .5)) bad++ }
  return n === 0 || bad / n < .18 }
G.buildNet = buildNet;

/* ---------- traffic ---------- */
const v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), s3 = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), colr = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
let S = null;
const posOn = (ln, s) => [ln.a.x + ln.dx * s + ln.rx * ln.off, ln.a.z + ln.dz * s + ln.rz * ln.off];
function setup(W) {
  if (NOTRAFFIC[W.id] || !W.ctx || !W.mapRoads || G.cfg.traffic === false) return; if (AV.traffic && AV.traffic.net) { G.stats.madrid = true; return }
  const t0 = performance.now(), fl = fleetOf(W), net = buildNet(W, fl); G.stats.net = { nodes: net.nodes.length, lanes: net.lanes.length, edges: net.edges, dropped: net.dropped, ms: Math.round(performance.now() - t0) };
  if (net.lanes.length < 6) { G.stats.none = W.id; return }
  const q = W.ctx.q || 0, kmTot = net.lanes.reduce((a, l) => a + l.L, 0) / 2000, N = Math.max(6, Math.min([10, 22, 34][q], Math.round(kmTot * 9))), mat = CY.vehMat(W.ctx), cars = [], meshes = {};
  for (const [k, share, cols] of fl.mix) { const n = Math.max(1, Math.round(N * share)); if (!CY.VB[k]) continue; const im = new THREE.InstancedMesh(CY.VB[k](0xffffff), mat, n); im.name = 'gta_traffic_' + k; im.frustumCulled = false; im.castShadow = q >= 2; W.ctx.group.add(im); meshes[k] = im;
    for (let i = 0; i < n; i++) { const col = cols[(i * 3 + 1) % cols.length]; im.setColorAt(i, colr.setHex(col).convertSRGBToLinear()); im.setMatrixAt(i, ZERO);
      const sp = fl.speed || [8, 11.5], two = TWO[k]; cars.push({ im, i, k, col, len: VLEN[k] || 4.5, hw: VW[k] || .9, vmax: (k === 'bicycle' ? 4.2 + (i % 3) * .5 : sp[0] + ((i * 37) % 10) / 10 * (sp[1] - sp[0])) * (two && k !== 'bicycle' ? .92 : 1), v: 0, lane: null, s: 0, turn: null, x: 1e6, z: 1e6, yaw: 0, id: cars.length }) }
    if (im.instanceColor) im.instanceColor.needsUpdate = true }
  S = { W, fl, net, cars, meshes, t: 0 }; G.net = net; G.cars = cars; G.stats.cars = cars.length; G.stats.respawns = 0; G.stats.stops = 0; G.stats.world = W.id;
  for (const c of cars) spawn(c, true);
  W.ctx.upd.push(dt => tick(Math.min(dt || .016, .1)));
  W.ctx.leave.push(() => { S = null; G.net = null; G.cars = [] });
  try { parkAlong(W, net, fl) } catch (e) { console.warn('gta park', e) }
}
function spawn(c, initial) { const P = AV.P, Ls = S.net.lanes; let best = null;
  for (let k = 0; k < 40; k++) { const ln = Ls[(Math.random() * Ls.length) | 0], j0 = ln.a.jr || 3, j1 = ln.b.jr || 3; if (ln.L - j0 - j1 < c.len + 1) continue; const s = j0 + Math.random() * (ln.L - j0 - j1), [x, z] = posOn(ln, s), d = Math.hypot(x - P.x, z - P.z); if (d > 170 || d < (initial ? 14 : 60)) continue;
    if (S.cars.some(o => o !== c && o.lane && Math.hypot(o.x - x, o.z - z) < 9)) continue; const behind = (-Math.sin(P.yaw) * (x - P.x) + -Math.cos(P.yaw) * (z - P.z)) < 0; best = { ln, s, x, z }; if (behind || initial) break }
  release(c); if (!best) { c.lane = null; c.x = c.z = 1e6; c.im.setMatrixAt(c.i, ZERO); return } c.lane = best.ln; c.s = best.s; c.turn = null; c.next = null; c.v = c.vmax * .5; c.x = best.x; c.z = best.z; c.yaw = Math.atan2(best.ln.dx, best.ln.dz); if (!initial) G.stats.respawns++ }
function release(c) { for (const n of [c.resN]) if (n && n.res === c) n.res = null; c.resN = null }
function nextLane(ln) { const outs = ln.b.out.filter(o => o.b !== ln.a); if (!outs.length) return ln.b.out.find(o => o.b === ln.a) || null;   /* dead end: U-turn */
  const st = outs.reduce((b, o) => { const d = o.dx * ln.dx + o.dz * ln.dz; return !b || d > b.d ? { o, d } : b }, null); return Math.random() < .5 && st && st.d > .7 ? st.o : outs[(Math.random() * outs.length) | 0] }
/* anything in front of a car: you, your vehicle, other cars (cone), crowd pedestrians, ambient people */
function ahead(c, x, z, hx, hz) { const P = AV.P, look = 4 + c.v * 1.0 + c.len / 2; let gap = 1e9, who = null;
  const test = (px, pz, r) => { const rx = px - x, rz = pz - z, al = rx * hx + rz * hz, sd = Math.abs(rx * -hz + rz * hx); return al > 0 && al < look && sd < c.hw + r ? al : -1 };
  const riding = AV.act && AV.act.cur && AV.act.cur.id === 'ride'; let a = test(P.x, P.z, riding ? .9 : .35); if (a >= 0) { gap = a - c.len / 2 - (riding ? 2 : .5); who = 'you' }
  for (const o of S.cars) { if (o === c || !o.lane || Math.abs(o.x - x) > 16 || Math.abs(o.z - z) > 16) continue; const b = test(o.x, o.z, o.hw); if (b >= 0) { const g = b - (o.len + c.len) / 2; if (g < gap) { gap = g; who = 'car' } } }
  for (const u of G.blockers) { const b = test(u.x, u.z, u.r || 1); if (b >= 0 && b - c.len / 2 - (u.r || 1) < gap) { gap = b - c.len / 2 - (u.r || 1); who = 'car' } }
  const W = S.W; for (const cr of (W.ctx && W.ctx.crowds) || []) for (const w of cr.list) if (w.vis !== false && w.x != null && Math.abs(w.x - x) < 10 && Math.abs(w.z - z) < 10) { const b = test(w.x, w.z, .3); if (b >= 0 && b - c.len / 2 - .6 < gap) { gap = b - c.len / 2 - .6; who = 'ped' } }
  for (const bb of (AV.beings && AV.beings.list) || []) { const h = bb.h && bb.h.position; if (h && Math.abs(h.x - x) < 10 && Math.abs(h.z - z) < 10) { const b = test(h.x, h.z, .3); if (b >= 0 && b - c.len / 2 - .6 < gap) { gap = b - c.len / 2 - .6; who = 'ped' } } }
  return { gap, who } }
G.blockers = [];   /* extra moving obstacles (police units, roadblocks): { x, z, r } */
let honkT = 0;
function tick(dt) { if (!S) return; S.t += dt; const P = AV.P, now = S.t;
  for (const c of S.cars) { if (c.held) continue; if (!c.lane) { if (Math.random() < .04) spawn(c); continue }
    if (Math.hypot(c.x - P.x, c.z - P.z) > 200) { spawn(c); continue }
    const ln = c.lane; let x, z, hx, hz;
    if (c.turn) { const tn = c.turn; tn.u = Math.min(1, tn.u + Math.max(.5, c.v) * dt / tn.len); const u = tn.u, iu = 1 - u; x = iu * iu * tn.p0[0] + 2 * iu * u * tn.p1[0] + u * u * tn.p2[0]; z = iu * iu * tn.p0[1] + 2 * iu * u * tn.p1[1] + u * u * tn.p2[1];
      hx = 2 * iu * (tn.p1[0] - tn.p0[0]) + 2 * u * (tn.p2[0] - tn.p1[0]); hz = 2 * iu * (tn.p1[1] - tn.p0[1]) + 2 * u * (tn.p2[1] - tn.p1[1]); const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l;
      const A = ahead(c, x, z, hx, hz); const want = A.gap < 1 ? 0 : Math.min(c.vmax * .6, 6, A.gap * .8); c.v += (want - c.v) * Math.min(1, dt * (want < c.v ? 5 : 1.5)); if (want === 0 && A.gap < 1) { c.v = 0; tn.u -= 0 }
      if (u >= 1) { release(c); c.lane = tn.to; c.s = tn.s2; c.turn = null } }
    else { [x, z] = posOn(ln, c.s); hx = ln.dx; hz = ln.dz; const node = ln.b, jr = node.jr || 3, stopS = ln.L - jr - .5;
      const A = ahead(c, x, z, hx, hz); let want = c.vmax; if (A.gap < 25) want = Math.min(want, A.gap < 1.2 ? 0 : c.vmax * (A.gap - 1.2) / 10);
      if (A.who === 'ped' || A.who === 'you') { if (!c.stopped && c.v > 1) { c.stopped = true; G.stats.stops++ } } else c.stopped = false;
      if (A.who === 'you' && now > honkT && A.gap < 4 && Math.hypot(P.x - x, P.z - z) < 8) { honkT = now + 3.5; if (AV.snd && AV.snd.horn) AV.snd.horn(x, z, c.k); else if (AV.audio && AV.audio.blip) AV.audio.blip(c.k === 'scooter' ? 660 : 400, .18, 'square', .05) }
      /* junction: reserve it (degree 3+) before entering */
      if (node.out.length > 1 && node.deg >= 3 && c.s > stopS - 12) { const stale = node.res && (now - node.resT > 5 || !node.res.lane); if (stale) node.res = null; if (node.res && node.res !== c) { const toLine = stopS - c.s - c.len / 2; want = Math.min(want, toLine < .3 ? 0 : toLine * .8) } else if (c.s > stopS - 6) { node.res = c; node.resT = now; c.resN = node } }
      c.v += (want - c.v) * Math.min(1, dt * (want < c.v ? 4.5 : 1.3)); if (c.v < .02 && want === 0) c.v = 0; c.s += c.v * dt;
      if (!c.next) c.next = nextLane(ln);
      if (c.s >= ln.L - jr) { const to = c.next; c.next = null; if (!to) { spawn(c); continue } const s2 = Math.min(to.L * .4, to.a.jr || 3), p0 = posOn(ln, c.s), p2 = posOn(to, s2), cr = ln.dx * to.dz - ln.dz * to.dx, dot = ln.dx * to.dx + ln.dz * to.dz;
        let p1; if (dot > .85) p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2]; else if (dot < -.6) p1 = [node.x + ln.dx * jr * 1.2, node.z + ln.dz * jr * 1.2]; else { /* corner: the intersection of the two heading lines */ const d = (p2[0] - p0[0]) * to.dz - (p2[1] - p0[1]) * to.dx, den = ln.dx * to.dz - ln.dz * to.dx, t = Math.abs(den) > 1e-3 ? d / den : jr; p1 = [p0[0] + ln.dx * Math.max(0, Math.min(jr * 2, t)), p0[1] + ln.dz * Math.max(0, Math.min(jr * 2, t))] } void cr;
        c.turn = { from: ln, to, s2, u: 0, p0, p1, p2, len: Math.max(1, Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1])) } } }
    c.x = x; c.z = z; c.yaw = Math.atan2(hx, hz); q4.setFromAxisAngle(UP, c.yaw); m4.compose(v3.set(x, (S.W.surface(x, z) || 0) + .01, z), q4, s3); c.im.setMatrixAt(c.i, m4) }
  for (const k in S.meshes) S.meshes[k].instanceMatrix.needsUpdate = true }
/* traffic is solid for your vehicle */
G.blockAt = (x, z, r) => { if (!S) return false; for (const c of S.cars) if (c.lane && !c.held && Math.abs(c.x - x) < 4 && Math.abs(c.z - z) < 4) { const hx = Math.sin(c.yaw), hz = Math.cos(c.yaw), rx = x - c.x, rz = z - c.z, a = rx * hx + rz * hz, s = rx * -hz + rz * hx; if (Math.abs(a) < c.len / 2 + (r || 0) && Math.abs(s) < c.hw + (r || 0)) { c.bumped = AV.now(); return true } } return false };
{ const db0 = AV.dynBlock; AV.dynBlock = (x, z, r) => G.blockAt(x, z, r) || !!(db0 && db0(x, z, r)) }

/* ---------- parked vehicles along the streets ---------- */
function parkAlong(W, net, fl) { const q = W.ctx.q || 0, want = [10, 16, 22][q], out = [], cand = net.lanes.filter(l => l.L > 16).sort(() => Math.random() - .5);
  for (const ln of cand) { if (out.length >= want) break; const car = ln.w >= 11 && Math.random() < .55, kind = car ? (fl.mix.find(m => m[0] === 'pickup') && Math.random() < .25 ? 'pickup' : 'car') : (fl.mix.find(m => m[0] === 'scooter') && Math.random() < .7 ? 'scooter' : 'bicycle');
    const s = ln.a.jr + 4 + Math.random() * Math.max(1, ln.L - ln.a.jr - ln.b.jr - 8), side = Math.sign(ln.off) || 1, d = car ? ln.w / 2 - 1.1 : ln.w / 2 - .45, x = ln.a.x + ln.dx * s + ln.rx * d * side, z = ln.a.z + ln.dz * s + ln.rz * d * side;
    if (W.surface(x, z) === null || !AV.isFree(W, x, z, car ? 1 : .4) || out.some(p => Math.hypot(p.x - x, p.z - z) < 7) || W.T.some(t => Math.hypot(t.x - x, t.z - z) < 2.5)) continue;
    const cols = (fl.mix.find(m => m[0] === kind) || fl.mix[0])[2], col = cols[(Math.random() * cols.length) | 0], yaw = Math.atan2(ln.dx, ln.dz) + Math.PI;   /* vehicles.js meshes face -z of their yaw */
    const p = { kind, col, x, z, yaw, W }; try { p.g = new THREE.Mesh(VEH.geo ? VEH.geo(kind, col) : CY.VB[kind](col, { rider: false }), CY.vehMat(null)); } catch (e) { continue } p.g.position.set(x, W.surface(x, z) || 0, z); p.g.rotation.y = yaw + Math.PI; p.g.castShadow = q >= 2; W.ctx.group.add(p.g);
    if (car) { const h = kind === 'pickup' ? 2.8 : 2.4, hw = 1; const fx = Math.abs(ln.dx) * h + Math.abs(ln.dz) * hw, fz = Math.abs(ln.dz) * h + Math.abs(ln.dx) * hw; p.cb = [x - fx, x + fx, z - fz, z + fz]; W.cols.push(p.cb) }
    p.T = { x: x - ln.rx * side * (car ? 1.5 : .9), z: z - ln.rz * side * (car ? 1.5 : .9), r: car ? 2.6 : 1.9, show: () => !p.gone && !(AV.act && AV.act.cur), label: () => '🎭 ' + tr('Steal this ', 'Robar este ') + say(K[kind].n).toLowerCase() + ' (' + tr('crime', 'delito') + ')', fn: () => G.stealParked(p), gta: true };
    W.T.push(p.T); out.push(p) }
  G.parked = out; G.stats.parked = out.length }
/* VEH.geo is internal in vehicles.js: expose a tiny helper that builds the same mesh */
if (!VEH.geo) VEH.geo = (kind, col) => (VEH.extraGeo[kind] ? VEH.extraGeo[kind](col) : CY.VB[kind] ? CY.VB[kind](col, { rider: false }) : CY.VB.car(col));

/* ---------- stealing ---------- */
function takeOver(kind, x, z, yaw, col, how) {
  const P = AV.P; P.x = x; P.z = z; const rec = VEH.rent(kind, x, z, yaw, { price: 0, col, stand: 'stolen', ride: true }); if (rec) { rec.stolen = true; rec.hp = 100; rec.until = AV.S.day }
  if (LW.police) LW.police.stats.thefts++; AV.audio && AV.audio.blip && AV.audio.blip(180, .12, 'square', .1); return rec }
G.stealParked = function (p) { if (p.gone || (AV.act && AV.act.cur)) return null; p.gone = true; p.g.parent && p.g.parent.remove(p.g); if (p.cb) { const i = p.W.cols.indexOf(p.cb); if (i >= 0) p.W.cols.splice(i, 1) } const i2 = p.W.T.indexOf(p.T); if (i2 >= 0) p.W.T.splice(i2, 1);
  G.stats.steals++; const rec = takeOver(p.kind, p.x, p.z, p.yaw, p.col, 'parked'); const car = G.isCar(p.kind);
  AV.toast('🎭 ' + (car ? tr('Hot-wired it. Drive!', 'Puente hecho. ¡Arranca!') : tr('Lock snapped. Ride!', 'Candado roto. ¡Arranca!'))); if (LW.crime) LW.crime(car ? 2 : 1, car ? L('car theft', 'robo de coche') : L('vehicle theft', 'robo de vehículo')); if (AV.mis) AV.mis.emit('steal', p.kind); return rec };
/* carjack a traffic vehicle: works for this module's cars and Madrid's traffic.js cars */
G.jack = function (c) { if (!c || !c.lane || (AV.act && AV.act.cur)) return null; const W = AV.W, kind = c.k === 'pickup' ? 'pickup' : c.k, col = c.col != null ? c.col : 0x8a8a8e, x = c.x, z = c.z, yaw = c.yaw + Math.PI;
  if (c.madrid && c.lane && c.lane.cars) { const i = c.lane.cars.indexOf(c); if (i >= 0) c.lane.cars.splice(i, 1) }
  release(c); c.lane = null; c.turn = null; c.next = null; c.im.setMatrixAt(c.i, ZERO); c.im.instanceMatrix.needsUpdate = true; c.x = c.z = 1e6;
  G.stats.jacks++; fleeDriver(W, x, z, yaw, kind); G.panic(x, z, 22); const rec = takeOver(VEH.KINDS[kind] ? kind : 'car', x, z, yaw, col, 'jack');
  AV.toast('🎭 ' + tr('You yank the driver out and take the wheel!', '¡Sacas al conductor y te pones al volante!')); const fw = LW._forceWitness; LW._forceWitness = true; if (LW.crime) LW.crime(G.isCar(kind) ? 2 : 1, L('carjacking', 'robo con violencia de vehículo')); LW._forceWitness = fw; if (AV.mis) AV.mis.emit('jack', kind); if (AV.mis) AV.mis.emit('steal', kind); return rec };
/* the driver bails out and runs off (a real animated character; gone after a few seconds) */
const fleeing = [];
function fleeDriver(W, x, z, yaw, kind) { try { const C = AV.chars; if (!C || !C.softActor) return; const seed = (Math.random() * 1e6) | 0, A = C.softActor(Math.random() < .5 ? 'ape' : 'human', seed, {}), g = A.root, side = [Math.cos(yaw), -Math.sin(yaw)];
    const sp = AV.safeSpot(W, x + side[0] * 1.6, z + side[1] * 1.6); g.position.set(sp[0], W.surface(sp[0], sp[1]) || 0, sp[1]); W.ctx.group.add(g); AV.lin(g); A.actor.play('Walk');
    fleeing.push({ g, A: A.actor, W, t: 0, dir: Math.atan2(side[0], side[1]) + (Math.random() - .5) }); if (AV.audio && AV.audio.blip) AV.audio.blip(520, .25, 'sawtooth', .06);
    const shout = [L('Hey! My car!', '¡Eh! ¡Mi coche!'), L('Help! Police!', '¡Socorro! ¡Policía!'), L('Not again!', '¡Otra vez no!')][Math.random() * 3 | 0]; AV.toast('🗯 ' + say(shout)) } catch (e) { console.warn('flee', e) } }
AV.frameFns.push(dt => { dt = Math.min(dt || .016, .05); for (let i = fleeing.length - 1; i >= 0; i--) { const f = fleeing[i]; f.t += dt; const g = f.g, W = f.W; if (AV.W !== W || f.t > 7) { g.parent && g.parent.remove(g); fleeing.splice(i, 1); continue }
  const sp = 5.2 * dt, nx = g.position.x + Math.sin(f.dir) * sp, nz = g.position.z + Math.cos(f.dir) * sp; if (W.surface(nx, nz) !== null && AV.isFree(W, nx, nz, .3)) { g.position.x = nx; g.position.z = nz; g.position.y = W.surface(nx, nz) || 0 } else f.dir += 1.2; g.rotation.y = f.dir; try { f.A.update(dt) } catch (e) { } } });

/* ---------- panic: people nearby run from a carjacking or gunfire (crowd walkers flee for a few seconds) ---------- */
G.panic = function (x, z, rad) { const W = AV.W; if (!W || !W.ctx) return 0; const now = AV.now(); let n = 0; for (const cr of W.ctx.crowds || []) for (const w of cr.list) { if (w.x == null || w.vis === false || w.mode === 'sit') continue; const dx = w.x - x, dz = w.z - z, d = Math.hypot(dx, dz); if (d > (rad || 22)) continue; n++; if (!w._pan) w._pan = { mode: w.mode, lead: w.lead }; w._pan.until = now + 5 + Math.random() * 3; w._pan.dir = Math.atan2(dx, dz) + (Math.random() - .5) * .8; w.pause = 0; w.mode = 'follow'; w.react = .6;
  w.lead = ww => { const p = ww._pan; if (!p) return { x: ww.x, z: ww.z }; const sp = 1.7; let nx = ww.x + Math.sin(p.dir) * sp, nz = ww.z + Math.cos(p.dir) * sp; if (AV.W.surface(nx, nz) === null || !AV.isFree(AV.W, nx, nz, .25)) { p.dir += 1.3; nx = ww.x; nz = ww.z } return { x: nx, z: nz } } } G.stats.panics = (G.stats.panics || 0) + n; return n };
AV.frameFns.push(() => { const W = AV.W; if (!W || !W.ctx || !W.ctx.crowds) return; const now = AV.now(); for (const cr of W.ctx.crowds) for (const w of cr.list) if (w._pan && now > w._pan.until) { w.mode = w._pan.mode === 'follow' ? 'walk' : (w._pan.mode || 'walk'); w.lead = w._pan.lead; w._pan = null; w.to = null } });
/* ---------- the "Jack it" prompt: one interaction that follows the nearest slow vehicle ---------- */
const JT = { x: 0, z: 0, r: 3.1, car: null, gta: true, show: () => !!JT.car && !(AV.act && AV.act.cur) && LW.CFG.police !== false, label: () => '🎭 ' + tr('Jack this ', 'Robar este ') + say((VEH.KINDS[JT.car.k] || VEH.KINDS.car).n).toLowerCase() + ' ' + tr('(carjacking: police!)', '(robo: ¡policía!)'), fn: () => G.jack(JT.car) };
G.JT = JT;
let jW = null, jt = 0;
AV.frameFns.push(() => { const W = AV.W; if (!W || !AV.running) return; if (jW !== W) { jW = W; JT.car = null; if (!W.T.includes(JT)) W.T.push(JT) } const now = AV.now(); if (now - jt < .1) return; jt = now;
  const P = AV.P, list = (S && S.W === W ? S.cars : []).concat(AV.traffic && AV.traffic.cars && AV.traffic.net ? AV.traffic.cars.map(c => (c.madrid = true, c.hw = c.k === 'scooter' ? .4 : .95, c)) : []); let best = null, bd = 4.2;
  for (const c of list) { if (!c.lane || c.held) continue; const d = Math.hypot(c.x - P.x, c.z - P.z) - (c.len || 4) / 4; if (d < bd && (c.v || 0) < 7) { bd = d; best = c } }
  JT.car = best; if (best) { JT.x = P.x + (best.x - P.x) * .2; JT.z = P.z + (best.z - P.z) * .2 } });

/* ---------- vehicle damage ---------- */
const smoke = { pts: null, list: [] };
G.vehHit = function (dmg, why) { const s = AV.act && AV.act.cur; if (!s || s.id !== 'ride' || !s.rec) return; const r = s.rec; if (r.hp == null) r.hp = 100; r.hp = Math.max(0, r.hp - dmg); G.stats.lastHit = Math.round(dmg);
  if (r.hp <= 0 && !r.wrecked) { r.wrecked = true; G.stats.wrecks++; AV.toast('💥 ' + tr('The engine dies in a cloud of smoke. Get out!', 'El motor muere entre humo. ¡Sal!')); if (AV.audio && AV.audio.blip) { AV.audio.blip(70, .6, 'sawtooth', .25); AV.audio.blip(50, .9, 'square', .15) } burst(AV.P.x, AV.P.y + 1, AV.P.z, 28);
    setTimeout(() => { if (AV.act.cur && AV.act.cur.rec === r) AV.act.end('leave'); try { VEH.giveBack(r) } catch (e) { } if (LW.hurt) LW.hurt(12, L('wreck', 'siniestro')) }, 350) } };
/* crashes: hook the ride's bump counter (lw_police already hurts YOU; this wears the vehicle) */
let lastB = 0, lastV = 0;
AV.frameFns.push(dt => { const s = AV.act && AV.act.cur; if (!s || s.id !== 'ride') { lastB = 0; return } if (s.rec && s.rec.hp == null) s.rec.hp = 100; if ((s.bumps || 0) > lastB) { const dmg = Math.min(45, Math.max(6, lastV * 3)); G.vehHit(dmg, 'crash') } lastB = s.bumps || 0; lastV = Math.abs(s.v || 0);
  if (s.rec && s.rec.hp < 40 && Math.random() < (40 - s.rec.hp) / 300) burst(AV.P.x - Math.sin(AV.P.yaw) * 1.6, AV.P.y + 1, AV.P.z - Math.cos(AV.P.yaw) * 1.6, 1, s.rec.hp < 15 ? 0x2a2a2a : 0x8a8a8a) });
function burst(x, y, z, n, col) { const W = AV.W; if (!W || !W.ctx) return; if (!smoke.mat || smoke.W !== W) { smoke.W = W; smoke.mat = new THREE.MeshBasicMaterial({ color: 0x8a8a8a, transparent: true, opacity: .55, depthWrite: false }); smoke.list = [] }
  for (let i = 0; i < n && smoke.list.length < 60; i++) { const m = new THREE.Mesh(AV.G.sph || new THREE.SphereGeometry(1, 6, 4), smoke.mat.clone()); if (col) m.material.color.setHex(col); else m.material.color.setHex(i % 3 ? 0x6a6a6a : 0xff8a2a); m.position.set(x + (Math.random() - .5) * 1.5, y, z + (Math.random() - .5) * 1.5); m.scale.setScalar(.3 + Math.random() * .4); W.ctx.group.add(m); smoke.list.push({ m, t: 0, vy: 1 + Math.random() * 2, vx: (Math.random() - .5) * (n > 1 ? 4 : .6), vz: (Math.random() - .5) * (n > 1 ? 4 : .6) }) } }
G.burst = burst;
AV.frameFns.push(dt => { dt = Math.min(dt || .016, .05); for (let i = smoke.list.length - 1; i >= 0; i--) { const p = smoke.list[i]; p.t += dt; p.m.position.x += p.vx * dt; p.m.position.z += p.vz * dt; p.m.position.y += p.vy * dt; p.m.scale.multiplyScalar(1 + dt * .9); p.m.material.opacity = Math.max(0, .55 - p.t * .3); if (p.t > 1.8) { p.m.parent && p.m.parent.remove(p.m); p.m.material.dispose(); smoke.list.splice(i, 1) } } });

/* ---------- chase camera ---------- */
const CAMD = { car: [6.2, 2.5], pickup: [6.8, 2.8], songthaew: [7.4, 3], police: [6.2, 2.5], woblr: [5.6, 2.4], tuktuk: [5.2, 2.4], scooter: [4.2, 2.1], bicycle: [4, 2.1], escooter: [3.6, 2.1], hover: [3.8, 2.2], hoverbike: [4.6, 2.3] };
const cam = { yaw: null, d: 5, riderGeo: {} };
function riderGeo(kind, col) { const k = kind + col; if (cam.riderGeo[k] !== undefined) return cam.riderGeo[k]; let g = null; try { if (/^(scooter|bicycle|tuktuk)$/.test(kind) && CY.VB[kind]) g = CY.VB[kind](col) } catch (e) { } return cam.riderGeo[k] = g }
AV.frameFns.push(dt => { const s = AV.act && AV.act.cur; if (!s || s.id !== 'ride' || !AV.W) { cam.yaw = null; return }
  const o = s.o, rec = s.rec; if (o && o.mesh && rec) { const want = G.cfg.chase ? riderGeo(rec.kind, rec.col) : null; if (want && o.mesh.geometry !== want) { o._g0 = o._g0 || o.mesh.geometry; o.mesh.geometry = want } else if (!want && o._g0 && o.mesh.geometry !== o._g0) o.mesh.geometry = o._g0 }
  if (!G.cfg.chase) return; dt = Math.min(dt || .016, .05); const P = AV.P, W = AV.W, cd = CAMD[rec ? rec.kind : 'car'] || [5, 2.3];
  if (cam.yaw == null) cam.yaw = P.yaw; let dy = P.yaw - cam.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; cam.yaw += dy * Math.min(1, dt * 5);
  const f = [-Math.sin(cam.yaw), -Math.cos(cam.yaw)], sp = Math.abs(s.v || 0), want = cd[0] + Math.min(2, sp * .08); let d = want;
  for (let t = 1.2; t <= want; t += .4) { const x = P.x - f[0] * t, z = P.z - f[1] * t; if (W.surface(x, z) === null || !AV.isFree(W, x, z, .15)) { d = Math.max(1.6, t - .5); break } }
  cam.d += (d - cam.d) * Math.min(1, dt * (d < cam.d ? 12 : 3)); const y = (P.y || 0) + cd[1] + (AV.cam.position.y - (P.y || 0) - (s.K ? s.K.eye : 1.5)) * 0;
  AV.cam.position.set(P.x - f[0] * cam.d, y, P.z - f[1] * cam.d); AV.cam.rotation.set(-.2 + (P.pitch || 0) * .5, cam.yaw, 0) });
{ const kv0 = AV.keymap.KeyV; AV.keymap.KeyV = e => { if (AV.act && AV.act.cur && AV.act.cur.id === 'ride') { G.cfg.chase = !G.cfg.chase; AV.toast(G.cfg.chase ? tr('Chase camera (V)', 'Cámara de persecución (V)') : tr('Driver view (V)', 'Vista del conductor (V)')); return } return kv0 && kv0(e) } }

/* ---------- world hook ---------- */
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); S = null; G.net = null; G.cars = []; G.parked = []; G.stats.net = null; G.stats.none = null; G.stats.madrid = false; fleeing.length = 0; G.blockers.length = 0;
  if (!W) return; try { setup(W) } catch (e) { console.warn('gta traffic failed', e); G.stats.err = String(e && e.stack || e).slice(0, 300) } } }
G.S = () => S;
})(window.AV);
