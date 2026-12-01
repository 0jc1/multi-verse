/* APEVERSE 5.0 update - v5_paradise.js : VERDALUX: THE FALSE PARADISE (first-person horror, about 5 minutes).
   Opt-in from Verdalux (a whisper by the portal gate, with a warning screen). Verdalux itself is untouched until you start it, and nothing
   is saved except S.vh.done and the credits reward.
     1. THE DARK JUNGLE (pocket far west of the clearing, x ~ -3000): black fog, dead trees, ruined research huts, eyes in the trees,
        a long-legged thing crossing the trail, and THE GARDENER, a rotting ape who keeps appearing ahead of you (and once behind you)
        and is gone whenever you get close or stare at him.  At the ruined outpost he speaks: bring up the Mother Plant and the moon heals.
     2. THE GROW-VAULTS (pocket x ~ -3400): narrow corridors, a flashlight, PALE ONES that only move while you are not looking at them.
        If one reaches you, a scare and you wake at the last corner.  The Mother Plant (a glowing cannabis plant) waits in the vault.
     3. THE FALSE ENDING: back in the clearing, everything is beautiful: day sky, flowers, butterflies, birdsong, soft music,
        MISSION COMPLETE, +50 credits.
     4. THE TWIST: the music winds down, the birds stop, the butterflies hang still, every NPC snaps round to face you.
        Lila barks... but it is something wearing her shape.  The Gardener becomes the thing he really is.  The sky turns to blood.
        RUN to the portal gate.
     5. ESCAPE -> Ape Town ... and one last scare.
   Laptop-speaker audio (mid/high frequencies, no sub-bass), soft limiter, no strobes or flashes (every change is a fade >= 150 ms).
   EXIT at any time: the "Leave the nightmare" button (top right) or Backspace.
   AV.vh (debug + tests): start(), exit(), phase, stats, jump(phase) */
'use strict';
(function (AV) {
const DEF = AV.worldDefs && AV.worldDefs.verdalux; if (!DEF) return;
const tr = AV.tr, TAU = Math.PI * 2, P = AV.P, cam = AV.cam, $ = id => document.getElementById(id);
const VH = AV.vh = { phase: 'off', stats: { starts: 0, exits: 0, caught: 0, done: 0, gardener: 0, err: null }, t: 0 };
const FX = -3000, CX = -3400;   /* pocket origins: dark jungle, grow-vaults */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, t = l2 ? clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1) : 0; return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t] };

/* ---------------- layout ---------------- */
const TRAIL = [[0, 4], [4, -25], [-6, -50], [3, -75], [0, -100]], TRAIL_W = 3.6, RUINS = [0, -110, 14], SIDE = [-12, -50, 7], HATCH = [0, -118];
const CORR = [[0, 2], [0, -30], [22, -30], [22, -62], [-8, -62], [-8, -92], [0, -92], [0, -104]], CORR_W = 1.55, VAULT = [0, -113, 7.5];
const fH = (x, z) => Math.sin(x * .3) * Math.cos(z * .27) * .22 + Math.sin(x * .07 + z * .05) * .3;
function inForest(lx, lz) { for (let i = 0; i < TRAIL.length - 1; i++) if (segD(lx, lz, TRAIL[i], TRAIL[i + 1])[0] < TRAIL_W) return true;
  return Math.hypot(lx - RUINS[0], lz - RUINS[1]) < RUINS[2] || Math.hypot(lx - SIDE[0], lz - SIDE[1]) < SIDE[2] }
function inVaults(lx, lz) { for (let i = 0; i < CORR.length - 1; i++) if (segD(lx, lz, CORR[i], CORR[i + 1])[0] < CORR_W) return true; return Math.hypot(lx - VAULT[0], lz - VAULT[1]) < VAULT[2] }
const CLEN = []; { let s = 0; for (let i = 0; i < CORR.length - 1; i++) { CLEN.push(s); s += Math.hypot(CORR[i + 1][0] - CORR[i][0], CORR[i + 1][1] - CORR[i][1]) } CLEN.push(s) }
function corrS(lx, lz) { let best = 1e9, s = 0; for (let i = 0; i < CORR.length - 1; i++) { const [d, t] = segD(lx, lz, CORR[i], CORR[i + 1]); if (d < best) { best = d; s = CLEN[i] + t * (CLEN[i + 1] - CLEN[i]) } } return s }
function corrAt(s) { s = clamp(s, 0, CLEN[CLEN.length - 1]); for (let i = 0; i < CORR.length - 1; i++) if (s <= CLEN[i + 1]) { const t = (s - CLEN[i]) / (CLEN[i + 1] - CLEN[i] || 1), a = CORR[i], b = CORR[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])] } const e = CORR[CORR.length - 1]; return [e[0], e[1], 0] }

/* ---------------- materials + body kit ---------------- */
const MS = (c, r, e, ei) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: r == null ? .85 : r, emissive: e || 0, emissiveIntensity: ei == null ? 1 : ei }); return m };
const G = AV.G;
const part = (par, geo, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = false; par.add(o); return o };
const piv = (par, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); return g };
const lin = o => { AV.lin(o); return o };

/* the Gardener: a hunched, rotting ape.  monster(k) morphs him (0 = sick ape, 1 = the thing) */
function makeGardener() {
  const skin = MS(0x4a5442, .7), fur = MS(0x1e211a, .95), rag = MS(0x2a2620, .95), eye = MS(0xdfe6cf, .3, 0xb8c4a0, .35), mouth = MS(0x120806, .9), moss = MS(0x17261a, .95);
  const R = { root: new THREE.Group(), mats: { skin, fur, eye } }, g = R.root;
  const hips = R.hips = piv(g, 0, .92, 0);
  const torso = R.torso = piv(hips, 0, 0, 0); torso.rotation.x = .42;
  part(torso, G.sph, fur, 0, .38, 0, .33, .44, .25); part(torso, G.sph, rag, 0, .3, .02, .335, .32, .255); part(torso, G.sph, rag, 0, .42, .19, .21, .23, .08); for (let i = 0; i < 5; i++) part(torso, G.box, rag, (i - 2) * .1, .02, .16, .05, .22 + (i % 2) * .1, .02);
  for (const [x, y] of [[.22, .66], [-.12, .7], [.05, .58]]) part(torso, G.ico, moss, x, y, .1, .08, .05, .08);
  const neck = R.neck = piv(torso, 0, .74, .05);
  const head = R.head = piv(neck, 0, .12, .04); part(head, G.sph, fur, 0, 0, 0, .2, .21, .2); part(head, G.sph, skin, 0, -.05, .14, .14, .11, .1); part(head, G.box, fur, 0, .08, .15, .3, .05, .07);
  R.eyes = []; for (const s of [-1, 1]) R.eyes.push(part(head, G.sph, eye, s * .068, .03, .178, .024, .02, .015));
  const jaw = R.jaw = piv(head, 0, -.09, .1); part(jaw, G.sph, skin, 0, -.02, .04, .12, .045, .1); part(jaw, G.sph, mouth, 0, .01, .05, .09, .02, .07);
  R.arms = []; for (const s of [-1, 1]) { const sh = piv(torso, s * .31, .62, 0); sh.rotation.z = s * .12; part(sh, G.cyl, fur, 0, -.38, 0, .065, .76, .065); const el = piv(sh, 0, -.76, 0); el.rotation.x = -.25; part(el, G.cyl, skin, 0, -.36, 0, .05, .72, .05);
    const hand = piv(el, 0, -.74, 0); part(hand, G.sph, skin, 0, -.05, 0, .07, .1, .05); for (let f = 0; f < 3; f++) part(hand, G.cone, skin, (f - 1) * .03, -.17, .01, .012, .12, .012).rotation.x = Math.PI; R.arms.push({ sh, el, hand, s }) }
  R.legs = []; for (const s of [-1, 1]) { const hp = piv(hips, s * .14, 0, 0); part(hp, G.cyl, rag, 0, -.24, 0, .09, .48, .09); const kn = piv(hp, 0, -.48, 0); kn.rotation.x = .25; part(kn, G.cyl, skin, 0, -.21, 0, .065, .42, .065); part(kn, G.box, skin, 0, -.44, .06, .1, .05, .22); R.legs.push({ hp, kn }) }
  R.morph = 0; R.root.userData.vh = 1; lin(g); return R;
}
function morphGardener(R, k) {   /* k 0..1 */
  R.morph = k; const e = k * k * (3 - 2 * k);
  R.hips.position.y = .92 + e * .9; R.torso.scale.set(1 - e * .2, 1 + e * .9, 1 - e * .15); R.torso.rotation.x = .42 + e * .25;
  R.neck.scale.setScalar(1); R.neck.position.y = .74 + e * .25; R.head.scale.set(1 + e * .15, 1 + e * .35, 1 + e * .25);
  for (const a of R.arms) { a.sh.scale.set(1, 1 + e * 1.4, 1); a.el.scale.set(1, 1 + e * .6, 1); a.hand.scale.set(1 + e * .6, 1 + e * 1.8, 1 + e * .6) }
  for (const l of R.legs) l.hp.scale.set(1, 1 + e * .75, 1);
  R.mats.skin.color.setHex(e > .5 ? 0x2e2a24 : 0x4a5442).convertSRGBToLinear(); R.mats.fur.color.setHex(e > .5 ? 0x0c0b0a : 0x1e211a).convertSRGBToLinear();
  R.mats.eye.emissiveIntensity = .35 + e * 1.1;
}
/* a Pale One: too tall, too thin, a face with only a mouth */
const PALE_SKIN = MS(0xb3ac9e, .5), PALE_DARK = MS(0x0b0705, .9);
let paleLin = false;
function makePale() {
  if (!paleLin) { PALE_SKIN.color.convertSRGBToLinear(); PALE_DARK.color.convertSRGBToLinear(); PALE_SKIN.userData.lin = PALE_DARK.userData.lin = 1; PALE_SKIN.userData.shared = PALE_DARK.userData.shared = 1; paleLin = true }
  const R = { root: new THREE.Group() }, g = R.root, sk = PALE_SKIN;
  R.legs = []; for (const s of [-1, 1]) { const hp = piv(g, s * .1, 1.3, 0); part(hp, G.cyl, sk, 0, -.33, 0, .045, .66, .045); const kn = piv(hp, 0, -.66, 0); part(kn, G.cyl, sk, 0, -.32, 0, .035, .64, .035); R.legs.push({ hp, kn }) }
  const body = R.body = piv(g, 0, 1.3, 0); part(body, G.sph, sk, 0, .42, 0, .15, .46, .1); for (let i = 0; i < 4; i++) part(body, G.box, sk, 0, .3 + i * .1, .085, .2 - i * .015, .012, .02);
  const neck = R.neck = piv(body, 0, .86, 0); part(neck, G.cyl, sk, 0, .14, 0, .035, .28, .035);
  const head = R.head = piv(neck, 0, .3, 0); part(head, G.sph, sk, 0, .08, 0, .11, .2, .13); part(head, G.sph, PALE_DARK, 0, .02, .115, .045, .085, .03);
  R.arms = []; for (const s of [-1, 1]) { const sh = piv(body, s * .17, .78, 0); part(sh, G.cyl, sk, 0, -.4, 0, .03, .8, .03); const el = piv(sh, 0, -.8, 0); part(el, G.cyl, sk, 0, -.38, 0, .025, .76, .025);
    for (let f = 0; f < 4; f++) { const fi = part(el, G.cone, sk, (f - 1.5) * .022, -.88, 0, .009, .24, .009); fi.rotation.x = Math.PI } R.arms.push({ sh, el, s }) }
  return R;
}
const POSES = [
  { head: [0, 0, 1.1], arms: [[-.2, .1], [-.2, -.1]], el: [0, 0], crouch: 0 },
  { head: [.4, 2.6, 0], arms: [[-1.4, 0], [-1.4, 0]], el: [-.3, -.3], crouch: 0 },
  { head: [-.5, 0, -.6], arms: [[.3, .5], [-2.6, -.3]], el: [0, -.8], crouch: .35 },
  { head: [.9, .4, .5], arms: [[-.6, .9], [-.6, -.9]], el: [-1.2, -1.2], crouch: .6 },
  { head: [0, 3.14, 0], arms: [[0, .25], [0, -.25]], el: [0, 0], crouch: 0 },
  { head: [-.3, .7, 1.4], arms: [[-2.9, .2], [-.1, -.2]], el: [-.2, 0], crouch: .15 }];
function posePale(R, p) {
  R.neck.rotation.set(p.head[0], 0, 0); R.head.rotation.set(0, p.head[1], p.head[2]);
  R.arms[0].sh.rotation.set(p.arms[0][0], 0, p.arms[0][1]); R.arms[1].sh.rotation.set(p.arms[1][0], 0, p.arms[1][1]); R.arms[0].el.rotation.x = p.el[0]; R.arms[1].el.rotation.x = p.el[1];
  for (const l of R.legs) { l.hp.rotation.x = -p.crouch * 1.1; l.kn.rotation.x = p.crouch * 2.0 } R.body.position.y = 1.3 - p.crouch * .55; R.body.rotation.x = p.crouch * .5;
}
/* the thing that wears Lila: a black-and-tan dachshund whose legs, neck and jaw can stretch */
function makeFakeLila() {
  const blk = MS(0x17120e, .55), tan = MS(0xb06a32, .6), eye = MS(0x0a0605, .2, 0xffffff, 0), mouth = MS(0x2a0806, .8);
  const R = { root: new THREE.Group(), legLen: .12, mats: { eye } }, g = R.root;
  const body = R.body = piv(g, 0, .12, 0); part(body, G.sph, blk, 0, .06, 0, .1, .095, .25); part(body, G.sph, tan, 0, .02, .16, .07, .06, .07);
  const tail = piv(body, 0, .08, -.24); part(tail, G.cone, blk, 0, .1, 0, .025, .2, .025).rotation.x = -.6; R.tail = tail;
  const neck = R.neck = piv(body, 0, .1, .2); part(neck, G.cyl, blk, 0, .06, 0, .045, .12, .045);
  const head = R.head = piv(neck, 0, .12, .02); part(head, G.sph, blk, 0, 0, 0, .07, .065, .08); part(head, G.sph, tan, 0, -.015, .09, .035, .03, .07); part(head, G.sph, MS(0x050404, .3), 0, -.005, .155, .015, .012, .012);
  for (const s of [-1, 1]) { part(head, G.sph, eye, s * .03, .02, .06, .012, .012, .009); const ear = piv(head, s * .055, .03, -.01); part(ear, G.sph, blk, 0, -.06, 0, .02, .07, .045); ear.rotation.z = s * .25; part(head, G.sph, tan, s * .026, .042, .052, .007, .005, .005) }
  const jaw = R.jaw = piv(head, 0, -.035, .03); part(jaw, G.sph, tan, 0, -.01, .07, .03, .015, .07); part(jaw, G.sph, mouth, 0, .004, .06, .026, .008, .06);
  R.legs = []; for (const [x, z] of [[-.06, .15], [.06, .15], [-.06, -.15], [.06, -.15]]) { const hp = piv(body, x, 0, z); const leg = part(hp, G.cyl, blk, 0, -.06, 0, .022, .12, .022); const paw = part(hp, G.sph, tan, 0, -.12, .01, .025, .015, .03); R.legs.push({ hp, leg, paw }) }
  lin(g); return R;
}
function stretchLila(R, legLen, neckK, jawK) {
  R.legLen = legLen; R.body.position.y = legLen; for (const l of R.legs) { l.leg.scale.y = legLen; l.leg.position.y = -legLen / 2; l.paw.position.y = -legLen }
  R.neck.scale.y = 1 + neckK * 5; R.head.scale.setScalar(1 + neckK * .8); R.jaw.rotation.x = jawK * 1.1;
}

/* ---------------- audio (own bus -> limiter -> speakers; tuned for laptop speakers) ---------------- */
const SND = { ok: false };
function snd() {
  const A = AV.audio; if (!A || !A.ok || !A.ctx) return null; if (SND.ok) return SND.c;
  const c = SND.c = A.ctx; SND.bus = c.createGain(); SND.bus.gain.value = .9; const lim = c.createDynamicsCompressor(); lim.threshold.value = -16; lim.knee.value = 6; lim.ratio.value = 10; lim.attack.value = .003; lim.release.value = .2;
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110;   /* laptop speakers: nothing below ~110 Hz */
  SND.bus.connect(hp); hp.connect(lim); lim.connect(c.destination); SND.ok = true;
  const len = c.sampleRate * 2, nb = SND.noise = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return c;
}
const vol = () => { const A = AV.audio, S = AV.S; return (VH.wasMuted ? 0 : 1) * (S && S.set && S.set.vs != null ? Math.max(.25, S.set.vs) : 1) };
function out(pan) { const c = SND.c, g = c.createGain(); if (pan != null && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(SND.bus) } else g.connect(SND.bus); return g }
function tone(f, d, type, gain, o) { const c = snd(); if (!c) return; o = o || {}; const t = c.currentTime + (o.at || 0), os = c.createOscillator(), g = out(o.pan); os.type = type || 'sine'; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + d); if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib; lg.gain.value = f * .02; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + d + .1) }
  const a = o.att || .01, G0 = gain * vol(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(G0, t + a); g.gain.setValueAtTime(G0, t + Math.max(a, d - (o.rel || .1))); g.gain.linearRampToValueAtTime(0, t + d); os.connect(g); os.start(t); os.stop(t + d + .05); return os }
function hiss(d, f, q, gain, o) { const c = snd(); if (!c) return; o = o || {}; const t = c.currentTime + (o.at || 0), s = c.createBufferSource(), bp = c.createBiquadFilter(), g = out(o.pan); s.buffer = SND.noise; s.loop = true; bp.type = o.type || 'bandpass'; bp.frequency.setValueAtTime(f, t); if (o.to) bp.frequency.exponentialRampToValueAtTime(o.to, t + d); bp.Q.value = q || 1;
  const G0 = gain * vol(), a = o.att || .05; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(G0, t + a); if (o.flutter) { for (let k = a; k < d - .05; k += .045) g.gain.setValueAtTime(G0 * (.35 + Math.random() * .65), t + k) } g.gain.linearRampToValueAtTime(0, t + d); s.connect(bp); bp.connect(g); s.start(t, Math.random()); s.stop(t + d + .05); return s }
const SFX = {
  whisper(pan) { hiss(1.4 + Math.random(), 2400, 3, .22, { pan, flutter: 1, att: .2 }); hiss(1.1, 3600, 5, .1, { pan, flutter: 1, at: .2 }) },
  crack(pan) { for (let i = 0; i < 3; i++) hiss(.05, 3000 - i * 600, 2, .35, { pan, at: i * .07 + Math.random() * .04, att: .002 }) },
  clicks(pan) { for (let i = 0; i < 9; i++) hiss(.02, 4200, 8, .3, { pan, at: i * (.06 + Math.random() * .05), att: .001 }) },
  cry(pan) { tone(620, 1.8, 'triangle', .07, { to: 330, vib: 6, pan, att: .3, rel: .8 }) },
  breath(pan) { hiss(1.2, 900, .8, .2, { pan, att: .5, to: 500 }) },
  sting() { [440, 466, 622, 932, 1245].forEach((f, i) => tone(f, 1.6, i % 2 ? 'sawtooth' : 'triangle', .075, { att: .015, rel: 1.2 })); hiss(.9, 2000, .7, .25, { att: .01, to: 600 }) },
  thud() { tone(160, .35, 'triangle', .3, { to: 90, att: .005, rel: .3 }); hiss(.12, 700, 1, .3, { att: .002 }) },
  bark(pan, low) { const f = low ? .55 : 1; tone(760 * f, .08, 'square', .09, { pan, att: .004 }); tone(540 * f, .07, 'sawtooth', .07, { pan, at: .05 }); },
  howl() { tone(520, 2.6, 'sawtooth', .07, { to: 170, vib: 9, att: .05, rel: 1.2 }); tone(530, 2.6, 'sawtooth', .05, { to: 180, vib: 7, att: .05, rel: 1.2 }); hiss(2.4, 1400, 1.5, .18, { att: .05, flutter: 1, to: 500 }) },
  chirp(pan) { const f = 2400 + Math.random() * 1600; tone(f, .09, 'sine', .05, { to: f * 1.35, pan }); tone(f * 1.1, .07, 'sine', .04, { to: f * .9, pan, at: .12 }) },
  door() { tone(300, 1.4, 'sawtooth', .04, { to: 180, vib: 14, att: .1 }); hiss(1.2, 1200, 3, .12, { att: .1, flutter: 1 }) }
};
/* drones/pads that keep running: returns stop(fade) */
function drone(freqs, type, gain, filt) { const c = snd(); if (!c) return () => { }; const g = out(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = filt || 1200; lp.connect(g); const os = freqs.map(f => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(lp); o.start(); return o });
  g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(gain * vol(), c.currentTime + 3);
  const stop = (fade, drop) => { const t = c.currentTime; try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + (fade || 1)); if (drop) os.forEach(o => o.frequency.exponentialRampToValueAtTime(o.frequency.value * .45, t + fade)); os.forEach(o => o.stop(t + (fade || 1) + .1)) } catch (e) { } };
  stop.g = g; return stop }
function wind() { const c = snd(); if (!c) return () => { }; const s = c.createBufferSource(), bp = c.createBiquadFilter(), g = out(), l = c.createOscillator(), lg = c.createGain(); s.buffer = SND.noise; s.loop = true; bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = .9; l.frequency.value = .07; lg.gain.value = 350; l.connect(lg); lg.connect(bp.frequency); s.connect(bp); bp.connect(g); g.gain.value = 0; g.gain.linearRampToValueAtTime(.12 * vol(), c.currentTime + 3); s.start(); l.start();
  return f => { const t = c.currentTime; try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + (f || 1)); s.stop(t + (f || 1) + .1); l.stop(t + (f || 1) + .1) } catch (e) { } } }
/* the Gardener's voice: subtitles + the system speech voice, slowed and lowered (offline Windows voices) */
function voice(text, o) { o = o || {}; try { if (!window.speechSynthesis || VH.wasMuted) return; const u = new SpeechSynthesisUtterance(text); u.pitch = o.pitch == null ? .15 : o.pitch; u.rate = o.rate || .78; u.volume = Math.min(1, .8 * vol()); const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); if (vs.length) u.voice = vs.find(v => /david|mark|george|male/i.test(v.name)) || vs[0]; speechSynthesis.speak(u) } catch (e) { } }

/* ---------------- HUD: subtitles, objective, banner, exit, black/white veils ---------------- */
let ui = null;
function mkUI() {
  if (ui) return ui; ui = {}; const css = document.createElement('style'); css.textContent =
    '#vhSub{position:fixed;left:50%;bottom:14%;transform:translateX(-50%);max-width:70vw;text-align:center;font:italic 22px Georgia,serif;color:#d8dccb;text-shadow:0 0 6px #000,0 0 14px #000;opacity:0;transition:opacity .6s;z-index:60;pointer-events:none}' +
    '#vhObj{position:fixed;left:18px;top:50%;font:600 14px system-ui,sans-serif;color:#b9c2ad;text-shadow:0 0 4px #000;z-index:60;pointer-events:none;opacity:.85;max-width:260px}' +
    '#vhExit{position:fixed;right:14px;top:118px;z-index:70;font:600 13px system-ui,sans-serif;background:rgba(10,12,10,.75);color:#ddd;border:1px solid #556;border-radius:8px;padding:7px 11px;cursor:pointer}' +
    '#vhVeil{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:58;transition:opacity .9s}' +
    '#vhVig{position:fixed;inset:0;pointer-events:none;z-index:57;opacity:0;transition:opacity 2s;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(0,0,0,.85) 100%)}' +
    '#vhBan{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:61;text-align:center;font:700 30px Georgia,serif;color:#fff6d8;text-shadow:0 0 18px rgba(255,220,140,.8),0 2px 4px #000;opacity:0;transition:opacity 1.2s;pointer-events:none}' +
    '#vhBan small{display:block;font:500 16px system-ui,sans-serif;color:#e8f6d8;margin-top:6px}' +
    '#vhEnd{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:62;color:#cfcfcf;font:28px Georgia,serif;opacity:0;transition:opacity 1.5s;pointer-events:none;text-align:center}' +
    '#vhEnd small{font:16px system-ui,sans-serif;opacity:.75;margin-top:14px}' +
    '#vhWarn{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center}' +
    '#vhWarn .bx{max-width:520px;color:#d6d6cc;font:16px/1.5 system-ui,sans-serif;background:#0c0e0c;border:1px solid #3a4038;border-radius:12px;padding:22px 26px}' +
    '#vhWarn h2{font:700 26px Georgia,serif;color:#c8d0b0;margin:0 0 8px}#vhWarn button{margin:14px 10px 0 0;font:600 15px system-ui;padding:9px 16px;border-radius:8px;border:0;cursor:pointer}';
  document.head.appendChild(css);
  for (const id of ['vhSub', 'vhObj', 'vhVeil', 'vhVig', 'vhBan', 'vhEnd']) { const e = document.createElement('div'); e.id = id; document.body.appendChild(e); ui[id] = e }
  const b = document.createElement('button'); b.id = 'vhExit'; b.textContent = tr('✕ Leave the nightmare (Backspace)', '✕ Salir de la pesadilla (Retroceso)'); b.style.display = 'none'; b.onclick = () => VH.exit(); document.body.appendChild(b); ui.vhExit = b;
  return ui;
}
let subT = 0;
function sub(text, secs) { const u = mkUI(); u.vhSub.textContent = text; u.vhSub.style.opacity = 1; clearTimeout(subT); subT = setTimeout(() => u.vhSub.style.opacity = 0, (secs || 4) * 1000) }
const obj = t => { mkUI().vhObj.textContent = t ? '◆ ' + t : '' };
const veil = (v, ms) => { const e = mkUI().vhVeil; e.style.transition = 'opacity ' + (ms || 900) + 'ms'; e.style.opacity = v };

/* ---------------- state ---------------- */
let W0 = null, ctx = null, ROOT = null, F = null, V = null, PAR = null, light = null, lightT = null, stopWind = null, stopDrone = null, stopPad = null, ambT = 0, savedSky = null, savedFog = null, lockTime = null, fogNF = null;
const seen = (x, y, z, r, maxD) => { const dx = x - cam.position.x, dy = y - cam.position.y, dz = z - cam.position.z, d = Math.hypot(dx, dy, dz); if (d > (maxD || 40)) return false; const fx = -Math.sin(P.yaw) * Math.cos(P.pitch), fy = Math.sin(P.pitch), fz = -Math.cos(P.yaw) * Math.cos(P.pitch); return (dx * fx + dy * fy + dz * fz) / d > Math.cos(Math.min(1.1, .8 + (r || .5) / d)) };
const lookingAt = (x, y, z, ang) => { const dx = x - cam.position.x, dy = y - cam.position.y, dz = z - cam.position.z, d = Math.hypot(dx, dy, dz) || 1; const fx = -Math.sin(P.yaw) * Math.cos(P.pitch), fy = Math.sin(P.pitch), fz = -Math.cos(P.yaw) * Math.cos(P.pitch); return (dx * fx + dy * fy + dz * fz) / d > Math.cos(ang || .2) };
const tele = (x, z, yaw) => { P.x = x; P.z = z; P.y = (AV.W.surface(x, z) || 0); P.vx = P.vy = P.vz = 0; if (yaw != null) P.yaw = yaw; P.pitch = 0 };
function setSky(sky, near, far) { const W = AV.W; if (!W) return; if (!savedSky) savedSky = W.sky; W.sky = sky; fogNF = [near, far] }
const DARK = { fixed: { bg: 0x020403, fog: 0x060907, sun: .04, hs: .16, stars: .1, night: 1 } }, VAULTSKY = { fixed: { bg: 0x010101, fog: 0x030303, sun: 0, hs: .1, stars: 0, night: 1 } },
  DAY = { exp: 1, dome: { s1: 0x9affd0, s2: 0xffb8e8, swirl: .15, cloud: .5 } }, BLOOD = { fixed: { bg: 0x0a0102, fog: 0x160203, sun: .05, hs: .12, stars: 0, night: 1 } };

/* ---------------- build the pockets (once per Verdalux build, cheap: instanced trees, merged-ish walls) ---------------- */
function buildPockets(c) {
  ctx = c; ROOT = new THREE.Group(); ROOT.name = 'vh_root'; c.group.add(ROOT); ROOT.visible = false;
  const rnd = (() => { let s = 1337; return () => (s = (s * 16807) % 2147483647) / 2147483647 })();
  /* ---- dark jungle ---- */
  F = { g: new THREE.Group(), watchers: [], eyeOn: [] }; F.g.position.set(FX, 0, 0); ROOT.add(F.g);
  { const geo = new THREE.PlaneGeometry(130, 150, 40, 40); geo.rotateX(-Math.PI / 2); const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, fH(pa.getX(i), pa.getZ(i) - 55)); geo.translate(0, 0, -55); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, MS(0x14190f, 1)); m.receiveShadow = false; F.g.add(m); AV.lin(m) }
  const trunkM = MS(0x1a1512, .95), canM = MS(0x0c140c, .95), deadM = MS(0x2a2622, .9), vineM = MS(0x0f1a0c, .9);
  const trees = []; for (let i = 0; i < 420 && trees.length < 230; i++) { const x = (rnd() - .5) * 120, z = 10 - rnd() * 140; if (inForest(x, z) || Math.hypot(x, z - 3) < 6) continue; let near = 0; for (let k = 0; k < 5; k++) if (inForest(x + Math.cos(k) * 2.2, z + Math.sin(k) * 2.2)) near = 1; if (near) continue; trees.push([x, z, .7 + rnd() * .9, rnd()]) }
  const tI = new THREE.InstancedMesh(G.cyl, trunkM, trees.length), cI = new THREE.InstancedMesh(G.cone, canM, trees.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  trees.forEach(([x, z, s, r], i) => { const h = 9 * s; e3.set((r - .5) * .12, r * 6, (r - .5) * .1); q.setFromEuler(e3); m4.compose(v3.set(x, fH(x, z) + h / 2, z), q, s3.set(.28 * s, h, .28 * s)); tI.setMatrixAt(i, m4); m4.compose(v3.set(x, fH(x, z) + h * .85, z), q, s3.set(2.4 * s * (r > .7 ? .5 : 1), h * .55, 2.4 * s * (r > .7 ? .5 : 1))); cI.setMatrixAt(i, m4); if (s > .9) ctx.circles.push([FX + x, z, .32 * s]) });
  tI.frustumCulled = cI.frustumCulled = false; F.g.add(tI, cI);
  for (let i = 0; i < 70; i++) { const t = trees[(i * 7) % trees.length]; part(F.g, G.cyl, vineM, t[0] + .4, 3 + rnd() * 2, t[1], .02, 3 + rnd() * 3, .02) }
  /* dead fallen trunks across the edges, bones of the old trail */
  for (let i = 0; i < 18; i++) { const t = TRAIL[1 + (i % 4)], x = t[0] + (i % 2 ? 1 : -1) * (TRAIL_W + 4 + rnd() * 3), z = t[1] + (rnd() - .5) * 20; const o = part(F.g, G.cyl, deadM, x, .3, z, .25, 4 + rnd() * 2, .25); o.rotation.set(Math.PI / 2, 0, (rnd() - .5) * .5) }
  /* ruined research outpost + a hut in the side clearing */
  const wallM = MS(0x3a3630, .95), rustM = MS(0x4a2e1e, .8), darkM = MS(0x050505, 1);
  const hut = (x, z, w, d, yaw, broken) => { const h = new THREE.Group(); h.position.set(x, fH(x, z), z); h.rotation.y = yaw; F.g.add(h);
    part(h, G.box, wallM, 0, 1.4, -d / 2, w, 2.8, .2); part(h, G.box, wallM, -w / 2, 1.4, 0, .2, 2.8, d); if (!broken) part(h, G.box, wallM, w / 2, 1.4, 0, .2, 2.8, d); else part(h, G.box, wallM, w / 2, .6, -d / 4, .2, 1.2, d / 2);
    part(h, G.box, wallM, -w / 3, 1.4, d / 2, w / 3, 2.8, .2); part(h, G.box, wallM, w / 3, 1.4, d / 2, w / 3, 2.8, .2); part(h, G.box, darkM, 0, 1.2, d / 2 + .01, w / 3, 2.4, .05);
    const roof = part(h, G.box, rustM, 0, 2.95, 0, w + .6, .12, d + .6); roof.rotation.z = broken ? .35 : .08; part(h, G.box, darkM, -w / 4, 1.7, -d / 2 - .11, .7, .5, .03);
    ctx.circles.push([FX + x, z, Math.min(w, d) * .5]) };
  hut(-8, -116, 6, 5, .2, true); hut(9, -114, 5, 4, -.3, false); hut(-15, -52, 4, 4, .9, true);
  { const sg = AV.mkc(256, (g2) => { g2.fillStyle = '#2b2a22'; g2.fillRect(0, 0, 256, 256); g2.fillStyle = '#6a5a3a'; g2.font = 'bold 30px Georgia'; g2.textAlign = 'center'; g2.fillText('VERDALUX', 128, 80); g2.font = 'bold 22px Georgia'; g2.fillText('BOTANICAL OUTPOST', 128, 120); g2.font = '18px Georgia'; g2.fillStyle = '#5a1a14'; g2.fillText('DO NOT GO DOWN', 128, 180); g2.fillStyle = 'rgba(0,0,0,.4)'; for (let i = 0; i < 40; i++) g2.fillRect(Math.random() * 256, Math.random() * 256, 6, 3) });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshStandardMaterial({ map: sg, roughness: 1 })); s.position.set(3.5, 1.5, -103); s.rotation.set(0, -.3, .12); F.g.add(s); part(F.g, G.cyl, rustM, 3.5, .7, -103.05, .05, 1.4, .05) }
  /* the hatch to the grow-vaults */
  F.hatchLid = piv(F.g, HATCH[0] - .9, .12, HATCH[1]); part(F.hatchLid, G.box, rustM, .9, 0, 0, 1.8, .1, 1.6); part(F.g, G.box, darkM, HATCH[0], .03, HATCH[1], 1.6, .05, 1.4);
  /* watchers: pairs of pale eyes between the trees that go out when you look straight at them */
  const eyeM = MS(0x000000, 1, 0xd8e0c0, .9);
  for (let i = 0; i < 10; i++) { const t = trees[(i * 13 + 5) % trees.length]; const w = piv(F.g, t[0] + .5, 1.5 + rnd() * 1.2, t[1] + .5); for (const s of [-1, 1]) part(w, G.sph, eyeM, s * .07, 0, 0, .025, .018, .01); w.visible = false; F.watchers.push({ g: w, t, on: 0, cool: rnd() * 8 }) }
  /* the long-legged thing that crosses the trail ahead, once */
  { const L = F.long = { g: piv(F.g, -24, 0, -66), legs: [], t: -1 }, m = MS(0x0e0d0b, .9); part(L.g, G.sph, m, 0, 3.4, 0, .5, .35, 1.1); const nk = piv(L.g, 0, 3.5, 1); part(nk, G.cyl, m, 0, .5, .2, .06, 1.2, .06).rotation.x = .5; part(nk, G.sph, m, 0, 1.1, .6, .12, .12, .3);
    for (const [x, z] of [[-.3, .8], [.3, .8], [-.3, -.8], [.3, -.8]]) { const hp = piv(L.g, x, 3.3, z); part(hp, G.cyl, m, 0, -1.65, 0, .035, 3.3, .035); L.legs.push(hp) } L.g.visible = false; L.g.rotation.y = Math.PI / 2 }
  /* the Gardener */
  F.gd = makeGardener(); F.g.add(F.gd.root); F.gd.root.visible = false;
  F.spots = [[7, -16, 0], [-10, -33, 0], [9, -45, 0], [-8, -60, 0], [0, -38, 1], [-4, -80, 0], [8, -88, 0], [-7, -98, 0]];   /* [x, z, behindYou] */
  /* ---- the grow-vaults ---- */
  V = { g: new THREE.Group(), pale: [] }; V.g.position.set(CX, 0, 0); ROOT.add(V.g);
  const wallI = [], flI = [], ceil = 2.9, cs = 1, minX = -14, maxX = 30, minZ = -122, maxZ = 4;
  for (let x = minX; x <= maxX; x += cs) for (let z = minZ; z <= maxZ; z += cs) { if (!inVaults(x + .5, z + .5)) continue; flI.push([x + .5, z + .5]);
    for (const [dx, dz, ry] of [[1, 0, Math.PI / 2], [-1, 0, Math.PI / 2], [0, 1, 0], [0, -1, 0]]) if (!inVaults(x + .5 + dx, z + .5 + dz)) wallI.push([x + .5 + dx * .5, z + .5 + dz * .5, ry]) }
  const wM = MS(0x2a2b26, .9), fM = MS(0x1a1a17, .95), cM = MS(0x151512, .95);
  const wI = new THREE.InstancedMesh(G.box, wM, wallI.length), fI = new THREE.InstancedMesh(G.box, fM, flI.length), ceI = new THREE.InstancedMesh(G.box, cM, flI.length);
  wallI.forEach(([x, z, ry], i) => { q.setFromEuler(e3.set(0, ry, 0)); m4.compose(v3.set(x, ceil / 2, z), q, s3.set(cs, ceil, .12)); wI.setMatrixAt(i, m4) });
  flI.forEach(([x, z], i) => { m4.compose(v3.set(x, -.05, z), q.identity(), s3.set(cs, .1, cs)); fI.setMatrixAt(i, m4); m4.compose(v3.set(x, ceil + .05, z), q, s3.set(cs, .1, cs)); ceI.setMatrixAt(i, m4) });
  wI.frustumCulled = fI.frustumCulled = ceI.frustumCulled = false; V.g.add(wI, fI, ceI);
  for (let s = 6; s < CLEN[CLEN.length - 1]; s += 9) { const [x, z, a] = corrAt(s); const pipe = part(V.g, G.cyl, MS(0x3a2a22, .6, 0, 0), x + Math.cos(a) * 1.3, 2.5, z - Math.sin(a) * 1.3, .07, 9, .07); pipe.rotation.set(Math.PI / 2, a, 0) }
  for (let i = 0; i < 6; i++) { const [x, z] = corrAt(10 + i * 26); part(V.g, G.box, MS(0x1a2a14, .9), x + (i % 2 ? .9 : -.9), .5, z, .5, 1, .9) }   /* rotten grow tables */
  /* the vault: the Mother Plant on a stone plinth, a dim violet grow-light */
  { const vx = VAULT[0], vz = VAULT[1]; part(V.g, G.cyl, MS(0x3a3a34, .9), vx, .5, vz, .7, 1, .7); V.plant = piv(V.g, vx, 1, vz);
    const stem = MS(0x2a6a2a, .7, 0x1a6a2a, .5), leaf = MS(0x3aa04a, .55, 0x2aff6a, .45); part(V.plant, G.cyl, stem, 0, .55, 0, .03, 1.1, .03);
    for (let k = 0; k < 9; k++) { const lv = piv(V.plant, 0, .2 + k * .1, 0); lv.rotation.y = k * 2.4; lv.rotation.x = .9 - k * .05; const sc = .9 - k * .06;
      for (let f = -3; f <= 3; f++) { const fi = piv(lv, 0, 0, 0); fi.rotation.z = f * .32; part(fi, G.sph, leaf, 0, .16 * sc * (1 - Math.abs(f) * .12), 0, .022 * sc, .17 * sc * (1 - Math.abs(f) * .12), .006) } }
    part(V.plant, G.sph, MS(0x8ad06a, .5, 0x8aff8a, .7), 0, 1.15, 0, .06, .12, .06);
    V.plantLight = new THREE.PointLight(0x8a5cff, 1.4, 9); V.plantLight.position.set(vx, 2.4, vz); V.g.add(V.plantLight) }
  /* Pale Ones: starting spots along the corridor (s), two on the ceiling */
  for (const [s, ceilg] of [[22, 0], [44, 0], [60, 1], [78, 0], [96, 0], [112, 1], [128, 0]]) { const R = makePale(); if (ceilg) R.root.scale.setScalar(.62); V.g.add(R.root); V.pale.push({ R, s0: s, s, off: 0, ceil: ceilg, t: 0, pose: 0, seen: 0 }) }
  V.ring = []; for (let i = 0; i < 6; i++) { const R = makePale(); const a = i / 6 * TAU; R.root.position.set(VAULT[0] + Math.cos(a) * 6.2, 0, VAULT[1] + Math.sin(a) * 6.2); R.root.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)) + Math.PI; posePale(R, POSES[0]); V.g.add(R.root); V.ring.push(R) }
  AV.lin(ROOT);
  /* ---- the paradise: flowers + butterflies around the clearing (hidden until the false ending) ---- */
  PAR = { g: new THREE.Group(), bf: [] }; ctx.group.add(PAR.g); PAR.g.visible = false;
  const fcols = [0xff7ab8, 0xffd84a, 0x8ad8ff, 0xffffff, 0xff9a4a, 0xc88aff];
  const H0 = (x, z) => { const y = AV.W ? AV.W.surface(x, z) : 0; return y == null ? 0 : y };
  PAR.H = H0; PAR.fl = []; for (let i = 0; i < 260; i++) { const a = rnd() * TAU, r = 6 + rnd() * 44; PAR.fl.push([Math.cos(a) * r, Math.sin(a) * r, fcols[i % fcols.length], .7 + rnd() * .6]) }
  for (let i = 0; i < 14; i++) { const b = piv(PAR.g, 0, 0, 0), wm = MS(fcols[(i + 2) % fcols.length], .6, fcols[(i + 2) % fcols.length], .25); const w1 = piv(b, 0, 0, 0), w2 = piv(b, 0, 0, 0); part(w1, G.sph, wm, .06, 0, 0, .06, .005, .045); part(w2, G.sph, wm, -.06, 0, 0, .06, .005, .045); PAR.bf.push({ b, w1, w2, a: rnd() * TAU, r: 3 + rnd() * 10, cx: (rnd() - .5) * 30, cz: -20 + rnd() * 30, y: 1 + rnd() * 1.5, sp: .4 + rnd() * .5 }) }
  AV.lin(PAR.g);
}
function plantFlowers() { if (PAR.planted) return; PAR.planted = 1; const stemM = MS(0x2a8a3a, .8); AV.lin({ traverse: f => f({ material: stemM }) });
  const I = new THREE.InstancedMesh(G.sph, MS(0xffffff, .6), PAR.fl.length), S2 = new THREE.InstancedMesh(G.cyl, stemM, PAR.fl.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  PAR.fl.forEach(([x, z, col, k], i) => { const y = PAR.H(x, z); m4.compose(v.set(x, y + .32 * k, z), q, s.set(.09 * k, .06 * k, .09 * k)); I.setMatrixAt(i, m4); I.setColorAt(i, c.setHex(col).convertSRGBToLinear()); m4.compose(v.set(x, y + .15 * k, z), q, s.set(.012, .3 * k, .012)); S2.setMatrixAt(i, m4) });
  I.frustumCulled = S2.frustumCulled = false; PAR.g.add(I, S2); for (const b of PAR.bf) { const x = b.cx, z = b.cz; b.b.position.set(x, PAR.H(x, z) + b.y, z) } }

/* ---------------- the script ---------------- */
let T = 0, ph = 'off', sub0 = 0, gd = { i: -1, look: 0, cool: 0, shown: 0, talked: 0 }, catchN = 0, chk = 0, twistT = 0, fl = null, chase = null, epi = null, flicker = 0;
function setPhase(p) { ph = VH.phase = p; T = 0 }
function lilaOff() { const s = AV.S; if (!s) return; s.lila = s.lila || {}; if (!s.vhLila) s.vhLila = { off: !!s.lila.off }; s.lila.off = true; if (AV.lila && AV.lila.hide) AV.lila.hide() }
function lilaOn() { const s = AV.S; if (!s) return; if (s.vhLila) { s.lila = s.lila || {}; s.lila.off = s.vhLila.off; delete s.vhLila } if (AV.lila && AV.lila.show && !(s.lila && s.lila.off)) try { AV.lila.show() } catch (e) { } }
function flashlight(on) { if (on && !light) { light = new THREE.SpotLight(0xfff0d0, 2.4, 30, .48, .55, 1.6); lightT = new THREE.Object3D(); lightT.position.set(0, -.25, -5); cam.add(light, lightT); light.position.set(.25, -.25, 0); light.target = lightT; light.castShadow = false }
  else if (!on && light) { cam.remove(light, lightT); light.dispose && light.dispose(); light = null } }
function audioOff() { const A = AV.audio; if (!A) return; if (VH.wasMuted == null) VH.wasMuted = !!A.mute; try { A.setDuck(1) } catch (e) { } }
function audioOn() { const A = AV.audio; if (!A) return; try { A.setDuck(0) } catch (e) { } VH.wasMuted = null }

VH.start = function () {
  if (!AV.W || AV.W.id !== 'verdalux' || !ROOT) return false; mkUI(); VH.stats.starts++; VH.active = true; ui.vhExit.style.display = 'block'; ui.vhVig.style.opacity = 1;
  lilaOff(); audioOff(); snd(); veil(1, 1200); stopWind = wind(); gd = { i: -1, look: 0, cool: 2, shown: 0, talked: 0 }; catchN = 0;
  setTimeout(() => { if (!VH.active) return; ROOT.visible = true; F.g.visible = true; V.g.visible = false; tele(FX + 0, 2, 0); setSky(DARK, 2, 34); lockTime = 1380; flashlight(true); setPhase('forest');
    obj(tr('Follow the old trail', 'Sigue el viejo sendero')); veil(0, 2500); setTimeout(() => sub(tr('...it is so quiet here.', '...qué silencio hay aquí.'), 3), 2600); stopDrone = drone([220, 223.1, 330.6], 'sawtooth', .025, 700) }, 1300);
  return true;
};
function cleanupVisuals() {
  flashlight(false); if (stopWind) stopWind(1.5); if (stopDrone) stopDrone(1.5); if (stopPad) stopPad(1.5); stopWind = stopDrone = stopPad = null;
  try { speechSynthesis.cancel() } catch (e) { }
  if (ui) { ui.vhExit.style.display = 'none'; ui.vhVig.style.opacity = 0; obj(''); ui.vhBan.style.opacity = 0; ui.vhSub.style.opacity = 0 }
  if (AV.W && savedSky) AV.W.sky = savedSky; savedSky = null; fogNF = null; lockTime = null;
  if (AV.W && AV.W.fog && AV.scene.fog) { AV.scene.fog.near = AV.W.fog[0]; AV.scene.fog.far = AV.W.fog[1] }
}
VH.exit = function (silent) {
  if (!VH.active) return; VH.active = false; VH.stats.exits++; const inV = AV.W && AV.W.id === 'verdalux'; setPhase('off'); cleanupVisuals(); audioOn(); lilaOn(); veil(0, 400);
  if (epi && epi.fake) { epi.fake.root.parent && epi.fake.root.parent.remove(epi.fake.root) } epi = null; if (ui) ui.vhEnd.style.opacity = 0;
  if (inV) AV.enterWorld('verdalux', 'default', {}); if (!silent) AV.toast(tr('You left the nightmare. Verdalux is as it was.', 'Saliste de la pesadilla. Verdalux está como siempre.'));
};
addEventListener('keydown', e => { if (VH.active && e.code === 'Backspace' && e.target.tagName !== 'INPUT') { e.preventDefault(); VH.exit() } }, true);

/* per-frame (runs after the NPC update, so it can override NPC heads) */
function tick(dt, t) {
  if (!VH.active) return; T += dt; VH.t = T; const S = AV.S, W = AV.W;
  if (lockTime != null) S.time = lockTime;
  if (fogNF && AV.scene.fog) { AV.scene.fog.near = fogNF[0]; AV.scene.fog.far = fogNF[1] }
  if ((ph === "twist" || ph === "reveal" || ph === "chase") && (VH.spT = (VH.spT || 0) - dt) <= 0) { VH.spT = .4; W.ctx.group.traverse(o => { if (o.isSprite && o.visible) o.visible = false }) }   /* no cheerful name tags or speech bubbles once it turns */
  try { PH[ph] && PH[ph](dt, t) } catch (e) { VH.stats.err = String(e && e.stack || e).slice(0, 300); console.warn('vh', e) }
}
const lx = () => P.x - FX, cx = () => P.x - CX;
const PH = {
  forest(dt, t) {
    const x = lx(), z = P.z; ambT -= dt;
    if (ambT <= 0) { ambT = 4 + Math.random() * 6; const r = Math.random(), pan = Math.random() * 2 - 1; if (r < .3) SFX.whisper(pan); else if (r < .55) SFX.crack(pan); else if (r < .75) SFX.cry(pan); else SFX.clicks(pan) }
    /* the watchers */
    for (const w of F.watchers) { const wx = FX + w.g.position.x, wz = w.g.position.z, d = Math.hypot(wx - P.x, wz - P.z); w.cool -= dt;
      if (!w.g.visible && w.cool <= 0 && d > 9 && d < 30 && !seen(wx, 2, wz, .3, 40)) { w.g.visible = true; w.on = 0 }
      if (w.g.visible) { w.g.lookAt(P.x, 2, P.z); if (lookingAt(wx, w.g.position.y, wz, .12)) w.on += dt; if (w.on > .35 || d < 7) { w.g.visible = false; w.cool = 6 + Math.random() * 8; if (Math.random() < .5) SFX.breath(Math.sign(wx - P.x) * .6) } } }
    /* the long-legged thing crosses once when you are about to see it */
    const L = F.long; if (L.t < 0 && z < -38) { L.t = 0; L.g.visible = true; SFX.clicks(-.8) }
    if (L.t >= 0 && L.g.visible) { L.t += dt; L.g.position.x = -24 + L.t * 4.2; L.legs.forEach((l, i) => l.rotation.x = Math.sin(L.t * 3.2 + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.4 : 0)) * .45); if (L.g.position.x > 26) L.g.visible = false }
    /* the Gardener: appears ahead, gone when you get close or stare */
    const G2 = F.gd, gr = G2.root; gd.cool -= dt;
    if (!gd.shown && gd.cool <= 0) { const k = F.spots.findIndex((s, i) => i > gd.i && (s[2] ? z < s[1] - 14 : s[1] < z - 10) && !seen(FX + s[0], 1, s[1], .6, 22)); if (k >= 0) { const s = F.spots[k]; const sx = FX + s[0], sz = s[1]; { gd.i = k; gd.shown = 1; gd.look = 0; gr.visible = true; gr.position.set(s[0], fH(s[0], s[1]), s[1]); VH.stats.gardener++; if (s[2]) SFX.crack(0) } } }
    if (gd.shown) { const gx = FX + gr.position.x, gz = gr.position.z, d = Math.hypot(gx - P.x, gz - P.z); gr.rotation.y = Math.atan2(P.x - gx, P.z - gz);
      F.gd.head.rotation.z = Math.sin(t * .7) * .3 + (Math.random() < .02 ? (Math.random() - .5) * 1.2 : 0); F.gd.head.rotation.x = .45; F.gd.neck.rotation.x = .35;
      if (lookingAt(gx, 1.5, gz, .14)) gd.look += dt; const vis = seen(gx, 1, gz, .6, 34); gd.unseen = vis ? 0 : (gd.unseen || 0) + dt; const passed = !F.spots[gd.i][2] && P.z < gz - 3; if (d < 9 || gd.look > 1.3 || (passed && !vis) || gd.unseen > 15) { gr.visible = false; gd.shown = 0; gd.cool = 1 + Math.random(); SFX.breath(clamp((gx - P.x) / 10, -1, 1)) } }
    if (Math.hypot(x - RUINS[0], z - RUINS[1]) < RUINS[2] - 2) { setPhase('meet'); gr.visible = true; gr.position.set(HATCH[0] + .6, 0, HATCH[1] + 1.2); gr.rotation.y = Math.PI; obj(tr('Who is that?', '¿Quién es ese?')) }
  },
  meet(dt, t) {
    const gr = F.gd.root, gx = FX + gr.position.x, gz = gr.position.z, d = Math.hypot(gx - P.x, gz - P.z);
    F.gd.head.rotation.x = .5;
    if (!gd.talked && d < 5.5) { gd.talked = 1; gd.tt = 0; SFX.door() }
    if (gd.talked) { gd.tt += dt; const want = Math.atan2(P.x - gx, P.z - gz); gr.rotation.y += wrapA(want - gr.rotation.y) * Math.min(1, dt * .9); F.gd.head.rotation.z = lerp(F.gd.head.rotation.z, .9, dt * .3) + (Math.random() < .03 ? (Math.random() - .5) * .6 : 0); F.gd.jaw.rotation.x = .15 + Math.abs(Math.sin(t * 7)) * .18 * (gd.tt < 26 ? 1 : 0);
      const LINES = [[2, ['...you can see me. Good. Most of them stopped seeing me.', '...puedes verme. Bien. Casi todos dejaron de verme.']], [7.5, ['Verdalux was a paradise once. The glow-trees sang. Then the light went... underground.', 'Verdalux fue un paraíso. Los árboles cantaban. Luego la luz se fue... bajo tierra.']],
        [14, ['Beneath us are the old grow-vaults. The Mother Plant still breathes down there.', 'Debajo están las viejas bóvedas de cultivo. La Planta Madre aún respira allí abajo.']], [20, ['Bring her up into the light, and the moon will heal. Everything will be beautiful again.', 'Súbela a la luz y la luna sanará. Todo volverá a ser hermoso.']],
        [26, ['And... don’t look away from them for too long. They only move when you aren’t looking.', 'Y... no dejes de mirarlos mucho rato. Solo se mueven cuando no miras.']]];
      for (const [at, L] of LINES) if (gd.tt - dt < at && gd.tt >= at) { sub(tr(L[0], L[1]), 5.2); voice(L[0]) }
      if (gd.tt > 31 && !gd.open) { gd.open = 1; obj(tr('Climb down into the grow-vaults', 'Baja a las bóvedas de cultivo')); SFX.door(); ctx.T.push(VH.hatchT) }
      if (gd.open) F.hatchLid.rotation.z = Math.min(2.2, F.hatchLid.rotation.z + dt * .8) }
  },
  vaults(dt, t) {
    const x = cx(), z = P.z, ps = corrS(x, z); ambT -= dt; flicker += dt;
    if (ambT <= 0) { ambT = 3 + Math.random() * 5; const r = Math.random(); if (r < .4) SFX.clicks(Math.random() * 2 - 1); else if (r < .7) SFX.whisper(Math.random() * 2 - 1); else SFX.breath(0) }
    if (light) light.intensity = 2.4 * (1 - .25 * Math.max(0, Math.sin(flicker * .9) * Math.sin(flicker * 2.3)));   /* a slow, uneasy dimming, never a flash */
    for (let i = 1; i < CORR.length - 1; i++) if (ps > CLEN[i] + 2 && chk < i) chk = i;
    for (const p of V.pale) { const R = p.R, [px, pz, a] = corrAt(p.s), wx = CX + px + Math.cos(a) * p.off, wy = p.ceil ? 2.85 : 0, d = Math.hypot(wx - P.x, pz - P.z);
      const vis = seen(wx, p.ceil ? 2.2 : 1.6, pz, .5, 26) && losV(P.x, P.z, wx, pz);
      p.t -= dt; if (!vis && p.t <= 0 && Math.abs(p.s - ps) < 40) { p.t = .55 + Math.random() * .5; const dir = Math.sign(ps - p.s), step = Math.min(Math.abs(ps - p.s), 1.3 + Math.random() * 1.4); p.s += dir * step; p.off = (Math.random() - .5) * 1.4; p.pose = (Math.random() * POSES.length) | 0; posePale(R, POSES[p.pose]); if (Math.random() < .25) SFX.clicks(clamp((wx - P.x) / 6, -1, 1)) }
      R.root.position.set(px + Math.cos(a) * p.off, wy, pz); R.root.rotation.set(p.ceil ? Math.PI : 0, Math.atan2(P.x - wx, P.z - pz) + (p.ceil ? Math.PI : 0), 0);
      if (d < 1.05 && !vis) { caught(p); break } }
    if (Math.hypot(x - VAULT[0], z - VAULT[1]) < 6 && !VH.inVault) { VH.inVault = 1; obj(tr('Take the Mother Plant', 'Coge la Planta Madre')); ctx.T.push(VH.plantT) }
    if (V.plant) V.plant.rotation.y += dt * .2;
  },
  paradise(dt, t) {
    ambT -= dt; if (ambT <= 0) { ambT = .6 + Math.random() * 1.4; SFX.chirp(Math.random() * 2 - 1) }
    for (const b of PAR.bf) { b.a += dt * b.sp; const x = b.cx + Math.cos(b.a) * b.r, z = b.cz + Math.sin(b.a * 1.3) * b.r * .6; b.b.position.set(x, PAR.H(x, z) + b.y + Math.sin(b.a * 3) * .3, z); b.b.rotation.y = -b.a; const f = Math.sin(t * 22 + b.a * 9) * .9; b.w1.rotation.z = f; b.w2.rotation.z = -f }
    const gr = F.gd.root; gr.rotation.y = Math.atan2(P.x - gr.position.x, P.z - gr.position.z); F.gd.head.rotation.z = 0; F.gd.jaw.rotation.x = .1;
    if (T > 34 || (T > 14 && P.z > 6)) twist();
  },
  twist(dt, t) {   /* everyone turns to look at you */
    const W = AV.W; for (const n of (W.ctx.npcList || [])) { if (n.vhFrozen == null) { n.vhFrozen = 1; n.path = null; n.speed = 0 } n.g.rotation.y = Math.atan2(P.x - n.g.position.x, P.z - n.g.position.z); if (n.bub) n.bub.visible = false }
    const gr = F.gd.root; gr.rotation.y = Math.atan2(P.x - gr.position.x, P.z - gr.position.z);
    const fk = fl; fk.root.rotation.y = Math.atan2(fk.root.position.x - P.x, fk.root.position.z - P.z) + 0; /* her back to you */
    fk.tail.rotation.x = Math.sin(t * 14) * .5; const d = Math.hypot(fk.root.position.x - P.x, fk.root.position.z - P.z);
    if (T > 3.5 && !fk.barked) { fk.barked = 1; SFX.bark(clamp((fk.root.position.x - P.x) / 8, -1, 1)); setTimeout(() => SFX.bark(-.3), 380); sub(tr('Lila?', '¿Lila?'), 2.5); obj(tr('Lila is barking. Go to her.', 'Lila está ladrando. Ve con ella.')) }
    if (T > 9 && !fk.barked2) { fk.barked2 = 1; SFX.bark(clamp((fk.root.position.x - P.x) / 8, -1, 1)) }
    if (fk.barked && (d < 5 || T > 22)) { if (d >= 5) { const a = P.yaw; fk.root.position.set(P.x - Math.sin(a) * 4.5, 0, P.z - Math.cos(a) * 4.5) } setPhase('reveal'); fk.t = 0 }
  },
  reveal(dt, t) {   /* the thing that wears Lila; then the Gardener */
    const fk = fl; fk.t += dt; const k = clamp(fk.t / 1.6, 0, 1), yG = PAR.H(fk.root.position.x, fk.root.position.z);
    fk.head.rotation.y = lerp(0, Math.PI, clamp(fk.t / .9, 0, 1)); fk.mats.eye.emissiveIntensity = clamp(fk.t, 0, 1) * 1.2;
    if (fk.t > 1.1) stretchLila(fk, .12 + clamp((fk.t - 1.1) / 1.4, 0, 1) * 1.45, clamp((fk.t - 1.3) / 1.5, 0, 1), clamp((fk.t - 1.6) / .8, 0, 1)); fk.root.position.y = yG;
    if (fk.t > 1.1 && !fk.howl) { fk.howl = 1; SFX.howl(); SFX.sting() }
    const gk = clamp((T - 3.4) / 2.2, 0, 1); if (gk > 0) { morphGardener(F.gd, gk); if (!fk.gs) { fk.gs = 1; SFX.sting(); setSky(BLOOD, 2, 26); nightmareWorld(); flashlight(true) } F.gd.jaw.rotation.x = gk * 1.15; F.gd.head.rotation.z = Math.sin(t * 13) * .25 * gk }
    if (T > 6.4) { setPhase('chase'); chase = { caught: 0, slow: 1 }; sub(tr('RUN. To the portal gate.', 'CORRE. Al portal.'), 3); obj(tr('Reach the portal gate!', '¡Llega al portal!')); stopDrone = drone([233, 247, 349], 'sawtooth', .03, 900) }
  },
  chase(dt, t) {
    const gate = [0, 28], dG = Math.hypot(P.x - gate[0], P.z - gate[1]);
    const mv = (o, sp, wob) => { const p = o.position, dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz) || 1, s = sp * chase.slow * (1 + Math.sin(t * wob) * .45) * dt; p.x += dx / d * Math.min(s, d); p.z += dz / d * Math.min(s, d); const y = PAR.H(p.x, p.z); p.y = y; o.rotation.y = Math.atan2(dx, dz); return d };
    const g = F.gd.root, dg = mv(g, 5.6, 5.3); F.gd.legs.forEach((l, i) => l.hp.rotation.x = Math.sin(t * 9 + i * Math.PI) * .7); F.gd.arms.forEach((a, i) => a.sh.rotation.x = -.6 + Math.sin(t * 7 + i * 2) * .5);
    const f = fl.root, df = mv(f, 6.1, 9.1); fl.legs.forEach((l, i) => l.hp.rotation.x = Math.sin(t * 14 + i * 1.7) * .6); fl.root.position.y += fl.legLen * 0;
    ambT -= dt; if (ambT <= 0) { ambT = 1.2 + Math.random(); SFX.clicks(clamp((f.position.x - P.x) / 6, -1, 1)) }
    if ((dg < 1.3 || df < 1.2) && T > 1) { VH.stats.caught++; chase.caught++; SFX.sting(); SFX.thud(); veil(.85, 150); setTimeout(() => veil(0, 700), 500); sub(tr('You tear yourself free!', '¡Te liberas!'), 2);
      for (const o of [g, f]) { const a = Math.atan2(o.position.x - P.x, o.position.z - P.z); o.position.x = P.x + Math.sin(a) * 14; o.position.z = P.z + Math.cos(a) * 14 } chase.slow = Math.max(.6, chase.slow - .15); T = 0 }
    if (dG < 3.2) { setPhase('escaped'); escaped() }
  },
  escaped() { }, epilogue(dt, t) { if (epi) epi.tick(dt, t) }
};
/* line of sight inside the vaults (the walls block your view) */
function losV(ax, az, bx, bz) { for (let i = 1; i < 10; i++) { const k = i / 10; if (!inVaults(ax + (bx - ax) * k - CX, az + (bz - az) * k)) return false } return true }
function caught(p) {
  VH.stats.caught++; setPhase('caughtV'); const R = p.R; posePale(R, POSES[1]); const a = P.yaw; R.root.rotation.set(0, a, 0); R.root.position.set(P.x - CX - Math.sin(a) * .75, -.5, P.z - Math.cos(a) * .75); SFX.sting(); SFX.thud();
  setTimeout(() => veil(1, 150), 650);
  setTimeout(() => { if (!VH.active) return; const [x0, z0, a0] = corrAt(CLEN[chk] + 1); tele(CX + x0, z0, Math.PI + a0 + Math.PI); P.yaw = Math.atan2(-(corrAt(CLEN[chk] + 3)[0] - x0), -(corrAt(CLEN[chk] + 3)[1] - z0));
    for (const q of V.pale) { if (Math.abs(q.s - (CLEN[chk] + 1)) < 14) q.s = q.s < CLEN[chk] + 1 ? Math.max(0, CLEN[chk] - 13) : CLEN[chk] + 15 } setPhase('vaults'); veil(0, 1200); sub(tr('...you wake on the cold floor.', '...despiertas en el suelo frío.'), 3) }, 2000);
}
PH.caughtV = () => { };
function nightmareWorld() {   /* the beautiful clearing rots: lights to red, flowers gone, every glow dims */
  const W = AV.W; PAR.g.visible = true; for (const c of PAR.g.children) if (c.isInstancedMesh) c.visible = false; for (const b of PAR.bf) b.b.visible = false;
  W.group.traverse(o => { if (o.isPointLight && o !== V.plantLight) { o.color.setHex(0x8a0a0a); o.intensity *= .6 } if (o.isMesh && o.material && o.material.emissive && !o.material.userData.vhSeen && o.material.emissiveIntensity > .3 && !(o.parent && o.parent.userData.vh)) { o.material = o.material.clone(); o.material.userData.vhSeen = 1; o.material.emissive.setHex(0x3a0404); o.material.emissiveIntensity = .5 } });
}
VH.hatchT = { x: FX + HATCH[0], z: HATCH[1], r: 2.6, show: () => VH.active && ph === 'meet' && gd.open, label: () => tr('Climb down into the grow-vaults', 'Bajar a las bóvedas de cultivo'), fn: () => {
  veil(1, 900); SFX.door(); setTimeout(() => { if (!VH.active) return; F.g.visible = false; V.g.visible = true; tele(CX + 0, 0, 0); setSky(VAULTSKY, 1, 20); chk = 0; VH.inVault = 0; setPhase('vaults'); obj(tr('Find the Mother Plant. Keep looking at them.', 'Encuentra la Planta Madre. No dejes de mirarlos.')); veil(0, 1500); ambT = 2 }, 1000) } };
VH.plantT = { x: CX + VAULT[0], z: VAULT[1] + 1.2, r: 2.4, show: () => VH.active && ph === 'vaults', label: () => tr('Take the Mother Plant', 'Coger la Planta Madre'), fn: takePlant };
function takePlant() {
  setPhase('took'); SFX.door(); for (const R of V.ring) { posePale(R, POSES[(Math.random() * 4 | 0) + 1]); const p = R.root.position; R.root.rotation.y = Math.atan2(P.x - CX - p.x, P.z - p.z) } V.plant.visible = false; V.plantLight.intensity = .2;
  sub(tr('...', '...'), 1); setTimeout(() => { if (!VH.active) return; SFX.sting(); veil(1, 400) }, 1400);
  setTimeout(() => { if (!VH.active) return; paradise() }, 3200);
}
function paradise() {
  /* everything heals */
  ROOT.visible = false; flashlight(false); if (stopWind) stopWind(1); if (stopDrone) stopDrone(1); stopWind = stopDrone = null; ui.vhVig.style.opacity = 0;
  plantFlowers(); PAR.g.visible = true; setSky(DAY, 25, 200); lockTime = 600; tele(0, -30, Math.PI);
  /* the Gardener, healed, by the drum log */
  const gr = F.gd.root; ctx.group.add(gr); gr.visible = true; gr.position.set(4, PAR.H(4, -24), -24); morphGardener(F.gd, 0); F.gd.mats.skin.color.setHex(0x9a8a6a).convertSRGBToLinear(); F.gd.mats.fur.color.setHex(0x5a4030).convertSRGBToLinear(); F.gd.torso.rotation.x = .1; F.gd.mats.eye.emissiveIntensity = 0;
  /* Lila's double, sitting under a glow-tree with her back to you */
  fl = makeFakeLila(); ctx.group.add(fl.root); fl.root.position.set(-13, 0, -2); fl.root.position.y = PAR.H(-13, -2); fl.barked = 0;
  stopPad = drone([261.6, 329.6, 392, 493.9], 'triangle', .045, 1800);
  setPhase('paradise'); veil(0, 2500); obj('');
  setTimeout(() => { if (!VH.active || ph !== 'paradise') return; const b = ui.vhBan; b.innerHTML = '✔ ' + tr('MISSION COMPLETE', 'MISIÓN COMPLETADA') + '<small>' + tr('The False Paradise · Verdalux is healed · +50 credits', 'El Falso Paraíso · Verdalux ha sanado · +50 créditos') + '</small>'; b.style.opacity = 1; AV.txn(50, tr('Healed Verdalux', 'Sanaste Verdalux')); [523, 659, 784, 1046].forEach((f, i) => tone(f, .9, 'sine', .07, { at: i * .14, att: .02, rel: .6 })); setTimeout(() => b.style.opacity = 0, 6500) }, 2600);
  setTimeout(() => { if (VH.active && ph === 'paradise') { sub(tr('“You did it. Listen... she’s singing again.”', '“Lo lograste. Escucha... vuelve a cantar.”'), 5); voice('You did it. Listen. She is singing again.', { pitch: .9, rate: .9 }) } }, 9000);
}
function twist() {
  setPhase('twist'); if (stopPad) { stopPad(1.6, true); stopPad = null } ambT = 1e9; for (const b of PAR.bf) { b.sp = 0 } PH.paradise = PH.paradise;   /* butterflies hang in the air, wings still */
  for (const b of PAR.bf) { b.w1.rotation.z = .9; b.w2.rotation.z = -.9 } ui.vhVig.style.opacity = .6; obj('');
}
function escaped() {
  veil(1, 600); flashlight(false); if (stopDrone) stopDrone(.5); stopDrone = null; try { speechSynthesis.cancel() } catch (e) { }
  setTimeout(() => { const u = mkUI(); u.vhEnd.innerHTML = tr('You escaped.', 'Escapaste.'); u.vhEnd.style.opacity = 1 }, 900);
  setTimeout(() => { if (!VH.active) return; mkUI().vhEnd.style.opacity = 0; cleanupVisuals(); VH.active = true; ui.vhExit.style.display = 'block'; setPhase('epilogue'); epi = epilogue(); AV.travel('ape_town', 'verdalux') }, 4200);
}
/* ---------------- the last scare, back home ---------------- */
function epilogue() {
  const E = { t: 0, st: 0 }; let fake = null;
  E.tick = function (dt, t) { const W = AV.W; if (!W || W.id !== "ape_town") return; E.t += dt; VH.epiMax = Math.max(VH.epiMax || 0, E.st);
    if (E.st === 0) { E.st = 1; audioOn(); lilaOn(); veil(0, 900); AV.toast(tr('Home. Lila is right beside you.', 'En casa. Lila está a tu lado.')) }
    if (E.st === 1 && E.t > 9) { const R = AV.lila && AV.lila.rig; const p = R && R.root.parent ? R.root.position.clone() : new THREE.Vector3(P.x - Math.sin(P.yaw) * 2.5, P.y, P.z - Math.cos(P.yaw) * 2.5);
      lilaOff(); audioOff(); fake = E.fake = makeFakeLila(); W.ctx.group.add(fake.root); fake.root.position.copy(p); fake.root.position.y = W.surface(p.x, p.z) || P.y; E.st = 2; E.t2 = 0 }
    if (E.st === 2) { E.t2 += dt; const f = fake.root; f.rotation.y = Math.atan2(P.x - f.position.x, P.z - f.position.z); fake.tail.rotation.x = Math.sin(t * 12) * .5;
      const looked = lookingAt(f.position.x, f.position.y + .2, f.position.z, .35); if (looked || E.t2 > 7) { E.st = 3; E.t3 = 0 } }
    if (E.st === 3) { E.t3 += dt; fake.tail.rotation.x = 0; fake.head.rotation.z = clamp(E.t3 / 1.6, 0, 1) * 1.6; fake.jaw.rotation.x = clamp((E.t3 - 1.2) / .6, 0, 1) * 1.3; fake.mats.eye.emissiveIntensity = clamp(E.t3 - .8, 0, 1) * 1.2;
      if (E.t3 > 1.3 && !E.said) { E.said = 1; sub(tr('“...you never left.”', '“...nunca te fuiste.”'), 3); voice('you never left', { pitch: .05, rate: .6 }); SFX.whisper(0); SFX.whisper(.3) }
      if (E.t3 > 3.2 && !E.blk) { E.blk = 1; SFX.sting(); veil(1, 150); setTimeout(() => { const u = mkUI(); u.vhEnd.innerHTML = 'THE FALSE PARADISE<small>' + tr('Thank you for playing, Adri. Sleep well.', 'Gracias por jugar, Adri. Que duermas bien.') + '</small>'; u.vhEnd.style.opacity = 1 }, 600) }
      if (E.t3 > 9.5) { E.st = 4; if (fake.root.parent) fake.root.parent.remove(fake.root); mkUI().vhEnd.style.opacity = 0; const S = AV.S; S.vh = S.vh || {}; S.vh.done = (S.vh.done || 0) + 1; VH.stats.done++; AV.save(); VH.active = false; setPhase('off'); audioOn(); lilaOn(); ui.vhExit.style.display = 'none'; veil(0, 1500) } } };
  return E;
}
VH.epiTick = (dt, t) => { if (VH.active && ph === "epilogue" && epi) try { epi.tick(dt, t) } catch (e) { VH.stats.err = "epilogue: " + String(e && e.stack || e).slice(0, 300); console.warn("vh epilogue", e) } };
(AV.frameFns = AV.frameFns || []).push(VH.epiTick);
/* restore Lila if the page was closed in the middle of the nightmare */
(AV.frameFns).push(function fix() { const S = AV.S; if (!S || !AV.running) return; if (S.vhLila && !VH.active) lilaOn(); const i = AV.frameFns.indexOf(fix); if (i >= 0) AV.frameFns.splice(i, 1) });

/* ---------------- hook into Verdalux ---------------- */
const b0 = DEF.build;
DEF.build = function (c) {
  const W = b0.call(this, c); VH.active = false; ph = VH.phase = 'off';
  try { buildPockets(c) } catch (e) { VH.stats.err = String(e && e.stack || e).slice(0, 300); console.warn('vh build', e); return W }
  const s0 = W.surface; W.surface = (x, z) => { if (x < -2700 && x > -3200) return inForest(x - FX, z) ? fH(x - FX, z) : null; if (x < -3200 && x > -3600) return inVaults(x - CX, z) ? 0 : null; return s0(x, z) };
  const ce0 = W.ceilingAt; W.ceilingAt = (x, z) => x < -3200 && x > -3600 ? 1.15 : ce0 ? ce0(x, z) : null;
  const mi = W.mapIgnore; W.mapIgnore = (x, z) => x < -2600 || (mi ? mi(x, z) : false);
  c.upd.push(tick);
  /* the opt-in whisper by the portal gate */
  c.T.push({ x: 7, z: 18, r: 3, show: () => !VH.active, label: () => tr('🕯 Something whispers from the dark trees...', '🕯 Algo susurra desde los árboles oscuros...'), fn: warn });
  const wg = new THREE.Group(); wg.position.set(7.6, (W.surface(7.6, 18.6) || 0) + .02, 18.6); c.group.add(wg); const can = MS(0xe8e0c8, .7), fl2 = MS(0xffc070, .5, 0xffa040, 1.4); part(wg, G.cyl, can, 0, .12, 0, .04, .24, .04); part(wg, G.sph, fl2, 0, .28, 0, .02, .04, .02); AV.lin(wg);
  W.places = (W.places || []).concat([{ id: 'vh_whisper', name: ['A candle in the dark trees', 'Una vela entre los árboles'], x: 7, z: 18, yaw: 0 }]);
  return W;
};
function warn() {
  mkUI(); if ($('vhWarn')) return; const d = document.createElement('div'); d.id = 'vhWarn';
  d.innerHTML = '<div class="bx"><h2>' + tr('Verdalux: The False Paradise', 'Verdalux: El Falso Paraíso') + '</h2>' +
    tr('A first-person horror adventure, about 5 minutes. Darkness, creatures, sudden scares and unsettling sounds. No strobe or flashing lights.<br><br>Best with the lights off and the volume up a bit. <b>Leave at any time</b> with the button at the top right or <b>Backspace</b>.',
      'Una aventura de terror en primera persona, unos 5 minutos. Oscuridad, criaturas, sustos repentinos y sonidos inquietantes. Sin luces estroboscópicas.<br><br>Mejor con la luz apagada y el volumen algo alto. <b>Sal cuando quieras</b> con el botón de arriba a la derecha o <b>Retroceso</b>.') +
    '<br><button id="vhGo" style="background:#5a6a4a;color:#fff">' + tr('Follow the whisper', 'Seguir el susurro') + '</button><button id="vhNo" style="background:#333;color:#ddd">' + tr('Not now', 'Ahora no') + '</button></div>';
  document.body.appendChild(d); AV.pushModal('vhWarn', close);
  function close() { d.remove(); AV.popModal('vhWarn') }
  $('vhNo').onclick = close; $('vhGo').onclick = () => { close(); if (AV.audio && !AV.audio.ok && AV.audio.init) try { AV.audio.init(AV.audio.on) } catch (e) { } VH.start() };
}
/* tests / debugging: jump straight to a phase */
VH.jump = function (p) { if (!VH.active) VH.start(); const go = () => { if (p === 'meet') { tele(FX + 0, -100, 0) } else if (p === 'vaults') VH.hatchT.fn(); else if (p === 'vault') { VH.hatchT.fn(); setTimeout(() => tele(CX + 0, -104, 0), 1200) } else if (p === 'paradise') { takePlant() } else if (p === 'twist') { paradise(); setTimeout(twist, 3000) } }; setTimeout(go, 1500) };
VH.state = () => ({ phase: ph, T: +T.toFixed(1), active: !!VH.active, gardenerSpot: gd.i, chk, pale: V ? V.pale.map(p => +p.s.toFixed(1)) : null, stats: VH.stats });
})(window.AV);
/* leaving Verdalux by any other way (Portal Pipe, the gate) ends the nightmare cleanly */
(function () { const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); const vh = AV.vh; if (vh && vh.active && vh.phase !== 'epilogue' && W && W.id !== 'verdalux') try { vh.exit(true) } catch (e) { } } })();
