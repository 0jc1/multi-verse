/* APEVERSE G4 - js/g4_flora.js : dense, believable vegetation (Three.js r128), reusable per biome.
   How real-time games draw foliage: instanced trees whose canopies are hundreds of alpha-cut LEAF CARDS (not spheres / cones), with
     - a painted leaf atlas (procedural, no download): fine pinnate leaflets, banana leaves, palm fronds, bougainvillea, grass blades
     - "volumetric" canopy normals (pointing out of the crown), so a crown is lit like a soft round mass, not like flat paper
     - leaf-shaped SHADOWS (alpha-tested depth material): dappled light under every tree
     - wind sway (world_kit's sway shader), colour variation per instance
     - spatial chunks (64 m) with their own bounding spheres -> frustum culling per chunk; grass tufts streamed around the player only
   Biome 'tropical' (Chiang Mai): rain trees (Samanea saman, the giant umbrella trees of northern Thailand), tamarind-like round trees,
   banana clumps, areca palms, bougainvillea + hedges, grass tufts on every green patch.  Counts scale with the preset.
   Placement: free ground (AV.isFree), off roads (W.mapRoads), preferring green ground (sampled from the world's ground canvas), plus
   street trees along the kerbs.  Trunks get collision circles. AV.g4flora = { stats() } */
'use strict';
(function (AV) {
const G4 = AV.g4, K = AV.kit; if (!G4 || !K || !AV.R) return;
const TAU = Math.PI * 2, S = { world: null, trees: 0, plants: 0, tufts: 0, tris: 0, ms: 0 };
AV.g4flora = { stats: () => Object.assign({}, S) };
const rngF = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* ---------- leaf atlas (2x2 cells; cell 3 split into flowers (top) + grass (bottom)) ---------- */
let ATLAS = null;
function atlas() { if (ATLAS) return ATLAS; const N = 1024, H = N / 2, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), r = rngF(4242);
  const leaf = (x, y, len, wid, ang, col, edge) => { c.save(); c.translate(x, y); c.rotate(ang); const g = c.createLinearGradient(0, -wid, 0, wid); g.addColorStop(0, edge); g.addColorStop(.5, col); g.addColorStop(1, edge); c.fillStyle = g;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * .45, -wid, len, 0); c.quadraticCurveTo(len * .45, wid, 0, 0); c.fill(); c.strokeStyle = 'rgba(20,40,10,.35)'; c.lineWidth = Math.max(.6, wid * .12); c.beginPath(); c.moveTo(0, 0); c.lineTo(len * .92, 0); c.stroke(); c.restore() };
  const green = (k, l) => { const h = 82 + k * 30, s = 45 + k * 20, L = l; return 'hsl(' + h.toFixed(0) + ',' + s.toFixed(0) + '%,' + L.toFixed(0) + '%)' };
  c.clearRect(0, 0, N, N);
  /* cell 0: broadleaf cluster (twigs + ~260 small leaflets, darker inside, lighter rim) */
  { const ox = 0, oy = 0; c.strokeStyle = '#4a3a28'; for (let b = 0; b < 9; b++) { const a = r() * TAU, x0 = ox + H / 2 + Math.cos(a) * 30, y0 = oy + H / 2 + Math.sin(a) * 30; c.lineWidth = 5; c.beginPath(); c.moveTo(ox + H / 2, oy + H / 2); c.lineTo(x0 + Math.cos(a) * 150, y0 + Math.sin(a) * 150); c.stroke() }
    for (let i = 0; i < 300; i++) { const a = r() * TAU, d = Math.pow(r(), .6) * H * .44, x = ox + H / 2 + Math.cos(a) * d, y = oy + H / 2 + Math.sin(a) * d, rim = d / (H * .44); leaf(x, y, 26 + r() * 22, 8 + r() * 5, a + (r() - .5) * 1.4, green(r() * .5, 22 + rim * 18 + r() * 8), green(.2, 16 + rim * 10)) } }
  /* cell 1: banana leaf (vertical, midrib, wind tears) */
  { const ox = H, cx = ox + H / 2; c.save(); const g = c.createLinearGradient(cx - 120, 0, cx + 120, 0); g.addColorStop(0, '#3f7a2a'); g.addColorStop(.5, '#6aa83a'); g.addColorStop(1, '#3a7028'); c.fillStyle = g;
    c.beginPath(); c.moveTo(cx, 8); c.bezierCurveTo(cx + 150, 80, cx + 150, 420, cx + 6, H - 6); c.bezierCurveTo(cx - 150, 420, cx - 150, 80, cx, 8); c.fill();
    c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) { const y = 60 + r() * 400, s = r() < .5 ? -1 : 1; c.beginPath(); c.moveTo(cx + s * 160, y - 3); c.lineTo(cx + s * (12 + r() * 40), y + 10 + r() * 14); c.lineTo(cx + s * 160, y + 6); c.fill() } c.globalCompositeOperation = 'source-over';
    c.strokeStyle = 'rgba(30,60,15,.35)'; c.lineWidth = 1; for (let y = 30; y < H - 20; y += 7) { c.beginPath(); c.moveTo(cx, y); c.lineTo(cx + 150, y + 26); c.moveTo(cx, y); c.lineTo(cx - 150, y + 26); c.stroke() }
    c.strokeStyle = '#c8d890'; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, 8); c.lineTo(cx + 4, H - 8); c.stroke(); c.restore() }
  /* cell 2: palm frond (rachis + ~70 narrow drooping leaflets per side) */
  { const oy = H, cx = H / 2; c.strokeStyle = '#8a7a40'; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, oy + H - 4); c.lineTo(cx, oy + 6); c.stroke();
    for (let i = 0; i < 70; i++) { const t = i / 70, y = oy + H - 12 - t * (H - 24), L = 40 + Math.sin(t * Math.PI) * 190; for (const s of [-1, 1]) { c.strokeStyle = green(.15 + r() * .3, 26 + r() * 14); c.lineWidth = 5 - t * 2.5; c.beginPath(); c.moveTo(cx, y); c.quadraticCurveTo(cx + s * L * .6, y - 10, cx + s * L, y + 22 + t * 10); c.stroke() } } }
  /* cell 3 top: bougainvillea (leaves + magenta / orange bracts) */
  { const ox = H, oy = H; for (let i = 0; i < 150; i++) { const x = ox + 20 + r() * (H - 40), y = oy + 14 + r() * (H / 2 - 28); leaf(x, y, 16 + r() * 12, 7 + r() * 4, r() * TAU, green(.3, 22 + r() * 12), green(.3, 16)) }
    for (let i = 0; i < 260; i++) { const x = ox + 24 + r() * (H - 48), y = oy + 18 + r() * (H / 2 - 36); c.fillStyle = ['#e8288a', '#ff4aa8', '#d81a70', '#ff7a3a', '#f45ab0'][i % 5]; c.beginPath(); c.arc(x, y, 5 + r() * 6, 0, TAU); c.fill() } }
  /* cell 3 bottom: grass blades */
  { const ox = H, oy = H + H / 2; for (let i = 0; i < 90; i++) { const x = ox + 10 + r() * (H - 20), h = 90 + r() * 150, lean = (r() - .5) * 60; c.strokeStyle = green(.1 + r() * .4, 24 + r() * 22); c.lineWidth = 3 + r() * 4; c.beginPath(); c.moveTo(x, oy + H / 2 - 2); c.quadraticCurveTo(x + lean * .3, oy + H / 2 - h * .5, x + lean, oy + H / 2 - h); c.stroke() } }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.userData = { keep: true }; return ATLAS = t }
const CELL = { broad: [0, 0, .5, .5], banana: [.5, 0, 1, .5], frond: [0, .5, .5, 1], flower: [.5, .5, 1, .75], grass: [.5, .75, 1, 1] };   /* u0,v0(top),u1,v1 in canvas space */

/* ---------- geometry builders (unit-ish, origin at the ground) ---------- */
function Geo() { const P = [], N = [], UV = [], C = [], I = []; let v = 0;
  return { quad(p, n, uv, col) { for (let k = 0; k < 4; k++) { P.push(...p[k]); N.push(...n[k]); UV.push(...uv[k]); C.push(...col) } I.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4 },
    tri(p, n, col) { for (let k = 0; k < 3; k++) { P.push(...p[k]); N.push(...n[k]); UV.push(.25, .02); C.push(...col) } I.push(v, v + 1, v + 2); v += 3 },
    build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(new Float32Array(v), 1)); g.setIndex(I); g.computeBoundingSphere(); return g }, get n() { return v } } }
const cellUV = (cell, flip) => { const [u0, v0, u1, v1] = CELL[cell]; const a = [[u0, 1 - v1], [u1, 1 - v1], [u1, 1 - v0], [u0, 1 - v0]]; return flip ? [a[1], a[0], a[3], a[2]] : a };
const nrm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] };
/* a leaf card at centre c, facing direction d (normal), size s, rolled by roll; normals = blend(out-of-crown, up) */
function card(G, cell, c, d, s, roll, crown, col, h) { d = nrm(d); let up = Math.abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0]; let rx = nrm([up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]]); let ry = [d[1] * rx[2] - d[2] * rx[1], d[2] * rx[0] - d[0] * rx[2], d[0] * rx[1] - d[1] * rx[0]];
  const cr = Math.cos(roll), sr = Math.sin(roll), ax = rx.map((x, i) => x * cr + ry[i] * sr), ay = rx.map((x, i) => -x * sr + ry[i] * cr), hw = s / 2, hh = (h || s) / 2;
  const p = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([a, b]) => [c[0] + ax[0] * a + ay[0] * b, c[1] + ax[1] * a + ay[1] * b, c[2] + ax[2] * a + ay[2] * b]);
  const n = p.map(q => crown ? nrm([q[0] - crown[0], (q[1] - crown[1]) * 1.4 + .6, q[2] - crown[2]]) : d); G.quad(p, n, cellUV(cell, roll > 0), col) }
/* tapered trunk / branch: an n-sided tube from a to b */
function limb(G, a, b, r0, r1, col, sides) { sides = sides || 6; const d = nrm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); let ux = nrm(Math.abs(d[1]) > .9 ? [1, 0, 0] : [d[2], 0, -d[0]]); const uy = [d[1] * ux[2] - d[2] * ux[1], d[2] * ux[0] - d[0] * ux[2], d[0] * ux[1] - d[1] * ux[0]];
  for (let i = 0; i < sides; i++) { const a0 = i / sides * TAU, a1 = (i + 1) / sides * TAU, o0 = ux.map((x, k) => x * Math.cos(a0) + uy[k] * Math.sin(a0)), o1 = ux.map((x, k) => x * Math.cos(a1) + uy[k] * Math.sin(a1));
    G.quad([[a[0] + o0[0] * r0, a[1] + o0[1] * r0, a[2] + o0[2] * r0], [a[0] + o1[0] * r0, a[1] + o1[1] * r0, a[2] + o1[2] * r0], [b[0] + o1[0] * r1, b[1] + o1[1] * r1, b[2] + o1[2] * r1], [b[0] + o0[0] * r1, b[1] + o0[1] * r1, b[2] + o0[2] * r1]], [o0, o1, o1, o0], [[.25, .01], [.26, .01], [.26, .02], [.25, .02]], col) } }
const BARK = [.32, .25, .18], BARKL = [.55, .5, .42], LEAF = [1, 1, 1];

/* rain tree: short heavy trunk, 5 spreading limbs, a wide flat umbrella crown (the shade trees of Chiang Mai's moat roads) */
function rainTree(seed) { const r = rngF(seed), G = Geo(), H = 6.5 + r() * 2;
  limb(G, [0, 0, 0], [0, H * .45, 0], .55, .42, BARK, 8);
  const tips = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r() * .6, L = 3.6 + r() * 2.2, b0 = [0, H * .42, 0], b1 = [Math.cos(a) * L, H + (r() - .3) * 1.2, Math.sin(a) * L]; limb(G, b0, b1, .3, .12, BARK, 6); tips.push(b1) }
  const crown = [0, H - .8, 0], R = 7 + r() * 2, CH = 2.6;
  for (let i = 0; i < 150; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R, y = H + .4 + Math.sqrt(Math.max(0, 1 - (d / R) ** 2)) * CH * (.6 + r() * .5) - (d / R) * .8, c = [Math.cos(a) * d, y, Math.sin(a) * d];
    const out = [c[0] * .4 + (r() - .5), 1.4 + r(), c[2] * .4 + (r() - .5)], tint = .78 + r() * .32; card(G, 'broad', c, out, 2.6 + r() * 1.4, r() * TAU, crown, [tint * (.92 + r() * .1), tint, tint * (.85 + r() * .1)]) }
  return G.build() }
/* round tree (tamarind / mango / jackfruit): taller trunk, dense rounded crown */
function roundTree(seed) { const r = rngF(seed), G = Geo(), H = 4 + r() * 1.5; limb(G, [0, 0, 0], [0, H, 0], .32, .2, BARK, 7);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + r(), b1 = [Math.cos(a) * 1.8, H + 1.5 + r(), Math.sin(a) * 1.8]; limb(G, [0, H * .8, 0], b1, .16, .07, BARK, 5) }
  const R = 3 + r(), cy = H + 2.4, crown = [0, cy, 0]; for (let i = 0; i < 110; i++) { const u = r() * 2 - 1, a = r() * TAU, rr = Math.cbrt(r()) * R, c = [Math.sqrt(1 - u * u) * Math.cos(a) * rr, cy + u * rr * .8, Math.sqrt(1 - u * u) * Math.sin(a) * rr]; const t = .7 + r() * .3; card(G, 'broad', c, [c[0], c[1] - cy + .5, c[2]], 2 + r(), r() * TAU, crown, [t * .9, t, t * .82]) }
  return G.build() }
/* banana clump: 2-4 pseudo-stems, big arching torn leaves (each leaf = 3 bent card segments) */
function banana(seed) { const r = rngF(seed), G = Geo(), n = 2 + (r() * 3 | 0);
  for (let s = 0; s < n; s++) { const bx = (r() - .5) * 1.2, bz = (r() - .5) * 1.2, H = 1.8 + r() * 1.4; limb(G, [bx, 0, bz], [bx, H, bz], .14, .1, [.42, .5, .25], 6);
    for (let l = 0; l < 7; l++) { const a = l / 7 * TAU + r(), L = 2.2 + r() * .8, W = .7 + r() * .2, droop = .25 + r() * .35, dir = [Math.cos(a), 0, Math.sin(a)]; let p0 = [bx, H - .1, bz], ang = .9 + r() * .3;
      for (let k = 0; k < 3; k++) { const seg = L / 3, p1 = [p0[0] + dir[0] * Math.cos(ang) * seg, p0[1] + Math.sin(ang) * seg, p0[2] + dir[2] * Math.cos(ang) * seg], side = [-dir[2] * W / 2, 0, dir[0] * W / 2], vv0 = .5 * (1 - k / 3), vv1 = .5 * (1 - (k + 1) / 3), up = nrm([-dir[0] * Math.sin(ang), Math.cos(ang), -dir[2] * Math.sin(ang)]);
        G.quad([[p0[0] - side[0], p0[1], p0[2] - side[2]], [p0[0] + side[0], p0[1], p0[2] + side[2]], [p1[0] + side[0], p1[1], p1[2] + side[2]], [p1[0] - side[0], p1[1], p1[2] - side[2]]], [up, up, up, up], [[.5, vv0 + .5], [1, vv0 + .5], [1, vv1 + .5], [.5, vv1 + .5]].map(([u, v]) => [u, v]), [.95, 1, .9]); p0 = p1; ang -= droop } } }
  return G.build() }
/* areca / coconut palm: slender curved ringed trunk, 9 arching fronds */
function palm(seed) { const r = rngF(seed), G = Geo(), H = 6 + r() * 4, lean = [(r() - .5) * 1.6, 0, (r() - .5) * 1.6]; let prev = [0, 0, 0];
  for (let k = 1; k <= 6; k++) { const t = k / 6, p = [lean[0] * t * t, H * t, lean[2] * t * t]; limb(G, prev, p, .2 - t * .06, .2 - (t + .16) * .06, k % 2 ? BARKL : [.5, .46, .38], 6); prev = p }
  const top = prev; for (let f = 0; f < 9; f++) { const a = f / 9 * TAU + r() * .3, dir = [Math.cos(a), 0, Math.sin(a)], L = 2.6 + r(), W = 1.3; let p0 = top, ang = .7 - r() * .4;
    for (let k = 0; k < 3; k++) { const seg = L / 3, p1 = [p0[0] + dir[0] * Math.cos(ang) * seg, p0[1] + Math.sin(ang) * seg, p0[2] + dir[2] * Math.cos(ang) * seg], side = [-dir[2] * W / 2, 0, dir[0] * W / 2], v0 = .5 * (k / 3), v1 = .5 * ((k + 1) / 3), up = nrm([-dir[0] * Math.sin(ang) * .5, 1, -dir[2] * Math.sin(ang) * .5]);
      G.quad([[p0[0] - side[0], p0[1], p0[2] - side[2]], [p0[0] + side[0], p0[1], p0[2] + side[2]], [p1[0] + side[0], p1[1], p1[2] + side[2]], [p1[0] - side[0], p1[1], p1[2] - side[2]]], [up, up, up, up], [[0, v0], [.5, v0], [.5, v1], [0, v1]], [.95, 1, .9]); p0 = p1; ang -= .45 + r() * .2 } }
  return G.build() }
/* bush: flowering (bougainvillea) or plain hedge clump */
function bush(seed, flower) { const r = rngF(seed), G = Geo(), R = .8 + r() * .5, crown = [0, R * .7, 0]; for (let i = 0; i < 34; i++) { const u = r(), a = r() * TAU, c = [Math.cos(a) * R * Math.sqrt(1 - u * u) * .9, R * .25 + u * R * 1.1, Math.sin(a) * R * Math.sqrt(1 - u * u) * .9], t = .8 + r() * .25; card(G, flower && i % 2 ? 'flower' : 'broad', c, [c[0], c[1] - R * .3, c[2]], 1.1 + r() * .5, r() * TAU, crown, [t, t, t], flower && i % 2 ? .55 + r() * .3 : null) } return G.build() }
/* grass tuft: 3 crossed blade cards */
function tuft() { const G = Geo(); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI, d = [Math.cos(a), 0, Math.sin(a)]; const side = [-d[2] * .35, 0, d[0] * .35]; G.quad([[-side[0], 0, -side[2]], [side[0], 0, side[2]], [side[0], .55, side[2]], [-side[0], .55, -side[2]]], [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]], [[.5, 0], [1, 0], [1, .25], [.5, .25]], [1, 1, 1]) } return G.build() }

/* ---------- materials ---------- */
let MATS = null;
function mats() { if (MATS) return MATS; const map = atlas(); const mk = sway => { const m = K.floraMat(sway, { map, double: true, rough: .8 }); m.alphaTest = .45; m.userData.g4skip = true; return m };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .45 }), dist = new THREE.MeshDistanceMaterial({ map, alphaTest: .45 });
  return MATS = { tree: mk(.0025), plant: mk(.02), grass: mk(.05), depth, dist } }

/* ---------- placement helpers ---------- */
function groundSampler(W) {   /* the world's big ground canvas (if any): colour at (x, z) */
  let best = null; for (const o of W.ctx.group.children) { if (!o.isMesh || !o.material || !o.material.map || !o.material.map.image || !o.material.map.image.getContext) continue; const g = o.geometry; g.computeBoundingBox(); const b = g.boundingBox.clone().applyMatrix4(o.matrixWorld), w = b.max.x - b.min.x, d = b.max.z - b.min.z;
    if (b.max.y - b.min.y < 1 && w > 150 && d > 150 && (!best || w * d > best.a)) best = { a: w * d, b, cv: o.material.map.image } }
  if (!best) return null; let data = null; try { data = best.cv.getContext('2d').getImageData(0, 0, best.cv.width, best.cv.height).data } catch (e) { return null } const { b, cv } = best;
  return (x, z) => { const u = (x - b.min.x) / (b.max.x - b.min.x), v = (z - b.min.z) / (b.max.z - b.min.z); if (u < 0 || u > 1 || v < 0 || v > 1) return null; const i = ((v * (cv.height - 1) | 0) * cv.width + (u * (cv.width - 1) | 0)) * 4; return [data[i], data[i + 1], data[i + 2]] } }
const isGreen = c => c && c[1] > c[0] * 1.08 && c[1] > c[2] * 1.15;
function roadSegs(W) { return (W.mapRoads || []).filter(r => r && r.length >= 5) }
function roadDist(segs, x, z) { let d = 1e9; for (const r of segs) { const dx = r[2] - r[0], dz = r[3] - r[1], L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - r[0]) * dx + (z - r[1]) * dz) / L)); d = Math.min(d, Math.hypot(x - r[0] - dx * t, z - r[1] - dz * t) - r[4] / 2) } return d }

/* instanced, chunked placement: items [{x,y,z,s,ry,tint}] -> one InstancedMesh per (variant, 64 m chunk) */
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();
function place(W, geos, items, mat, opt) { const M = mats(), chunks = new Map(); items.forEach((it, i) => { const k = (it.v = i % geos.length) + ':' + Math.floor(it.x / 64) + ',' + Math.floor(it.z / 64); (chunks.get(k) || chunks.set(k, []).get(k)).push(it) });
  for (const [k, list] of chunks) { const g0 = geos[list[0].v], g = g0.clone(); let cx = 0, cz = 0; list.forEach(it => { cx += it.x; cz += it.z }); cx /= list.length; cz /= list.length; let rr = 0; list.forEach(it => rr = Math.max(rr, Math.hypot(it.x - cx, it.z - cz) + g0.boundingSphere.radius * it.s));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, g0.boundingSphere.center.y, cz), rr + 2); const im = new THREE.InstancedMesh(g, mat, list.length); im.userData.noMerge = true; im.userData.g4flora = true;
    list.forEach((it, i) => { q4.setFromAxisAngle(UP, it.ry); m4.compose(v3.set(it.x, it.y, it.z), q4, s3.set(it.s, it.s * (it.sy || 1), it.s)); im.setMatrixAt(i, m4); im.setColorAt(i, col.setRGB(it.tint[0], it.tint[1], it.tint[2])) });
    im.castShadow = !!opt.shadow; im.receiveShadow = true; im.customDepthMaterial = M.depth; im.customDistanceMaterial = M.dist; W.ctx.group.add(im); S.tris += g.index.count / 3 * list.length } }

/* ---------- biome: tropical (Chiang Mai first) ---------- */
function tropical(W, cfg) { const t0 = performance.now(), P = G4.P(), k = P.veg || 1, M = mats(), r = rngF(97 + (W.id.length * 131)), gs = groundSampler(W), segs = roadSegs(W), B = cfg.bounds || W.bounds || { x0: -230, x1: 330, z0: -175, z1: 175 };
  const circles = W.ctx.circles || []; const okFree = (x, z, rad) => { const y = W.surface ? W.surface(x, z) : 0; if (y == null || Math.abs(y) > .35) return null; if (AV.isFree && !AV.isFree(W, x, z, rad)) return null; for (const c of circles) if (Math.abs(c[0] - x) < c[2] + rad && Math.abs(c[1] - z) < c[2] + rad && Math.hypot(c[0] - x, c[1] - z) < c[2] + rad) return null; return y };
  const ok2 = cfg.floraOk || (() => true), taken = []; const clear = (x, z, rad) => { for (const t of taken) if (Math.abs(t[0] - x) < rad + t[2] && Math.abs(t[1] - z) < rad + t[2] && Math.hypot(t[0] - x, t[1] - z) < rad + t[2]) return false; return true };
  const pick = (n, rad, minRoad, wantGreen, maxTry) => { const out = []; for (let t = 0; out.length < n && t < (maxTry || n * 40); t++) { const x = B.x0 + r() * (B.x1 - B.x0), z = B.z0 + r() * (B.z1 - B.z0); if (!ok2(x, z)) continue; if (segs.length && roadDist(segs, x, z) < minRoad) continue; const c = gs && gs(x, z); if (wantGreen && gs && !isGreen(c)) continue; if (!clear(x, z, rad)) continue; const y = okFree(x, z, rad); if (y == null) continue; taken.push([x, z, rad]); out.push({ x, y, z, ry: r() * TAU }) } return out };
  const tint = (a, b) => { const t = a + r() * (b - a); return [t * (.94 + r() * .1), t, t * (.88 + r() * .12)] };
  /* big shade trees on green ground + street trees along kerbs */
  const big = pick(Math.round(46 * k), 3.2, 4.5, true).concat(streetTrees(W, segs, Math.round(30 * k), okFree, clear, taken, r)); big.forEach(it => { it.s = .85 + r() * .4; it.tint = tint(.82, 1.08); circles.push([it.x, it.z, .55]) });
  const rain = [1, 2, 3].map(s => rainTree(s * 7919)), round = [1, 2, 3].map(s => roundTree(s * 104729));
  place(W, rain, big.filter((_, i) => i % 3 !== 2), M.tree, { shadow: true }); place(W, round, big.filter((_, i) => i % 3 === 2), M.tree, { shadow: true });
  const palms = pick(Math.round(40 * k), 1.2, 3, false); palms.forEach(it => { it.s = .9 + r() * .35; it.tint = tint(.85, 1.05); circles.push([it.x, it.z, .3]) }); place(W, [1, 2, 3].map(s => palm(s * 31337)), palms, M.tree, { shadow: true });
  const ban = pick(Math.round(70 * k), 1.1, 2.6, true); ban.forEach(it => { it.s = .8 + r() * .5; it.tint = tint(.85, 1.1) }); place(W, [1, 2].map(s => banana(s * 2711)), ban, M.plant, { shadow: P.shadow >= 2048 });
  const bu = pick(Math.round(140 * k), .9, 2.2, false); bu.forEach((it, i) => { it.s = .7 + r() * .6; it.tint = tint(.8, 1.1) }); place(W, [bush(11, true), bush(12, false), bush(13, false), bush(14, true)], bu, M.plant, { shadow: P.shadow >= 2048 });
  S.trees = big.length + palms.length; S.plants = ban.length + bu.length;
  /* grass tufts: streamed around the player on green ground */
  if (gs) grassStream(W, gs, segs, Math.round(1800 * k), M);
  S.ms = Math.round(performance.now() - t0) }
function streetTrees(W, segs, n, okFree, clear, taken, r) { const out = []; let tries = 0; while (out.length < n && tries++ < n * 30 && segs.length) { const s = segs[r() * segs.length | 0], L = Math.hypot(s[2] - s[0], s[3] - s[1]); if (L < 20 || s[4] < 6.5) continue; const t = .1 + r() * .8, dx = (s[2] - s[0]) / L, dz = (s[3] - s[1]) / L, side = r() < .5 ? -1 : 1, off = s[4] / 2 + 2.4 + r() * 1.2, x = s[0] + dx * L * t - dz * off * side, z = s[1] + dz * L * t + dx * off * side;
    if (!clear(x, z, 3)) continue; const y = okFree(x, z, 1.2); if (y == null) continue; taken.push([x, z, 3]); out.push({ x, y, z, ry: r() * TAU }) } return out }
function grassStream(W, gs, segs, cap, M) { const g = tuft(), im = new THREE.InstancedMesh(g, M.grass, cap); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; im.userData.noMerge = true; im.userData.g4flora = true; W.ctx.group.add(im);
  /* a fixed jittered lattice (stable as you walk), filtered to green, free ground once; only the cells near the player are drawn */
  const pts = [], r = rngF(555), B = { x0: -260, x1: 340, z0: -190, z1: 190 }; for (let x = B.x0; x < B.x1; x += 1.6) for (let z = B.z0; z < B.z1; z += 1.6) { const px = x + r() * 1.5, pz = z + r() * 1.5, c = gs(px, pz); if (!isGreen(c)) continue; if (segs.length && roadDist(segs, px, pz) < 1.2) continue; const y = W.surface ? W.surface(px, pz) : 0; if (y == null || Math.abs(y) > .35) continue; pts.push([px, y, pz, .6 + r() * .9, r() * TAU, .8 + r() * .35]) }
  const grid = new Map(); for (const p of pts) { const k = Math.floor(p[0] / 16) + ',' + Math.floor(p[2] / 16); (grid.get(k) || grid.set(k, []).get(k)).push(p) }
  let lx = 1e9, lz = 1e9, acc = 0; const R = 34;
  const upd = () => { const P = AV.P; if (!P || Math.hypot(P.x - lx, P.z - lz) < 4) return; lx = P.x; lz = P.z; let n = 0; for (let gx = Math.floor((P.x - R) / 16); gx <= Math.floor((P.x + R) / 16); gx++) for (let gz = Math.floor((P.z - R) / 16); gz <= Math.floor((P.z + R) / 16); gz++) { const l = grid.get(gx + ',' + gz); if (!l) continue;
      for (const p of l) { if (n >= cap) break; const d = Math.hypot(p[0] - P.x, p[2] - P.z); if (d > R) continue; const fade = 1 - Math.max(0, (d - R * .7) / (R * .3)); q4.setFromAxisAngle(UP, p[4]); m4.compose(v3.set(p[0], p[1], p[2]), q4, s3.set(p[3], p[3] * fade, p[3])); im.setMatrixAt(n, m4); im.setColorAt(n, col.setRGB(p[5] * .95, p[5], p[5] * .85)); n++ } }
    im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; S.tufts = n };
  W.ctx.upd.push(dt => { acc += dt || .016; if (acc > .25) { acc = 0; upd() } }); upd() }

G4.hooks.push((W, cfg) => { S.world = W.id; S.trees = S.plants = S.tufts = S.tris = 0; if (cfg.flora === 'tropical') try { tropical(W, cfg) } catch (e) { console.warn('G4 flora', e); S.err = String(e) } });
})(window.AV);
