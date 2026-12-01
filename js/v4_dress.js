/* APEVERSE 4.0 - v4_dress.js : MILESTONE B, real street furniture.  Professionally made CC0 Poly Haven models (scanned / hand-modelled,
   1k PBR textures: albedo + normal + AO/roughness/metal; see assets/models/polyhaven/LICENSES.md) dress the pavements of every city
   that has a street network, instead of primitive boxes and floating signs:
     - street lamps every ~24 m, staggered across the road (their lamp heads glow at night)
     - between them, a furniture slot from the world's mix: bench + bin, planter boxes, potted plants, utility cabinets, crates,
       barrels, shrubs, manhole covers in the road ...
     - café sets / bar stools / chalkboards on the pavement in front of cafés, bars and food places (W.T labels)
   Every model is ONE InstancedMesh per part (own material each - the Babylon mirror merges identical materials), placed on the walkable
   surface, kept off roads, junctions and anything solid.  STREAMING LOD: only the nearest instances inside a per-role radius are drawn
   (lamps 120 m, furniture 70 m, small clutter 45 m), re-picked 3x a second, capped per graphics quality; the rest are zero-scaled.
   If the models are missing (they are fetched by tools/assets/fetch_polyhaven.mjs and not in git) nothing changes.
   AV.v4 = { stats, near(), MIX } */
'use strict';
(function (AV) {
if (!THREE.GLTFLoader) return;
const V = AV.v4 = { stats: { done: false, world: null, models: 0, failed: 0, placed: {}, ms: 0, err: null }, MIX: {} };
const MAN = 'assets/models/polyhaven/manifest.json', NOD = { astro9: 1, nimbus: 1 };
let manifest = null, manP = null;
const loadMan = () => manP || (manP = fetch(MAN).then(r => r.ok ? r.json() : null).then(j => (manifest = j)).catch(() => null));
/* ---------- models -> instancable parts ---------- */
const partsP = {};
function parts(id) { if (partsP[id]) return partsP[id]; const def = manifest && manifest.models[id]; if (!def) return Promise.resolve(null);
  return partsP[id] = new Promise(res => new THREE.GLTFLoader().load(def.file, g => { const sc = g.scene; sc.updateMatrixWorld(true); const out = []; let minY = Infinity, maxY = -Infinity, r = 0;
    sc.traverse(o => { if (!o.isMesh) return; const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld); geo.computeBoundingBox(); const b = geo.boundingBox; minY = Math.min(minY, b.min.y); maxY = Math.max(maxY, b.max.y); r = Math.max(r, Math.abs(b.min.x), Math.abs(b.max.x), Math.abs(b.min.z), Math.abs(b.max.z));
      const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { m.userData.lin = 1; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (m[k]) { m[k].userData = m[k].userData || {}; m[k].userData.keep = true } }); out.push({ geo, mat: o.material, name: (o.material && o.material.name) || o.name }) });
    V.stats.models++; res({ parts: out, h: maxY - minY, minY, r }) }, undefined, e => { V.stats.failed++; console.warn('v4 model', id, e); res(null) })) }

/* ---------- per-world mixes ---------- */
const BASE = { lamp: ['street_lamp_02'], slot: [['bench', 3], ['planter', 2], ['pots', 2], ['utility', 1], ['shrubs', 2], ['crates', 1], ['bin', 1], ['picnic', .5]],
  cafe: ['outdoor_table_chair_set_01', 'bar_chair_round_01', 'plastic_monobloc_chair_01', 'standing_chalkboard_01'] };
const MIX = V.MIX = { ape_town: { slot: [['planter', 3], ['pots', 3], ['shrubs', 3], ['bench', 3], ['picnic', 1], ['crates', 1], ['bin', 1], ['music', .3]] },
  chiang_mai: { lamp: [null] /* G4: Chiang Mai has its own concrete poles + lamps; the European lamp model was 514k triangles on one street */, slot: [['pots', 3], ['crates', 2], ['stools', 2], ['bench', 1], ['utility', 2], ['barrels', 1], ['bin', 1]] }, pai: { slot: [['pots', 3], ['stools', 2], ['crates', 2], ['shrubs', 2]] },
  koh_tao: { slot: [['pots', 2], ['stools', 2], ['crates', 1], ['shrubs', 3], ['barrels', 1]] }, da_nang: { slot: [['stools', 3], ['pots', 2], ['crates', 2], ['utility', 1]] },
  amsterdam: { slot: [['bench', 2], ['planter', 2], ['bin', 2], ['utility', 1], ['pots', 2]] }, vienna: { slot: [['bench', 3], ['planter', 2], ['bin', 2], ['utility', 1]] } };
const SLOT = { bench: [['painted_wooden_bench', 0, 0], ['metal_trash_can', 1.6, 0]], planter: [['planter_box_01', 0, 0], ['planter_box_02', 1.4, 0]], pots: [['potted_plant_04', 0, 0], ['potted_plant_04', .7, .25], ['anthurium_botany_01', 1.3, -.1]],
  utility: [['utility_box_01', 0, .35], ['utility_box_02', 1.1, .35]], shrubs: [['shrub_03', 0, .2], ['calathea_orbifolia_01', 1.2, 0], ['fern_02', 2, .15]], crates: [['wooden_crate_01', 0, .2], ['plastic_crate_01', .9, .25], ['trashbag', 1.6, .3]],
  bin: [['metal_trash_can', 0, 0], ['trashbag', .7, .2]], picnic: [['wooden_picnic_table', 0, -.4]], stools: [['folding_wooden_stool', 0, 0], ['folding_wooden_stool', .7, .3], ['plastic_monobloc_chair_01', 1.4, 0]],
  barrels: [['barrel_03', 0, .2], ['Barrel_01', .8, .25], ['old_tyre', 1.5, .3]], music: [['boombox', 0, 0], ['folding_wooden_stool', .6, 0]] };
/* role -> draw radius (m) and cap per quality [low, medium, high] */
const RAD = { street_lamp_02: [120, [40, 70, 110]], painted_wooden_bench: [70, [20, 40, 60]], metal_trash_can: [70, [20, 40, 60]], wooden_picnic_table: [70, [6, 12, 18]],
  outdoor_table_chair_set_01: [60, [8, 16, 26]], bar_chair_round_01: [45, [8, 16, 24]], water_manhole_cover: [40, [8, 16, 24]] };
const radOf = id => (RAD[id] || [50, [14, 30, 46]]);
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const isCafe = s => /caf|coffee|bar\b|pub|bistro|food|kitchen|noodle|taco|ramen|bakery|tea|lassi|juice|restaurant|beer|brew|bites|dumpling|cocina|bar |pizza|grill/i.test(s);

/* ---------- placement ---------- */
function plan(W, net) { const items = {}, add = (id, x, z, yaw, sc) => { (items[id] = items[id] || []).push({ x, z, y: W.surface(x, z) || 0, yaw, s: sc || 1 }) };
  const m = Object.assign({}, BASE, MIX[W.id] || {}), R = rng(W.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) || 1), wsum = m.slot.reduce((a, s) => a + s[1], 0);
  const pick = () => { let t = R() * wsum; for (const s of m.slot) if ((t -= s[1]) <= 0) return s[0]; return m.slot[0][0] };
  const taken = []; const clear = (x, z, r) => { for (const t of taken) if (Math.abs(t[0] - x) < r + t[2] && Math.abs(t[1] - z) < r + t[2] && Math.hypot(t[0] - x, t[1] - z) < r + t[2]) return false; return true };
  const okAt = (x, z, r) => W.surface(x, z) !== null && AV.isFree(W, x, z, r) && clear(x, z, r) && !onRoad(x, z);
  const segs = []; for (const ln of net.lanes) if (ln.a.id < ln.b.id) segs.push(ln);
  const onRoad = (x, z) => { for (const l of segs) { if (Math.abs(x - (l.a.x + l.b.x) / 2) > l.L / 2 + 8 || Math.abs(z - (l.a.z + l.b.z) / 2) > l.L / 2 + 8) continue; const t = Math.max(0, Math.min(l.L, (x - l.a.x) * l.dx + (z - l.a.z) * l.dz)); if (Math.hypot(x - l.a.x - l.dx * t, z - l.a.z - l.dz * t) < l.w / 2 + .35) return true } return false };
  const nearNode = (x, z) => { for (const l of segs) for (const n of [l.a, l.b]) if (Math.abs(n.x - x) < 14 && Math.abs(n.z - z) < 14 && Math.hypot(n.x - x, n.z - z) < (n.jr || 4) + 4.5) return true; return false };
  let lampK = 0;
  for (const l of segs) { if (l.L < 14) continue; const kerb = l.w / 2 + 1.15;
    for (let s = 8; s < l.L - 6; s += 24) { const sd = (lampK++ % 2) ? 1 : -1;
      for (const [k, side] of [[0, sd], [12, -sd]]) { const ss = s + k; if (ss > l.L - 6) continue; const x = l.a.x + l.dx * ss + l.rx * kerb * side, z = l.a.z + l.dz * ss + l.rz * kerb * side; if (nearNode(x, z)) continue;
        const face = Math.atan2(-l.rx * side, -l.rz * side);   /* local +z towards the road */
        if (k === 0) { if (m.lamp[0] && okAt(x, z, .45)) { add(m.lamp[0], x, z, face); taken.push([x, z, .6]) } continue }
        const kind = pick(), set = SLOT[kind]; if (!set) continue; const back = .55, bx = x + l.rx * side * back, bz = z + l.rz * side * back; let ok = true;
        const pts = set.map(([id, along, out]) => [id, bx + l.dx * along + l.rx * side * out, bz + l.dz * along + l.rz * side * out]); for (const p of pts) if (!okAt(p[1], p[2], .5)) { ok = false; break } if (!ok) continue;
        for (const [id, px, pz] of pts) { add(id, px, pz, face + (id === 'painted_wooden_bench' || id === 'wooden_picnic_table' ? 0 : (R() - .5) * .8)); taken.push([px, pz, .55]) } } }
    if (R() < .35 && l.L > 30) { const ss = l.L * (.3 + R() * .4), x = l.a.x + l.dx * ss, z = l.a.z + l.dz * ss; if (W.surface(x, z) !== null && !nearNode(x, z)) add('water_manhole_cover', x, z, R() * 6.28) } }
  /* café furniture in front of cafés, bars and food places */
  let cafes = 0; for (const t of (W.T || [])) { if (cafes > 160 || t.npc || t.lwCrime || !isFinite(t.x)) continue; let lab = ''; try { lab = typeof t.label === 'function' ? t.label() : String(t.label || '') } catch (e) { } if (!isCafe(lab)) continue;
    let best = null; for (const l of segs) { const tt = Math.max(3, Math.min(l.L - 3, (t.x - l.a.x) * l.dx + (t.z - l.a.z) * l.dz)), px = l.a.x + l.dx * tt, pz = l.a.z + l.dz * tt, d = Math.hypot(t.x - px, t.z - pz); if (d < 22 && (!best || d < best.d)) best = { l, tt, d, side: Math.sign((t.x - px) * l.rx + (t.z - pz) * l.rz) || 1 } }
    if (!best) continue; const { l, tt, side } = best, kerb = l.w / 2 + 1.7; let n = 0;
    for (const off of [-2.6, 2.6, 0]) { const x = l.a.x + l.dx * (tt + off) + l.rx * kerb * side, z = l.a.z + l.dz * (tt + off) + l.rz * kerb * side; if (!okAt(x, z, 1)) continue;
      const id = off === 0 ? BASE.cafe[3] : (/bar|pub|beer|brew/i.test(lab) && W.id !== 'ape_town' ? BASE.cafe[(cafes + n) % 2 ? 1 : 0] : BASE.cafe[0]); add(id, x, z, Math.atan2(l.dx, l.dz) + (R() - .5) * .3); taken.push([x, z, 1.1]); n++ } if (n) cafes++ }
  return { items, cafes } }

/* ---------- build + stream ---------- */
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
async function dress(W) {
  const t0 = performance.now(); V.stats.done = false; V.stats.world = W.id; V.stats.placed = {}; V.stats.err = null; V.live = null;
  if (NOD[W.id] || !W.ctx || (AV.S && AV.S.set && AV.S.set.v4props === false)) { V.stats.done = true; V.stats.skip = 'world'; return }
  if (!(await loadMan())) { V.stats.done = true; V.stats.skip = 'no models (run tools/assets/fetch_polyhaven.mjs)'; return }
  const G = AV.gta; let net = null; for (let i = 0; i < 40 && AV.W === W; i++) { net = G && G.net; if (net && net.lanes && net.lanes.length) break; await new Promise(r => setTimeout(r, 250)) }
  if ((!net || !net.lanes || !net.lanes.length) && G && G.buildNet && W.mapRoads) try { net = G.buildNet(W, { minW: 6.5, side: 1 }) } catch (e) { net = null }
  if (AV.W !== W) return; if (!net || !net.lanes || net.lanes.length < 4) { V.stats.done = true; V.stats.skip = 'no streets'; return }
  const { items, cafes } = plan(W, net); V.stats.cafes = cafes; const q = Math.max(0, Math.min(2, W.ctx.q || 0)), live = [];
  for (const [id, list] of Object.entries(items)) { const P = await parts(id); if (AV.W !== W) return; if (!P || !list.length) continue; const [rad, caps] = radOf(id), cap = Math.min(list.length, caps[q]);
    const ims = P.parts.map((p, k) => { const mat = Array.isArray(p.mat) ? p.mat.map(x => x.clone()) : p.mat.clone(); const one = m => { if (m.roughness != null) m.roughness = Math.min(1, (m.roughness || .5) + .0007 * (k + 1)); m.userData.lin = 1; m.userData.v4 = id }; (Array.isArray(mat) ? mat : [mat]).forEach(one);
      const im = new THREE.InstancedMesh(p.geo, mat, cap); im.name = 'v4_' + id + '_' + k; im.frustumCulled = false; im.castShadow = q >= 1 && P.h > .6; im.receiveShadow = true; im.userData.noMerge = true; for (let i = 0; i < cap; i++) im.setMatrixAt(i, ZERO); im.count = 0; W.ctx.group.add(im); return im });
    const glow = id === 'street_lamp_02' ? ims.flatMap(im => (Array.isArray(im.material) ? im.material : [im.material])).filter(m => /glass|light|lamp|bulb|emit/i.test(m.name || '') || m.emissiveMap) : [];
    const grid = new Map(); for (const it of list) { const k = Math.floor(it.x / 32) + ',' + Math.floor(it.z / 32); (grid.get(k) || grid.set(k, []).get(k)).push(it) }
    live.push({ id, ims, list, grid, rad, cap, glow, dy: -P.minY }); V.stats.placed[id] = list.length }
  V.live = { W, live }; V.stats.ms = Math.round(performance.now() - t0); V.stats.done = true; stream(true);
  W.ctx.upd.push(dt => { acc += dt || .016; if (acc > .33) { acc = 0; stream(false) } night() }); W.ctx.leave.push(() => { if (V.live && V.live.W === W) V.live = null }) }
let acc = 0, lastNight = null;
function stream(force) { const L = V.live, P = AV.P; if (!L || !P) return; if (!force && L.px != null && Math.hypot(P.x - L.px, P.z - L.pz) < 3) return; L.px = P.x; L.pz = P.z; let drawn = 0;
  for (const e of L.live) { const r = e.rad, c0x = Math.floor((P.x - r) / 32), c1x = Math.floor((P.x + r) / 32), c0z = Math.floor((P.z - r) / 32), c1z = Math.floor((P.z + r) / 32), near = [];
    for (let gx = c0x; gx <= c1x; gx++) for (let gz = c0z; gz <= c1z; gz++) { const l = e.grid.get(gx + ',' + gz); if (l) for (const it of l) { const d = Math.hypot(it.x - P.x, it.z - P.z); if (d < r) near.push([d, it]) } }
    near.sort((a, b) => a[0] - b[0]); const n = Math.min(near.length, e.cap);
    for (const im of e.ims) { for (let i = 0; i < e.cap; i++) { if (i < n) { const it = near[i][1]; q4.setFromAxisAngle(UP, it.yaw); m4.compose(v3.set(it.x, it.y + Math.max(-.3, Math.min(.3, e.dy)), it.z), q4, s3.set(it.s, it.s, it.s)); im.setMatrixAt(i, m4) } else im.setMatrixAt(i, ZERO) } im.count = n; im.instanceMatrix.needsUpdate = true }   /* G4: draw only the near instances (zero-scaled ones still cost every vertex: ~6 M tris per frame in Chiang Mai) */
    e.n = n; drawn += n } L.drawn = drawn }
function night() { const L = V.live; if (!L || !AV.S) return; const t = AV.S.time % 1440, on = t < 6.5 * 60 || t > 19 * 60; if (on === lastNight) return; lastNight = on;
  for (const e of L.live) for (const m of e.glow) { if (!m.emissive) continue; m.emissive.setHex(on ? 0xffc878 : 0x000000).convertSRGBToLinear(); m.emissiveIntensity = on ? 2.2 : 0; if (!m.emissiveMap && m.map && on) m.emissiveMap = m.map; m.needsUpdate = true } }
V.near = () => V.live ? { drawn: V.live.drawn, byModel: Object.fromEntries(V.live.live.map(e => [e.id, e.n || 0])) } : null;
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); lastNight = null; setTimeout(() => { if (AV.W === W) dress(W).catch(e => { V.stats.err = String(e); V.stats.done = true; console.warn('v4 dress', e) }) }, 1200) } }
loadMan();
})(window.AV);
