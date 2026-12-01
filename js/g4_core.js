/* APEVERSE G4 - js/g4_core.js : the reusable graphics system of the 4.0 graphics branch (Three.js r128 native; no Babylon needed).
   Owner's brief (2026-12-01): a generational visual leap, Chiang Mai first, reusable for every city and planet, each keeping its identity.
   This file:
     - Graphics presets Low / Medium / High / Ultra (Ultra is new; everything that only knows Low/Medium/High treats Ultra as High).
         Low     no shadows, no surface detail, pixel ratio 1
         Medium  sun shadows 1024 (40 m), PBR surface detail 512, contact AO, cinematic grade
         High    shadows 2048 (55 m), surface detail 512, everything static casts shadows
         Ultra   shadows 4096 (75 m), surface detail 1024, pixel ratio up to 2, denser vegetation
     - Static world meshes cast + receive shadows from Medium up (worlds built them shadowless outside High).
     - Contact ambient occlusion (cheap, baked at arrival): soft dark skirts on the ground around every solid footprint and a darker
       damp band at the foot of every wall - what makes buildings sit ON the street instead of floating on it.
     - Per-world LOOK (colour grade + sky/fog tuning) for the default post-processing chain in js/gfx.js.
   Worlds opt in through AV.g4.WORLDS[id] (Chiang Mai first). AV.g4 = { status(), ready(), preset(), WORLDS, LOOK } */
'use strict';
(function (AV) {
const R = AV.R, scene = AV.scene, SUN = AV.SUN; if (!R || !scene) return;
const G4 = AV.g4 = { WORLDS: {}, LOOK: {}, st: { world: null, ao: 0, shadowCasters: 0, ms: 0, done: true }, on: !/g4=0/.test(location.search) && /engine=three/.test(location.search) };   /* master 4.0: G4 is Three-native; under ?engine=babylon the Babylon path (v4_surface) runs instead, never both */
const PRESETS = G4.PRESETS = {
  Low: { shadow: 0, surf: 0, ao: 0, pr: 1, veg: .6 },
  Medium: { shadow: 1024, frustum: 40, surf: 512, ao: 1, pr: 1.15, veg: 1, shadowEvery: 2 },
  High: { shadow: 2048, frustum: 55, surf: 512, ao: 1, pr: 1.5, veg: 1.4 },
  Ultra: { shadow: 4096, frustum: 75, surf: 1024, ao: 1, pr: 2, veg: 2 } };
G4.preset = () => { const g = AV.S && AV.S.set && AV.S.set.gq; return PRESETS[g] ? g : 'High' };
G4.P = () => PRESETS[G4.preset()];

/* ---------- Ultra in the quality menus (settings + title screen) and in the Q-cycle ---------- */
function addUltra() { for (const id of ['gq', 'sGq']) { const s = document.getElementById(id); if (s && ![...s.options].some(o => o.value === 'Ultra')) { const o = document.createElement('option'); o.value = 'Ultra'; o.textContent = 'Ultra'; s.appendChild(o) } } }
addUltra(); addEventListener('DOMContentLoaded', addUltra); setInterval(addUltra, 2000);
AV.cycleQuality = function () { const o = ['Low', 'Medium', 'High', 'Ultra'], S = AV.S; S.set.gq = o[(o.indexOf(S.set.gq) + 1) % 4]; AV.applyQuality(); AV.toast(AV.tr('Graphics: ', 'Gráficos: ') + S.set.gq + AV.tr(' (vegetation density applies when you enter a world)', ' (la densidad de vegetación se aplica al entrar en un mundo)')); AV.save() };

/* ---------- shadows + resolution per preset (runs after core.js applyQuality) ---------- */
function applyShadows() {
  const cfg = AV.W && G4.WORLDS[AV.W.id];
  if (!G4.on || !cfg) {   /* worlds not on G4 yet keep the classic rule (shadows on High / Ultra only, 2048, 45 m) */
    const hi = /High|Ultra/.test(AV.S.set.gq || ''); R.shadowMap.enabled = hi; SUN.castShadow = hi; R.shadowMap.autoUpdate = true;
    if (SUN.shadow.mapSize.x !== 2048) { SUN.shadow.mapSize.set(2048, 2048); if (SUN.shadow.map) { SUN.shadow.map.dispose(); SUN.shadow.map = null } } const c = SUN.shadow.camera; if (c.right !== 45) { c.left = c.bottom = -45; c.right = c.top = 45; c.far = 220; c.updateProjectionMatrix() } SUN.shadow.bias = -.0006; return }
  const P = G4.P(), on = P.shadow > 0;
  R.shadowMap.enabled = !!P.shadow; SUN.castShadow = !!P.shadow;
  if (on) { const sz = P.shadow, c = SUN.shadow.camera; if (SUN.shadow.mapSize.x !== sz) { SUN.shadow.mapSize.set(sz, sz); if (SUN.shadow.map) { SUN.shadow.map.dispose(); SUN.shadow.map = null } }
    const f = P.frustum; if (c.right !== f) { c.left = c.bottom = -f; c.right = c.top = f; c.far = Math.max(220, f * 4); c.updateProjectionMatrix() } SUN.shadow.bias = -.00025 * (2048 / sz) - .0002; SUN.shadow.normalBias = .02 }
  const want = Math.min(devicePixelRatio || 1, P.pr); if (Math.abs(R.getPixelRatio() - want) > 1e-3 && !(AV.gfx && AV.gfx.active)) { R.setPixelRatio(want); AV.resize && AV.resize() }
  if (AV.W && AV.W.ctx && cfg) casters(AV.W);
  R.shadowMap.autoUpdate = !(on && (P.shadowEvery || 1) > 1); R.shadowMap.needsUpdate = true;
}
/* shadow map refreshed every Nth game frame on Medium (the sun is static between frames; the ablation probe measured shadows as
   the single biggest cost on Iris Xe). Off-scene renders (sky cube faces, previews) never count as frames. */
{ const r0 = R.render.bind(R); let fn = 0; R.render = function (s, c) { if (!R.shadowMap.autoUpdate && s === scene && c === AV.cam) { const P = G4.P(); if (++fn % (P.shadowEvery || 1) === 0) R.shadowMap.needsUpdate = true } return r0(s, c) } }
{ const prev = AV.applyQuality; AV.applyQuality = function () { prev.apply(this, arguments); applyShadows(); if (AV.g4surf && AV.g4surf.apply) AV.g4surf.apply() } }

/* static meshes of the world (batched districts, terrain): cast + receive shadows from Medium up */
function casters(W) { const P = G4.P(); let n = 0; for (const o of W.ctx.group.children) { if (o.userData.g4split) { const c = !!P.shadow && !o.userData.g4nocast; o.children.forEach(ch => { if (ch.userData.g4tile) { ch.castShadow = c; ch.receiveShadow = true } }); if (c) n++; continue } if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.geometry || o.userData.g4ao) continue; const m = o.material; if (!m || m.transparent || m.isMeshBasicMaterial) continue;
    o.receiveShadow = true; const big = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); const ground = !!(big && big.radius > 250 && o.position.y <= .01 && isFlat(o)); if (ground) o.userData.g4nocast = true; o.castShadow = !!P.shadow && !ground; if (o.castShadow) n++ } G4.st.shadowCasters = n }
const isFlat = o => { const b = o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox); return b && b.max.y - b.min.y < .5 };   /* the ground plane never needs to cast */

/* ---------- contact ambient occlusion: ground skirts around solid footprints + damp wall feet ---------- */
let aoTex = null;
function aoGrad() { if (aoTex) return aoTex; const cv = document.createElement('canvas'); cv.width = 64; cv.height = 4; const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 64, 0);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.25, 'rgba(0,0,0,.55)'); g.addColorStop(.6, 'rgba(0,0,0,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 4);
  aoTex = new THREE.CanvasTexture(cv); aoTex.userData = { keep: true }; return aoTex }
function buildAO(W, cfg) {
  const cols = (W.ctx.cols || []).filter(r => r && r.length >= 4 && isFinite(r[0])), circ = (W.ctx.circles || []).filter(c => c && isFinite(c[0]) && c[2] > .25 && c[2] < 6);
  const pos = [], uv = [], idx = []; let v = 0; const surf = (x, z) => { const y = W.surface ? W.surface(x, z) : 0; return y == null ? null : y };
  const quad = (p, q) => { for (const a of p) pos.push(a[0], a[1], a[2]); for (const t of q) uv.push(t, .5); idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4 };
  const strength = cfg.aoK || 1, groundW = cfg.aoWidth || 1.5, footH = cfg.aoFoot || 1.1;
  for (const [x0, x1, z0, z1] of cols) { const w = x1 - x0, d = z1 - z0; if (w <= 0 || d <= 0 || w > 140 || d > 140) continue; const s = Math.min(groundW, .35 + Math.min(w, d) * .45), y = surf((x0 + x1) / 2, (z0 + z1) / 2); if (y == null) continue; const yy = y + .06;
    /* four ground strips, each from the wall (u 0, dark) outwards (u 1, clear); overlapping corners read as darker inner corners, like real AO */
    quad([[x0 - s, yy, z0], [x0, yy, z0], [x0, yy, z1], [x0 - s, yy, z1]], [1, 0, 0, 1]); quad([[x1, yy, z1], [x1 + s, yy, z1], [x1 + s, yy, z0], [x1, yy, z0]], [0, 1, 1, 0]);
    quad([[x0, yy, z0 - s], [x1, yy, z0 - s], [x1, yy, z0], [x0, yy, z0]], [1, 1, 0, 0]); quad([[x0, yy, z1], [x1, yy, z1], [x1, yy, z1 + s], [x0, yy, z1 + s]], [0, 0, 1, 1]);
    if (Math.min(w, d) > 2.5) { const h = footH, e = .03;   /* damp band at the foot of real walls (not tables / posts) */
      quad([[x0 - e, y, z1], [x0 - e, y, z0], [x0 - e, y + h, z0], [x0 - e, y + h, z1]], [0, 0, 1, 1]); quad([[x1 + e, y, z0], [x1 + e, y, z1], [x1 + e, y + h, z1], [x1 + e, y + h, z0]], [0, 0, 1, 1]);
      quad([[x0, y, z0 - e], [x1, y, z0 - e], [x1, y + h, z0 - e], [x0, y + h, z0 - e]], [0, 0, 1, 1]); quad([[x1, y, z1 + e], [x0, y, z1 + e], [x0, y + h, z1 + e], [x1, y + h, z1 + e]], [0, 0, 1, 1]) } }
  /* round footprints (trees, poles, stalls): a soft disc */
  for (const [x, z, r] of circ) { const y = surf(x, z); if (y == null) continue; const n = 10, R2 = r + Math.min(1.2, .3 + r * .6), yy = y + .055; for (let i = 0; i < n; i++) { const a0 = i / n * AV.TAU, a1 = (i + 1) / n * AV.TAU;
      quad([[x + Math.cos(a0) * r, yy, z + Math.sin(a0) * r], [x + Math.cos(a0) * R2, yy, z + Math.sin(a0) * R2], [x + Math.cos(a1) * R2, yy, z + Math.sin(a1) * R2], [x + Math.cos(a1) * r, yy, z + Math.sin(a1) * r]], [0, 1, 1, 0]) } }
  if (!v) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(v > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  const m = new THREE.MeshBasicMaterial({ color: 0x000000, map: aoGrad(), transparent: true, opacity: .42 * strength, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, fog: true });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'g4_contact_ao'; mesh.userData.g4ao = true; mesh.userData.noMerge = true; mesh.renderOrder = 1; mesh.castShadow = mesh.receiveShadow = false; mesh.frustumCulled = false; W.ctx.group.add(mesh);
  G4.st.ao = v / 4; return mesh }

/* ---------- spatial chunking of the big merged district meshes ----------
   Worlds merge each district into ONE mesh per material (few draw calls), but then nothing can be culled: the whole district is drawn
   even when one street is on screen, and drawn AGAIN in the shadow pass. Here each big static mesh is split into 48 m tiles (by
   triangle centroid; same material, same vertex data), so the frustum, the shadow camera and the fog distance cull per tile.
   Only static, non-instanced meshes directly under the world group; vertex attributes are copied as they are. */
const TILE = 80;
function chunkMesh(o, out) {
  const g = o.geometry, pos = g.attributes.position; if (!pos || o.isSkinnedMesh || o.isInstancedMesh || o.morphTargetInfluences) return false; if (o.material && o.material.isMeshBasicMaterial) return false;   /* unlit backdrops (mountains, sky props) stay whole */
  const triN = g.index ? g.index.count / 3 : pos.count / 3; if (triN < 3000) return false; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) < TILE * 1.6 || bb.max.y - bb.min.y < .6) return false;   /* small, or the flat ground (cheap; other passes sample it whole) */
  o.updateMatrixWorld(true); const e = o.matrixWorld.elements; if (Math.abs(e[0] - 1) > 1e-6 || Math.abs(e[5] - 1) > 1e-6 || Math.abs(e[10] - 1) > 1e-6 || e[1] || e[2] || e[4] || e[6] || e[8] || e[9]) return false;   /* identity rotation/scale only (batches are) */
  const ix = g.index ? g.index.array : null, P = pos.array, tx = e[12], tz = e[14], cells = new Map();
  for (let t = 0; t < triN; t++) { const a = ix ? ix[t * 3] : t * 3, b = ix ? ix[t * 3 + 1] : t * 3 + 1, c = ix ? ix[t * 3 + 2] : t * 3 + 2, cx = (P[a * 3] + P[b * 3] + P[c * 3]) / 3 + tx, cz = (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3 + tz, k = Math.floor(cx / TILE) * 100000 + Math.floor(cz / TILE); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(a, b, c) }
  if (cells.size < 2) return false; const names = Object.keys(g.attributes);
  for (const [, list] of cells) { const remap = new Map(), nv = []; const nIdx = new Uint32Array(list.length); for (let i = 0; i < list.length; i++) { let r = remap.get(list[i]); if (r === undefined) { r = nv.length; remap.set(list[i], r); nv.push(list[i]) } nIdx[i] = r }
    const ng = new THREE.BufferGeometry(); for (const nm of names) { const at = g.attributes[nm], sz = at.itemSize, src = at.array, dst = new src.constructor(nv.length * sz); for (let i = 0; i < nv.length; i++) for (let k = 0; k < sz; k++) dst[i * sz + k] = src[nv[i] * sz + k]; ng.setAttribute(nm, new THREE.BufferAttribute(dst, sz, at.normalized)) }
    ng.setIndex(new THREE.BufferAttribute(nv.length > 65535 ? nIdx : Uint16Array.from(nIdx), 1)); ng.computeBoundingSphere(); ng.computeBoundingBox();
    const m = new THREE.Mesh(ng, o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.name = (o.name || 'batch') + '_g4tile'; m.userData = Object.assign({}, o.userData, { g4tile: true }); out.push(m) }
  return true }
function chunkWorld(W) { const grp = W.ctx.group, add = [], drop = []; let tiles = 0;
  for (const o of grp.children.slice()) { if (!o.isMesh || o.userData.g4ao || o.userData.g4flora || o.userData.noMerge || o.userData.g4tile) continue; const out = []; try { if (chunkMesh(o, out)) { drop.push([o, out]); add.push(...out); tiles += out.length } } catch (e) { console.warn('G4 chunk', e) } }
  /* the original mesh stays where it is (world code may toggle its .visible - night lights, festival dressing - or swap its material):
     it keeps no triangles itself and parents its tiles, so those toggles still apply */
  for (const [o, out] of drop) { const old = o.geometry; o.geometry = new THREE.BufferGeometry(); o.geometry.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); old.dispose(); o.userData.g4split = true; for (const m of out) o.add(m) } G4.st.tiles = tiles; G4.st.split = drop.length;
  /* fog-distance culling: tiles entirely beyond the fog are skipped (they would be drawn in flat fog colour anyway) */
  const tl = add, wp = new THREE.Vector3(); let acc = 0; W.ctx.upd.push(dt => { acc += dt || .016; if (acc < .3) return; acc = 0; const f = AV.scene.fog, far = (f && f.far ? f.far : 400) + 30, c = AV.cam.position;
    for (const m of tl) { const s = m.geometry.boundingSphere; m.getWorldPosition(wp); m.visible = Math.hypot(s.center.x + wp.x - c.x, s.center.z + wp.z - c.z) - s.radius < far } }) }

/* ---------- per-world look (default post chain of gfx.js: bloom + ACES + grade) ---------- */
let baseGrade = null;
function applyLook(W) { const X = AV.gfx; if (!X || !X.defPost) return; const DP = X.defPost; if (!baseGrade) baseGrade = JSON.parse(JSON.stringify(DP.grade));
  const L = G4.on && W && G4.LOOK[W.id]; Object.assign(DP.grade, JSON.parse(JSON.stringify(baseGrade)), L ? L.grade : {}); if (X.active) try { X.apply() } catch (e) { } }

/* ---------- world entry ---------- */
let readyFlag = true;
G4.ready = () => readyFlag && (!AV.g4surf || AV.g4surf.ready());
G4.status = () => ({ preset: G4.preset(), on: G4.on, world: G4.st.world, shadow: R.shadowMap.enabled ? SUN.shadow.mapSize.x : 0, casters: G4.st.shadowCasters, ao: G4.st.ao, surf: AV.g4surf ? AV.g4surf.stats() : null, flora: AV.g4flora ? AV.g4flora.stats() : null, night: AV.g4night ? AV.g4night.stats() : null, ssao: AV.g4ssao ? AV.g4ssao.on : null, tiles: G4.st.tiles || 0, ms: G4.st.ms });
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); G4.st.world = W && W.id; G4.st.ao = 0; G4.st.shadowCasters = 0; applyLook(W); const cfg = W && G4.WORLDS[W.id];
    if (!G4.on || !cfg || !W.ctx) { try { applyShadows() } catch (e) { } readyFlag = true; return } readyFlag = false;
    setTimeout(() => { try { if (AV.W !== W) return; const t0 = performance.now(); applyShadows(); casters(W); if (cfg.chunk !== false) chunkWorld(W); if (G4.P().ao) buildAO(W, cfg); (G4.hooks || []).forEach(h => { try { h(W, cfg) } catch (e) { console.warn('G4 hook', e) } }); G4.st.ms = Math.round(performance.now() - t0) } catch (e) { console.warn('G4', e) } readyFlag = true }, 900) } }
G4.hooks = [];
/* character shadow LOD: the sculpted characters are 50-90k triangles each; only those near the camera cast shadows
   (Medium 14 m, High 22 m, Ultra 34 m). Rendering-only: gameplay never reads castShadow. */
{ let acc = 0, list = [], scan = 0; const cp = new THREE.Vector3(), wp = new THREE.Vector3();
  G4.charLOD = () => { const P = G4.P(), R0 = P.shadow >= 4096 ? 34 : P.shadow >= 2048 ? 22 : 14; let n = 0; cp.copy(AV.cam.position); for (const o of list) { if (!o.parent) continue; o.getWorldPosition(wp); const c = wp.distanceTo(cp) < R0; if (o.castShadow !== c) o.castShadow = c; if (c) n++ } G4.st.charShadows = n };
  const tick = () => { if (!G4.on || !AV.W || !G4.WORLDS[AV.W.id] || !AV.running) return; if (++scan % 6 === 1) { list = []; AV.scene.traverse(o => { if (o.isSkinnedMesh || (o.isMesh && o.userData.g4char)) list.push(o) }) } G4.charLOD() };
  setInterval(tick, 400) }
})(window.AV);
