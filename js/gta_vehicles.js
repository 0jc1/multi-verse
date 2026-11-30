/* APEVERSE 3.2 - gta_vehicles.js : a richer fleet for street life.  Five new, more detailed vehicle meshes in the city kit's
   style (front = +z, ground = y 0, body paint tinted per instance through aPaint):
     hatch (city hatchback), suv (crossover with roof rails), van (delivery minibus with sliding door), taxi (sedan with roof sign,
     yellow by default), sport (low two-door coupe with a spoiler).
   Detail over the old sedan: smoother side profiles (more points), separate bumpers, door seams, chrome window trim, side mirrors,
   five-spoke rims, glowing head / tail lights (lit at night through the glow channel), number plates.
   All five are drivable and stealable (AV.veh.KINDS + extraGeo) and join the regional fleets in gta_streets.js. */
'use strict';
(function (AV) {
const CY = AV.city, K = AV.kit, VEH = AV.veh; if (!CY || !CY.VB || !K) return;
const L = (e, s) => [e, s], PI2 = Math.PI / 2, M = K.M, BX = K.BG.box;
const CYL16 = new THREE.CylinderGeometry(1, 1, 1, 16), CYL8 = new THREE.CylinderGeometry(1, 1, 1, 8), TOR = new THREE.TorusGeometry(1, .12, 6, 16);
const CHROME = 0xc8ccd0, GLASS = 0x1e2a32, TYRE = 0x121212, RIM = 0xb8bcc2, PLATE = 0xf2f2ea, HEAD = 0xf0f4ff, TAIL = 0xc01818, TRIM = 0x18191c;
function vmerge(parts) { const g = K.merge(parts), a = new Float32Array(g.attributes.position.count); let o = 0; for (const p of parts) { const k = p[0].index ? p[0].index.count : p[0].attributes.position.count; if (p[4]) a.fill(1, o, o + k); o += k } g.setAttribute('aPaint', new THREE.BufferAttribute(a, 1)); return g }
const VG = {}; function prof(key, pts, w) { return VG[key] || (VG[key] = (() => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(q[0], q[1]))), { depth: w, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -w / 2); g.rotateY(-PI2); return g })()) }
const arch = (cz, cy, R) => { const o = []; for (let i = 0; i <= 8; i++) { const a = Math.PI - i / 8 * Math.PI; o.push([cz + Math.cos(a) * R, cy + Math.sin(a) * R]) } return o };
/* tyre + 5-spoke rim + hub + brake disc, axle along x */
const wheel = (x, y, z, r, w) => { const s = Math.sign(x || 1), out = [[CYL16, TYRE, M(x, y, z, r, w, r, 0, 0, PI2), 0, 0], [CYL16, 0x2a2a2c, M(x + s * .01, y, z, r * .66, w * 1.01, r * .66, 0, 0, PI2), 0, 0], [CYL8, RIM, M(x + s * .02, y, z, r * .2, w * 1.03, r * .2, 0, 0, PI2), 0, 0], [TOR, RIM, M(x + s * w * .5, y, z, r * .62, r * .62, r * .62, 0, PI2, 0), 0, 0]];
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; out.push([BX, RIM, M(x + s * w * .5, y + Math.sin(a) * r * .36, z + Math.cos(a) * r * .36, .03, r * .1, r * .62, a, 0, 0), 0, 0]) } return out };
const pk = col => ({ o: (g, c, x, y, z, sx, sy, sz, rx, ry, rz, gl) => [g, c, M(x, y, z, sx, sy, sz, rx, ry, rz), gl || 0, 0], p: (g, x, y, z, sx, sy, sz, rx, ry, rz) => [g, col, M(x, y, z, sx, sy, sz, rx, ry, rz), 0, 1] });
/* shared dressing: bumpers, lights, plates, mirrors, door seams, window trim, wheels */
function dress(out, o, p, d) { const { L0, L1, W, y0, hl, tl, wr, wz0, wz1, glassY, belt } = d;
  out.push(o(BX, TRIM, 0, y0 + .12, L1 + .04, W * .98, .26, .14), o(BX, TRIM, 0, y0 + .12, L0 - .04, W * .98, .26, .14), o(BX, PLATE, 0, y0 + .16, L1 + .12, .46, .12, .02), o(BX, PLATE, 0, y0 + .3, L0 - .12, .46, .12, .02), o(BX, 0x2a2a2c, 0, hl - .02, L1 + .02, W * .42, .12, .04));
  for (const s of [-1, 1]) { out.push(o(BX, HEAD, s * W * .34, hl, L1 - .02, W * .22, .12, .08, 0, 0, 0, 1), o(BX, CHROME, s * W * .34, hl, L1 - .05, W * .25, .15, .06), o(BX, TAIL, s * W * .36, tl, L0 + .03, W * .2, .13, .07, 0, 0, 0, .6), o(BX, 0xff8a1a, s * W * .47, hl - .08, L1 - .12, .05, .07, .1, 0, 0, 0, .5));
    out.push(p(BX, s * (W / 2 + .06), glassY - .08, wz1 - .1, .12, .08, .16), o(BX, TRIM, s * (W / 2 + .1), glassY - .02, wz1 - .1, .04, .12, .2));   /* mirrors */
    out.push(o(BX, TRIM, s * (W / 2 + .005), (y0 + belt) / 2 + .1, (wz0 + wz1) / 2, .01, belt - y0 - .1, .02), o(BX, TRIM, s * (W / 2 + .005), (y0 + belt) / 2 + .1, wz0 + (wz1 - wz0) * .15, .01, belt - y0 - .1, .02));   /* door seams */
    out.push(o(BX, CHROME, s * (W / 2 - .02), belt + .02, (wz0 + wz1) / 2, .03, .03, wz1 - wz0), o(BX, 0x8a8a8e, s * (W / 2 + .01), belt - .12, (wz0 + wz1) / 2 + .2, .02, .03, .2));   /* window trim + door handle */
    for (const z of wr) out.push(...wheel(s * (W / 2 - .06), d.r, z, d.r, d.tw)) } return out }
VB('hatch', col => { const { o, p } = pk(col), out = [
  [prof('vhB', [[-1.95, .34], ...arch(-1.2, .3, .36), ...arch(1.25, .3, .36), [1.95, .36], [2.0, .58], [1.92, .76], [1.6, .86], [.9, .92], [-1.55, .98], [-1.86, .94], [-1.98, .7], [-1.98, .5]], 1.66), col, null, 0, 1],
  [prof('vhG', [[.95, .88], [.15, 1.36], [-1.2, 1.4], [-1.82, 1.0], [-1.82, .9]], 1.48), GLASS, null, 0, 0], p(BX, 0, 1.4, -.5, 1.44, .06, 1.3), o(BX, TRIM, 0, 1.04, -1.86, 1.1, .5, .04)];
  return vmerge(dress(out, o, p, { L0: -1.98, L1: 2.0, W: 1.66, y0: .34, hl: .72, tl: .9, wr: [-1.2, 1.25], wz0: -1.6, wz1: .9, glassY: 1.05, belt: .9, r: .3, tw: .2 })) });
VB('suv', col => { const { o, p } = pk(col), out = [
  [prof('vsB', [[-2.25, .46], ...arch(-1.4, .4, .46), ...arch(1.45, .4, .46), [2.25, .48], [2.3, .78], [2.2, 1.0], [1.85, 1.1], [1.1, 1.18], [-2.0, 1.24], [-2.25, 1.2], [-2.3, .9], [-2.3, .6]], 1.86), col, null, 0, 1],
  [prof('vsG', [[1.15, 1.14], [.4, 1.74], [-1.9, 1.78], [-2.2, 1.3], [-2.2, 1.16]], 1.68), GLASS, null, 0, 0], p(BX, 0, 1.8, -.45, 1.7, .07, 2.6), o(BX, TRIM, 0, .8, 0, 1.92, .2, 2.4)];
  for (const s of [-1, 1]) out.push(o(BX, CHROME, s * .7, 1.88, -.45, .05, .06, 2.3), o(BX, TRIM, s * .7, 1.85, .6, .06, .08, .06), o(BX, TRIM, s * .7, 1.85, -1.5, .06, .08, .06));
  out.push(o(BX, 0x3a3a3c, 0, .82, -2.33, .7, .6, .1)); return vmerge(dress(out, o, p, { L0: -2.3, L1: 2.3, W: 1.86, y0: .46, hl: .9, tl: 1.12, wr: [-1.4, 1.45], wz0: -1.9, wz1: 1.1, glassY: 1.35, belt: 1.16, r: .4, tw: .26 })) });
VB('van', col => { const { o, p } = pk(col), out = [
  [prof('vvB', [[-2.6, .42], ...arch(-1.75, .36, .42), ...arch(1.65, .36, .42), [2.55, .44], [2.62, .8], [2.55, 1.1], [2.2, 1.3], [1.6, 2.3], [-2.55, 2.32], [-2.62, 2.0], [-2.62, .6]], 1.9), col, null, 0, 1],
  [prof('vvG', [[2.15, 1.32], [1.62, 2.18], [1.0, 2.18], [1.0, 1.32]], 1.92), GLASS, null, 0, 0], o(BX, TRIM, 0, 2.36, -.4, 1.7, .05, 3.8)];
  for (const s of [-1, 1]) { out.push(o(BX, GLASS, s * .96, 1.8, -.3, .02, .5, 1.6), o(BX, GLASS, s * .96, 1.8, -1.9, .02, .5, .9), o(BX, CHROME, s * .97, 1.34, -.3, .02, .04, 1.9), o(BX, TRIM, s * .965, 1.2, .55, .01, 1.6, .02)) }
  return vmerge(dress(out, o, p, { L0: -2.62, L1: 2.62, W: 1.9, y0: .42, hl: .95, tl: 1.2, wr: [-1.75, 1.65], wz0: -.9, wz1: 1.5, glassY: 1.55, belt: 1.3, r: .36, tw: .24 })) });
VB('taxi', col => { const { o, p } = pk(col), out = [
  [prof('vtB', [[-2.25, .34], ...arch(-1.3, .31, .38), ...arch(1.35, .31, .38), [2.25, .34], [2.3, .54], [2.24, .72], [2.0, .82], [1.0, .9], [-1.5, .94], [-1.7, .98], [-2.2, .95], [-2.3, .75], [-2.3, .5]], 1.74), col, null, 0, 1],
  [prof('vtG', [[1.02, .86], [.2, 1.38], [-.95, 1.42], [-1.62, .96], [-1.62, .86]], 1.52), GLASS, null, 0, 0], p(BX, 0, 1.42, -.35, 1.52, .06, 1.2), o(BX, 0x1a1a1a, 0, 1.52, -.35, .7, .08, .3), o(BX, 0xfff0a0, 0, 1.64, -.35, .64, .2, .26, 0, 0, 0, 1)];
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) out.push(o(BX, k % 2 ? 0x1a1a1a : 0xf4f4f4, s * .875, .66, -.9 + k * .32, .01, .1, .32));
  return vmerge(dress(out, o, p, { L0: -2.3, L1: 2.3, W: 1.74, y0: .34, hl: .7, tl: .82, wr: [-1.3, 1.35], wz0: -1.62, wz1: 1.0, glassY: 1.08, belt: .9, r: .31, tw: .2 })) });
VB('sport', col => { const { o, p } = pk(col), out = [
  [prof('vpB', [[-2.2, .3], ...arch(-1.35, .3, .36), ...arch(1.45, .3, .36), [2.2, .3], [2.3, .44], [2.2, .58], [1.4, .7], [.6, .76], [-1.6, .82], [-2.15, .84], [-2.25, .6], [-2.25, .4]], 1.82), col, null, 0, 1],
  [prof('vpG', [[.6, .74], [-.1, 1.12], [-1.0, 1.14], [-1.75, .82]], 1.5), GLASS, null, 0, 0], p(BX, 0, .98, -2.05, 1.7, .05, .32), o(BX, TRIM, -.7, .9, -2.0, .06, .16, .06), o(BX, TRIM, .7, .9, -2.0, .06, .16, .06), o(BX, TRIM, 0, .62, 2.1, 1.2, .1, .3)];
  for (const s of [-1, 1]) out.push(o(BX, TRIM, s * .92, .5, .35, .02, .2, .8), o(CYL8, CHROME, s * .4, .32, -2.28, .06, .1, .06, PI2, 0, 0));
  return vmerge(dress(out, o, p, { L0: -2.25, L1: 2.3, W: 1.82, y0: .3, hl: .55, tl: .66, wr: [-1.35, 1.45], wz0: -1.75, wz1: .6, glassY: .95, belt: .74, r: .32, tw: .26 })) });
function VB(k, fn) { if (!CY.VB[k]) CY.VB[k] = (col, opt) => fn(col, opt) }
/* lengths for the city kit (parked rows, rides) */
Object.assign(CY.VLEN || {}, { hatch: 4, suv: 4.6, van: 5.3, taxi: 4.6, sport: 4.5 });
/* drivable + stealable */
if (VEH) { const KN = VEH.KINDS;
  KN.hatch = KN.hatch || { n: L('Hatchback', 'Utilitario'), icon: '🚗', top: 14.5, boost: 16.5, acc: 4.4, brake: 10, turn: 1.35, eye: 1.2, back: -.25, horn: 'horn', engine: 'petrol' };
  KN.suv = KN.suv || { n: L('SUV', 'Todoterreno'), icon: '🚙', top: 15, boost: 17.5, acc: 4.2, brake: 9.5, turn: 1.15, eye: 1.5, back: -.3, horn: 'horn', engine: 'petrol' };
  KN.van = KN.van || { n: L('Delivery van', 'Furgoneta'), icon: '🚐', top: 12.5, boost: 14, acc: 3.2, brake: 8.5, turn: 1.0, eye: 1.7, back: -.2, horn: 'horn', engine: 'petrol' };
  KN.taxi = KN.taxi || { n: L('Taxi', 'Taxi'), icon: '🚕', top: 15.5, boost: 18, acc: 4.5, brake: 10, turn: 1.3, eye: 1.2, back: -.3, horn: 'horn', engine: 'petrol' };
  KN.sport = KN.sport || { n: L('Sports coupe', 'Deportivo'), icon: '🏎', top: 21, boost: 26, acc: 7.2, brake: 12, turn: 1.45, eye: 1.0, back: -.3, horn: 'horn', engine: 'petrol' };
  Object.assign(VEH.REACH, { hatch: [1.85, 2.2, .76], suv: [2.1, 2.55, .86], van: [2.4, 2.9, .88], taxi: [2.05, 2.6, .8], sport: [2.05, 2.5, .84] });
  VEH.extraGeo = VEH.extraGeo || {}; for (const k of ['hatch', 'suv', 'van', 'taxi', 'sport']) if (!VEH.extraGeo[k]) VEH.extraGeo[k] = col => CY.VB[k](col) }
})(window.AV);
