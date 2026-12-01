/* APEVERSE G4 - js/g4_night.js : atmospheric NIGHT LIGHTING without the cost of hundreds of real lights.
   - Light pools: every street lamp of the world (W.ctx.g4lamps = [[x, y, z, colour?]], filled by the world builder) throws a soft warm
     pool on the street below (one instanced, additive, depth-tested disc per lamp; fades in at dusk) plus a small halo at the bulb
     that the bloom pass turns into a glow.
   - Real dynamic light on High / Ultra only: the 2 / 4 lamps nearest to the player are real point lights (fixed count, so no shader
     recompiles at dusk), so characters, cars and walls next to you are lit by the lamp, not just the ground.
   AV.g4night = { stats() } */
'use strict';
(function (AV) {
const G4 = AV.g4; if (!G4 || !AV.R) return;
const S = { lamps: 0, real: 0 }; AV.g4night = { stats: () => Object.assign({}, S) };
let poolTex = null, haloTex = null;
const radial = (stops) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, a]) => g.addColorStop(o, 'rgba(255,255,255,' + a + ')')); c.fillStyle = g; c.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(cv); t.userData = { keep: true }; return t };
function build(W, cfg) {
  const L = (W.ctx.g4lamps || []).concat(W.ctx.g4spill || []).filter(l => l && isFinite(l[0])), nLamp = (W.ctx.g4lamps || []).length; S.lamps = nLamp; S.spill = L.length - nLamp; S.real = 0; if (!L.length) return; const P = G4.P();
  poolTex = poolTex || radial([[0, .95], [.35, .55], [.7, .16], [1, 0]]); haloTex = haloTex || radial([[0, 1], [.2, .6], [.5, .12], [1, 0]]);
  const warm = new THREE.Color(cfg.lampCol || 0xffb86a);
  const poolM = new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, fog: false });
  const haloM = new THREE.MeshBasicMaterial({ map: haloTex, color: warm.clone().multiplyScalar(1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pools = new THREE.InstancedMesh(disc, poolM, L.length), m4 = new THREE.Matrix4(), cc = new THREE.Color();
  L.forEach((l, i) => { const gy = W.surface ? (W.surface(l[0], l[2]) || 0) : 0, r = l[4] ? l[4] * 2 : Math.max(9, (l[1] - gy) * 2.6); m4.makeScale(r, 1, r).setPosition(l[0], gy + .09, l[2]); pools.setMatrixAt(i, m4); pools.setColorAt(i, cc.set(l[3] || warm).multiplyScalar(l[4] ? .75 : 1.25)) });
  pools.renderOrder = 2; pools.userData.noMerge = true; pools.userData.g4ao = true; pools.frustumCulled = false; W.ctx.group.add(pools);
  /* halos: camera-facing sprites are many draw calls; one instanced quad turned to the camera each frame (cheap: only the nearest 120) */
  const hq = new THREE.PlaneGeometry(1, 1), halos = new THREE.InstancedMesh(hq, haloM, Math.min(120, nLamp || 1)); halos.renderOrder = 3; halos.frustumCulled = false; halos.userData.noMerge = true; halos.userData.g4ao = true; halos.count = 0; W.ctx.group.add(halos);
  const nReal = P.shadow >= 4096 ? 4 : P.shadow >= 2048 ? 2 : 0, real = []; for (let i = 0; i < nReal; i++) { const pl = new THREE.PointLight(warm, 0, 16, 2); pl.castShadow = false; W.ctx.group.add(pl); real.push(pl) } S.real = nReal;
  const q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(); let acc = 1, order = [];
  W.ctx.upd.push(dt => { const k = Math.max(0, Math.min(1, ((AV.nightK || 0) - .35) / .4)); poolM.opacity = .95 * k; haloM.opacity = .9 * k; pools.visible = halos.visible = k > .01; S.k = +k.toFixed(2); S.vis = pools.visible; S.inGraph = !!pools.parent;
    for (const pl of real) pl.intensity = 0; if (k <= .01) return; const Pp = AV.P; acc += dt || .016;
    if (acc > .5) { acc = 0; order = L.slice(0, nLamp).map(l => [Math.hypot(l[0] - Pp.x, l[2] - Pp.z), l]).sort((a, b) => a[0] - b[0]).slice(0, 120).map(a => a[1]) }
    q.copy(AV.cam.quaternion); let n = 0; for (const l of order) { sc.set(1.3, 1.3, 1.3); pos.set(l[0], l[1] - .1, l[2]); m4.compose(pos, q, sc); halos.setMatrixAt(n++, m4) } halos.count = n; halos.instanceMatrix.needsUpdate = true;
    real.forEach((pl, i) => { const l = order[i]; if (!l) return; pl.position.set(l[0], l[1] - .4, l[2]); pl.intensity = 2.2 * k }) });
}
G4.hooks.push((W, cfg) => { S.lamps = S.real = 0; try { build(W, cfg) } catch (e) { console.warn('G4 night', e) } });
})(window.AV);
