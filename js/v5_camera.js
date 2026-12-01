/* APEVERSE 5.0 - v5_camera.js : first person and third person, properly separated (owner's playtest bug: "I could see my whole
   character AND the first-person hands holding things at the same time, even floating in Club Graviton").
   Cause: everything the first-person view shows in front of you (the hand + held item from bag.js, the punch fist, the Portal Pipe,
   the basketball you hold, the Chiang Mai scooter handlebars, smoke puffs) is a child of the camera and stayed visible when the
   third-person camera (lw_onboard.js + g4_camera.js) pulled back behind your avatar.
   Fix, renderer-level and future-proof (any module that adds something to the camera later is covered too):
     - every object hanging off the camera is put on render layer 5 ("viewmodel"); the camera only sees layer 5 in first person
     - your avatar is only drawn when the camera really is behind you: if some other system puts the camera at your eyes
       (metro pod, Ferris wheel, rides, swimming bob, cut-scenes) the avatar is hidden and the hands come back, so you never see both
     - C = switch camera everywhere (Y is the garage, V is punch).  In zero gravity C used to ALSO sink you: sinking is now Ctrl /
       the Sink button, so C is only the camera.  Settings (O) has a "Camera" choice too; the choice is remembered (S.set.cam).
   AV.view = { mode() -> 'fp' | 'tp', set(mode), toggle(), effective() -> what is actually drawn this frame, stats } */
'use strict';
(function (AV) {
const tr = AV.tr, $ = AV.$, VM_LAYER = 5;
const V = AV.view = { stats: { tagged: 0, autoFp: 0, toggles: 0 }, eff: 'fp' };
const LWa = () => AV.LW && AV.LW.avatar;
V.mode = () => (LWa() && LWa().tp ? 'tp' : 'fp');
V.set = function (m, quiet) { if (!AV.LW || !AV.LW.toggleTP) return V.mode(); const want = m === 'tp'; if (want !== (V.mode() === 'tp')) { const t0 = AV.toast; if (quiet) AV.toast = () => { }; try { AV.LW.toggleTP(want) } finally { AV.toast = t0 } } if (AV.S && AV.S.set) { AV.S.set.cam = V.mode(); AV.S.set.g4fp = V.mode() === 'fp' } return V.mode() };
V.toggle = function () { V.stats.toggles++; return V.set(V.mode() === 'tp' ? 'fp' : 'tp') };
V.effective = () => V.eff;
/* tag every object under the camera (cheap: a handful of objects; new children get tagged the frame they appear) */
function tag(o) { if (o.userData.v5vm) return; o.userData.v5vm = 1; o.layers.set(VM_LAYER); V.stats.tagged++ }
function tagAll(cam) { for (const c of cam.children) { if (!c.userData.v5vm || c.children.length) c.traverse(tag) } }
const tmp = new THREE.Vector3();
function late() {
  const cam = AV.cam; if (!cam) return; tagAll(cam);
  const A = LWa(), g = A && A.g; let fp = true;
  if (A && A.tp && g && g.visible && AV.P) { const P = AV.P, d = Math.hypot(cam.position.x - P.x, cam.position.z - P.z), dy = cam.position.y - (P.y || 0);
    /* the camera is really behind / above the avatar -> third person; otherwise something put it at the eyes -> first person */
    if (d > 1.05 || dy > 2.6) fp = false; else { g.visible = false; V.stats.autoFp++ } }
  V.eff = fp ? 'fp' : 'tp';
  if (fp) cam.layers.enable(VM_LAYER); else cam.layers.disable(VM_LAYER);
}
/* run after every other per-frame function (lw_onboard's and g4_camera's third-person cameras are registered before 'load') */
addEventListener('load', () => setTimeout(() => {
  (AV.frameFns = AV.frameFns || []).push(late); V._late = late;
  /* C: camera switch (riding keeps its own vehicle camera on C, as before) */
  const k0 = AV.keymap.KeyC; AV.keymap.KeyC = e => { if (AV.act && AV.act.cur && AV.act.cur.id === 'ride') return k0 && k0(e); if (AV.blocking && AV.blocking()) return; V.toggle(); };
  /* settings row */
  const tog0 = AV.toggleSettings; AV.toggleSettings = function () { tog0.apply(this, arguments); const p = $('set'); if (!p || p.style.display !== 'block') return; const close = p.querySelector('[data-close]'), d = document.createElement('p');
    d.innerHTML = tr('Camera (C)', 'Cámara (C)') + ' <select id="sCam"><option value="fp">' + tr('First person: hands only', 'Primera persona: solo manos') + '</option><option value="tp">' + tr('Third person: whole character', 'Tercera persona: personaje entero') + '</option></select>';
    p.insertBefore(d, close); const s = $('sCam'); s.value = V.mode(); s.onchange = () => { V.set(s.value); AV.save && AV.save() } };
}, 60));
/* restore the saved choice on every arrival (g4_camera chooses third person in G4 cities unless you picked first person) */
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); const c = AV.S && AV.S.set && AV.S.set.cam; if (c && !/autotest/.test(location.hash)) setTimeout(() => { if (AV.W === W && V.mode() !== c) V.set(c, true) }, 700) } }
})(window.AV);
