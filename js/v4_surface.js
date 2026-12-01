/* APEVERSE 4.0 - v4_surface.js : MILESTONE B, real surface materials for the procedural cities (Babylon renderer, Medium and up).
   The cities are built from flat-coloured geometry with no useful UVs, so roads, pavements, walls, lawns and roofs used to be single
   colours.  This Babylon material plugin gives every untextured PBR material WORLD-SPACE, TRIPLANAR photographic detail from CC0 Poly Haven
   scans (assets/models/polyhaven/textures, fetched by tools/assets/fetch_polyhaven.mjs):
     ground: dark grey -> asphalt (+ normal map), light grey / sandy -> paving slabs (+ normal), green -> grass
     sloped  -> clay roof tiles;  vertical -> plaster (+ normal)
   It keeps the world's own colours (the detail modulates brightness, ~10 % of its colour), adds real micro-normals for the sun and fades to a
   softer, lower-frequency version with distance so tiling never shows.  Textured materials (signs, posters, imported GLB props), glowing,
   transparent and character materials are left alone.  If anything fails to compile the pass switches itself off for good.
   Settings: AV.S.set.v4surf === false disables it.  AV.v4surf = { stats, on } */
'use strict';
(function (AV) {
const SF = AV.v4surf = { stats: { ready: false, mats: 0, enabled: 0, err: null, killed: false }, on: false };
const ROLES = ['road', 'pave', 'wall', 'grass', 'roof'], NOR = ['road', 'pave', 'wall'];
const SCALE = { road: .26, pave: .42, wall: .38, grass: .3, roof: .55 };
let B = null, scene = null, Plugin = null, tex = {}, avg = { road: .3, pave: .4, wall: .5, grass: .3, roof: .35 }, man = null, booting = false;
const want = () => !(AV.S && AV.S.set && AV.S.set.v4surf === false) && AV.bab && AV.bab.gfx && AV.bab.gfx.preset !== 'low' && !SF.stats.killed;
function lumAvg(url) { return new Promise(res => { const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; let s = 0; for (let i = 0; i < d.length; i += 4) { const l = (.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) / 255; s += Math.pow(l, 2.2) } res(s / 64) } catch (e) { res(null) } }; im.onerror = () => res(null); im.src = url }) }
const FRAG_DEF = `
#ifdef APEDETAIL
uniform sampler2D apeRoad; uniform sampler2D apePave; uniform sampler2D apeWall; uniform sampler2D apeGrass; uniform sampler2D apeRoof;
uniform sampler2D apeRoadN; uniform sampler2D apePaveN; uniform sampler2D apeWallN;
vec3 apeTri(sampler2D t, vec3 p, vec3 w, float s) { return texture2D(t, p.zy * s).rgb * w.x + texture2D(t, p.xz * s).rgb * w.y + texture2D(t, p.xy * s).rgb * w.z; }
vec2 apeTriN(sampler2D t, vec3 p, vec3 w, float s) { vec3 a = texture2D(t, p.zy * s).rgb * w.x + texture2D(t, p.xz * s).rgb * w.y + texture2D(t, p.xy * s).rgb * w.z; return a.xy * 2.0 - 1.0; }
#endif
`;
const FRAG_APPLY = `
#ifdef APEDETAIL
{
  vec3 aN = normalW; vec3 aw = pow(abs(aN), vec3(6.0)); aw /= max(1e-4, aw.x + aw.y + aw.z);
  float aD = distance(vPositionW, vEyePosition.xyz); float aF = 1.0 - smoothstep(apeDetA.y * 0.35, apeDetA.y, aD);
  vec3 c = surfaceAlbedo; float cmax = max(c.r, max(c.g, c.b)), cmin = min(c.r, min(c.g, c.b)), sat = cmax - cmin, lum = dot(c, vec3(0.299, 0.587, 0.114));
  vec3 d = vec3(1.0); float avg = 0.4; float k = 0.0; vec2 nn = vec2(0.0); float far = mix(0.45, 1.0, aF);
  vec3 p = vPositionW;
  if (aN.y > 0.72) {
    if (c.g > c.r * 1.06 && c.g > c.b * 1.02 && sat > 0.015) { d = apeTri(apeGrass, p, aw, apeDetS.w * far); avg = apeDetAvg.w; k = 0.85; }
    else if (sat < 0.05 && lum < 0.07) { d = apeTri(apeRoad, p, aw, apeDetS.x * far); avg = apeDetAvg.x; k = 0.95; nn = apeTriN(apeRoadN, p, aw, apeDetS.x * far); }
    else { d = apeTri(apePave, p, aw, apeDetS.y * far); avg = apeDetAvg.y; k = 0.8; nn = apeTriN(apePaveN, p, aw, apeDetS.y * far); }
  } else if (aN.y > 0.3) { d = apeTri(apeRoof, p, aw, apeDetA.z * far); avg = apeDetA.w; k = 0.8; }
  else if (aN.y > -0.3) { d = apeTri(apeWall, p, aw, apeDetS.z * far); avg = apeDetAvg.z; k = 0.6; nn = apeTriN(apeWallN, p, aw, apeDetS.z * far); }
  if (k > 0.0) {
    float s = apeDetA.x * k * mix(0.55, 1.0, aF);
    float r = clamp(dot(d, vec3(0.299, 0.587, 0.114)) / max(0.02, avg), 0.35, 1.9);
    vec3 tint = d / max(vec3(0.02), vec3(avg));
    surfaceAlbedo *= mix(vec3(1.0), mix(vec3(r), clamp(tint, 0.3, 2.0), 0.12), s);
    if (nn != vec2(0.0)) {
      vec3 up = abs(aN.y) > 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
      vec3 t = normalize(cross(up, aN)); vec3 b = cross(aN, t);
      normalW = normalize(aN + (t * nn.x + b * nn.y) * 0.55 * s * aF);
    }
  }
}
#endif
`;
function makePlugin() {
  class ApeDetail extends B.MaterialPluginBase {
    constructor(m) { super(m, 'ApeDetail', 210, { APEDETAIL: false }); this._on = false; m.onError = (eff, errs) => kill('compile: ' + String(errs).slice(0, 300)) }
    get on() { return this._on } set on(v) { if (this._on === v) return; this._on = v; this._enable(v); this.markAllDefinesAsDirty() }
    prepareDefines(defines) { defines.APEDETAIL = this._on }
    getClassName() { return 'ApeDetail' }
    getSamplers(s) { s.push('apeRoad', 'apePave', 'apeWall', 'apeGrass', 'apeRoof', 'apeRoadN', 'apePaveN', 'apeWallN') }
    getUniforms() { return { ubo: [{ name: 'apeDetA', size: 4, type: 'vec4' }, { name: 'apeDetS', size: 4, type: 'vec4' }, { name: 'apeDetAvg', size: 4, type: 'vec4' }],
      fragment: '#ifdef APEDETAIL\nuniform vec4 apeDetA; uniform vec4 apeDetS; uniform vec4 apeDetAvg;\n#endif' } }
    bindForSubMesh(ubo) { if (!this._on) return; const q = AV.bab.gfx.preset;
      ubo.updateFloat4('apeDetA', q === 'medium' ? .85 : 1, q === 'medium' ? 70 : 110, SCALE.roof, avg.roof); ubo.updateFloat4('apeDetS', SCALE.road, SCALE.pave, SCALE.wall, SCALE.grass); ubo.updateFloat4('apeDetAvg', avg.road, avg.pave, avg.wall, avg.grass);
      ubo.setTexture('apeRoad', tex.road); ubo.setTexture('apePave', tex.pave); ubo.setTexture('apeWall', tex.wall); ubo.setTexture('apeGrass', tex.grass); ubo.setTexture('apeRoof', tex.roof);
      ubo.setTexture('apeRoadN', tex.roadN); ubo.setTexture('apePaveN', tex.paveN); ubo.setTexture('apeWallN', tex.wallN) }
    getCustomCode(type) { return type === 'fragment' ? { CUSTOM_FRAGMENT_DEFINITIONS: FRAG_DEF, CUSTOM_FRAGMENT_BEFORE_LIGHTS: FRAG_APPLY } : null }
  }
  return ApeDetail }
function kill(why) { if (SF.stats.killed) return; SF.stats.killed = true; SF.stats.err = why; console.warn('v4 surface detail disabled:', why); for (const m of scene.materials) { const p = m._apeDet; if (p && p.on) { if (m.isFrozen) m.unfreeze(); p.on = false } } SF.on = false }
async function boot() { if (booting) return; booting = true;
  try { man = await fetch('assets/models/polyhaven/manifest.json').then(r => r.ok ? r.json() : null) } catch (e) { man = null }
  if (!man || !man.textures || !man.textures.road) { SF.stats.err = 'no textures (run tools/assets/fetch_polyhaven.mjs)'; return }
  B = window.BABYLON; scene = AV.bab.scene; if (!B || !B.MaterialPluginBase || !scene) { SF.stats.err = 'babylon'; booting = false; return }
  Plugin = makePlugin(); const ld = (u, lin) => { const t = new B.Texture(u, scene, false, false, B.Texture.TRILINEAR_SAMPLINGMODE); t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 8; if (lin) t.gammaSpace = false; return t };
  for (const r of ROLES) { const t = man.textures[r]; if (!t || !t.diff) { SF.stats.err = 'missing ' + r; return } tex[r] = ld(t.diff); const a = await lumAvg(t.diff); if (a) avg[r] = a }
  for (const r of NOR) tex[r + 'N'] = ld(man.textures[r].nor, true);
  SF.stats.ready = true }
/* which materials get detail */
function eligible(m) { if (!(m instanceof B.PBRMaterial) || m.albedoTexture || m.bumpTexture || m.metallicTexture || (m.alpha != null && m.alpha < .99) || /^water|^sky|^sh/.test(m.name)) return false;
  const e = m.emissiveColor; if (e && e.r + e.g + e.b > .3) return false; if (m._apeChar) return false; return true }
let t0 = 0, charT = 0;
function sweep() { if (!SF.stats.ready) return; const on = want(); SF.on = on; let n = 0, en = 0;
  if (performance.now() - charT > 4000) { charT = performance.now(); for (const me of scene.meshes) if ((me.skeleton || /people|lucy|lila|npc|char|crowd|ped/i.test(me.name)) && me.material) me.material._apeChar = true }
  for (const m of scene.materials) { let p = m._apeDet; const ok = on && eligible(m);
    if (!p) { if (!ok) continue; p = m._apeDet = new Plugin(m); n++ }
    if (p.on !== ok) { if (m.isFrozen) m.unfreeze(); p.on = ok; if (AV.bab._frz) AV.bab._frz.add(m) } if (p.on) en++ }
  SF.stats.mats += n; SF.stats.enabled = en }
(AV.frameFns = AV.frameFns || []).push(() => { if (!AV.bab || !AV.bab.on || !AV.bab.scene) return; if (!booting) boot(); const now = performance.now(); if (now - t0 < 1500) return; t0 = now; try { sweep() } catch (e) { kill('sweep: ' + e) } });
})(window.AV);
