/* APEVERSE 5.0 G5 - g5_vehicles.js : the reusable vehicle model kit (every city's traffic, parked rows, rentals, police, missions).
   The old fleet was side profiles extruded straight across the width: slab sides, flat roofs, no tumblehome, cylinder tyres.
   G5 builds each body as a LOFT of rounded cross-sections along the car (superellipse sections, crisp lower edge, tumblehome),
   so bonnets slope, flanks curve, noses and tails round off in plan, wheel arches are real cut-outs with dark liners, and the cabin
   is a separate glass loft with painted A / C pillars, a black B pillar and a painted roof skin. Wheels are lathed tyres (sidewall
   bulge) with dished rims, spokes, hub and brake disc. Head / tail lights, grilles, badges, plates, mirrors, handles, door seams,
   wipers, skirts, exhausts.
   Same contract as city_life.js: one merged geometry per builder, front = +z, ground = y 0, the same wheelbase / track / length as
   before (driving reach, parked rows and collisions are unchanged), `aPaint` = per-instance body paint, `aGlow` = night lights.
   NEW `aMat` per-vertex material class read by the wrapped CY.vehMat: 1 glossy paint, 2 glass, 3 chrome, 4 rubber / plastic.
   Fictional collection (no real badges): Kanok Vio (sedan), Pommo City (hatch), Ridgeback (SUV), Mulah Cargo (van), Taxi (sedan + sign),
   Vela GT (coupe), Saw Thong 4x4 (pickup), Rot Daeng (songthaew), Lumo (scooter), Strada (bicycle), Metro (bus), Wiener Linie (tram).
   ?g5=0 (or ?g5veh=0) keeps the old fleet, for before / after comparisons from the same build. */
'use strict';
(function (AV) {
const CY = AV.city, K = AV.kit; if (!CY || !CY.VB || !K || !window.THREE) return;
const G5 = AV.g5 = AV.g5 || {}, Q = location.search + location.hash;
G5.veh = { on: !/[?&#]g5(veh)?=0/.test(Q), built: {}, tris: {} };
if (!G5.veh.on) return;
const V0 = G5.veh.orig = Object.assign({}, CY.VB);
const TAU = Math.PI * 2, PI2 = Math.PI / 2, M = K.M, BX = K.BG.box;
const PAINT = 1, GLS = 2, CHR = 3, RUB = 4;
/* detail tier: 0 = light (Low and Medium presets: the owner's Iris Xe laptop), 2 = full (High / Ultra). Tier 1 stays available. */
let Q5 = 1, FORCE = null; const LQ = (a, b, c) => [a, b, c][Q5], qNow = () => ((K.q && K.q()) | 0) >= 2 ? 2 : 0;   /* measured on the Iris Xe laptop: the Medium tier on moving traffic cost ~9 FPS, so Low + Medium presets use the Low tier and High / Ultra the full models */
const C = { glass: 0x223040, trim: 0x141518, chrome: 0xccd0d4, tyre: 0x151515, rim: 0xb8bcc2, plate: 0xf0f0e6, head: 0xf4f8ff, tail: 0xb81414, amber: 0xff8a1a, liner: 0x0a0a0b, seat: 0x2a2a2e, grey: 0x5a5e64 };
const GC = {}, gcache = (k, f) => GC[k] || (GC[k] = f());
const CYL = n => gcache('c' + n, () => new THREE.CylinderGeometry(1, 1, 1, n)), SPH = () => gcache('s', () => new THREE.SphereGeometry(1, 14, 10)), TOR = (t, n) => gcache('t' + t + n, () => new THREE.TorusGeometry(1, t, 6, n));
/* part tuple: [geo, colour, matrix, glow, paint, matClass] */
const prt = (g, c, m, mat, gl) => [g, c, m, gl || 0, 0, mat || 0];
function vm(parts) { const g = K.merge(parts), n = g.attributes.position.count, ap = new Float32Array(n), am = new Float32Array(n); let o = 0;
  for (const p of parts) { const k = p[0].index ? p[0].index.count : p[0].attributes.position.count; if (p[4]) ap.fill(1, o, o + k); if (p[5]) am.fill(p[5], o, o + k); o += k }
  g.setAttribute('aPaint', new THREE.BufferAttribute(ap, 1)); g.setAttribute('aMat', new THREE.BufferAttribute(am, 1)); return g }
/* a bar (box or cylinder) from point a to point b */
const _y = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _q = new THREE.Quaternion();
function barM(a, b, t, t2) { _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = _d.length() || 1e-4; _q.setFromUnitVectors(_y, _d.multiplyScalar(1 / L));
  return new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q, new THREE.Vector3(t, L, t2 == null ? t : t2)) }
/* Catmull-Rom through [[z, y], ...] then linear lookup by z */
function spl(pts, n) { n = n || 8; const out = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
  for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (p0, p1, p2, p3) => .5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); out.push([f(a[0], b[0], c[0], d[0]), f(a[1], b[1], c[1], d[1])]) } }
  out.push(pts[pts.length - 1]); return out }
function at(P, z) { if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (P[i][0] >= z) { const a = P[i - 1], b = P[i], t = (z - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, t)) } return P[P.length - 1][1] }
const curve = pts => { const P = spl(pts); return z => at(P, z) };
/* x on a station's surface at height y (superellipse |x|^e + |y|^e = 1, tumblehome above the middle) */
function sideX(s, y) { const hh = (s.yt - s.yb) / 2, v = Math.max(-1, Math.min(1, (y - (s.yt + s.yb) / 2) / (hh || 1e-4))), e = v < 0 ? (s.eb || 8) : (s.e || 3);
  return s.hw * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), e)), 1 / e) * (1 - (s.tk || 0) * Math.max(0, v) - (s.tb || 0) * Math.max(0, -v)) }
/* LOFT: stations [{z, yb, yt, hw, e (top exponent), eb (bottom exponent), tk (tumblehome), tb (tuck-under)}], z ascending */
function loft(S, seg) { seg = Math.max(8, Math.round((seg || 22) * LQ(.55, .75, 1) / 2) * 2); const ns = S.length, pos = [], uv = [], idx = [];
  for (let i = 0; i < ns; i++) { const s = S[i], hh = (s.yt - s.yb) / 2, my = (s.yt + s.yb) / 2;
    for (let j = 0; j < seg; j++) { const a = j / seg * TAU, ca = Math.cos(a), sa = Math.sin(a), e = 2 / (sa < 0 ? (s.eb || 8) : (s.e || 3)), cx = Math.sign(ca) * Math.pow(Math.abs(ca), e), cy = Math.sign(sa) * Math.pow(Math.abs(sa), e);
      pos.push(cx * s.hw * (1 - (s.tk || 0) * Math.max(0, cy) - (s.tb || 0) * Math.max(0, -cy)), my + cy * hh, s.z); uv.push(j / seg, i / (ns - 1)) } }
  for (let i = 0; i < ns - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c) }
  for (const [i, dir] of [[0, -1], [ns - 1, 1]]) { const c0 = pos.length / 3, s = S[i]; pos.push(0, (s.yt + s.yb) / 2, s.z); uv.push(.5, .5);
    for (let j = 0; j < seg; j++) { const k = (i * seg + j) * 3; pos.push(pos[k], pos[k + 1], pos[k + 2]); uv.push(0, 0) }
    for (let j = 0; j < seg; j++) { const a = c0 + 1 + j, b = c0 + 1 + (j + 1) % seg; if (dir > 0) idx.push(c0, a, b); else idx.push(c0, b, a) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g }
/* PATCH: the part of a loft surface between angles a0..a1 (same section formula), pushed out by off: windows, lenses */
function patch(stf, z0, z1, a0, a1, nz, na, off) { nz = Math.max(2, Math.round(nz * LQ(.3, .6, 1))); na = Math.max(1, Math.round(na * LQ(.25, .5, 1))); const pos = [], idx = [], W = na + 1;
  for (let i = 0; i <= nz; i++) { const z = z0 + (z1 - z0) * i / nz, s = stf(z), hh = (s.yt - s.yb) / 2, my = (s.yt + s.yb) / 2;
    for (let j = 0; j <= na; j++) { const a = a0 + (a1 - a0) * j / na, ca = Math.cos(a), sa = Math.sin(a), e = 2 / (sa < 0 ? (s.eb || 8) : (s.e || 3)), cx = Math.sign(ca) * Math.pow(Math.abs(ca), e), cy = Math.sign(sa) * Math.pow(Math.abs(sa), e), k = 1 - (s.tk || 0) * Math.max(0, cy) - (s.tb || 0) * Math.max(0, -cy);
      pos.push(cx * s.hw * k + ca * off, my + cy * hh + sa * off, z) } }
  for (let i = 0; i < nz; i++) for (let j = 0; j < na; j++) { const a = i * W + j, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g }
/* stations between z0 and z1, denser at the ends (rounded noses) */
function stations(z0, z1, n, f) { n = Math.max(4, Math.round(n * LQ(.45, .65, 1))); const S = []; for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * (1 - Math.cos(Math.PI * i / n)) / 2; S.push(Object.assign({ z }, f(z))) } return S }
/* ---------- wheels: lathed tyre with sidewall bulge, dished rim, spokes, hub, brake disc; axle along x ---------- */
function tyreGeo(r, w) { return gcache('ty' + r + '_' + w + '_' + Q5, () => { const pts = (Q5 === 2 ? [[.7, -.5], [.9, -.5], [.97, -.44], [1, -.3], [1, .3], [.97, .44], [.9, .5], [.7, .5]] : [[.7, -.5], [.95, -.48], [1, -.3], [1, .3], [.95, .48], [.7, .5]]).map(q => new THREE.Vector2(q[0] * r, q[1] * w));
  const g = new THREE.LatheGeometry(pts, LQ(10, 14, 20)); g.rotateZ(PI2); return g }) }
function rimGeo(r, w, spokes, s) { return gcache('rim' + r + '_' + w + '_' + spokes + '_' + s + '_' + Q5, () => { const parts = [[CYL(LQ(10, 12, 18)), 0, M(0, 0, 0, r * .7, w * .9, r * .7, 0, 0, PI2)]]; if (Q5 === 2) parts.push([TOR(.16, 18), 0, M(s * w * .42, 0, 0, r * .66, r * .66, r * .66, 0, PI2, 0)]); if (Q5 > 0) parts.push([CYL(8), 0, M(s * w * .5, 0, 0, r * .17, w * .12, r * .17, 0, 0, PI2)]);
  if (Q5 > 0) for (let k = 0; k < spokes; k++) { const a = k / spokes * TAU; parts.push([BX, 0, M(s * w * .45, Math.sin(a) * r * .38, Math.cos(a) * r * .38, w * .1, r * .13, r * .5, -a, 0, 0)]) }
  return K.merge(parts) }) }
function wheel(out, x, y, z, r, w, o) { o = o || {}; const s = Math.sign(x || 1), sm = M(x, y, z);
  out.push(prt(tyreGeo(r, w), C.tyre, M(x, y, z), RUB), prt(rimGeo(r, w, o.spokes || 5, s), o.rim || C.rim, sm, CHR), prt(CYL(LQ(8, 10, 14)), 0x3a3c40, M(x - s * w * .1, y, z, r * .56, w * .25, r * .56, 0, 0, PI2), RUB)); if (Q5 === 2) out.push(prt(CYL(14), C.liner, M(x - s * w * .35, y, z, r * .72, w * .1, r * .72, 0, 0, PI2), RUB));
  if (o.cap) out.push(prt(CYL(12), o.cap, M(x + s * w * .52, y, z, r * .3, .01, r * .3, 0, 0, PI2), PAINT)) }
/* ---------- the generic car ---------- */
/* spec: L0 L1 (rear / front z), W, r, tw, ax [rear z, front z], sill, top [[z,y]] (shoulder / bonnet / deck), bot [[z,y]], plan [[z, frac]],
   gh { pts [[z,y]] roof line, z0, z1 (glass ends), r0, r1 (roof skin), zB (B pillar), w (fraction), tk }, hl / tl heights, e, tk */
function car(spec, col) { col = col == null ? 0xd8d8dc : col;
  const out = [], P = (g, m, gl) => [g, col, m, gl || 0, 1, PAINT], top = curve(spec.top), bot = curve(spec.bot), plan = curve(spec.plan), W2 = spec.W / 2, r = spec.r, R = r + (spec.archGap || .07);
  const yb = z => { let y = bot(z); for (const a of spec.ax) { const d = Math.abs(z - a); if (d < R) y = Math.max(y, r + Math.sqrt(R * R - d * d) * .97) } return y };
  const st = z => ({ yb: yb(z), yt: top(z), hw: W2 * plan(z), e: spec.e || 3.2, eb: 9, tk: spec.tk || .1, tb: .04 });
  const body = stations(spec.L0, spec.L1, spec.n || 40, st); out.push(P(loft(body, 20)));
  /* arch liners (dark wheel wells) + side skirts */
  for (const a of spec.ax) out.push(prt(BX, C.liner, M(0, r + R * .38, a, spec.W * .86, R * .9, R * 1.8), RUB));
  /* cabin: painted shell + inset glass panels (windscreen, side windows split by the B pillar, rear window); the painted gaps
     between panels ARE the A / B / C pillars and the roof */
  const gh = spec.gh, roof = curve(gh.pts), gw = gh.w || .93, gst = z => { const s = st(z); return { yb: top(z) - .04, yt: Math.max(top(z) - .03, roof(z)), hw: s.hw * gw, e: gh.e || 4.5, eb: 9, tk: gh.tk || .26 } };
  out.push(P(loft(stations(gh.z0, gh.z1, 26, gst), 18)));
  const A0 = gh.aT || .98, sw = gh.sw || [-.25, .66], glass = (z0, z1, a0, a1) => { if (z1 - z0 > .04) out.push(prt(patch(gst, z0, z1, a0, a1, 10, 8, .008), C.glass, null, GLS)) };
  glass(gh.r1, gh.z1 - .03, A0, Math.PI - A0); if (gh.rear !== false) glass(gh.z0 + .03, gh.r0, A0, Math.PI - A0);
  if (gh.side !== false) { const sz0 = gh.z0 + (gh.cw || .25), sz1 = gh.z1 - (gh.aw || .16); for (const [a0, a1] of [[sw[0], sw[1]], [Math.PI - sw[1], Math.PI - sw[0]]]) { if (gh.zB != null) { glass(sz0, gh.zB - .05, a0, a1); glass(gh.zB + .05, sz1, a0, a1) } else glass(sz0, sz1, a0, a1) } }
  const ptAt = (z, y, d) => { const s = gst(z); return [sideX(s, y) + (d || 0), y, z] };
  for (const sd of [-1, 1]) { const f = q => [q[0] * sd, q[1], q[2]];
    /* chrome belt line along the glass */
    const z0 = gh.z0 + .12, z1 = gh.z1 - .12; out.push(prt(BX, C.chrome, barM(f(ptAt(z0, top(z0) - .01, .012)), f(ptAt(z1, top(z1) - .01, .012)), .018, .018), CHR));
    /* door seams, handles, side skirt */
    const seam = z => { const s = st(z), y0 = s.yb + .06, y1 = top(z) - .05; if (y1 - y0 > .1) out.push(prt(BX, C.trim, barM([sd * (sideX(s, (y0 + y1) / 2) + .003), y0, z], [sd * (sideX(s, (y0 + y1) / 2) + .003), y1, z], .012, .012))) };
    if (Q5 > 0) for (const z of spec.seams || []) seam(z);
    for (const z of spec.handles || []) { const s = st(z), y = top(z) - .13; out.push(prt(BX, C.chrome, M(sd * (sideX(s, y) + .012), y, z, .02, .03, .18), CHR)) }
    { const zs = spec.ax[0] + R + .05, ze = spec.ax[1] - R - .05, s = st((zs + ze) / 2), y = s.yb + .05; out.push(prt(BX, C.trim, M(sd * (sideX(s, y) + .006), y, (zs + ze) / 2, .03, .1, ze - zs), RUB)) }
    /* mirror */
    { const z = gh.z1 - .16, s = st(z), y = top(z) + .1, x = sideX(s, top(z) - .02); out.push(P(SPH(), M(sd * (x + .11), y, z, .11, .065, .07)), prt(BX, C.trim, barM([sd * (x - .02), y - .06, z], [sd * (x + .06), y - .02, z], .03, .03))) }
    /* lights */
    const hz = spec.L1 - (spec.hlz || .14), hs = st(hz), hy = spec.hl || top(hz) - .1, hxo = sideX(hs, hy), hx = sd * Math.min(hxo - .2, W2 * .62);
    out.push(prt(BX, C.head, M(hx, hy, hz + .02, .3, .07, .16, 0, sd * .32, 0), CHR, 1), prt(BX, C.trim, M(hx, hy, hz - .01, .34, .095, .16, 0, sd * .32, 0), RUB), prt(BX, C.amber, M(sd * (hxo - .03), hy - .01, hz - .12, .03, .05, .1), CHR, .5));
    const tz = spec.L0 + (spec.tlz || .07), ts = st(tz), ty = spec.tlY || top(tz) - .09, tx = sideX(ts, ty);
    out.push(prt(BX, C.tail, M(sd * (tx - .2), ty, tz - .02, .36, .1, .1), CHR, .6), prt(BX, C.tail, M(sd * (tx - .02), ty, tz + .1, .05, .09, .24), CHR, .6));
  }
  /* nose: grille, badge, bumper, intakes, plate; tail: bumper, plate, exhaust; wipers */
  { const z = spec.L1, gy = spec.gy || (bot(z - .05) + top(z - .1)) / 2 + .02; out.push(prt(BX, C.trim, M(0, gy, z - .06, spec.W * (spec.gw || .36), spec.gh2 || .14, .1), RUB));
    for (let k = -1; k <= 1; k++) out.push(prt(BX, C.chrome, M(0, gy + k * .04, z - .02, spec.W * (spec.gw || .36) * .96, .012, .02), CHR));
    out.push(prt(CYL(14), C.chrome, M(0, gy + .1, z - .03, .05, .02, .05, PI2, 0, 0), CHR), prt(BX, C.trim, M(0, bot(z) + .08, z - .1, spec.W * .9, .14, .14), RUB), prt(BX, C.liner, M(0, bot(z) + .1, z - .02, spec.W * .5, .06, .04), RUB), prt(BX, C.plate, M(0, bot(z) + .14, z + .005, .46, .11, .02)));
    const zr = spec.L0; out.push(prt(BX, C.trim, M(0, bot(zr) + .09, zr + .1, spec.W * .9, .16, .14), RUB), prt(BX, C.plate, M(0, spec.plY || top(zr + .1) - .24, zr - .005, .46, .11, .02)), prt(CYL(10), C.chrome, M(spec.W * .3, bot(zr) + .05, zr + .05, .035, .12, .035, PI2, 0, 0), CHR));
    for (const sd of [-1, 1]) { const zw = gh.z1 - .08; out.push(prt(BX, C.trim, barM([sd * .05, top(zw) + .02, zw], [sd * .62, top(zw) + .03, zw - .05], .02, .015))) } }
  for (const a of spec.ax) for (const sd of [-1, 1]) wheel(out, sd * (W2 - spec.tw * .55), r, a, r, spec.tw, { spokes: spec.spokes, cap: spec.cap });
  if (spec.extra) spec.extra(out, { P, top, roof, st, gst, col });
  return vm(out);
}
/* ---------- fleet specs (dimensions match the old fleet) ---------- */
const SPEC = {
  car: { L0: -2.25, L1: 2.25, W: 1.74, r: .31, tw: .2, ax: [-1.26, 1.32], e: 4.4, tk: .12, seams: [-1.55, -.3, .98], handles: [-.75, .45],
    top: [[-2.25, .6], [-2.2, .84], [-1.95, .94], [-1.6, .97], [-1, .95], [0, .92], [1, .9], [1.7, .84], [2.12, .74], [2.25, .56]],
    bot: [[-2.25, .42], [-2.05, .3], [2.0, .3], [2.25, .36]], plan: [[-2.25, .88], [-2.05, .97], [-1.6, 1], [1.5, 1], [2.05, .96], [2.25, .86]],
    gh: { pts: [[-1.66, .97], [-1.25, 1.26], [-.85, 1.4], [-.2, 1.43], [.2, 1.41], [.62, 1.2], [1.04, .92]], z0: -1.66, z1: 1.04, r0: -.9, r1: .26, zB: -.32 } },
  hatch: { L0: -1.98, L1: 2.0, W: 1.66, r: .3, tw: .2, ax: [-1.2, 1.25], e: 4.4, tk: .12, seams: [-.25, .92], handles: [.35],
    top: [[-1.98, .5], [-1.95, .8], [-1.8, .95], [-1.2, .96], [0, .92], [.9, .89], [1.55, .84], [1.9, .72], [2.0, .52]],
    bot: [[-1.98, .42], [-1.8, .3], [1.8, .3], [2.0, .36]], plan: [[-1.98, .9], [-1.8, .98], [1.4, 1], [1.85, .96], [2.0, .86]],
    gh: { pts: [[-1.86, .96], [-1.78, 1.25], [-1.62, 1.38], [-.8, 1.42], [.15, 1.39], [.55, 1.18], [.94, .9]], z0: -1.86, z1: .94, r0: -1.66, r1: .18, zB: -.22, cw: .26, cpw: .2 } },
  taxi: null, /* = car + sign (below) */
  suv: { L0: -2.3, L1: 2.3, W: 1.86, r: .4, tw: .26, ax: [-1.4, 1.45], e: 5.2, tk: .1, seams: [-1.45, -.25, 1.05], handles: [-.7, .5], spokes: 6, archGap: .09,
    top: [[-2.3, .7], [-2.28, 1.12], [-2.1, 1.2], [-1, 1.2], [0, 1.18], [1.1, 1.16], [1.85, 1.1], [2.22, .98], [2.3, .74]],
    bot: [[-2.3, .52], [-2.1, .42], [2.1, .42], [2.3, .5]], plan: [[-2.3, .86], [-2.15, .98], [1.7, 1], [2.15, .95], [2.3, .84]],
    gh: { pts: [[-2.2, 1.2], [-2.14, 1.55], [-1.95, 1.76], [-.6, 1.8], [.4, 1.77], [.75, 1.55], [1.12, 1.17]], z0: -2.2, z1: 1.12, r0: -2.02, r1: .4, zB: -.3, cw: .3, cpw: .2 },
    extra: (o, h) => { for (const sd of [-1, 1]) { o.push(prt(BX, C.chrome, M(sd * .66, 1.86, -.8, .04, .04, 2.2), CHR)); for (const z of [-1.8, .2]) o.push(prt(BX, C.trim, M(sd * .66, 1.83, z, .05, .06, .06), RUB)) }
      o.push(prt(BX, C.trim, M(0, .9, -2.33, .62, .5, .06), RUB), prt(CYL(16), C.tyre, M(0, .95, -2.42, .32, .18, .32, PI2, 0, 0), RUB), prt(CYL(16), 0x2a2a2e, M(0, .95, -2.52, .24, .02, .24, PI2, 0, 0), RUB)) } },
  van: { L0: -2.62, L1: 2.62, W: 1.9, r: .36, tw: .24, ax: [-1.75, 1.65], e: 6, tk: .05, seams: [1.0, -.2, -1.3], handles: [.65, -.95], n: 64,
    top: [[-2.62, 1.9], [-2.6, 2.2], [-2.45, 2.28], [1.2, 2.28], [1.6, 2.15], [2.0, 1.45], [2.4, 1.18], [2.6, .95], [2.62, .7]],
    bot: [[-2.62, .5], [-2.45, .4], [2.4, .4], [2.62, .48]], plan: [[-2.62, .9], [-2.5, .99], [1.9, 1], [2.45, .96], [2.62, .86]],
    gh: { pts: [[1.5, 2.3], [1.62, 2.26], [1.82, 1.9], [2.06, 1.5]], z0: 1.58, z1: 2.04, r0: 1.6, r1: 1.6, zB: null, c: false, side: false, rear: false, w: .99, tk: .05, e: 7, aT: .5 },
    extra: (o, h) => { for (const sd of [-1, 1]) { o.push(prt(BX, C.glass, M(sd * .95, 1.8, 1.2, .02, .55, .62), GLS), prt(BX, C.glass, M(sd * .945, 1.78, -.3, .02, .5, 1.5), GLS), prt(BX, C.glass, M(sd * .945, 1.78, -1.85, .02, .5, .95), GLS), prt(BX, C.trim, M(sd * .95, 1.42, -.9, .01, .03, 2.6), RUB)) }
      o.push(prt(BX, C.glass, M(0, 1.7, -2.63, 1.4, .5, .02), GLS), prt(BX, C.trim, M(0, 1.2, -2.635, .02, 1.5, .02), RUB)) }, gh2: .2, gw: .5, gy: .98, tlY: 1.3, plY: .75 },
  sport: { L0: -2.25, L1: 2.3, W: 1.84, r: .32, tw: .27, ax: [-1.35, 1.45], e: 3.6, tk: .18, seams: [-.55, .78], handles: [-.4], spokes: 10, archGap: .05,
    top: [[-2.25, .55], [-2.2, .78], [-1.9, .86], [-1.3, .84], [-.4, .8], [.6, .74], [1.4, .7], [2.0, .6], [2.3, .44]],
    bot: [[-2.25, .36], [-2.0, .26], [2.1, .24], [2.3, .3]], plan: [[-2.25, .82], [-2.0, .97], [-1.3, 1], [1.2, .98], [2.0, .9], [2.3, .7]],
    gh: { pts: [[-1.72, .84], [-1.2, 1.0], [-.7, 1.1], [-.2, 1.12], [.2, 1.06], [.7, .78]], z0: -1.72, z1: .72, r0: -.8, r1: .05, zB: null, cw: .4, cpw: .26, tk: .38 },
    hl: .6, hlz: .16, gw: .5, gh2: .1, gy: .4,
    extra: (o, h) => { o.push(h.P(BX, M(0, 1.0, -2.08, 1.62, .04, .3)), prt(BX, C.trim, M(-.62, .92, -2.06, .05, .16, .1), RUB), prt(BX, C.trim, M(.62, .92, -2.06, .05, .16, .1), RUB));
      for (const sd of [-1, 1]) o.push(prt(BX, C.liner, M(sd * .88, .5, .3, .03, .12, .55), RUB), prt(CYL(12), C.chrome, M(sd * .42, .3, -2.28, .055, .1, .055, PI2, 0, 0), CHR)) } },
  pickup: { L0: -2.65, L1: 2.68, W: 1.82, r: .38, tw: .26, ax: [-1.45, 1.6], e: 5.6, tk: .06, seams: [-.75, .25, 1.25], handles: [-.3, .8], spokes: 6, archGap: .09, n: 60,
    top: [[-2.65, 1.18], [-2.6, 1.2], [-.8, 1.2], [.2, 1.18], [1.3, 1.16], [2.3, 1.1], [2.6, 1.0], [2.68, .7]],
    bot: [[-2.65, .56], [-2.5, .46], [2.45, .46], [2.68, .5]], plan: [[-2.65, .97], [-2.55, 1], [2.2, 1], [2.55, .95], [2.68, .86]],
    gh: { pts: [[-.8, 1.2], [-.8, 1.72], [-.6, 1.78], [.45, 1.76], [.85, 1.5], [1.3, 1.16]], z0: -.8, z1: 1.3, r0: -.74, r1: .55, zB: .22, cw: .08, cpw: .14, tk: .16 },
    gw: .5, gh2: .3, gy: .88, tlY: 1.0, plY: .8,
    extra: (o, h) => { /* open bed: dark floor + inner walls over the body, tailgate line, rear step */
      o.push(prt(BX, C.glass, M(0, 1.48, -.805, 1.1, .3, .02), GLS), prt(BX, 0x26262a, M(0, 1.205, -1.72, 1.62, .01, 1.8), RUB), prt(BX, C.trim, M(0, 1.15, -2.66, 1.7, .02, .02), RUB), prt(BX, 0x8a8e94, M(0, .52, -2.7, 1.7, .12, .14), CHR));
      for (const sd of [-1, 1]) o.push(prt(BX, C.trim, M(sd * .86, 1.215, -1.72, .07, .03, 1.86), RUB)) } }
};
SPEC.taxi = Object.assign({}, SPEC.car, { extra: (o, h) => { o.push(prt(BX, C.trim, M(0, 1.47, -.35, .7, .05, .3), RUB), prt(BX, 0xfff0a0, M(0, 1.58, -.35, .62, .18, .24), CHR, 1));
  for (const sd of [-1, 1]) for (let k = 0; k < 7; k++) { const z = -1.05 + k * .3, s = h.st(z), y = .66; o.push(prt(BX, k % 2 ? 0x1a1a1a : 0xf4f4f4, M(sd * (sideX(s, y) + .004), y, z, .01, .1, .3))) } } });
/* ---------- songthaew: the pickup + covered bed (posts, window band, roof canopy, benches, step) ---------- */
function songthaew(col) { const sp = Object.assign({}, SPEC.pickup, { L0: -2.95, top: [[-2.95, 1.18], [-2.9, 1.2], [-.8, 1.2], [.2, 1.18], [1.3, 1.16], [2.3, 1.1], [2.6, 1.0], [2.68, .7]], plan: [[-2.95, .97], [-2.85, 1], [2.2, 1], [2.55, .95], [2.68, .86]],
  gh: { pts: [[.1, 1.2], [.1, 1.72], [.3, 1.76], [.55, 1.72], [.88, 1.48], [1.3, 1.16]], z0: .1, z1: 1.3, r0: .14, r1: .6, zB: null, cw: .06, cpw: .1, tk: .14 },
  extra: (o, h) => { const P = h.P; o.push(prt(BX, 0x3a2a24, M(0, 1.205, -1.42, 1.66, .01, 3.0), RUB), P(BX, M(0, 2.15, -1.2, 1.98, .07, 3.75)), prt(BX, 0x1c1c1e, M(0, 2.1, -1.2, 1.86, .03, 3.6), RUB), prt(BX, 0xf4f0e0, M(0, 2.32, .55, 1.3, .24, .08), 0, .3), P(BX, M(0, 1.95, .1, 1.84, .36, .06)), prt(BX, C.chrome, M(0, .62, -3.05, 1.5, .05, .3), CHR));
    for (const sd of [-1, 1]) { o.push(P(BX, M(sd * .9, 1.42, -1.42, .06, .44, 3.06)), P(BX, M(sd * .9, 2.02, -1.42, .06, .14, 3.06)), prt(BX, 0x5a2a20, M(sd * .6, 1.42, -1.5, .4, .1, 2.6)), prt(BX, C.chrome, M(sd * .95, 2.22, -1.14, .04, .08, 3.6), CHR), prt(CYL(8), C.chrome, M(sd * .78, 1.6, -2.95, .025, 1.1, .025), CHR));
      for (const z of [-.05, -1.0, -1.95, -2.9]) o.push(P(BX, M(sd * .9, 1.68, z, .06, .64, .08))) } } });
  return car(sp, col) }
/* ---------- two-wheelers ---------- */
function riderParts(o, x, y, z, shirt, helm, reach) { const skin = 0xc8946a, pants = 0x2a2c38, S = SPH();
  o.push(prt(S, shirt, M(x, y + .36, z, .2, .3, .14)), prt(S, skin, M(x, y + .76, z + .02, .095, .115, .105)), prt(S, helm, M(x, y + .8, z - .01, .135, .13, .145), CHR), prt(BX, 0x1a1a1a, M(x, y + .78, z + .13, .18, .06, .02), GLS));
  for (const sd of [-1, 1]) { o.push(prt(BX, pants, barM([x + sd * .1, y + .06, z], [x + sd * .12, y + .14, z + .4], .14, .13)), prt(BX, pants, barM([x + sd * .12, y + .14, z + .4], [x + sd * .13, y - .36, z + .5], .11, .11)), prt(BX, 0x2a2420, M(x + sd * .13, y - .4, z + .56, .1, .07, .22), RUB),
    prt(BX, shirt, barM([x + sd * .2, y + .58, z], [x + sd * .24, y + .36, z + reach * .4], .09, .09)), prt(BX, skin, barM([x + sd * .24, y + .36, z + reach * .4], [x + sd * .25, y + .38, z + reach], .07, .07))) } }
function scooter(col, opt) { col = col == null ? 0xc83a2a : col; const out = [], P = (g, m) => [g, col, m, 0, 1, PAINT], r = .27, tw = .11;
  /* front apron + leg shield (loft), floorboard, rear body (teardrop loft), seat, bar cowl with headlight, front fender */
  out.push(P(loft(stations(.36, .74, 12, z => ({ yb: .42 + (z - .36) * .5, yt: 1.05 - Math.pow((z - .55) / .2, 2) * .1, hw: .2 - Math.pow((z - .55) / .22, 2) * .07, e: 2.6, eb: 3 })), 16)));
  out.push(prt(BX, 0x2a2a2c, M(0, .38, .08, .36, .07, .58), RUB));
  out.push(P(loft(stations(-1.0, .14, 22, z => { const u = (z + 1.0) / 1.14; return { yb: .34 + Math.pow(1 - u, 2) * .5, yt: .82 + Math.sin(u * Math.PI) * .04 - Math.pow(1 - u, 3) * .12, hw: .12 + Math.sin(Math.pow(u, .7) * Math.PI) * .09, e: 2.4, eb: 3 } }), 18)));
  out.push(prt(loft(stations(-.88, .02, 12, z => ({ yb: .84, yt: .93 + Math.sin((z + .88) / .9 * Math.PI) * .03, hw: .15, e: 2.5, eb: 4 })), 14), 0x161616, null, RUB));
  out.push(P(loft(stations(.4, .7, 8, z => ({ yb: 1.02, yt: 1.16 - Math.pow((z - .55) / .15, 2) * .05, hw: .2, e: 2.4, eb: 3 })), 14)), prt(SPH(), C.head, M(0, 1.09, .69, .08, .05, .03), CHR, 1));
  out.push(P(loft(stations(.42, .92, 8, z => ({ yb: .5 + Math.pow((z - .67) / .25, 2) * .08, yt: .58 + Math.pow((z - .67) / .25, 2) * .02, hw: .08, e: 2, eb: 2 })), 10)));
  out.push(prt(BX, C.tail, M(0, .8, -1.0, .16, .06, .05), CHR, .7), prt(BX, C.plate, M(0, .6, -1.01, .18, .11, .02)), prt(CYL(10), C.chrome, M(.15, .36, -.62, .05, .5, .05, PI2, 0, 0), CHR), prt(BX, 0x2a2a2c, M(0, .96, -.98, .3, .03, .18), RUB));
  out.push(prt(BX, C.grey, barM([-.06, .4, .64], [-.06, 1.05, .48], .03, .03), CHR), prt(BX, C.grey, barM([.06, .4, .64], [.06, 1.05, .48], .03, .03), CHR), prt(BX, 0x1a1a1a, M(0, 1.14, .5, .68, .025, .025), RUB));
  for (const sd of [-1, 1]) out.push(prt(BX, 0x2a2a2a, barM([sd * .2, 1.15, .5], [sd * .24, 1.36, .48], .012, .012)), prt(SPH(), 0x1a1a1a, M(sd * .25, 1.39, .48, .06, .04, .02), CHR), prt(CYL(8), 0x1a1a1a, M(sd * .3, 1.14, .5, .025, .1, .025, 0, 0, PI2), RUB), prt(BX, C.amber, M(sd * .17, 1.05, .66, .04, .03, .03), CHR, .5));
  wheel(out, 0, r, .64, r, tw, { spokes: 5 }); wheel(out, 0, r, -.6, r, tw, { spokes: 5 });
  if (!(opt && opt.rider === false)) riderParts(out, 0, .9, -.3, 0x3a5a8a, 0xe8e8e8, .78); return vm(out) }
function bicycle(col, opt) { col = col == null ? 0x1a1a1a : col; const out = [], P = (g, m) => [g, col, m, 0, 1, PAINT], r = .33, bar = (a, b, t) => out.push(P(CYL(8), barM(a, b, t || .022)));
  for (const z of [.55, -.55]) { out.push(prt(TOR(.08, 24), C.tyre, M(0, r, z, r, r, r * 1.2, 0, PI2, 0), RUB), prt(TOR(.05, 24), C.rim, M(0, r, z, r * .9, r * .9, r * .9, 0, PI2, 0), CHR), prt(CYL(8), C.grey, M(0, r, z, .03, .1, .03, 0, 0, PI2), CHR));
    for (let k = 0, nk = LQ(0, 6, 12); k < nk; k++) { const a = k / nk * TAU; out.push(prt(BX, 0xb0b4b8, barM([0, r, z], [0, r + Math.sin(a) * r * .88, z + Math.cos(a) * r * .88], .006, .006), CHR)) } }
  const BB = [0, .33, -.02], ST = [0, .88, -.22], HT0 = [0, .66, .42], HT1 = [0, .95, .38];
  bar(BB, ST, .026); bar(BB, HT0, .03); bar(ST, HT1, .026); bar(HT0, HT1, .03); bar(ST, [0, r, -.55]); bar(BB, [0, r, -.55]); bar(HT0, [0, r, .55], .02);
  out.push(prt(SPH(), 0x1a1a1a, M(0, .95, -.25, .08, .035, .14), RUB), prt(CYL(6), C.grey, M(0, .91, -.24, .015, .08, .015), CHR), prt(BX, 0x2a2a2a, M(0, 1.03, .36, .56, .02, .02), RUB), prt(BX, C.grey, barM([0, .95, .38], [0, 1.03, .36], .02), CHR));
  for (const sd of [-1, 1]) out.push(prt(CYL(8), 0x6a4a30, M(sd * .27, 1.03, .36, .025, .1, .025, 0, 0, PI2), RUB));
  out.push(prt(CYL(16), C.chrome, M(.05, .33, -.02, .1, .01, .1, 0, 0, PI2), CHR), prt(BX, 0x2a2a2a, M(.1, .33, -.02, .02, .3, .03), RUB), prt(BX, 0x8a6a3a, M(0, .88, .6, .32, .2, .26)), prt(BX, 0x6a4a2a, M(0, .79, .6, .3, .02, .24)), P(BX, M(0, .66, -.56, .12, .02, .6)), prt(SPH(), C.head, M(0, .78, .56, .04, .04, .03), CHR, 1));
  if (!(opt && opt.rider === false)) riderParts(out, 0, .98, -.24, 0xd8d0c0, 0x2a6ad8, .62); return vm(out) }
/* ---------- big vehicles: city bus (chars_regional) and the Vienna tram ---------- */
function bus(col) { const c = col == null ? 0x2a8a4a : col, out = [], P = (g, m) => [g, c, m, 0, 1, PAINT], L0 = -5.8, L1 = 5.8, r = .5;
  const st = z => { let yb = .42; for (const a of [-3.4, 3.6]) { const d = Math.abs(z - a), R = r + .08; if (d < R) yb = Math.max(yb, r + Math.sqrt(R * R - d * d)) } const e = Math.min(1, (L1 - z) / .3, (z - L0) / .25); return { yb, yt: 3.15 - (1 - e) * .15, hw: 1.25 * (.9 + .1 * e), e: 7, eb: 10, tk: .04 } };
  out.push(P(loft(stations(L0, L1, 70, st), 22)));
  for (const a of [-3.4, 3.6]) out.push(prt(BX, C.liner, M(0, r + .25, a, 2.1, .5, 1.1), RUB));
  for (const sd of [-1, 1]) { out.push(prt(BX, C.glass, M(sd * 1.255, 2.25, -.3, .02, 1.0, 9.6), GLS), prt(BX, 0xf2f2ee, M(sd * 1.258, 1.55, 0, .01, .1, 11.2)));
    for (let z = -4.8; z < 5; z += 1.2) out.push(prt(BX, C.trim, M(sd * 1.262, 2.25, z, .01, 1.0, .07), RUB));
    out.push(prt(BX, C.glass, M(sd * 1.26, 1.6, 4.6, .015, 2.0, .9), GLS), prt(BX, C.trim, M(sd * 1.265, 1.6, 4.6, .01, 2.0, .03), RUB), prt(BX, C.trim, barM([sd * 1.2, 2.9, 5.7], [sd * 1.5, 2.6, 6.0], .04), RUB), prt(BX, C.trim, M(sd * 1.5, 2.35, 6.0, .06, .3, .14), GLS)) }
  out.push(prt(BX, C.glass, M(0, 2.0, 5.81, 2.2, 1.9, .02), GLS), prt(BX, 0x111111, M(0, 2.98, 5.8, 1.8, .22, .04)), prt(BX, 0xffa21a, M(0, 2.98, 5.83, 1.6, .14, .01), 0, 1), prt(BX, C.glass, M(0, 2.25, -5.81, 2.0, .9, .02), GLS), prt(BX, C.trim, M(0, .55, 5.82, 2.4, .3, .08), RUB), prt(BX, C.trim, M(0, .55, -5.82, 2.4, .3, .08), RUB), prt(BX, 0x3a3a3c, M(0, 3.2, -1.5, 1.6, .2, 2.4), RUB));
  for (const sd of [-1, 1]) out.push(prt(SPH(), C.head, M(sd * .85, .85, 5.79, .16, .08, .04), CHR, 1), prt(BX, C.tail, M(sd * 1.05, 1.1, -5.79, .14, .5, .04), CHR, .6));
  for (const a of [-3.4, 3.6]) for (const sd of [-1, 1]) wheel(out, sd * 1.05, r, a, r, .3, { spokes: 8, cap: 0x9a9ea4 }); return vm(out) }
function tram(col) { col = col == null ? 0xc81a1a : col; const out = [], P = (g, m) => [g, col, m, 0, 1, PAINT], L = 7.5;
  const st = z => { const e = Math.min(1, (L - Math.abs(z)) / .9); return { yb: .48, yt: 2.95 - (1 - e) * .12, hw: 1.2 * (.86 + .14 * Math.sqrt(Math.max(0, e))), e: 6, eb: 10, tk: .05 } };
  out.push(P(loft(stations(-L, L, 70, st), 22)), prt(BX, 0xf4f0e8, M(0, 1.05, 0, 2.43, .45, 14.4)));
  for (const sd of [-1, 1]) { out.push(prt(BX, C.glass, M(sd * 1.21, 2.15, 0, .02, .95, 13.2), GLS)); for (let z = -6; z <= 6; z += 1.5) out.push(prt(BX, C.trim, M(sd * 1.22, 2.15, z, .01, .95, .06), RUB));
    for (const z of [-4.5, 0, 4.5]) out.push(prt(BX, C.glass, M(sd * 1.215, 1.55, z, .015, 1.9, 1.2), GLS), prt(BX, C.trim, M(sd * 1.22, 1.55, z, .01, 1.9, .03), RUB)) }
  out.push(prt(BX, C.trim, M(0, 1.9, -2.5, 2.44, 2.9, .06), RUB), prt(BX, C.trim, M(0, 1.9, 2.5, 2.44, 2.9, .06), RUB), prt(BX, C.glass, M(0, 2.0, L - .02, 1.7, 1.1, .02), GLS), prt(BX, C.glass, M(0, 2.0, -L + .02, 1.7, 1.1, .02), GLS));
  for (const s of [-1, 1]) out.push(prt(SPH(), 0xfff0c0, M(-.75, 1.0, s * (L - .05), .12, .12, .05), CHR, 1), prt(SPH(), 0xfff0c0, M(.75, 1.0, s * (L - .05), .12, .12, .05), CHR, 1), prt(BX, 0x111111, M(0, 2.75, s * (L - .02), 1.2, .22, .02)), prt(BX, 0xffb21a, M(0, 2.75, s * (L - .005), 1.0, .14, .01), 0, 1));
  out.push(prt(BX, 0x3a3a3c, M(0, 3.05, 1.8, 1.0, .14, 1.6), RUB), prt(BX, 0x2a2a2a, barM([0, 3.1, 1.6], [0, 3.6, 2.2], .05), RUB), prt(BX, 0x2a2a2a, barM([0, 3.6, 2.2], [0, 3.75, 1.8], .05), RUB), prt(BX, 0x2a2a2a, M(0, 3.76, 1.8, 1.4, .04, .06), RUB));
  for (const z of [-5.2, -3.9, 3.9, 5.2]) for (const sd of [-1, 1]) wheel(out, sd * .78, .36, z, .36, .14, { spokes: 6 }); out.push(prt(BX, 0x222222, M(0, .35, 0, 2.0, .4, 14), RUB)); return vm(out) }
/* ---------- install (templates cached; every call returns its own copy because CY.parked turns lights off on its geometry) ---------- */
const TPL = {};
function inst(kind, fn) { CY.VB[kind] = (col, opt) => { Q5 = FORCE != null ? FORCE : qNow(); const k = kind + '|' + Q5 + '|' + (col == null ? 'd' : col) + '|' + (opt && opt.rider === false ? 0 : opt && opt.rider ? 1 : 'x'); let t = TPL[k];
  if (!t) { try { t = TPL[k] = fn(col, opt); G5.veh.built[kind] = (G5.veh.built[kind] || 0) + 1; G5.veh.tris[kind] = Math.round(t.attributes.position.count / 3) } catch (e) { console.warn('g5 vehicle ' + kind, e); return V0[kind] ? V0[kind](col, opt) : null } }
  return t.clone() } }
for (const k of ['car', 'hatch', 'taxi', 'suv', 'van', 'sport', 'pickup']) if (V0[k] || k !== 'taxi') inst(k, col => car(SPEC[k], col));
inst('songthaew', songthaew);
inst('scooter', (col, opt) => scooter(col, opt === undefined ? {} : opt)); inst('bicycle', (col, opt) => bicycle(col, opt === undefined ? {} : opt));
if (V0.tram) inst('tram', tram);
/* chars_regional.js registers CY.VB.bus / jeep after this file in some builds: patch the bus whenever it appears */
if (V0.bus) inst('bus', bus);   /* load order: after chars_regional.js */
/* default rider flag: the old builders treated undefined opt as "with rider" for scooter / bicycle / tuktuk; keep that behaviour */
/* ---------- material: per-vertex classes (paint gloss, glass, chrome, rubber) on top of the city kit's vehicle material ---------- */
const VM0 = CY.vehMat; G5.veh.vehMat0 = VM0;
CY.vehMat = function (ctx) { const m = VM0(ctx), ob = m.onBeforeCompile;
  m.onBeforeCompile = function (sh) { ob.call(this, sh);
    sh.vertexShader = 'attribute float aMat;\nvarying float vG5Mat;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vG5Mat = aMat;');
    sh.fragmentShader = 'varying float vG5Mat;\n' + sh.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  { float gm = floor(vG5Mat + .5);\n    if (gm == 1.) { roughnessFactor = .24; metalnessFactor = .32; }\n    else if (gm == 2.) { roughnessFactor = .05; metalnessFactor = .7; diffuseColor.rgb *= .7; }\n    else if (gm == 3.) { roughnessFactor = .16; metalnessFactor = .75; }\n    else if (gm == 4.) { roughnessFactor = .9; metalnessFactor = 0.; } }') };
  const ck = m.customProgramCacheKey; m.customProgramCacheKey = () => (ck ? ck() : '') + '|g5veh'; return m };
/* static parked vehicles (instanced rows, the GTA kerbside cars, mission trucks) always use the Low tier: hundreds of them stand along
   the streets, mostly far away, and they were the whole 5.0 frame-rate cost on Medium. Moving traffic keeps the preset's tier; the
   car you take over is rebuilt by vehicles.js at the preset's tier. */
const lowCall = (fn, self, args) => { const f0 = FORCE; FORCE = 0; try { return fn.apply(self, args) } finally { FORCE = f0 } };
{ const P0 = CY.parked; if (P0) CY.parked = function () { return lowCall(P0, this, arguments) } }
const VEH = AV.veh; if (VEH && VEH.geo) { const g0 = VEH.geo; VEH.geo = function () { return lowCall(g0, this, arguments) } }
G5.veh.kinds = Object.keys(TPL);
G5.veh.SPEC = SPEC; G5.veh.loft = loft; G5.veh.stations = stations; G5.veh.wheel = wheel; G5.veh.vm = vm; G5.veh.prt = prt; G5.veh.barM = barM;
})(window.AV);
