/* APEVERSE 5.0 G5 - g5_cm.js : Chiang Mai storefront corrections (owner's 5.0 review) + the photo-sign hook.
   7-ELEVAPE (the 7-Eleven-style parody store, js/lw_stores.js): the old front was a flat white box with a printed strip. G5 adds the
   real convenience-store architecture around the same building (no gameplay change; same door, counter, clerk and collisions):
     deep illuminated fascia box with the orange / green / red stripes wrapping round both corners, an entrance canopy with downlights,
     a projecting "7" lightbox on a bracket, aluminium door frames with sliding-door handles, dark kick plates under the glass, ceiling
     light panels seen through the glass, the stripe band along the side walls, an ATM, an ice chest, an entrance mat, and the G5 scooter
     models parked outside instead of the box scooters.
     LICENSING FLAG (unchanged from 2.3): 7-Eleven's name, logo and stripes are trademarks; the build uses the parody mark 7-ELEVAPE.
     Clear the real marks before any public or commercial release.
   PHOTO SIGNS: assets/reference/signs/manifest.json lists photographed signs { "pineapple_express": "pineapple_express.jpg", ... }.
     When the owner adds a photo there, that sign's face uses the photograph instead of the drawn artwork (Pineapple Express first:
     the owner asked for the sign to match the original reference photo, which is not in the repository yet). No photo = no change.
   ?g5=0 keeps the 4.x stores. */
'use strict';
(function (AV) {
const G5 = AV.g5 = AV.g5 || {}, Q = location.search + location.hash; if (/[?&#]g5=0/.test(Q) || !window.THREE) return;
const CM = G5.cm = { stores: 0, photo: {}, photoUsed: [], signs: {} };
const K = AV.kit, M = K && K.M;
/* ---------- canvas helpers ---------- */
const TX = {}, ctex = (k, w, h, fn) => { if (TX[k]) return TX[k]; const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.userData = { keep: true }; return TX[k] = t };
const stripes = () => ctex('g5_711_str', 64, 192, (g, w, h) => { [['#f47b20', 0], ['#00905a', 1], ['#e1251b', 2]].forEach(([c, i]) => { g.fillStyle = c; g.fillRect(0, i * h / 3, w, h / 3) }) });
const seven = () => ctex('g5_711_7', 256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); [['#f47b20', 0], ['#00905a', 1], ['#e1251b', 2]].forEach(([c, i]) => { g.fillStyle = c; g.fillRect(0, h * .18 + i * h * .22, w, h * .22) });
  g.fillStyle = '#ffffff'; g.fillRect(w * .2, h * .1, w * .6, h * .8); g.font = 'bold 200px "Arial Black",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f47b20'; g.fillText('7', w / 2, h * .54); g.lineWidth = 6; g.strokeStyle = '#e1251b'; g.strokeText('7', w / 2, h * .54) });
const atmTex = () => ctex('g5_atm', 128, 256, (g, w, h) => { g.fillStyle = '#2a3a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23a'; g.fillRect(0, 0, w, 40); g.fillStyle = '#1a1a1a'; g.font = 'bold 28px Arial'; g.textAlign = 'center'; g.fillText('ATM', w / 2, 30);
  g.fillStyle = '#4ad8ff'; g.fillRect(16, 60, w - 32, 70); g.fillStyle = '#c8ccd4'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.fillRect(24 + j * 28, 150 + i * 22, 22, 16); g.fillStyle = '#ffffff'; g.font = '14px Tahoma'; g.fillText('ถอนเงิน 24 ชม.', w / 2, 100) });
const iceTex = () => ctex('g5_ice', 256, 128, (g, w, h) => { g.fillStyle = '#f4f8ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a5ab8'; g.font = 'bold 64px "Arial Black",Arial'; g.textAlign = 'center'; g.fillText('ICE', w / 2, 70); g.font = '24px Tahoma'; g.fillText('น้ำแข็ง', w / 2, 108) });
/* ---------- 7-ELEVAPE storefront ---------- */
function dress711(W, rec) { const o = rec.o, g = rec.g, w = o.w || 9, d = o.d || 7, h = 3.4, fz = d / 2;
  const add = (geo, mat, x, y, z, sx, sy, sz, ry) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); if (ry) m.rotation.y = ry; m.castShadow = m.receiveShadow = false; g.add(m); return m };
  const B = AV.G.box, P = AV.G.pln, alu = AV.std(0xc4c8ce, .3, .7), white = AV.std(0xf6f6f2, .6), dark = AV.std(0x2a2c30, .7), strM = new THREE.MeshStandardMaterial({ map: stripes(), emissive: 0xffffff, emissiveMap: stripes(), emissiveIntensity: .35, roughness: .5 });
  /* hide the old box scooters (meshes standing just outside the front) */
  const old = []; g.children.forEach(c => { if (c.isMesh && c.geometry === AV.G.box && c.position.z > fz + 1.4 && c.position.z < fz + 3.2 && c.position.y < 1.2) { c.visible = false; old.push(c) } });
  /* deep fascia: aluminium box around the printed strip + wrap-around stripe returns + top cap */
  add(B, alu, 0, h - .1, fz - .05, w + .3, .98, .42); add(B, white, 0, h + .45, fz - .05, w + .34, .1, .46);
  for (const s of [-1, 1]) { add(B, strM, s * (w / 2 + .16), h - .1, fz - .05, .02, .7, .4); add(B, strM, s * (w / 2 + .112), h - .62, 0, .02, .36, d) }
  /* entrance canopy with downlights */
  add(B, white, 0, 2.98, fz + .55, w * .7, .1, 1.0); add(B, alu, 0, 2.92, fz + 1.04, w * .7, .08, .04);
  const dl = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e0, emissiveIntensity: 1.2 }); for (let k = -2; k <= 2; k++) add(B, dl, k * w * .13, 2.925, fz + .6, .16, .01, .16);
  /* projecting "7" lightbox on a bracket at the right corner */
  const sm = new THREE.MeshStandardMaterial({ map: seven(), emissive: 0xffffff, emissiveMap: seven(), emissiveIntensity: .6, roughness: .4 }); sm.userData.lin = 1;
  add(B, alu, w / 2 + .55, 2.55, fz + .25, .1, .9, .9); for (const s of [-1, 1]) add(P, sm, w / 2 + .55 + s * .055, 2.55, fz + .25, .82, .82, 1, s * Math.PI / 2); add(B, dark, w / 2 + .3, 3.05, fz + .25, .5, .05, .05);
  /* door frames, handles, kick plates, entrance mat */
  const door = 1.9; for (const s of [-1, 1]) { add(B, alu, s * .02, 1.1, fz + .07, .04, .5, .05); add(B, dark, s * (door / 2 + (w - door) / 4), .2, fz + .02, (w - door) / 2 - .1, .36, .05) } add(B, alu, 0, 2.5, fz + .04, door, .06, .06);
  add(B, AV.std(0x1a5a3a, .95), 0, .015, fz + .8, 1.8, .03, 1.0);
  /* ceiling light panels (seen through the glass) */
  const cp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4fbff, emissiveIntensity: 1.1 }); for (let i = -1; i <= 1; i++) for (let j = 0; j < 2; j++) add(B, cp, i * w * .28, h - .02, -d * .2 + j * d * .4, 1.2, .02, .3);
  /* ATM + ice chest on the pavement */
  const atm = new THREE.MeshStandardMaterial({ map: atmTex(), emissive: 0xffffff, emissiveMap: atmTex(), emissiveIntensity: .35, roughness: .4 }); add(B, AV.std(0x3a4a6a, .4, .4), -w / 2 + .45, .85, fz + .45, .7, 1.7, .5); add(P, atm, -w / 2 + .45, 1.0, fz + .705, .62, 1.24, 1);
  const ice = new THREE.MeshStandardMaterial({ map: iceTex(), roughness: .5 }); add(B, AV.std(0xeef4ff, .4), w / 2 - .7, .45, fz + .7, 1.1, .9, .6); add(P, ice, w / 2 - .7, .5, fz + 1.005, .9, .45, 1);
  /* G5 scooters where the box scooters stood */
  const CY = AV.city; if (CY && CY.VB && CY.VB.scooter) { const mat = CY.vehMat(W.ctx); old.filter(c => Math.abs(c.position.y - .55) < .05).forEach((c, i) => { const m = new THREE.Mesh(CY.VB.scooter([0xe1251b, 0x2a2a2e, 0x2a6ad8][i % 3], { rider: false }), mat); m.position.set(c.position.x, 0, c.position.z); m.rotation.y = .15 * (i % 2 ? 1 : -1); g.add(m) }) }
  AV.lin && AV.lin(g); CM.stores++ }
const LW = AV.LW; if (LW && LW.stores && LW.stores.build) { const b0 = LW.stores.build; LW.stores.build = function (W, o) { const rec = b0.apply(this, arguments); try { if (rec && rec.g && /ELEVAPE/i.test(JSON.stringify(o.name || ''))) dress711(W, rec) } catch (e) { console.warn('g5 711', e) } return rec } }
/* ---------- Nuni's pool & karaoke bar: white interior walls like the real venue (owner). Separate plaster panels just inside the
   walls, flagged g4skip so the G4 surface shader does not turn the pale walls into weathered brick. Bounds = w41_cm.js NB. ---------- */
const NB = { x0: 40.3, x1: 52.7, z0: 49.5, z1: 62 }, NH = 4.3;
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { const r = pe ? pe.apply(this, arguments) : undefined; if (W && W.id === 'chiang_mai' && W.ctx) setTimeout(() => { try { if (AV.W !== W || W.ctx.group.getObjectByName('g5_nuni_white')) return;
  const m = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: .92 }); m.userData.g4skip = true; m.color.convertSRGBToLinear(); m.userData.lin = 1; const g = new THREE.Group(); g.name = 'g5_nuni_white';
  const P = (x, z, sx, sz) => { const b = new THREE.Mesh(AV.G.box, m); b.position.set(x, NH / 2 + .02, z); b.scale.set(sx, NH - .04, sz); b.receiveShadow = true; g.add(b) };
  P(NB.x0 + .335, (NB.z0 + NB.z1) / 2, .01, NB.z1 - NB.z0 - .7); P(NB.x1 - .335, (NB.z0 + NB.z1) / 2, .01, NB.z1 - NB.z0 - .7); P((NB.x0 + NB.x1) / 2, NB.z1 - .335, NB.x1 - NB.x0 - .7, .01);
  W.ctx.group.add(g); CM.nuniWhite = true } catch (e) { console.warn('g5 nuni', e) } }, 1200); return r } }
/* ---------- photo signs (owner's reference photographs) ---------- */
let manifest = null; const loadManifest = () => manifest || (manifest = fetch('assets/reference/signs/manifest.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({})));
CM.photoSign = (id, mesh) => loadManifest().then(mf => { const f = mf && mf[id]; if (!f || !mesh || !mesh.material) return false; return new Promise(ok => new THREE.TextureLoader().load('assets/reference/signs/' + f, t => { t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; const m = mesh.material; m.map = t; if (m.emissiveMap) m.emissiveMap = t; m.needsUpdate = true; CM.photoUsed.push(id); ok(true) }, undefined, () => ok(false))) });
/* the venue builder (js/w41_kit.js) draws Pineapple Express with drawPineSign: route that sign's face through the photo hook */
const W41 = AV.w41; if (W41 && W41.builder) { const wb = W41.builder; W41.builder = function (W) { const H = wb.apply(this, arguments); if (H && H.sign && !H.sign.__g5) { const s0 = H.sign; H.sign = function (draw) { const grp = s0.apply(this, arguments); try { const id = draw && { drawPineSign: 'pineapple_express', drawPoolKaraoke: 'nuni_bar', drawLeafCafe: 'bamboo_leaf_cafe' }[draw.name]; if (id) CM.signs[id] = { x: arguments[1], y: arguments[2], z: arguments[3], ry: arguments[4] || 0, w: arguments[5] }; if (id && grp) { let face = null; grp.traverse(m => { if (!face && m.isMesh && m.material && m.material.map) face = m }); CM.photo[id] = !!face; if (face) CM.photoSign(id, face) } } catch (e) { } return grp }; H.sign.__g5 = 1 } return H } }
})(window.AV);
