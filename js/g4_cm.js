/* APEVERSE G4 - js/g4_cm.js : Chiang Mai, the first city on the G4 graphics system (the visual prototype).
   Registers Chiang Mai with the reusable system (js/g4_core.js + g4_surface.js + g4_flora.js + g4_arch.js) and gives it its own LOOK:
   warm, humid northern-Thai light: clearer sky than the old milky haze, deeper shade under the eaves, saturated signage and foliage,
   gentle teal shadows / warm highlights.  Other worlds join by adding an entry like this one (see docs/G4_GRAPHICS.md). */
'use strict';
(function (AV) {
const G4 = AV.g4; if (!G4) return;
G4.WORLDS.chiang_mai = {
  aoK: 1.05, aoWidth: 1.6, aoFoot: 1.2,      /* contact AO strength / ground skirt width (m) / damp wall-foot band height (m) */
  surfK: 1, surfFade: [42, 110], pale: .78, con: 1.45,  /* albedo cap for very pale render / paving */
              /* surface detail strength / fade distance (m) */
  flora: 'tropical', arch: 'thai',
  /* integration with 4.1 (js/w41_cm.js, if present): never plant on plots reserved for its new venues */
  floraOk: (x, z) => { const RS = G4.WORLDS.chiang_mai.reserve41; if (!RS) return true; for (const r of RS) if (x > r.x0 - 1.5 && x < r.x1 + 1.5 && z > r.z0 - 1.5 && z < r.z1 + 1.5) return false; return true },
  /* Doi Suthep (west, with the gold chedi of the old builder on top) and the hazy ranges around the Ping valley */
  backdrop: { r: [650, 900], h: [40, 175], cx: 50, cz: 0, peaks: [[185, 312, 8], [203, 235, 13], [165, 205, 11], [300, 150, 25]], col: [0x3e5e4c, 0x8ea6b6],
    hide: o => o.material && o.material.isMeshBasicMaterial && o.material.vertexColors && o.material.fog === false && o.geometry && (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)).radius > 400 } };
G4.LOOK.chiang_mai = {
  grade: { con: 1.1, sat: 1.16, lift: [0, .006, .016], gain: [1.035, 1.0, .955], vig: .2, grain: .01 },
  sky: { cloud: .3, exp: .86, amb: .86, skyK: .5, moonK: .4, tint: [0x6aa8ff, 0xe6ecf0, .16, .05] },
  fog: { near: 45, far: 260 } };
/* 4.1 hook: cmPlan() has side effects (it resets its alley gaps), so it is never called here; the reserved plots are captured
   when world_chiang_mai.js itself asks for the plan during the build. */
addEventListener('load', () => { const W41 = AV.w41; if (!W41 || !W41.cmPlan || W41.cmPlan._g4) return; const f = W41.cmPlan; W41.cmPlan = function () { const r = f.apply(this, arguments); G4.WORLDS.chiang_mai.reserve41 = r && r.reserve || null; return r }; W41.cmPlan._g4 = 1 });
/* apply the sky / fog part of the look on arrival (the grade part is applied by g4_core) */
G4.hooks.push((W, cfg) => { const L = G4.LOOK[W.id]; if (!L || !W.sky) return; const s = L.sky || {};
  if (W.sky.dome && s.cloud != null && AV.S.cmMode !== 'lantern') W.sky.dome.cloud = s.cloud; if (s.exp) W.sky.exp = s.exp; if (s.amb) W.sky.amb = s.amb; if (s.skyK) W.sky.skyK = s.skyK; if (s.moonK) W.sky.moonK = s.moonK; if (s.tint && W.sky.tint) W.sky.tint = s.tint;
  if (L.fog && AV.scene.fog && AV.scene.fog.isFog) { AV.scene.fog.near = L.fog.near; AV.scene.fog.far = Math.min(L.fog.far, AV.cam.far * .98) } });
})(window.AV);
