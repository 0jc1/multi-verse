/* APEVERSE G4 - js/g4_cm.js : Chiang Mai, the first city on the G4 graphics system (the visual prototype).
   Registers Chiang Mai with the reusable system (js/g4_core.js + g4_surface.js + g4_flora.js + g4_arch.js) and gives it its own LOOK:
   warm, humid northern-Thai light: clearer sky than the old milky haze, deeper shade under the eaves, saturated signage and foliage,
   gentle teal shadows / warm highlights.  Other worlds join by adding an entry like this one (see docs/G4_GRAPHICS.md). */
'use strict';
(function (AV) {
const G4 = AV.g4; if (!G4) return;
G4.WORLDS.chiang_mai = {
  aoK: 1.05, aoWidth: 1.6, aoFoot: 1.2,      /* contact AO strength / ground skirt width (m) / damp wall-foot band height (m) */
  surfK: 1, surfFade: [42, 110], pale: .78,  /* albedo cap for very pale render / paving */
              /* surface detail strength / fade distance (m) */
  flora: 'tropical', arch: 'thai' };
G4.LOOK.chiang_mai = {
  grade: { con: 1.1, sat: 1.16, lift: [0, .006, .016], gain: [1.035, 1.0, .955], vig: .2, grain: .01 },
  sky: { cloud: .45, exp: .84, amb: .72, skyK: .42, tint: [0xffd8a8, 0xf4e4c8, .08, .1] },
  fog: { near: 45, far: 260 } };
/* apply the sky / fog part of the look on arrival (the grade part is applied by g4_core) */
G4.hooks.push((W, cfg) => { const L = G4.LOOK[W.id]; if (!L || !W.sky) return; const s = L.sky || {};
  if (W.sky.dome && s.cloud != null && AV.S.cmMode !== 'lantern') W.sky.dome.cloud = s.cloud; if (s.exp) W.sky.exp = s.exp; if (s.amb) W.sky.amb = s.amb; if (s.skyK) W.sky.skyK = s.skyK; if (s.tint && W.sky.tint) W.sky.tint = s.tint;
  if (L.fog && AV.scene.fog && AV.scene.fog.isFog) { AV.scene.fog.near = L.fog.near; AV.scene.fog.far = Math.min(L.fog.far, AV.cam.far * .98) } });
})(window.AV);
