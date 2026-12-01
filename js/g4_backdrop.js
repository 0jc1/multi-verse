/* APEVERSE G4 - js/g4_backdrop.js : distant mountain ranges with real aerial perspective (replaces stacked low-poly icosahedra).
   A ring of ridges (3 depth layers) around the city, shaped by ridged fractal noise plus the world's named peaks (Chiang Mai:
   Doi Suthep in the west with its gold chedi). Each layer is lit softly by the sun direction and dissolves into the sky's own fog
   colour with distance, every frame, so the ranges read as blue, hazy, far away at noon and as dark silhouettes at sunset.
   Unlit (cheap): ~6k triangles total, one draw call. cfg.backdrop = { r: [near, far], h: [min, max], peaks: [[deg, height, widthDeg]],
   col: [near, far], hide: mesh -> bool (the old backdrop to switch off) } */
'use strict';
(function (AV) {
const G4 = AV.g4; if (!G4 || !AV.R) return;
const S = { on: false, tris: 0, hidden: 0 }; AV.g4backdrop = { stats: () => Object.assign({}, S) };
const h1 = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) };
const noise = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h1(i) * (1 - u) + h1(i + 1) * u };
const ridged = (x, oct) => { let a = 0, amp = 1, fr = 1, n = 0; for (let o = 0; o < oct; o++) { a += (1 - Math.abs(noise(x * fr) * 2 - 1)) * amp; n += amp; amp *= .5; fr *= 2.1 } return a / n };
function build(W, B) {
  const far = AV.cam.far || 1000; B = Object.assign({}, B, { r: [Math.min(B.r[0], far * .62), Math.min(B.r[1], far * .9)] });
  const SEG = 360, layers = [[B.r[0], 1, 0], [(B.r[0] + B.r[1]) / 2, .8, .45], [B.r[1], .62, .8]], pos = [], col = [], haze = [], idx = []; let v = 0; const cN = new THREE.Color(B.col[0]), cF = new THREE.Color(B.col[1]);
  layers.forEach(([R, hk, hz], li) => { const base = v, seed = li * 17.3;
    for (let i = 0; i <= SEG; i++) { const a = i / SEG * Math.PI * 2, deg = a * 180 / Math.PI; let h = B.h[0] + (B.h[1] - B.h[0]) * Math.pow(ridged(i / SEG * 22 + seed, 5), 1.6) * hk;
      for (const [pd, ph, pw] of (B.peaks || [])) { let d = Math.abs(((deg - pd + 540) % 360) - 180); h = Math.max(h, ph * Math.exp(-(d * d) / (2 * pw * pw)) * (li === 0 ? 1 : .7) + h * .3) }
      const x = Math.cos(a) * R + (B.cx || 0), z = Math.sin(a) * R + (B.cz || 0), c = cN.clone().lerp(cF, hz);
      pos.push(x, -40, z, x, h, z); col.push(c.r * .7, c.g * .75, c.b * .8, c.r, c.g, c.b); haze.push(.35 + hz * .5, .2 + hz * .55) }
    for (let i = 0; i < SEG; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) } v += (SEG + 1) * 2 });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aHaze', new THREE.Float32BufferAttribute(haze, 1)); g.setIndex(idx);
  const U = { uFog: { value: new THREE.Color() }, uK: { value: 1 } }, m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = 'attribute float aHaze; varying float vHaze;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHaze = aHaze;');
    sh.fragmentShader = 'uniform vec3 uFog; uniform float uK; varying float vHaze;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb * uK, uFog, clamp(vHaze, 0.0, 1.0));') };
  m.customProgramCacheKey = () => 'g4backdrop'; m.userData.lin = 1;
  const mesh = new THREE.Mesh(g, m); mesh.name = 'g4_backdrop'; mesh.renderOrder = -1; mesh.frustumCulled = false; mesh.userData.noMerge = true; mesh.userData.g4ao = true; W.ctx.group.add(mesh); S.tris = idx.length / 3;
  /* each frame: haze colour = the scene fog colour (sampled from the sky by sky.js), brightness follows the light (silhouettes at dusk) */
  W.ctx.upd.push(() => { const f = AV.scene.fog; if (f) U.uFog.value.copy(f.color); const sk = AV.sky || {}; U.uK.value = .35 + .75 * (sk.dayK == null ? 1 : sk.dayK) });
  let n = 0; if (B.hide) for (const o of W.ctx.group.children) if (o !== mesh && o.isMesh && B.hide(o)) { o.visible = false; n++ } S.hidden = n; S.on = true }
G4.hooks.push((W, cfg) => { S.on = false; if (cfg.backdrop) try { build(W, cfg.backdrop) } catch (e) { console.warn('G4 backdrop', e) } });
})(window.AV);
