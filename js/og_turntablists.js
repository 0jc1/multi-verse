/* APEVERSE 4.0 music - og_turntablists.js : the OG TURNTABLISTS, an underground hip-hop DJ collective touring Apeverse with the
   owner's own scratch set (Serato Recording 22, played whole and uncut: the only audio file used is the owner's recording).
   - Crew: three turntablists, two MCs and two supporting artists (beatboxer / hype man, b-girl). Each show has a DJ on the decks,
     an MC on the mic and a supporting artist; the line-up rotates by day and venue.
   - Animation (chars_real.js gesture hook C.GEST): the DJ leans over the decks, the right hand works the record (baby scratch,
     chirp, transformer, crab, then a mixing phrase with EQ / headphone cue), the left hand rides the crossfader in time with the
     same pattern that moves the platter and the fader cap on the mixer; head nod + knee bounce on the beat. The MC raps / hosts
     with the mic at the mouth and hype gestures; the hype man pumps both arms or beatboxes; the b-girl toprocks in front.
   - Venues (schedule in game hours): The Crate Cellar (Ape Town, underground club, 20-05), the wharf block party (Amsterdam
     NDSM, 12-21), Rooftop Orbit Sessions (Astro-9 rooftop bar, 17-01), and a turntablism tent beside ANY festival while it is on.
   - Sound: ONE <audio> element for the set, routed through Web Audio: an HRTF panner at the speaker stacks (spatial), a short
     non-positional bed near the floor, a club reverb send; the world music ducks smoothly through AV.media.ducks while the set
     dominates. A car radio (any motor vehicle or taxi ride) has a dedicated station, TURNTABLISM FM, plus the game's other
     playlists as stations (N = next station while riding, or the radio buttons).
   - Music-reactive: an AnalyserNode on the set finds the kick drum; lamp heads, beams, the floor glow, the table LEDs and the
     speaker cones pulse with it, the instanced crowd bounces on it and nearby people dance.
   - Playback positions are remembered per venue and per radio station across visits and sessions (save: S.ogt).
   - The recording is never copied by the game: assets/music/og_turntablists/ holds a hard link to the owner's file
     (tools/music_link.mjs), gitignored. If it is missing the venues stay silent and say so.  AV.ogt (stats for tests). */
'use strict';
(function (AV) {
const tr = AV.tr, A = AV.audio, ACT = AV.act, C = AV.chars; if (!A || !C || !window.THREE) return;
const L = (e, s) => [e, s], say = a => tr(a[0], a[1]), V3 = THREE.Vector3, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const fmt = s => !isFinite(s) || s < 0 ? '--:--' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

/* ======================= the set ======================= */
const FILE = 'assets/music/og_turntablists/serato_recording_22.mp3', BPM = 89, TITLE = 'Serato Recording 22 (live scratch set)';
AV.MUSIC = AV.MUSIC || {};
AV.MUSIC.og_turntablists = { name: 'OG Turntablists — live scratch set', bpm: BPM, shuffle: false, tracks: [{ file: FILE, title: TITLE }] };
const OG = AV.ogt = { FILE, BPM, TITLE, venues: [], stats: { built: 0, crew: 0, kicks: 0, switches: 0, resumes: 0, loops: 0, radio: 0, errors: 0, festival: 0 }, force: {}, missing: false, dur: 0, duck: 0, ctx: null };

/* ======================= crew ======================= */
const CREW = OG.CREW = {
  rewind: { n: 'DJ Rewind', role: 'dj', bio: L('Founder. Battle DJ since the first block parties; baby scratches, chirps and transformers.', 'Fundador. DJ de batallas desde las primeras block parties; baby scratch, chirps y transformers.'),
    look: { sp: 'human_a', style: 'cap', capCol: 0xc8262a, beard: true, skin: 0x8d5524, hair: 0x14100c, shirt: { loose: 1.16, col: 0x1c1c22 }, pants: { kind: 'denim', col: 0x2c3a5a, loose: 1.12 }, shoe: 0xf0ece4 } },
  cleo: { n: 'DJ Crabhand Cleo', role: 'dj', bio: L('Crab scratches so fast the needle blushes. Digs crates on four planets.', 'Crab scratches tan rápidos que la aguja se sonroja. Rebusca discos en cuatro planetas.'),
    look: { sp: 'human_b', style: 'bun', skin: 0xc68642, hair: 0x2a1a10, shirt: { loose: 1.12, col: 0xffc23a }, pants: { col: 0x2a2a2c, loose: 1.1 }, shoe: 0xd83a3a } },
  nico: { n: 'DJ Needle Nico', role: 'dj', bio: L('Beat juggler. Two copies of the same record, one new groove.', 'Beat juggler. Dos copias del mismo disco, un groove nuevo.'),
    look: { sp: 'human_a', style: 'short', skin: 0xe0ac69, hair: 0x2a1a10, shirt: { loose: 1.14, col: 0x2a6a3a }, pants: { kind: 'denim', col: 0x3a4a6a }, shoe: 0x2a2a2c } },
  bo: { n: 'MC Boom-Bap Bo', role: 'mc', bio: L('Hosts every set. Knows every crowd by name by the second verse.', 'Presenta cada sesión. Conoce a todo el público por su nombre en el segundo verso.'),
    look: { sp: 'human_a', style: 'messy', beard: true, skin: 0x5a3a24, hair: 0x14100c, shirt: { loose: 1.2, col: 0xe8e4da }, pants: { loose: 1.16, col: 0x3a3a52 }, shoe: 0x2a2a2c } },
  vee: { n: 'MC Verse Vee', role: 'mc', bio: L('Freestyles over scratches, never repeats a line.', 'Improvisa sobre los scratches, nunca repite una rima.'),
    look: { sp: 'human_b', style: 'long', skin: 0x8d5524, hair: 0x14100c, shirt: { loose: 1.1, col: 0x8a3ad8 }, pants: { kind: 'denim', col: 0x2c3a5a }, shoe: 0xf0ece4 } },
  benji: { n: 'Beatbox Benji', role: 'hype', bio: L('Human drum machine and hype man.', 'Caja de ritmos humana y animador.'),
    look: { sp: 'human_a', style: 'cap', capCol: 0x1a1a1e, skin: 0xd8a47a, hair: 0x2a1a10, shirt: { loose: 1.18, col: 0xd83a3a }, pants: { loose: 1.14, col: 0x2a2a2c }, shoe: 0xf0ece4 } },
  spinz: { n: 'B-Girl Spinz', role: 'breaker', bio: L('Toprock, footwork, freezes: the floor is hers.', 'Toprock, footwork, freezes: la pista es suya.'),
    look: { sp: 'human_b', style: 'cap', capCol: 0x3ad8ff, skin: 0xf0c8a8, hair: 0x4a2c18, shirt: { loose: 1.14, col: 0x3ad87a }, pants: { loose: 1.16, col: 0x2a2a2c }, shoe: 0xf0ece4 } }
};
const LINEUPS = [['rewind', 'bo', 'benji'], ['cleo', 'vee', 'spinz'], ['nico', 'bo', 'spinz'], ['rewind', 'vee', 'benji'], ['cleo', 'bo', 'benji'], ['nico', 'vee', 'spinz']];
OG.lineup = (vi, day) => LINEUPS[(((day == null ? AV.S.day : day) | 0) + vi * 2) % LINEUPS.length];

/* ======================= venues ======================= */
const KINDS = { club: { wet: .34, crowd: [14, 26, 40], canopy: true }, block: { wet: .1, crowd: [18, 32, 52] }, rooftop: { wet: .08, crowd: [10, 18, 28], lights: true }, festival: { wet: .12, crowd: [0, 0, 0] } };
const VEN = OG.VEN = [
  { id: 'crate_cellar', w: 'ape_town', kind: 'club', n: L('The Crate Cellar', 'The Crate Cellar'), tag: L('underground hip-hop club', 'club de hip-hop underground'), h: [20, 5], near: /vinyl|record|groove|live ?mic/i },
  { id: 'wharf_block', w: 'amsterdam', kind: 'block', n: L('Wharf Block Party', 'Block party del muelle'), tag: L('block party at the NDSM wharf', 'block party en el muelle NDSM'), h: [12, 21], near: /ndsm|wharf|werf/i },
  { id: 'orbit_roof', w: 'astro9', kind: 'rooftop', n: L('Rooftop Orbit Sessions', 'Rooftop Orbit Sessions'), tag: L('rooftop sessions at the Orbit Bar', 'sesiones en la azotea del Orbit Bar'), h: [17, 1], trig: /Rooftop Orbit Bar/i }
];
const inHours = (h0, h1, hr) => h0 < h1 ? hr >= h0 && hr < h1 : hr >= h0 || hr < h1;
OG.isLive = v => { if (!v) return false; if (OG.force[v.id] != null) return !!OG.force[v.id]; if (v.kind === 'festival') return !!(AV.fest && AV.fest.active && AV.fest.active(v.fest)); return inHours(v.h[0], v.h[1], (AV.S.time / 60) % 24) };
const hoursTxt = v => v.kind === 'festival' ? tr('while the festival is on', 'mientras dure el festival') : String(v.h[0]).padStart(2, '0') + ':00–' + String(v.h[1]).padStart(2, '0') + ':00';

/* ======================= save ======================= */
const st = () => { const S = AV.S; S.ogt = S.ogt || {}; const o = S.ogt; o.pos = o.pos || {}; o.radio = o.radio || { on: true, st: 'ogt' }; o.seen = o.seen || {}; return o };

/* ======================= scratch pattern (shared by the DJ's hands, the platter and the fader cap) ======================= */
const PHRASES = ['baby', 'chirp', 'transformer', 'mix', 'crab', 'chirp', 'baby', 'mix'];
OG.cut = function (bt) {
  const ph = Math.floor(bt / 8), mode = PHRASES[((ph % PHRASES.length) + PHRASES.length) % PHRASES.length], f = bt - Math.floor(bt);
  let rec = 0, xf = 0;
  if (mode === 'baby') { rec = Math.sin(bt * TAU * 2); xf = 0 }
  else if (mode === 'chirp') { rec = Math.sin(bt * TAU * 2); xf = Math.cos(bt * TAU * 2) > 0 ? -.9 : .1 }
  else if (mode === 'transformer') { rec = Math.sin(bt * TAU); xf = Math.floor(bt * 8) % 2 ? -.9 : .1 }
  else if (mode === 'crab') { rec = Math.sin(bt * TAU); const k = (bt * 2) % 1; xf = k < .5 ? (Math.floor(k * 16) % 2 ? -.9 : .1) : .1 }
  else { rec = 0; xf = Math.sin(bt * Math.PI / 8) * .7 }
  return { mode, rec, xf, f };
};

/* ======================= performer gestures (called from chars_real.js brain) ======================= */
const _a = new V3(), _b = new V3();
const pole = (st0, k, x, y, z) => st0.R.P[st0.I['uarm' + k]].clone().add(_a.set(x, y, z));
C.GEST = C.GEST || {};
C.GEST.ogt_scratch = function ({ st: S, P, g, s, red }) {
  const u = g.userData.ogt || {}, bt = OG.beat() + (u.off || 0), cu = OG.cut(bt), pl = Math.exp(-(bt % 1) * 5), hy = (u.top || .95) / (g.scale.y || 1);
  P.spine[0] += .06; P.chest[0] += .14; P.neck[0] += .06 + pl * .05 * red; P.head[0] += .14 + pl * .16 * red; P.hip.y -= pl * .03 * s * red; P.hip.z -= .02 * s;
  if (cu.mode === 'mix') {   /* mixing: EQ / pitch on the far deck, then the headphone cue for the next phrase */
    const late = (bt % 8) >= 4; P.hands.R = { p: new V3((-.18 + Math.sin(bt * .7) * .03) * s, hy + .02, .5 * s), pole: pole(S, 'R', -.8, -.6, -.3), q: null }; P.curl.R = [.45, .5, .55, .6, .3];
    if (late) { P.hands.L = { p: S.R.P[S.I.head].clone().add(_b.set(.13 * s, .02 * s, -.02 * s)), pole: pole(S, 'L', .8, -.8, -.2), q: null }; P.curl.L = [.2, .25, .3, .35, .1]; P.head[2] -= .12 }
    else { P.hands.L = { p: new V3((.03 + cu.xf * .04) * s, hy + .03, .6 * s), pole: pole(S, 'L', .8, -.6, -.3), q: null }; P.curl.L = [.5, .55, .6, .6, .2] }
    return }
  /* scratching: right palm on the record near the label, stroke forward / back; left hand pinches the crossfader */
  P.hands.R = { p: new V3((-.36 + cu.rec * .012) * s, hy + .015, (.5 + cu.rec * .075) * s), pole: pole(S, 'R', -.8, -.6, -.3), q: null }; P.curl.R = [.12, .16, .22, .3, .12];
  P.hands.L = { p: new V3((.02 + cu.xf * .045) * s, hy + .03, .62 * s), pole: pole(S, 'L', .8, -.6, -.3), q: null }; P.curl.L = [.55, .6, .65, .65, .25];
  P.chest[1] -= .08; P.head[1] -= .1 + cu.rec * .03;
};
C.GEST.ogt_mc = function ({ st: S, P, B, g, t, s, red }) {
  const u = g.userData.ogt || {}, bt = OG.beat() + (u.off || 0), pl = Math.exp(-(bt % 1) * 5), bar = Math.floor(bt / 4), rap = Math.floor(bt / 16) % 3 !== 2, Pp = S.K.P;
  P.hip.y -= pl * .04 * s * red; P.head[0] += pl * .1 * red; P.chest[1] += Math.sin(bt * Math.PI * .5) * .12 * red; P.chest[2] += Math.sin(bt * Math.PI) * .04 * red;
  const hp = S.R.P[S.I.head];
  P.hands.R = { p: hp.clone().add(_b.set(-.03 * s, -.07 * s, .12 * s)), pole: pole(S, 'R', -.9, -.7, -.2), q: null }; P.curl.R = [.85, .9, .9, .9, .7];
  const m = bar % 4;
  if (m === 0) P.hands.L = { p: new V3((Pp.shW + .1) * s, (Pp.shY + .05 + pl * .06) * s, .45 * s), pole: pole(S, 'L', .8, -.5, -.3), q: null };                    /* point at the crowd */
  else if (m === 1) P.hands.L = { p: new V3((Pp.shW + .02) * s, (Pp.shY - .2 - pl * .12) * s, .32 * s), pole: pole(S, 'L', .8, -.5, -.3), q: null };              /* bounce on the beat */
  else if (m === 2) P.hands.L = { p: new V3((Pp.shW + .12 + Math.sin(bt * Math.PI) * .12) * s, (Pp.shY + .3) * s, .15 * s), pole: pole(S, 'L', .9, -.5, -.3), q: null };   /* wave it side to side */
  else P.hands.L = { p: new V3((Pp.shW * .5) * s, (Pp.shY - .05) * s, (.3 + pl * .08) * s), pole: pole(S, 'L', .8, -.5, -.3), q: null };
  P.curl.L = m === 0 ? [.05, .7, .8, .8, .5] : [.15, .2, .25, .3, .1];
  P.jaw = rap ? Math.max(0, Math.sin(t * 13 + B.shift) * Math.sin(t * 3.7 + 1)) * .16 : Math.max(0, Math.sin(t * 5)) * .1; P.look = null;
};
C.GEST.ogt_hype = function ({ st: S, P, g, t, s, red }) {
  const u = g.userData.ogt || {}, bt = OG.beat() + (u.off || 0), pl = Math.exp(-(bt % 1) * 4), Pp = S.K.P, beatbox = Math.floor(bt / 16) % 3 === 1;
  P.hip.y -= pl * .06 * s * red; P.head[0] += pl * .14 * red; P.chest[0] += pl * .05;
  if (beatbox) { const hp = S.R.P[S.I.head]; for (const k of ['L', 'R']) { const sd = k === 'L' ? 1 : -1; P.hands[k] = { p: hp.clone().add(_b.set(sd * .03 * s, -.08 * s, .12 * s)), pole: pole(S, k, sd * .9, -.7, -.2), q: null }; P.curl[k] = [.6, .65, .7, .7, .4] } P.jaw = Math.max(0, Math.sin(t * 16)) * .12; return }
  const raise = Math.floor(bt / 8) % 2 === 1;
  for (const k of ['L', 'R']) { const sd = k === 'L' ? 1 : -1, up = raise ? 1 : ((Math.floor(bt) + (k === 'L' ? 0 : 1)) % 2);
    P.hands[k] = { p: new V3(sd * (Pp.shW + .08) * s, (Pp.shY + (up ? .38 + pl * .08 : -.05)) * s, (raise ? .12 : .2) * s), pole: pole(S, k, sd * .8, -.5, -.3), q: null }; P.curl[k] = raise ? [.05, .05, .08, .1, .1] : [.7, .75, .8, .8, .5] }
};

/* ======================= audio: one element, spatial / bed / radio paths ======================= */
const SRC = OG.src = { el: null, key: null, graph: false, ready: false, blocked: false, fade: 0, wantT: null };
const isPhone = () => AV.device === 'phone';
function ir(c, sec, decay) { const n = Math.max(1, Math.round(c.sampleRate * sec)), b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay) } return b }
function el() {
  if (SRC.el) return SRC.el; const e = SRC.el = new Audio(); e.preload = 'auto';
  e.addEventListener('ended', onEnded); e.addEventListener('error', onError);
  e.addEventListener('loadedmetadata', () => { if (SRC.cur && SRC.cur.file === FILE) OG.dur = e.duration; if (SRC.wantT != null) { try { e.currentTime = Math.min(SRC.wantT, Math.max(0, (e.duration || 1e9) - 1)) } catch (x) { } SRC.wantT = null } SRC.ready = true; play() });
  if (A.ok && !AV.isFile) {
    try { const c = A.ctx; SRC.node = c.createMediaElementSource(e); SRC.an = c.createAnalyser(); SRC.an.fftSize = 1024; SRC.an.smoothingTimeConstant = .4; SRC.node.connect(SRC.an); SRC.fd = new Uint8Array(SRC.an.frequencyBinCount);
      SRC.out = c.createGain(); SRC.out.gain.value = 0; SRC.pan = c.createPanner(); SRC.pan.panningModel = isPhone() ? 'equalpower' : 'HRTF'; SRC.pan.distanceModel = 'inverse'; SRC.pan.refDistance = 7; SRC.pan.rolloffFactor = 1.15; SRC.pan.maxDistance = 400;
      SRC.posG = c.createGain(); SRC.bedG = c.createGain(); SRC.radG = c.createGain(); SRC.wetG = c.createGain(); [SRC.posG, SRC.bedG, SRC.radG, SRC.wetG].forEach(g => g.gain.value = 0);
      const hp = c.createBiquadFilter(), pk = c.createBiquadFilter(), lp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 70; pk.type = 'peaking'; pk.frequency.value = 2600; pk.gain.value = 2.5; pk.Q.value = .8; lp.type = 'lowpass'; lp.frequency.value = 11000;   /* car speakers */
      const cv = c.createConvolver(); cv.buffer = ir(c, 1.5, 2.4);
      SRC.node.connect(SRC.posG); SRC.posG.connect(SRC.pan); SRC.pan.connect(SRC.out); SRC.node.connect(SRC.bedG); SRC.bedG.connect(SRC.out);
      SRC.node.connect(SRC.radG); SRC.radG.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(SRC.out); SRC.node.connect(cv); cv.connect(SRC.wetG); SRC.wetG.connect(SRC.out);
      SRC.out.connect(A.mediaBus || c.destination); SRC.graph = true } catch (x) { console.warn('og_turntablists: audio graph unavailable', x); SRC.graph = false }
  }
  return e;
}
function play() { const e = SRC.el; if (!e || !SRC.cur || !e.src) return; if (A.ok && A.ctx.state === 'suspended') A.ctx.resume(); const p = e.play(); if (p && p.catch) p.catch(err => { if (err && err.name === 'NotAllowedError') SRC.blocked = true }) }
['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { if (SRC.blocked) { SRC.blocked = false; play() } }));
function remember() { const c = SRC.cur, e = SRC.el; if (!c || !e || !SRC.ready) return; const o = st(); if (c.list) o.pos[c.key] = { i: c.i, t: +e.currentTime.toFixed(1) }; else o.pos[c.key] = +e.currentTime.toFixed(1) }
/* want: { key, file } (the set) or { key, list, i } (a radio playlist) */
function setSource(w) {
  if (SRC.cur && w && SRC.cur.key === w.key) return; remember(); const e = el(); SRC.ready = false; OG.stats.switches++;
  if (!w) { SRC.cur = null; try { e.pause() } catch (x) { } return }
  const o = st(), saved = o.pos[w.key]; let file = w.file, t = 0;
  if (w.list) { const T = (AV.MUSIC[w.list] || {}).tracks || []; if (!T.length) { SRC.cur = null; return } const i = saved && saved.i != null ? saved.i % T.length : 0; w.i = i; file = T[i].file; t = saved && saved.i === i ? saved.t || 0 : 0 }
  else t = typeof saved === 'number' ? saved : 0;
  if (t > 0) OG.stats.resumes++;
  SRC.cur = Object.assign({}, w, { file }); SRC.fade = 0; if (SRC.out) SRC.out.gain.value = 0;
  if (e.src && decodeURI(e.src).endsWith(file) && e.readyState >= 1) { SRC.wantT = null; try { e.currentTime = Math.min(t, Math.max(0, (e.duration || 1e9) - 1)) } catch (x) { } SRC.ready = true; play(); return }   /* same file already loaded: just seek (no 34 MB reload) */
  SRC.wantT = t; e.src = file; try { e.load() } catch (x) { }
}
function onEnded() { const c = SRC.cur; if (!c) return; if (c.list) { const T = AV.MUSIC[c.list].tracks; c.i = (c.i + 1) % T.length; c.file = T[c.i].file; SRC.wantT = 0; SRC.ready = false; SRC.el.src = c.file; return }
  OG.stats.loops++; SRC.el.currentTime = 0; play(); AV.toast && AV.toast('🎧 ' + tr('OG Turntablists: the set starts again from the top.', 'OG Turntablists: la sesión vuelve a empezar.')) }
function onError() { const c = SRC.cur; OG.stats.errors++; if (!c) return; if (c.file === FILE) { OG.missing = true; console.warn('og_turntablists: the set recording is not on this machine (' + FILE + ')'); SRC.cur = null; return }
  if (c.list) { const T = AV.MUSIC[c.list].tracks; c.bad = (c.bad || 0) + 1; if (c.bad >= T.length) { R.skip[c.list] = 1; SRC.cur = null; return } c.i = (c.i + 1) % T.length; c.file = T[c.i].file; SRC.wantT = 0; SRC.el.src = c.file } }
/* 5.0: the set's tempo is MEASURED (data/ogt_tempo.js, 30-s windows every 15 s, from tools/tests/suite_m5.js): beats = integral of the
   tempo map, so scratch hands, dancers and lights follow tempo changes inside the mix. Without the map: the old constant 89 BPM. */
const TM = (() => { const m = AV.OGT_TEMPO && AV.OGT_TEMPO.map; if (!m || m.length < 2) return null; const pts = m.map(([t, b]) => [t + 15, b]), cum = [0];   /* window centres */
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + (pts[i][0] - pts[i - 1][0]) * (pts[i - 1][1] + pts[i][1]) / 120); return { pts, cum } })();
OG.bpmAt = t => { if (!TM) return BPM; const p = TM.pts; if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) { const f = (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f } return p[p.length - 1][1] };
const beatsAt = t => { if (!TM) return t * BPM / 60; const p = TM.pts; if (t <= p[0][0]) return t * p[0][1] / 60; let i = 1; while (i < p.length && t >= p[i][0]) i++; if (i >= p.length) return p[0][0] * p[0][1] / 60 + TM.cum[p.length - 1] +(t - p[p.length - 1][0]) * p[p.length - 1][1] / 60;
  const b0 = OG.bpmAt(p[i - 1][0]), b1 = OG.bpmAt(t); return p[0][0] * p[0][1] / 60 + TM.cum[i - 1] + (t - p[i - 1][0]) * (b0 + b1) / 120 };
OG.tempoMap = !!TM;
OG.beat = () => { const e = SRC.el; return e && SRC.cur && SRC.cur.file === FILE && !e.paused ? beatsAt(e.currentTime) : AV.now() * BPM / 60 };
OG.time = () => SRC.el && SRC.cur ? SRC.el.currentTime : 0;
OG.playing = () => !!(SRC.el && SRC.cur && !SRC.el.paused && SRC.el.currentTime > 0);

/* ---------- music reactivity: kick detection on the set ---------- */
const RX = OG.react = { bass: 0, level: 0, avg: .2, pulse: 0, kick: 0, hue: 0 };
function analyse(dt) {
  const on = OG.playing() && SRC.cur && SRC.cur.file === FILE;
  if (SRC.graph && on) { SRC.an.getByteFrequencyData(SRC.fd); const d = SRC.fd; let lo = 0, all = 0; for (let i = 1; i < 5; i++) lo += d[i]; for (let i = 0; i < 96; i++) all += d[i]; lo /= 4 * 255; all /= 96 * 255;
    RX.bass = lo; RX.level += (all - RX.level) * .2; RX.avg += (lo - RX.avg) * .015; const now = AV.now();
    if (lo > RX.avg * 1.12 + .03 && now - RX.kick > .24) { RX.kick = now; RX.pulse = 1; RX.hue++; OG.stats.kicks++ } }
  else if (on || OG.anyLive) { const b = OG.beat(), k = Math.floor(b); if (k !== RX.kb) { RX.kb = k; RX.pulse = 1; RX.hue++ } RX.level = .5 }   /* file:// (no analyser): pulse on the beat grid */
  RX.pulse *= Math.exp(-Math.min(dt, .12) * 6);
}

/* ======================= car radio ======================= */
const R = OG.radio = { skip: {}, el: null };
R.stations = () => { const out = [{ id: 'ogt', n: 'TURNTABLISM FM', sub: tr('OG Turntablists · live scratch set', 'OG Turntablists · sesión de scratch en directo') }]; if (OG.missing) out.length = 0;
  for (const k in AV.MUSIC) { if (k === 'og_turntablists' || R.skip[k]) continue; const P = AV.MUSIC[k]; if (P.tracks && P.tracks.length) out.push({ id: k, n: (P.name || k).split(/ [—-] /)[0].toUpperCase() + ' RADIO', sub: P.name || k }) } return out };
R.inVehicle = () => { const c = ACT && ACT.cur; if (!c) return false; if (c.id === 'taxiride') return true; return c.id === 'ride' && !!(c.K && c.K.engine) };
R.want = () => { const o = st().radio; if (!o.on) return null; const S = R.stations(); if (!S.length) return null; let s = S.find(x => x.id === o.st) || S[0]; o.st = s.id;
  return s.id === 'ogt' ? { key: 'radio:ogt', file: FILE, radio: s } : { key: 'radio:' + s.id, list: s.id, radio: s } };
R.next = d => { const o = st().radio, S = R.stations(); if (!S.length) return; if (!o.on) { o.on = true } else { const i = S.findIndex(x => x.id === o.st); o.st = S[((i < 0 ? 0 : i) + (d || 1) + S.length) % S.length].id } OG.stats.radio++; R.ui(true); AV.save && AV.save() };
R.toggle = () => { const o = st().radio; o.on = !o.on; R.ui(true); AV.save && AV.save() };
const rcss = document.createElement('style'); rcss.textContent = '#ogtRadio{position:fixed;left:50%;bottom:70px;transform:translateX(-50%);z-index:40;display:none;align-items:center;gap:8px;padding:6px 10px;border-radius:14px;background:rgba(12,10,18,.82);border:1px solid #ffc23a;color:#f4ecd8;font:12px system-ui,Arial,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.4);max-width:94vw}#ogtRadio b{color:#ffc23a;letter-spacing:.06em}#ogtRadio small{opacity:.8}#ogtRadio button{background:#2a2436;color:#fff;border:1px solid #6a5a9a;border-radius:8px;padding:2px 8px;font:12px system-ui;cursor:pointer}#ogtRadio .eq{display:inline-flex;gap:2px;align-items:flex-end;height:14px}#ogtRadio .eq i{display:block;width:3px;background:#ffc23a;height:3px}';
document.head.appendChild(rcss);
R.ui = function (force) {
  let d = R.el; if (!d) { d = R.el = document.createElement('div'); d.id = 'ogtRadio'; document.body.appendChild(d); d.addEventListener('pointerdown', e => e.stopPropagation()); d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.r === 'prev') R.next(-1); else if (b.dataset.r === 'next') R.next(1); else R.toggle() }) }
  const show = R.inVehicle() && AV.running; d.style.display = show ? 'flex' : 'none'; if (!show) { R.sig = ''; return }
  const o = st().radio, S = R.stations(), s = S.find(x => x.id === o.st) || S[0], c = SRC.cur, np = !o.on ? tr('radio off', 'radio apagada') : !s ? tr('no stations', 'sin emisoras') : s.id === 'ogt' ? fmt(OG.time()) + ' / ' + fmt(OG.dur) : (c && c.list ? esc((AV.MUSIC[c.list].tracks[c.i] || {}).title || '') : '');
  const sig = [o.on, s && s.id, np].join('|'); if (!force && sig === R.sig) { const eq = d.querySelectorAll('.eq i'); eq.forEach((b, i) => b.style.height = (3 + (o.on ? (RX.pulse * 9 + RX.level * 6) * (1 - i * .18) : 0)) + 'px'); return } R.sig = sig;
  d.innerHTML = '📻 <span class="eq"><i></i><i></i><i></i><i></i></span> <span><b>' + (o.on && s ? esc(s.n) : tr('RADIO', 'RADIO')) + '</b><br><small>' + (o.on && s ? esc(s.sub) + ' · ' : '') + np + '</small></span><button data-r="prev">◀</button><button data-r="next">▶</button><button data-r="pow">' + (o.on ? '⏻' : tr('On', 'Encender')) + '</button><small>N</small>';
};
const kN = AV.keymap.KeyN; AV.keymap.KeyN = e => { if (R.inVehicle()) { R.next(e && e.shiftKey ? -1 : 1); const s = R.stations().find(x => x.id === st().radio.st); AV.toast && s && AV.toast('📻 ' + s.n); return } if (kN) kN(e) };

/* ======================= stage building ======================= */
let BUILT = [];   /* venues built in the current world: { v, g, W, x, z, y, ry, parts, crew, crowd } */
function mat(c, e, ei, o) { const m = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .7, metalness: 0, emissive: e || 0, emissiveIntensity: ei == null ? 1 : ei }, o || {})); m.userData.noFreeze = true; return m }
function glowMat(c, op) { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); m.userData.noFreeze = true; return m }
function backdropTex(v) { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 384; const x = cv.getContext('2d');
  x.fillStyle = v.kind === 'club' ? '#2a1814' : '#1c1a22'; x.fillRect(0, 0, 1024, 384);
  if (v.kind !== 'rooftop') for (let r = 0; r < 16; r++) for (let k = 0; k < 18; k++) { x.fillStyle = 'rgba(' + (90 + (r * 7 + k * 13) % 40) + ',' + (40 + (k * 5) % 20) + ',30,.55)'; x.fillRect(k * 60 - (r % 2) * 30, r * 24, 56, 20) }   /* bricks */
  const g = x.createLinearGradient(0, 80, 0, 250); g.addColorStop(0, '#ffe27a'); g.addColorStop(.5, '#ffc23a'); g.addColorStop(1, '#e8342a');
  x.font = 'bold 118px Impact, "Arial Black", sans-serif'; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = '#120c18'; x.strokeText('OG TURNTABLISTS', 512, 215); x.fillStyle = g; x.fillText('OG TURNTABLISTS', 512, 215);
  x.lineWidth = 3; x.strokeStyle = '#3ad8ff'; x.strokeText('OG TURNTABLISTS', 512, 215);
  x.font = 'bold 40px "Arial Black", sans-serif'; x.fillStyle = '#f4ecd8'; x.fillText(say(v.n).toUpperCase() + '  ·  ' + say(v.tag).toUpperCase(), 512, 300);
  x.fillStyle = '#f4ecd8'; for (const cx of [90, 934]) { x.beginPath(); x.arc(cx, 190, 64, 0, TAU); x.fill(); x.fillStyle = '#120c18'; x.beginPath(); x.arc(cx, 190, 58, 0, TAU); x.fill(); x.fillStyle = '#e8342a'; x.beginPath(); x.arc(cx, 190, 20, 0, TAU); x.fill(); x.fillStyle = '#f4ecd8' }
  const t = new THREE.CanvasTexture(cv); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t }
function glowTex() { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv) }
const PAL = [0xffc23a, 0xe8342a, 0x3ad8ff, 0xff4ad2, 0x3ad87a];
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 24), CONE = new THREE.CylinderGeometry(.04, 1, 1, 18, 1, true), DISC = new THREE.CircleGeometry(1, 32);
CONE.translate(0, -.5, 0);
const RISER = .35, TABLE = .95;
function build(W, v, x, z, ry) {
  const K = KINDS[v.kind], g = new THREE.Group(), y = W.surface(x, z) || 0; g.position.set(x, y, z); g.rotation.y = ry; g.name = 'ogt_' + v.id;
  const mesh = (geo, m, px, py, pz, sx, sy, sz, par) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; (par || g).add(o); return o };
  const dark = mat(0x16141a, null, 0, { roughness: .85 }), black = mat(0x0c0c0e, null, 0, { roughness: .4 }), metal = mat(0x8a8c92, null, 0, { roughness: .35, metalness: .8 }), wood = mat(0x3a2a20, null, 0, { roughness: .8 });
  const P = { lamps: [], beams: [], cones: [], leds: [], platters: [], fader: null };
  /* riser + DJ table */
  mesh(BOX, v.kind === 'club' ? wood : dark, 0, RISER / 2, -.7, 6.4, RISER, 4.2);
  const top = RISER + TABLE; mesh(BOX, black, 0, RISER + TABLE / 2 - .03, 0, 2.5, TABLE - .06, .78); mesh(BOX, dark, 0, top - .015, 0, 2.6, .05, .86);
  const led = mesh(BOX, mat(0x111111, PAL[0], 1.2), 0, RISER + .55, .395, 2.4, .05, .01); P.leds.push(led);
  for (const dx of [-.62, .62]) { mesh(BOX, mat(0x22232a, null, 0, { roughness: .3, metalness: .4 }), dx, top + .04, 0, .52, .07, .42);
    const pl = new THREE.Group(); pl.position.set(dx - .04, top + .085, -.01); g.add(pl); const rec = mesh(CYL, black, 0, 0, 0, .17, .012, .17, pl); rec.castShadow = false; mesh(CYL, mat(dx < 0 ? 0xe8342a : 0xffc23a), 0, .007, 0, .06, .004, .06, pl);
    const dot = mesh(BOX, mat(0xf4ecd8), .12, .008, 0, .02, .002, .01, pl); dot.castShadow = false; P.platters.push({ g: pl, scratch: dx < 0, a: Math.random() * 6 });
    const arm = mesh(BOX, metal, dx + .19, top + .1, -.06, .015, .015, .26); arm.rotation.y = .35 }
  mesh(BOX, mat(0x2a2a32, null, 0, { roughness: .4, metalness: .3 }), 0, top + .04, 0, .32, .07, .4);
  for (let k = 0; k < 6; k++) mesh(CYL, mat(0xe8e4da), -.09 + (k % 3) * .09, top + .085, -.12 + Math.floor(k / 3) * .09, .018, .02, .018);
  P.fader = mesh(BOX, mat(0xf4ecd8, 0xffffff, .2), 0, top + .085, .14, .03, .025, .02);
  /* speaker stacks with pumping cones */
  const nStack = v.kind === 'block' ? 2 : 1;
  for (const sd of [-1, 1]) for (let k = 0; k < nStack; k++) { const sx = sd * (2.7 + k * 1.05), sz = -.3 + k * .25;
    mesh(BOX, black, sx, RISER + .6, sz, .95, 1.2, .8); mesh(BOX, black, sx, RISER + 1.6, sz, .8, .8, .7);
    for (const [cy, r] of [[RISER + .6, .36], [RISER + 1.65, .22]]) { const c = mesh(CYL, mat(0x1a1a1a, null, 0, { roughness: .9 }), sx, cy, sz + .41, r, .06, r); c.rotation.x = Math.PI / 2; P.cones.push({ m: c, z0: sz + .41 }) } }
  /* backdrop banner */
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 2.3), new THREE.MeshStandardMaterial({ map: backdropTex(v), emissiveMap: null, emissive: 0x000000, roughness: .9 })); bd.material.userData.noFreeze = true;
  const bdE = new THREE.Mesh(bd.geometry, new THREE.MeshBasicMaterial({ map: bd.material.map, transparent: true, opacity: .55, depthWrite: false })); bdE.material.userData.noFreeze = true;
  bd.position.set(0, RISER + 1.95, -2.75); bdE.position.set(0, RISER + 1.95, -2.74); g.add(bd); g.add(bdE); mesh(BOX, dark, 0, RISER + 1.95, -2.82, 6.4, 2.5, .1);
  for (const sd of [-1, 1]) mesh(BOX, metal, sd * 3.25, 2.1, -.7, .08, 4.2, .08);
  /* truss + lamp heads + beams */
  mesh(BOX, metal, 0, 4.15, -.7, 6.6, .1, .1); mesh(BOX, metal, 0, 4.15, .9, 6.6, .1, .1);
  for (let i = 0; i < 5; i++) { const lx = -2.6 + i * 1.3, head = mesh(CYL, mat(0x111111, PAL[i % 5], 1.5), lx, 4.0, .9, .11, .18, .11); head.castShadow = false;
    const pivot = new THREE.Group(); pivot.position.set(lx, 3.92, .9); g.add(pivot); const beam = new THREE.Mesh(CONE, glowMat(PAL[i % 5], .12)); beam.scale.set(1.1, 5.2, 1.1); beam.renderOrder = 3; pivot.add(beam);
    pivot.rotation.x = .55; P.lamps.push(head); P.beams.push({ p: pivot, m: beam, i }) }
  /* floor glow where the crowd dances */
  const gl = new THREE.Mesh(DISC, glowMat(PAL[0], .2)); gl.material.map = glowTex(); gl.rotation.x = -Math.PI / 2; gl.position.set(0, .04, 5.2); gl.scale.set(5.5, 5.5, 1); gl.renderOrder = 2; g.add(gl); P.glow = gl;
  if (K.canopy) { mesh(BOX, dark, 0, 4.5, 1.2, 7.4, .18, 8.4); for (const sd of [-1, 1]) for (const zz of [-2.8, 5.2]) mesh(BOX, dark, sd * 3.6, 2.25, zz, .25, 4.5, .25) }
  if (K.lights) { const bulbs = []; for (let i = 0; i < 18; i++) { const t = i / 17, bx = -6 + t * 12, by = 3.4 - Math.sin(t * Math.PI) * .7; bulbs.push(mesh(new THREE.SphereGeometry(1, 8, 6), mat(0xfff2c8, 0xffd27a, 1.4), bx, by, 7, .06, .06, .06)) } P.bulbs = bulbs }
  AV.lin && AV.lin(g); W.ctx.group.add(g);
  /* collision: the riser, the table, the speakers (local -> world) */
  const toW = (lx, lz) => [x + Math.cos(ry) * lx + Math.sin(ry) * lz, z - Math.sin(ry) * lx + Math.cos(ry) * lz];
  for (const lx of [-2.2, 0, 2.2]) { const [cx, cz] = toW(lx, -.9); W.circles.push([cx, cz, 1.55]) }
  for (const sd of [-1, 1]) { const [cx, cz] = toW(sd * 3.1, -.2); W.circles.push([cx, cz, .75]) }
  const B = { v, g, W, x, z, y, ry, P, toW, crew: [], crowd: null, near: 1e9, live: false, seenAcc: 0 };
  const [bx, bz] = toW(3.9, 2.4);
  W.T.push(B.t = { x: bx, z: bz, r: 2.4, label: () => '🎧 OG Turntablists · ' + say(v.n) + (OG.isLive(v) ? ' · 🔴 ' + tr('LIVE', 'EN DIRECTO') + ' (' + crewLine(B) + ')' : ' · ' + tr('next set ', 'próxima sesión ') + hoursTxt(v)), fn: () => OG.panel(B) });
  if (AV.kit && AV.kit.sign) { const [sx, sz] = toW(4.6, 1.6); try { AV.kit.sign(W.ctx, 'OG TURNTABLISTS · ' + say(v.n).toUpperCase(), sx, y + 2.4, sz, ry, 3.6, '#ffc23a', { posts: true }) } catch (e) { } }
  OG.stats.built++; return B;
}
function crewLine(B) { const ids = B.lineup || OG.lineup(B.vi || 0); return ids.map(id => CREW[id].n).join(' · ') }

/* ---------- crew on stage ---------- */
const ROLEPOS = { dj: [0, RISER, -.62, 0], mc: [-1.75, RISER, .05, -.35], hype: [1.8, RISER, .05, .35], breaker: [0, 0, 3.1, Math.PI] };
const GEST = { dj: 'ogt_scratch', mc: 'ogt_mc', hype: 'ogt_hype', breaker: 'dance' };
function addProps(st0, role) { try { const R = st0.R, s = st0.s;
  if (role === 'dj') { const hp = R.rest[R.I.head], band = new THREE.Mesh(new THREE.TorusGeometry(.105 * s, .012 * s, 6, 18, Math.PI), mat(0x1a1a1e, null, 0, { roughness: .4 })); band.position.set(hp.x, hp.y + .03 * s, hp.z - .01 * s); R.attach('head', band);
    for (const sd of [-1, 1]) { const cup = new THREE.Mesh(CYL, mat(0x1a1a1e, null, 0, { roughness: .4 })); cup.scale.set(.045 * s, .03 * s, .045 * s); cup.rotation.z = Math.PI / 2; cup.position.set(hp.x + sd * .1 * s, hp.y + .01 * s, hp.z - .01 * s); R.attach('head', cup) } }
  if (role === 'mc') { const h = R.rest[R.I.handR], mic = new THREE.Group(), body = new THREE.Mesh(CYL, mat(0x1a1a1e, null, 0, { metalness: .5, roughness: .4 })), ball = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat(0x9a9ca2, null, 0, { metalness: .8, roughness: .35 }));
    body.scale.set(.018 * s, .16 * s, .018 * s); ball.scale.setScalar(.03 * s); ball.position.y = .09 * s; mic.add(body); mic.add(ball); mic.position.set(h.x, h.y + .03 * s, h.z + .02 * s); R.attach('handR', mic) }
  if (role === 'mc' || role === 'dj') { const ch = R.rest[R.I.chest] || R.rest[R.I.neck], chain = new THREE.Mesh(new THREE.TorusGeometry(.09 * s, .008 * s, 6, 20), mat(0xd8b04a, null, 0, { metalness: 1, roughness: .25 })); chain.rotation.x = Math.PI / 2 - .5; chain.position.set(ch.x, ch.y + .1 * s, ch.z + .05 * s); R.attach(R.I.chest != null ? 'chest' : 'neck', chain) }
} catch (e) { } }
function spawnCrew(B) {
  dropCrew(B); const ids = B.lineup = OG.lineup(B.vi || 0), W = B.W;
  ids.forEach((id, k) => { const c = CREW[id], rp = ROLEPOS[c.role], [wx, wz] = B.toW(rp[0], rp[2]);
    try { const act = C.softActor('human', 7700 + k * 97 + id.length * 13, { look: Object.assign({ shadow: true }, c.look), shadow: true, beat: () => OG.beat(), name: c.n }), h = new THREE.Group(); h.add(act.root);
      h.position.set(wx, B.y + rp[1], wz); h.rotation.y = B.ry + rp[3]; W.ctx.group.add(h); act.root.userData.ogt = { top: TABLE + .02, off: k * .02 };
      const A0 = act.actor; if (A0.ctrl) A0.ctrl.mode = GEST[c.role]; addProps(A0.st || (act.root.userData && act.root.userData.st), c.role);
      B.crew.push({ id, role: c.role, h, actor: A0 }); OG.stats.crew++ } catch (e) { console.warn('og_turntablists: crew', id, e) } });
  /* the dancing crowd (instanced, 2-5 draw calls) */
  const F = AV.LW && AV.LW.fest, q = (W.ctx && W.ctx.q) || 0, n = KINDS[B.v.kind].crowd[Math.min(2, q)];
  if (F && F.crowd && n) { const [cx, cz] = B.toW(0, 6.4); try { B.crowd = F.crowd(W, cx, cz, 4.6, n, PAL.concat([0xf0ece4, 0x2a2a2e, 0x8a3ad8])) } catch (e) { B.crowd = null } }
}
function dropCrew(B) { for (const m of B.crew) { m.h.parent && m.h.parent.remove(m.h); m.h.traverse(o => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose() }) } B.crew = [];
  if (B.crowd) { for (const [im] of B.crowd.parts) im.parent && im.parent.remove(im); B.crowd = null } }
function teardown(B) { dropCrew(B); B.g.parent && B.g.parent.remove(B.g); const i = B.W.T.indexOf(B.t); if (i >= 0) B.W.T.splice(i, 1) }

/* ---------- where: anchor each venue on free ground near its landmark ---------- */
function freeSpot(W, x, z, r, rmax) { for (let d = 0; d <= (rmax || 24); d += 1.5) for (let k = 0, n = Math.max(1, Math.round(d * 4)); k < n; k++) { const a = k / n * TAU, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
  if (W.surface(px, pz) == null) continue; let ok = true; for (const [ox, oz] of [[0, 0], [-3, -1], [3, -1], [0, -2.6], [0, 4], [-3, 5], [3, 5]]) { if (!AV.isFree(W, px + ox, pz + oz, .6)) { ok = false; break } } if (ok && !W.T.some(t => Math.hypot(t.x - px, t.z - pz) < 3)) return [px, pz] } return null }
/* face the stage toward the open side: sample the free ground around the spot */
function openYaw(W, x, z) { let best = 0, bs = -1; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, dx = Math.sin(a), dz = Math.cos(a); let s = 0; for (let r = 2; r <= 12; r += 2) if (AV.isFree(W, x + dx * r, z + dz * r, .5)) s++; if (s > bs) { bs = s; best = a } } return best }
function anchor(W, v) {
  const nm = p => (p.id || '') + ' ' + (Array.isArray(p.name) ? p.name.join(' ') : p.name || '');
  let a = null;
  if (v.at) a = v.at;
  if (!a && v.trig) { const t = W.T.find(t => { try { return v.trig.test(typeof t.label === 'function' ? t.label() : String(t.label)) } catch (e) { return false } }); if (t) a = { x: t.x, z: t.z } }
  if (!a && v.near) { const p = (W.places || []).find(p => v.near.test(nm(p))); if (p) a = { x: p.x, z: p.z } }
  if (!a) return null;
  const sp = a.exact ? [a.x, a.z] : freeSpot(W, a.x + (a.dx || 0), a.z + (a.dz || 0), 3, 30); if (!sp) return null;
  return { x: sp[0], z: sp[1], ry: a.ry != null ? a.ry : openYaw(W, sp[0], sp[1]) };
}
function buildWorld(W) {
  if (AV.W !== W || !W.ctx) return; VEN.forEach((v, vi) => { if (v.w !== W.id || BUILT.some(b => b.v === v)) return; try { const a = anchor(W, v); if (!a) { OG.stats.noSpot = (OG.stats.noSpot || '') + v.id + ' '; return } const B = build(W, v, a.x, a.z, a.ry); B.vi = vi; BUILT.push(B) } catch (e) { console.warn('og_turntablists: venue', v.id, e); OG.stats.err = String(e) } });
}
/* festivals: a turntablism tent beside whatever festival is on in this world */
function festSync(W) {
  const F = AV.LW && AV.LW.fest, live = F && F.live && F.live.W === W ? F.live : null, have = BUILT.find(b => b.v.kind === 'festival');
  if (have && (!live || have.v.fest !== live.id)) { teardown(have); BUILT = BUILT.filter(b => b !== have) }
  if (!live || BUILT.some(b => b.v.kind === 'festival')) return;
  const pts = (live.crowds[0] && live.crowds[0].pts) || []; if (!pts.length) return; let cx = 0, cz = 0; pts.forEach(p => { cx += p[0]; cz += p[1] }); cx /= pts.length; cz /= pts.length;
  const D = AV.fest.LIST[live.id] || {}, v = { id: 'fest_' + live.id, w: W.id, kind: 'festival', fest: live.id, n: L('Turntablism tent', 'Carpa de turntablism'), tag: D.n ? L('at ' + D.n[0], 'en ' + D.n[1]) : L('festival', 'festival'), h: [0, 0] };
  let sp = null; for (let r = 16; r <= 56 && !sp; r += 4) { for (let k = 0; k < 16 && !sp; k++) { const a = k / 16 * TAU, s0 = freeSpot(W, cx + Math.cos(a) * r, cz + Math.sin(a) * r, 3, 3); if (s0) sp = s0 } } if (!sp) { OG.stats.festNoSpot = live.id; return }
  const B = build(W, v, sp[0], sp[1], Math.atan2(cx - sp[0], cz - sp[1])); B.vi = 3; BUILT.push(B); OG.stats.festival++;
}

/* ======================= per-frame: choose what plays, spatialise, animate ======================= */
let acc = 0, accSlow = 0;
const NEAR = 30, EAR = 55;   /* master 4.0: a venue is at full level within NEAR m and silent beyond EAR m (Canal Square's stage is 78 m from the Crate Cellar) */
function frame(dt0) {
  if (!AV.running || !AV.W) return; const dt = Math.min(.1, dt0 > 0 ? dt0 : 1 / 60), P = AV.P, now = AV.now(), dtF = clamp(now - (OG.lastT || now), 0, .5); OG.lastT = now; acc += dt; accSlow += dt;
  /* 1. venues: liveness, crew in / out, nearest live one */
  let best = null, bd = 1e9; OG.anyLive = false;
  for (const B of BUILT) { if (B.W !== AV.W) continue; const live = OG.isLive(B.v), [sx, sz] = B.toW(0, -.2); B.near = Math.hypot(P.x - sx, P.z - sz);
    if (live) OG.anyLive = true;
    if (accSlow > 1) { const want = live && B.near < 120; if (want && !B.crew.length) spawnCrew(B); else if (!want && B.crew.length) dropCrew(B) }
    if (live && B.near < bd) { bd = B.near; best = B } }
  /* 2. what should the one player play? radio (riding) > nearest live venue (within earshot) > nothing */
  let w = null, ctx = null;
  if (A.on && !A.hold) { if (R.inVehicle()) { const r = R.want(); if (r) { w = r; ctx = { kind: 'radio' } } }
    /* master 4.0: a venue is heard within EAR m only, and it yields while the world track already plays this same set (e.g. a 4.1
       hip-hop night at Pineapple Express): two copies of one recording at two positions were out of sync */
    const dup = A.track && A.track.active && A.track.key === 'og_turntablists';
    if (!w && best && best.near < EAR && !OG.missing && !dup) { w = { key: 'venue:' + best.v.id, file: FILE }; ctx = { kind: 'venue', B: best } } }
  /* switching = fade the current source out (0.4 s), then load the next one where it was left and fade it in */
  const same = w && SRC.cur && SRC.cur.key === w.key;
  if (same) { SRC.ctx = ctx; SRC.fade = Math.min(1, SRC.fade + dtF / .8) } else if (SRC.cur) { SRC.fade -= dtF / .4; if (SRC.fade <= 0) { SRC.fade = 0; setSource(w); SRC.ctx = ctx } } else if (w) { setSource(w); SRC.ctx = ctx }
  ctx = SRC.ctx; OG.ctx = SRC.cur ? ctx : null;
  /* 3. gains: spatial at the speakers + a bed on the floor + reverb, or the radio path; the world music ducks under it */
  let duck = 0; const e = SRC.el;
  if (SRC.cur && e && ctx) { if (e.paused && SRC.ready && !SRC.blocked) play();
    const K = ctx && ctx.B ? KINDS[ctx.B.v.kind] : null, d = ctx && ctx.B ? ctx.B.near : 0, far = ctx && ctx.kind === 'venue' ? clamp(1 - (d - NEAR) / (EAR - NEAR), 0, 1) : 1;
    const g = SRC.fade * far * (ctx && ctx.kind === 'radio' ? .8 : 1) * (ctx && ctx.kind === 'venue' && OG.yieldTo ? 1 - clamp(OG.yieldTo() || 0, 0, 1) : 1);   /* 5.0: a closer screen / cinema / karaoke (js/m5_core.js priority mixer) takes over */
    if (SRC.graph) { const t = A.ctx.currentTime, set = (n, v) => n.gain.setTargetAtTime(v, t, .12);
      if (ctx && ctx.kind === 'venue') { const B = ctx.B, [sx, sz] = B.toW(0, -.2), p = SRC.pan; if (p.positionX) { p.positionX.value = sx; p.positionY.value = B.y + 2.2; p.positionZ.value = sz } else p.setPosition(sx, B.y + 2.2, sz);
        const close = clamp(1 - (d - 5) / 22, 0, 1); set(SRC.posG, 1); set(SRC.bedG, .32 * close); set(SRC.radG, 0); set(SRC.wetG, K.wet * (.4 + .6 * close)); set(SRC.out, g * .95) }
      else { set(SRC.posG, 0); set(SRC.bedG, 0); set(SRC.wetG, 0); set(SRC.radG, 1); set(SRC.out, g) } }
    else { const S = AV.S.set, mv = A.mute ? 0 : (S.vm == null ? .8 : S.vm), near = ctx && ctx.kind === 'venue' ? Math.min(1, 7 / Math.max(7, 7 + 1.15 * (d - 7))) : 1; e.volume = clamp(mv * g * near, 0, 1) }
    duck = (ctx && ctx.kind === 'radio' ? 1 : far * (OG.yieldTo ? 1 - clamp(OG.yieldTo() || 0, 0, 1) : 1)) * SRC.fade;   /* master 4.0: the world music ducks exactly as much as the set is heard (was 1.35 - d/45: both played between ~30 and 95 m) */
    /* dancers, stage lights and the band beat follow the set while it dominates */
    if (duck > .5 && SRC.cur.file === FILE) { A.bpm = OG.bpmAt(e.currentTime || 0); A.beat = OG.beat() }
    if (accSlow > 1 && SRC.ready) remember() }
  OG.duck = duck;
  analyse(Math.max(dt, dtF));
  /* 4. stage animation (only near you) */
  for (const B of BUILT) { if (B.W !== AV.W || B.near > 140) continue; animate(B, dt, now) }
  /* 5. catch a set: a minute and a half near a live set -> +music rep, once per venue per day */
  if (best && best.near < 28 && OG.playing() && ctx && ctx.B === best) { best.seenAcc += dt; if (best.seenAcc > 90) { const o = st(), key = AV.S.day + ':' + best.v.id; best.seenAcc = -1e9; if (!o.seen[key]) { o.seen[key] = 1; const S = AV.S; S.rep = S.rep || { barrio: 0, business: 0, music: 0 }; S.rep.music = Math.min(100, (S.rep.music || 0) + 1); AV.vitals && AV.vitals.add(0, 6); OG.stats.caught = (OG.stats.caught || 0) + 1; AV.save && AV.save(); AV.toast && AV.toast('🎧 ' + tr('You caught the OG Turntablists at ', 'Viste a los OG Turntablists en ') + say(best.v.n) + '. +' + tr('music rep', 'reputación musical')) } } }
  if (accSlow > 1) { accSlow = 0; crowdDance() }
  R.ui();
}
function animate(B, dt, now) {
  const P = B.P, live = OG.isLive(B.v), pulse = live ? RX.pulse : 0, bt = OG.beat(), cu = OG.cut(bt), hue = RX.hue;
  for (const p of P.platters) { p.a += dt * (live ? 3.49 : 0); p.g.rotation.y = -(p.a + (live && p.scratch && cu.mode !== 'mix' ? cu.rec * .9 : 0)) }
  if (P.fader) P.fader.position.x = live ? cu.xf * .1 : 0;
  for (const c of P.cones) c.m.position.z = c.z0 + pulse * .045;
  P.beams.forEach(b => { const col = PAL[(b.i + hue) % 5]; b.m.material.color.setHex(col); b.m.material.opacity = live ? .05 + pulse * .22 + RX.level * .05 : 0; b.m.visible = live; b.p.rotation.x = .5 + Math.sin(now * .7 + b.i) * .25; b.p.rotation.z = Math.sin(now * .45 + b.i * 1.7) * .45 });
  P.lamps.forEach((l, i) => { l.material.emissive.setHex(PAL[(i + hue) % 5]); l.material.emissiveIntensity = live ? .6 + pulse * 2.4 : .15 });
  for (const l of P.leds) { l.material.emissive.setHex(PAL[hue % 5]); l.material.emissiveIntensity = live ? .5 + pulse * 2 : .2 }
  if (P.glow) { P.glow.visible = live; P.glow.material.color.setHex(PAL[(hue + 2) % 5]); P.glow.material.opacity = .08 + pulse * .3 }
  if (P.bulbs) P.bulbs.forEach((b, i) => b.material.emissiveIntensity = 1 + (live ? Math.sin(now * 2 + i) * .3 + pulse * .6 : 0));
  if (B.near < 75) for (const m of B.crew) { try { m.actor.update ? m.actor.update(dt) : m.actor.mixer && m.actor.mixer.update(dt) } catch (e) { } }
  /* instanced crowd: everyone hops on the kick, arms-up people a bit more */
  if (B.crowd && B.near < 70 && (B.ca = (B.ca || 0) + dt) > .05) { B.ca = 0; for (const [im, list] of B.crowd.parts) { list.forEach((p, i) => { const hop = (pulse * (p[5] ? .22 : .14) + Math.abs(Math.sin((bt + p[4]) * Math.PI)) * .05) * (.6 + p[4] * .6), sw = Math.sin(now * 2.2 + p[4] * 6) * .2;
      _q.setFromEuler(_e.set(0, p[3] + sw, Math.sin(bt * Math.PI + p[4] * 3) * .06)); _v.set(p[0], p[2] + hop, p[1]); _m.compose(_v, _q, _s); im.setMatrixAt(i, _m) }); im.instanceMatrix.needsUpdate = true } }
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new V3(), _s = new V3(1, 1, 1), _m = new THREE.Matrix4();
function crowdDance() { const W = AV.W; if (!W) return; for (const B of BUILT) { if (!OG.isLive(B.v) || B.near > 90) continue; const [cx, cz] = B.toW(0, 5); for (const t of W.T) { const b = t.being; if (!b || !b.h) continue; if (Math.hypot(b.h.position.x - cx, b.h.position.z - cz) < 16) b.danceUntil = AV.now() + 2.5 } } }
AV.frameFns.push(frame);
(AV.media = AV.media || { active: [], frames: [], screens: [] }).ducks = (AV.media.ducks || []).concat([() => OG.duck]);

/* ======================= panel + gig guide ======================= */
OG.panel = function (B) {
  const v = B.v, live = OG.isLive(v), ids = B.lineup || OG.lineup(B.vi || 0), here = SRC.cur && SRC.cur.key === 'venue:' + v.id, pos = st().pos['venue:' + v.id];
  let h = '<b>🎧 OG Turntablists · ' + esc(say(v.n)) + '</b><div class="note">' + esc(say(v.tag)) + ' · ' + hoursTxt(v) + '<br>' + (live ? '🔴 ' + tr('LIVE NOW', 'EN DIRECTO') : tr('Not playing right now.', 'Ahora no hay sesión.')) + '</div>';
  h += '<div class="note"><b>' + tr(live ? 'On stage' : 'Next line-up', live ? 'En el escenario' : 'Próximo cartel') + '</b><br>' + ids.map(id => '<b>' + esc(CREW[id].n) + '</b> — ' + esc(say(CREW[id].bio))).join('<br>') + '</div>';
  h += '<div class="note">♪ ' + esc(TITLE) + (OG.missing ? '<br>⚠ ' + tr('The recording is not on this machine (it stays on the owner\'s laptop).', 'La grabación no está en este equipo (está en el portátil del propietario).') : '<br>' + (here ? tr('Playing: ', 'Sonando: ') + fmt(OG.time()) + ' / ' + fmt(OG.dur) : pos ? tr('You left this set at ', 'Dejaste esta sesión en ') + fmt(pos) + tr(': it picks up there.', ': sigue desde ahí.') : tr('The whole set, uncut.', 'La sesión entera, sin cortes.'))) + '</div>';
  h += '<div class="note">' + tr('Also on the car radio: TURNTABLISM FM (N while riding).', 'También en la radio del coche: TURNTABLISM FM (N mientras conduces).') + '</div><div class="row"><button data-close>' + tr('Done', 'Listo') + '</button></div>';
  AV.panel('cmp', h);
};
OG.guideHtml = () => '<div class="note"><b>🎧 OG Turntablists</b> · ' + tr('underground hip-hop DJ collective', 'colectivo de DJs de hip-hop underground') + '<br>' + VEN.map((v, i) => (OG.isLive(v) ? '🔴 ' : '') + esc(say(v.n)) + ' (' + esc(AV.worldDefs && AV.worldDefs[v.w] && AV.worldDefs[v.w].name || v.w) + ') ' + hoursTxt(v) + ' · ' + OG.lineup(i).map(id => CREW[id].n).join(', ')).join('<br>') + '<br>' + tr('+ a turntablism tent at every festival', '+ una carpa de turntablism en cada festival') + '</div>';
addEventListener('load', () => { const FE = AV.fest; if (FE && FE.guideHtml && !FE.guideHtml.__ogt) { const g0 = FE.guideHtml; FE.guideHtml = function () { return OG.guideHtml() + g0.apply(this, arguments) }; FE.guideHtml.__ogt = 1 } });

/* ======================= world hooks ======================= */
const prevEnter = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (prevEnter) prevEnter(W);
  remember(); setSource(null); for (const B of BUILT) { try { dropCrew(B) } catch (e) { } } BUILT = []; if (!W || !W.ctx) return;
  setTimeout(() => { if (AV.W !== W) return; buildWorld(W); try { festSync(W) } catch (e) { } }, 3200);
  W.ctx.upd.push(() => { const n = AV.now(); if (n - (W.__ogtF || 0) > 2) { W.__ogtF = n; try { festSync(W) } catch (e) { } } });
  W.ctx.leave.push(() => { remember(); for (const B of BUILT) dropCrew(B); BUILT = []; AV.save && AV.save() }) };
OG.built = () => BUILT;
OG.rebuild = () => { for (const B of BUILT) teardown(B); BUILT = []; buildWorld(AV.W); festSync(AV.W) };
})(window.AV);
