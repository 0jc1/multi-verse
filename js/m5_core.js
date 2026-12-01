/* APEVERSE 5.0 media - m5_core.js : the sound foundation for music, cinema and video everywhere.
   Built ON TOP of audio.js / audio2.js / media.js / og_turntablists.js / w41_kit.js; nothing there is rebuilt (Jungle Dub's album and
   spatial set are untouched).
   1. Output stage: A.tone -> leveller (gentle compressor: quiet masters come up, loud WAV sets do not clip) -> master volume -> speakers.
   2. Volumes: Master (S.set.vmaster), Music (S.set.vm), Ambience (S.set.va, audio2), Video & cinema (S.set.vvid, its own bus).
      Music sits higher in the mix (A.MUSIC_GAIN .55 -> .8): it was measured as the quiet part of the mix.
   3. Mute is saved (S.set.mute) and SHOWN: a badge says "Sound muted - M", "Music off", "Music volume 12 %" (the DJ booth's MASTER
      fader is the global music volume, so a booth set can leave every world quiet) or "Click to enable sound" (browser autoplay).
      Click the badge to fix it. The audio context is resumed after tab switches / device changes.
   4. Priority mixer AV.m5.mix: sources (video screens, cinemas, karaoke) say where they are, how far they carry and how important
      they are. The nearest/most important one takes the sound, with hysteresis (no flapping between two venues), competing music
      fades out (world track, 4.1 venue sets, OG Turntablists venues), ambience stays. Leaving brings the old music back.
   5. The owner's long recordings (Desktop\apeverse via assets/library) become playlists: house sets, the reggae-dub mix, the Serato 134
      hip-hop mix, the experimental set and ZtonedApe's songs (audio of the music videos). They fill the 4.1 genre slots that still used
      procedural music, and appear as car-radio stations (og_turntablists.js lists every playlist).
   API: AV.m5.mix.add({ id, x, z, near, far, prio, on(), gain(v) }) / remove(src) / dom  -  AV.m5.videoBus  -  AV.m5.lib(id)  -  AV.m5.state() */
'use strict';
(function (AV) {
const tr = AV.tr, M5 = AV.m5 = { stats: { switches: 0, unlock: 0, resumes: 0 }, lists: {} };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, A = () => AV.audio;
const set = () => { const S = AV.S && AV.S.set; if (!S) return {}; if (S.vmaster == null) S.vmaster = 1; if (S.vvid == null) S.vvid = .9; return S };

/* ======================= 1. output stage ======================= */
let out = null;
function initOut() {
  const a = A(); if (out || !a || !a.ok || !a.ctx || !a.tone) return !!out; const c = a.ctx;
  try {
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = .02; comp.release.value = .35;
    const make = c.createGain(); make.gain.value = 1.35; const vol = c.createGain(); const lim = c.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .12;
    a.tone.disconnect(); a.tone.connect(comp); comp.connect(make); make.connect(vol); vol.connect(lim); lim.connect(c.destination);
    const vb = c.createGain(); vb.connect(a.tone);   /* video & cinema bus (own volume), mixed before the leveller like everything else */
    const an = c.createAnalyser(); an.fftSize = 2048; lim.connect(an);
    out = { comp, make, vol, lim, an, buf: new Float32Array(2048) }; M5.videoBus = vb; a.MUSIC_GAIN = .8;
    const av0 = a.applyVol; a.applyVol = function () { const r = av0.apply(this, arguments); try { M5.applyVol() } catch (e) { } return r };   /* every volume change (DJ booth fader, M, settings) refreshes the badge */
    a.applyVol(); return true;
  } catch (e) { console.warn('m5 output stage', e); return false }
}
M5.applyVol = function () { const S = set(), a = A(); if (!out || !a || !a.ctx) return; const t = a.ctx.currentTime; out.vol.gain.setTargetAtTime(a.mute ? 0 : clamp(S.vmaster, 0, 1.5), t, .05); M5.videoBus.gain.setTargetAtTime(clamp(S.vvid, 0, 1.5), t, .05); badge() };
/* loudness of what you hear (RMS dBFS, after the leveller) - tests and the F3 overlay */
M5.level = () => { if (!out) return -120; out.an.getFloatTimeDomainData(out.buf); let s = 0; for (const v of out.buf) s += v * v; const r = Math.sqrt(s / out.buf.length); return r > 1e-6 ? 20 * Math.log10(r) : -120 };

/* ======================= 3. mute / volume / unlock badge ======================= */
let bEl = null;
function badge() {
  if (!bEl) { bEl = document.createElement('div'); bEl.id = 'm5Badge'; bEl.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:60;padding:5px 12px;border-radius:14px;background:rgba(20,8,36,.88);color:#ffd84a;font:600 13px system-ui,sans-serif;cursor:pointer;display:none;border:1px solid #ffd84a;box-shadow:0 2px 10px rgba(0,0,0,.4)'; bEl.onclick = fixSound; document.body.appendChild(bEl) }
  const a = A(), S = set(); if (!a || !AV.running) { bEl.style.display = 'none'; return }
  let msg = '', why = '';
  if (a.ok && a.ctx && a.ctx.state !== 'running') { msg = '🔈 ' + tr('Click to enable sound', 'Haz clic para activar el sonido'); why = 'locked' }
  else if (a.mute) { msg = '🔇 ' + tr('Sound muted - press M or click', 'Sonido silenciado - pulsa M o haz clic'); why = 'mute' }
  else if (!a.on) { msg = '🎵 ' + tr('Music is off - click to turn it on', 'Música apagada - clic para activarla'); why = 'off' }
  else if ((S.vm != null && S.vm < .25) || S.vmaster < .25) { msg = '🔉 ' + tr('Music volume ', 'Volumen de música ') + Math.round(100 * Math.min(S.vm == null ? 1 : S.vm, S.vmaster)) + '% - ' + tr('click to restore', 'clic para restaurar'); why = 'low' }
  bEl.textContent = msg; bEl.dataset.why = why; bEl.style.display = msg ? 'block' : 'none'; M5.stats.badge = why;
}
function fixSound() { const a = A(), S = set(); if (!a) return; if (a.ctx && a.ctx.state !== 'running') { a.ctx.resume(); M5.stats.unlock++ }
  if (a.mute) { a.mute = false; S.mute = false } if (!a.on) { a.on = true; S.music = true; try { a.track && a.track.resume() } catch (e) { } }
  if (S.vm != null && S.vm < .25) S.vm = .8; if (S.vmaster < .25) S.vmaster = 1; a.applyVol(); M5.applyVol(); AV.save && AV.save(); AV.toast && AV.toast('🔊 ' + tr('Sound restored', 'Sonido restaurado')) }
M5.fixSound = fixSound;
/* mute is saved and restored with the game */
const tm0 = AV.toggleMute; AV.toggleMute = function () { const r = tm0 && tm0.apply(this, arguments); const a = A(); if (a) set().mute = !!a.mute; M5.applyVol(); AV.save && AV.save(); return r };
/* autoplay unlock + recovery (tab switch, Bluetooth headphones, laptop sleep) */
function resume() { const a = A(); if (a && a.ctx && a.ctx.state !== 'running' && a.ctx.state !== 'closed') { a.ctx.resume().then(() => { M5.stats.resumes++; badge() }).catch(() => { }) } }
['pointerdown', 'keydown', 'touchstart'].forEach(e => addEventListener(e, resume, true));
document.addEventListener('visibilitychange', () => { if (!document.hidden) resume() });

/* ======================= 2. settings panel: master + video volume, mute ======================= */
const tog0 = AV.toggleSettings; AV.toggleSettings = function () {
  tog0.apply(this, arguments); const p = AV.$('set'); if (!p || p.style.display !== 'block' || AV.$('m5mix')) return; const S = set(), a = A(), close = p.querySelector('[data-close]');
  const row = (id, lab, v, max) => '<p>' + lab + ' <input id="' + id + '" type="range" min="0" max="' + (max || 1) + '" step=".05" value="' + v + '"> <span id="' + id + 'v">' + Math.round(v * 100) + '%</span></p>';
  const box = document.createElement('div'); box.id = 'm5mix';
  box.innerHTML = '<b>' + tr('Volume (5.0)', 'Volumen (5.0)') + '</b>' + row('m5Vmaster', tr('Master', 'General'), S.vmaster, 1.5) + row('m5Vm', tr('Music', 'Música'), S.vm == null ? .8 : S.vm) + row('m5Vvid', tr('Video & cinema', 'Vídeo y cine'), S.vvid) +
    '<p><label><input type="checkbox" id="m5Mute"' + (a && a.mute ? ' checked' : '') + '> ' + tr('Mute everything (M)', 'Silenciar todo (M)') + '</label> <button id="m5Reset">' + tr('Reset levels', 'Restablecer') + '</button></p>';
  close ? p.insertBefore(box, close) : p.appendChild(box);
  const bind = (id, k, after) => { const el = AV.$(id); el.oninput = () => { S[k] = +el.value; AV.$(id + 'v').textContent = Math.round(S[k] * 100) + '%'; after && after(); a && a.applyVol(); M5.applyVol(); AV.save && AV.save() } };
  bind('m5Vmaster', 'vmaster'); bind('m5Vm', 'vm'); bind('m5Vvid', 'vvid');
  AV.$('m5Mute').onchange = e => { if (a) { a.mute = e.target.checked; S.mute = a.mute; a.applyVol(); M5.applyVol(); AV.save && AV.save() } };
  AV.$('m5Reset').onclick = () => { S.vmaster = 1; S.vm = .8; S.vvid = .9; S.va = .8; if (a) { a.mute = false; S.mute = false; a.applyVol() } M5.applyVol(); AV.save && AV.save(); AV.toggleSettings(); AV.toggleSettings() };
};

/* ======================= 4. priority mixer ======================= */
const MIX = M5.mix = { srcs: [], dom: null, domP: 0, pend: null, pendT: 0, hold: .7 };
MIX.add = s => { s.p = 0; s.g = 0; s.world = s.world || (AV.W && AV.W.id); MIX.srcs.push(s); return s };
MIX.remove = s => { MIX.srcs = MIX.srcs.filter(x => x !== s); if (MIX.dom === s) MIX.dom = null; try { s.gain && s.gain(0) } catch (e) { } };
MIX.clearWorld = () => { for (const s of MIX.srcs) try { s.gain && s.gain(0) } catch (e) { } MIX.srcs = []; MIX.dom = null; MIX.domP = 0 };
/* the OG Turntablists venue and the 4.1 venue sets count as competing music: a stronger source here makes them yield */
let lastNow = performance.now();
MIX.frame = function () {
  const now = performance.now(), dt = clamp((now - lastNow) / 1000, 0, .5); lastNow = now; const P = AV.P; if (!P || !AV.W) return;
  let best = null, bs = 0;
  for (const s of MIX.srcs) { let on = false; try { on = !s.on || s.on() } catch (e) { }
    const d = Math.hypot(P.x - s.x, P.z - s.z), near = s.near || 6, far = Math.max(near + 1, s.far || 20);
    s.d = d; s.p = on ? clamp((far - d) / (far - near), 0, 1) : 0; s.p = s.p * s.p * (3 - 2 * s.p); s.score = s.p * (s.prio || 1);
    if (s.score > bs) { bs = s.score; best = s } }
  /* hysteresis: a challenger must be clearly stronger for 0.7 s; the current source keeps the sound while it is still audible */
  const cur = MIX.dom && MIX.srcs.includes(MIX.dom) ? MIX.dom : null;
  if (!cur) { MIX.dom = best && bs > .02 ? best : null; MIX.pend = null }
  else if (best !== cur) { if (cur.score < .02 || (best && bs > cur.score * 1.3 + .08)) { if (MIX.pend !== best) { MIX.pend = best; MIX.pendT = 0 } MIX.pendT += dt; if (MIX.pendT >= (cur.score < .02 ? 0 : MIX.hold)) { MIX.dom = best && bs > .02 ? best : null; MIX.pend = null; M5.stats.switches++ } } else MIX.pend = null }
  else MIX.pend = null;
  const D = MIX.dom; MIX.domP = D ? D.p : 0;
  for (const s of MIX.srcs) { const tg = s === D ? s.p : 0; s.g += clamp(tg - s.g, -dt / .6, dt / .45); try { s.gain && s.gain(s.g) } catch (e) { } }
};
M5.duck = () => MIX.dom ? MIX.dom.g : 0;
(AV.media = AV.media || { active: [], frames: [], screens: [] }).ducks = (AV.media.ducks || []).concat([() => M5.duck()]);
/* OG Turntablists venues yield to a stronger nearby source (hook in og_turntablists.js) */
function hookOgt() { if (AV.ogt && !AV.ogt.yieldTo) AV.ogt.yieldTo = () => MIX.dom ? MIX.dom.g : 0 }

/* ======================= 5. the owner's long recordings as playlists ======================= */
const LIB = 'assets/library/', enc = p => LIB + p.split('/').map(encodeURIComponent).join('/');
const CAT = () => AV.CATALOG || [];
M5.lib = id => CAT().find(c => c.id === id);
function tracksWhere(fn, titleFn) { return CAT().filter(fn).map(c => ({ file: c.file.startsWith(LIB) ? enc(c.file.slice(LIB.length)) : c.file, title: titleFn ? titleFn(c) : c.title, dur: c.dur, cat: c.id })) }
const ZMV = c => c.kind === 'music_video' && c.artist === 'ZtonedApe' && /library/.test(c.file);
M5.PLAYLISTS = {
  m5_house: { name: 'House Nation - house mega-mix sets', bpm: 124, test: c => c.kind === 'dj_set' && /house/.test(c.genre) },
  m5_dubmix: { name: 'Roots Dub FM - the reggae-dub mix', bpm: 74, test: c => c.kind === 'dj_set' && /reggae/.test(c.genre) },
  m5_hiphop_mix: { name: 'Hip-Hop 134 - the Serato 134 mix', bpm: 92, test: c => c.kind === 'dj_set' && /Serato Recording 134/i.test(c.file) },
  m5_experimental: { name: 'Wake n Bake - experimental set', bpm: 80, test: c => c.kind === 'dj_set' && /experimental/.test(c.genre) },
  m5_ztonedape: { name: 'ZtonedApe Radio - the songs from the music videos', bpm: 90, test: c => ZMV(c) && !/christmas|alejo_ai_video/i.test(c.file) },
  m5_jazzhop: { name: 'Jazz-hop & chants (ZtonedApe short music art)', bpm: 88, test: c => c.kind === 'music_art' && /jazz|harp|sax|chant|swing/i.test(c.file + c.genre) && (c.dur || 0) > 15 },
  m5_psych: { name: 'Psychedelic grooves (ZtonedApe)', bpm: 86, test: c => (ZMV(c) && /trippy|cosmic|dimensional|visions|metamorphic|elevated|wonderland|hazy/i.test(c.file)) || (c.kind === 'music_art' && /psychedelic/.test(c.genre) && (c.dur || 0) > 20) },
  m5_xmas: { name: 'Hip-hop Christmas (ZtonedApe)', bpm: 90, test: c => /christmas|xmas_hip_hop/i.test(c.file) && c.kind !== 'promo', noRadio: true }
};
/* which 4.1 genre slots each list fills (only slots that had no recording) */
const FILL = { w41_house: ['m5_house'], w41_electronic: ['m5_house'], w41_psych: ['m5_psych', 'm5_experimental'], w41_jazz: ['m5_jazzhop'], w41_hiphop: ['m5_ztonedape', 'm5_hiphop_mix'] };
let libChecked = false;
function buildLists() {
  if (libChecked || !AV.MUSIC) return; libChecked = true;
  /* only if the library is really on this machine (one small file is enough to know) */
  const probe = CAT().find(c => /library/.test(c.file) && c.kind === 'music_art'); if (!probe) return;
  fetch(enc(probe.file.slice(LIB.length)), { method: 'HEAD' }).then(r => { if (!r.ok) { M5.stats.library = 'missing'; return }
    M5.stats.library = 'ok';
    for (const [k, def] of Object.entries(M5.PLAYLISTS)) { const tracks = tracksWhere(def.test); if (!tracks.length) continue; AV.MUSIC[k] = { name: def.name, bpm: def.bpm, shuffle: true, tracks, m5: 1 }; M5.lists[k] = tracks.length; if (def.noRadio && AV.ogt && AV.ogt.radio) AV.ogt.radio.skip[k] = 1 }
    for (const [slot, ks] of Object.entries(FILL)) { const tr2 = [].concat(...ks.map(k => (AV.MUSIC[k] || {}).tracks || [])); if (!tr2.length) continue; const ex = AV.MUSIC[slot];
      if (ex && ex.tracks && ex.tracks.length && !ex.m5) { ex.tracks = ex.tracks.concat(tr2.filter(t => !ex.tracks.some(o => o.file === t.file))) } else AV.MUSIC[slot] = { name: (AV.MUSIC[ks[0]] || {}).name || slot, bpm: (AV.MUSIC[ks[0]] || {}).bpm || 100, shuffle: true, tracks: tr2, w41: 1, m5: 1 } }
    /* the 4.1 radio list mirrors (w41_*) would duplicate stations: hide them from the car radio */
    if (AV.ogt && AV.ogt.radio) for (const k in AV.MUSIC) if (/^w41_/.test(k)) AV.ogt.radio.skip[k] = 1;
  }).catch(() => { M5.stats.library = 'missing' });
}
/* never the same track twice in a row on shuffle lists, and avoid repeating the last few (audio.js picks randomly) */
function antiRepeat() { const T = A() && A().track; if (!T || T.__m5r) return; T.__m5r = 1; const hist = []; const ld = T.load; T.load = function (i) { const L = T.list; if (L && L.shuffle && L.tracks.length > 3) { const n = L.tracks.length; let k = 0; while (hist.includes(L.tracks[i % n].file) && k++ < n) i++ } const r = ld.call(T, i); if (T.list && T.list.tracks[T.i]) { hist.push(T.list.tracks[T.i].file); if (hist.length > Math.min(5, Math.floor((T.list.tracks.length || 2) / 2))) hist.shift() } return r } }

/* ======================= world transitions ======================= */
/* core.js calls AV.media.resetScreens() when it leaves a world, BEFORE the next one is built: release every source there */
M5.onLeave = []; if (AV.media && AV.media.resetScreens) { const rs0 = AV.media.resetScreens; AV.media.resetScreens = function () { MIX.clearWorld(); for (const f of M5.onLeave) try { f() } catch (e) { console.warn('m5 leave', e) } return rs0.apply(this, arguments) } }

/* ======================= frame ======================= */
let acc = 0, restored = false;
AV.frameFns.push(dt => {
  const a = A(); if (!a || !AV.running) return; if (!out) initOut(); hookOgt(); buildLists(); antiRepeat();
  if (!restored && AV.S && AV.S.set) { restored = true; if (AV.S.set.mute) { a.mute = true; a.applyVol(); M5.applyVol(); setTimeout(() => AV.toast && AV.toast('🔇 ' + tr('Sound is muted (saved setting) - press M', 'El sonido está silenciado (ajuste guardado) - pulsa M')), 1500) } }
  MIX.frame(); acc += dt; if (acc > .5) { acc = 0; badge() }
});
M5.state = () => ({ out: !!out, level: +M5.level().toFixed(1), mute: !!(A() && A().mute), badge: M5.stats.badge, dom: MIX.dom ? MIX.dom.id : null, domP: +MIX.domP.toFixed(2), srcs: MIX.srcs.length, lists: M5.lists, library: M5.stats.library, ctx: A() && A().ctx ? A().ctx.state : null });
})(window.AV);
