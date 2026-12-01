/* APEVERSE G4 - js/g4_surface.js : physically based SURFACE DETAIL for the procedural cities (Three.js r128, WebGL2).
   The cities are built from merged vertex-coloured boxes plus a few small canvas textures. This pass gives every static surface real
   photo-scanned CC0 Poly Haven materials (albedo variation + normal map + roughness), chosen PER PIXEL from what the surface is:
     floors   asphalt (dark grey) · paving (light beige/grey) · grass (green) · earth (brown) · terracotta plaza → cobbles
     walls    brick (brick red) · teak planks (dark warm brown) · render/plaster (everything else; old plaster on pale walls)
     roofs    clay tiles (red / orange slopes) · corrugated metal (grey / blue slopes)
   World colours are KEPT: the texture only adds its variation relative to its own mean colour, so every city keeps its palette and
   identity. Triplanar world-space mapping (no UVs needed), a macro-variation layer that breaks tiling, and a distance fade.
   All layers live in two texture arrays (one sampler each): A = colour ratio (rgb) + roughness, N = normal (rg).
   Textures are decoded + packed in a worker (no main-thread hitch). Missing textures (not in git: tools/assets/fetch_g4.mjs) = no-op.
   Skips: vegetation (sway), signs / atlases (clamped maps), glass, metals, characters, vehicles, imported models, emissive parts.
   AV.g4surf = { stats(), ready(), apply() } */
'use strict';
(function (AV) {
const R = AV.R, G4 = AV.g4; if (!R || !G4 || !R.capabilities.isWebGL2 || !THREE.DataTexture2DArray) { AV.g4surf = { stats: () => ({ off: 'needs WebGL2' }), ready: () => true, apply() { } }; return }
/* layer order = shader constants below. [role, metres per tile] */
const LAYERS = [['asphalt', 5], ['pave', 2.2], ['plaster', 3.2], ['oldplaster', 3.2], ['brick', 2.4], ['wood', 2.6], ['tile', 2.6], ['metal', 2.2], ['concrete', 3.5], ['grass', 3.5], ['dirt', 4], ['stone', 2.4], ['cobble', 2.6], ['shutter', 2.4]];
const S = { state: 'idle', mats: 0, size: 0, ms: 0, err: null, layers: 0 }; let arrA = null, arrN = null, packP = null, packedSize = 0;
const U = { g4A: { value: null }, g4N: { value: null }, g4On: { value: 0 }, g4Fade: { value: new THREE.Vector2(38, 90) }, g4Scale: { value: LAYERS.map(l => 1 / l[1]) }, g4K: { value: 1 }, g4Pale: { value: 1 }, g4Con: { value: 1 } };
const SF = AV.g4surf = { stats: () => Object.assign({}, S), ready: () => S.state === 'idle' || S.state === 'ready' || S.state === 'off' || S.state === 'missing' || S.state === 'error', U };

/* ---------- worker: fetch + decode + resize + pack ---------- */
const WORKER = `self.onmessage = async e => { const { urls, size } = e.data; const n = urls.length, A = new Uint8Array(size * size * 4 * n), N = new Uint8Array(size * size * 4 * n);
  const cv = new OffscreenCanvas(size, size), c = cv.getContext('2d', { willReadFrequently: true });
  const img = async u => { if (!u) return null; const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); const b = await createImageBitmap(await r.blob()); c.clearRect(0, 0, size, size); c.drawImage(b, 0, 0, size, size); b.close && b.close(); return c.getImageData(0, 0, size, size).data };
  const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) };
  const LUT = new Float32Array(256); for (let i = 0; i < 256; i++) LUT[i] = lin(i);
  try { for (let L = 0; L < n; L++) { const u = urls[L], d = await img(u.diff), nr = await img(u.nor), ro = await img(u.rough), o = L * size * size * 4, px = size * size;
      let mr = 0, mg = 0, mb = 0; for (let i = 0; i < px; i++) { mr += LUT[d[i * 4]]; mg += LUT[d[i * 4 + 1]]; mb += LUT[d[i * 4 + 2]] } mr /= px; mg /= px; mb /= px; const ml = (mr + mg + mb) / 3 || .5;
      /* colour ratio relative to the texture's mean LUMINANCE (keeps the texture's own tint variation, not its absolute hue), stored x0.5 */
      for (let i = 0; i < px; i++) { const j = o + i * 4; A[j] = Math.min(255, LUT[d[i * 4]] / ml * 127.5); A[j + 1] = Math.min(255, LUT[d[i * 4 + 1]] / ml * 127.5); A[j + 2] = Math.min(255, LUT[d[i * 4 + 2]] / ml * 127.5); A[j + 3] = ro ? ro[i * 4] : 200;
        N[j] = nr ? nr[i * 4] : 128; N[j + 1] = nr ? nr[i * 4 + 1] : 128; N[j + 2] = nr ? nr[i * 4 + 2] : 255; N[j + 3] = 255 }
      self.postMessage({ progress: L + 1 }) }
    self.postMessage({ A, N }, [A.buffer, N.buffer]) } catch (err) { self.postMessage({ error: String(err) }) } };`;
function pack(size) {
  if (packP && packedSize === size) return packP; packedSize = size; S.state = 'loading'; S.size = size; const t0 = performance.now();
  return packP = fetch('assets/g4/manifest.json').then(r => r.ok ? r.json() : null).then(man => new Promise((ok, no) => {
    if (!man || !man.surfaces) { S.state = 'missing'; return ok(false) }
    const urls = LAYERS.map(([role]) => { const s = man.surfaces[role]; return s ? { diff: s.diff && new URL(s.diff, location.href).href, nor: s.nor && new URL(s.nor, location.href).href, rough: s.rough && new URL(s.rough, location.href).href } : {} });
    if (urls.some(u => !u.diff)) { S.state = 'missing'; return ok(false) }
    const w = new Worker(URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' })));
    w.onmessage = e => { const d = e.data; if (d.progress) { S.layers = d.progress; return } w.terminate(); if (d.error) { S.state = 'missing'; S.err = d.error; console.warn('G4 surface textures unavailable (run tools/assets/fetch_g4.mjs):', d.error); return ok(false) }
      const mk = data => { const t = new THREE.DataTexture2DArray(data, size, size, LAYERS.length); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); t.needsUpdate = true; t.userData = { keep: true }; return t };
      if (arrA) arrA.dispose(); if (arrN) arrN.dispose(); arrA = mk(d.A); arrN = mk(d.N); U.g4A.value = arrA; U.g4N.value = arrN; S.state = 'ready'; S.ms = Math.round(performance.now() - t0); ok(true) };
    w.onerror = e => { w.terminate(); S.state = 'error'; S.err = String(e.message || e); ok(false) };
    w.postMessage({ urls, size }) })).catch(e => { S.state = 'error'; S.err = String(e); return false }) }

/* ---------- shader patch (chained after the material's own onBeforeCompile, e.g. world_kit's sway / glow) ---------- */
const VERT_HEAD = 'varying vec3 vG4P;\nvarying vec3 vG4N;\n';
const VERT_BODY = `#include <project_vertex>
  { vec4 g4w = modelMatrix * vec4(transformed, 1.0); vG4P = g4w.xyz; vG4N = normalize(mat3(modelMatrix) * objectNormal); }`;
const FRAG_HEAD = `precision highp sampler2DArray;
uniform sampler2DArray g4A; uniform sampler2DArray g4N; uniform float g4On; uniform vec2 g4Fade; uniform float g4Scale[${LAYERS.length}]; uniform float g4K; uniform float g4Pale; uniform float g4Con;
varying vec3 vG4P; varying vec3 vG4N;
/* surface class from the final base colour (linear) + orientation */
float g4Layer(vec3 c, vec3 n) {
  float l = dot(c, vec3(.2126, .7152, .0722)), mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / max(mx, 1e-4);
  if (n.y > .72) {
    if (c.g > c.r * 1.06 && c.g > c.b * 1.2 && sat > .22) return 9.0;                 /* grass */
    if (sat < .2 && l < .075) return 0.0;                                             /* asphalt */
    if (c.r > c.g * 1.45 && c.r > c.b * 1.9 && l < .3) return 12.0;                   /* terracotta plaza -> cobbles */
    if (sat > .3 && c.r > c.b && l < .16) return 10.0;                                /* earth */
    if (l > .5 && sat < .14) return 11.0;                                             /* polished pale floor -> stone tiles */
    return 1.0; }                                                                     /* paving */
  if (n.y > .22) return (c.r > c.b * 1.35 && sat > .25) ? 6.0 : 7.0;                  /* roof slope: clay tiles / corrugated metal */
  if (n.y < -.6) return 8.0;                                                          /* soffits, ceilings: concrete */
  if (c.r > c.g * 1.6 && c.r > c.b * 2.0 && l < .32) return 4.0;                      /* brick */
  if (sat > .34 && c.r > c.g && c.g >= c.b * .9 && l < .14) return 5.0;               /* teak / timber */
  if (l > .45 && sat < .16) return 3.0;                                               /* pale old render */
  return 2.0; }                                                                       /* render / plaster */
`;
const FRAG_COLOR = `#include <color_fragment>
  float g4k = 0.0; float g4r = 0.0; vec3 g4nw = vec3(0.0);
  #ifdef G4_SURF
  { vec3 N = normalize(vG4N); float dist = length(vG4P - cameraPosition);
    g4k = g4On * g4K * (1.0 - smoothstep(g4Fade.x, g4Fade.y, dist));
    #ifdef G4_GLOW
    g4k *= 1.0 - step(.01, vGlow);
    #endif
    /* plausible albedo: very pale paint / concrete is ~0.55 in reality; brighter values burn to white under a tropical sun */
    { float lum = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)); diffuseColor.rgb *= mix(1.0, g4Pale, smoothstep(.3, .7, lum) * g4On); }
    if (g4k > .002) {
      float L = g4Layer(diffuseColor.rgb, N); float sc = g4Scale[int(L)];
      vec3 an = abs(N); vec3 w = pow(an, vec3(6.0)); w /= (w.x + w.y + w.z);
      vec2 uvY = vG4P.xz * sc, uvX = vG4P.zy * sc, uvZ = vG4P.xy * sc;
      vec4 a = vec4(0.0); vec3 nn = vec3(0.0);
      if (w.y > .01) { vec4 t = texture(g4A, vec3(uvY, L)); vec3 q = texture(g4N, vec3(uvY, L)).xyz * 2.0 - 1.0; a += t * w.y; nn += vec3(q.x, 0.0, -q.y) * sign(N.y) * w.y; }
      if (w.x > .01) { vec4 t = texture(g4A, vec3(uvX, L)); vec3 q = texture(g4N, vec3(uvX, L)).xyz * 2.0 - 1.0; a += t * w.x; nn += vec3(0.0, q.y, q.x * -sign(N.x)) * w.x; }
      if (w.z > .01) { vec4 t = texture(g4A, vec3(uvZ, L)); vec3 q = texture(g4N, vec3(uvZ, L)).xyz * 2.0 - 1.0; a += t * w.z; nn += vec3(q.x * sign(N.z), q.y, 0.0) * w.z; }
      /* macro variation: the same layer 11x larger, luminance only (breaks visible tiling), + per-building tint jitter */
      float mac = dot(texture(g4A, vec3((w.y > .5 ? vG4P.xz : (w.x > w.z ? vG4P.zy : vG4P.xy)) * sc * .09, L)).rgb, vec3(.333)) * 2.0;
      vec3 ratio = pow(max(a.rgb * 2.0, vec3(0.0)), vec3(g4Con)); ratio = mix(vec3(dot(ratio, vec3(.333))), ratio, .55);
      diffuseColor.rgb *= mix(vec3(1.0), ratio * mix(1.0, mac, .45), g4k);
      g4r = a.a; g4nw = nn; } }
  #endif
`;
const FRAG_ROUGH = `#include <roughnessmap_fragment>
  #ifdef G4_SURF
  roughnessFactor = mix(roughnessFactor, clamp(g4r * 1.05, .3, 1.0), g4k * .85);
  #endif
`;
const FRAG_NORMAL = `#include <normal_fragment_maps>
  #ifdef G4_SURF
  if (g4k > .002) normal = normalize(normal + (viewMatrix * vec4(g4nw, 0.0)).xyz * 1.15 * g4k);
  #endif
`;
const patched = new WeakSet();
const bigFlat = o => { const g = o && o.geometry; if (!g) return false; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; return b.max.x - b.min.x > 150 && b.max.z - b.min.z > 150 && b.max.y - b.min.y < 1 };
function eligible(m, o) {
  if (!m || !m.isMeshStandardMaterial || patched.has(m)) return false; if (m.transparent || m.metalness > .3 || m.userData.v4 || m.normalMap || m.userData.g4skip) return false;
  if (m.map && m.map.wrapS !== THREE.RepeatWrapping && !bigFlat(o)) return false;   /* signs, facade atlases, posters (but the world's big painted ground canvas is in) */
  if (m.userData.sway) return false;                                       /* vegetation */
  if (m.emissiveMap || (m.emissive && m.emissiveIntensity > 0 && (m.emissive.r + m.emissive.g + m.emissive.b) > .05)) return false;
  return true }
function patch(m) {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey, glow = !!(prev && prev.toString().indexOf('vGlow') >= 0);
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, U); sh.defines = sh.defines || {}; sh.defines.G4_SURF = ''; if (glow) sh.defines.G4_GLOW = '';
    sh.vertexShader = VERT_HEAD + sh.vertexShader.replace('#include <project_vertex>', VERT_BODY);
    sh.fragmentShader = FRAG_HEAD + sh.fragmentShader.replace('#include <color_fragment>', FRAG_COLOR).replace('#include <roughnessmap_fragment>', FRAG_ROUGH).replace('#include <normal_fragment_maps>', FRAG_NORMAL) };
  m.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '|g4s' + (glow ? 'g' : '') }; patched.add(m); m.needsUpdate = true }

/* ---------- world hook ---------- */
function run(W, cfg) {
  const P = G4.P(); if (!P.surf) { U.g4On.value = 0; S.state = 'off'; return } U.g4K.value = cfg.surfK == null ? 1 : cfg.surfK; U.g4Pale.value = cfg.pale == null ? 1 : cfg.pale; U.g4Con.value = cfg.con == null ? 1 : cfg.con; const f = cfg.surfFade || [38, 95]; U.g4Fade.value.set(f[0] * (P.surf > 512 ? 1.4 : 1), f[1] * (P.surf > 512 ? 1.4 : 1));
  pack(P.surf).then(ok => { if (!ok || AV.W !== W) return; let n = 0; const seen = new Set();
    for (const o of W.ctx.group.children) { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.userData.g4ao) continue; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) { if (seen.has(m)) continue; seen.add(m); if (eligible(m, o)) { patch(m); n++ } } }
    S.mats += n; U.g4On.value = 1 }) }
SF.apply = () => { const P = G4.P(); U.g4On.value = P.surf && S.state === 'ready' ? 1 : 0 };
G4.hooks.push(run);
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); S.mats = 0; if (!(W && G4.WORLDS[W.id] && G4.on)) U.g4On.value = 0; else if (S.state !== 'ready') S.state = 'loading' } }
})(window.AV);
