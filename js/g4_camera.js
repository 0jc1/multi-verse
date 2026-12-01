/* APEVERSE G4 - js/g4_camera.js : cinematic third-person presentation on top of the existing walking camera (lw_onboard.js, C key).
   The old third-person camera snapped rigidly behind the avatar at a fixed distance. In G4 cities:
     - it is the DEFAULT on arrival (C still switches; choosing first person is remembered in the save: S.set.g4fp)
     - over-the-shoulder framing (0.45 m to the right, slightly lower look-at), so the street ahead is not hidden by your own back
     - spring-damped follow: the camera trails a little when you start / turn and settles smoothly, never jitters on steps
     - the wall test of the original camera is kept (it pulls in near walls) and smoothed in, never popping through geometry
     - field of view widens a touch while running (72 -> 78 deg) for a sense of speed; reduced-motion players get none of this
   Rendering-only: it changes nothing about where the player is or what the game reads. AV.g4cam = { on() } */
'use strict';
(function (AV) {
const G4 = AV.g4; if (!G4 || !AV.cam) return;
const cam = AV.cam, C = AV.g4cam = { smooth: new THREE.Vector3(), init: false, fov: 72 };
const tp = () => AV.LW && AV.LW.avatar && AV.LW.avatar.tp;
C.on = () => !!(G4.on && AV.W && G4.WORLDS[AV.W.id] && tp() && !(AV.S.set && AV.S.set.reduce));
/* default third person in G4 cities (once per arrival, unless the player chose first person) */
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); C.init = false; setTimeout(() => { if (!G4.on || !W || !G4.WORLDS[W.id] || !AV.LW || !AV.LW.toggleTP || /autotest/.test(location.hash)) return; if (!(AV.S.set && AV.S.set.g4fp) && !tp()) { const t0 = AV.toast; AV.toast = () => { }; try { AV.LW.toggleTP(true) } finally { AV.toast = t0 } } }, 1500) } }
/* remember an explicit switch to first person */
addEventListener('load', () => setTimeout(() => { const k = AV.keymap.KeyC; if (!k) return; AV.keymap.KeyC = e => { const r = k(e); if (AV.W && G4.WORLDS[AV.W.id] && AV.S.set && !(AV.act && AV.act.cur && AV.act.cur.id === 'ride')) AV.S.set.g4fp = !tp(); return r } }, 0));
const want = new THREE.Vector3(), right = new THREE.Vector3();
AV.frameFns.push(dt => { dt = Math.min(dt || .016, .1);
  if (!C.on() || !AV.running) { C.init = false; if (Math.abs(cam.fov - 72) > .01 && C.touched) { cam.fov = 72; cam.updateProjectionMatrix(); C.touched = false } return }
  const P = AV.P; if (AV.act && AV.act.cur && AV.act.cur.id === 'ride') { C.init = false; return }
  /* the original camera already placed itself (behind, pulled in near walls): add the shoulder offset, then spring towards it */
  want.copy(cam.position); right.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); const back = Math.hypot(cam.position.x - P.x, cam.position.z - P.z), sh = Math.min(.45, back * .16);
  want.addScaledVector(right, sh); want.y -= .12;
  if (!C.init) { C.smooth.copy(want); C.init = true }
  const k = 1 - Math.exp(-dt * 9), ky = 1 - Math.exp(-dt * 14); C.smooth.x += (want.x - C.smooth.x) * k; C.smooth.z += (want.z - C.smooth.z) * k; C.smooth.y += (want.y - C.smooth.y) * ky;
  /* never further from the avatar than the original (wall-safe) distance + 0.25 m */
  const dx = C.smooth.x - P.x, dz = C.smooth.z - P.z, dd = Math.hypot(dx, dz), lim = Math.hypot(want.x - P.x, want.z - P.z) + .25; if (dd > lim) { C.smooth.x = P.x + dx / dd * lim; C.smooth.z = P.z + dz / dd * lim }
  cam.position.copy(C.smooth);
  const sp = Math.hypot(P.vx || 0, P.vz || 0), f = 72 + Math.min(6, Math.max(0, sp - 3.5) * 1.2); C.fov += (f - C.fov) * (1 - Math.exp(-dt * 3)); if (Math.abs(cam.fov - C.fov) > .02) { cam.fov = C.fov; cam.updateProjectionMatrix(); C.touched = true } });
})(window.AV);
