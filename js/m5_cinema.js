/* APEVERSE 5.0 media - m5_cinema.js : working cinemas for the owner's real films.
   Every existing cinema screen (media.js cinemaScreen: Ape Town outdoor cinema, Cinema 9, Jungle Cinema, Gran Vía, Karlsplatz, the
   Madrid flat TV) becomes:
   - a screen that is ALWAYS moving when you can see it (trailers, Star Bros, music videos on loop: js/m5_screens.js), and
   - a box office: browse films and episodes, see today's screening times, buy a (fictional) ticket, choose a seat on a seat map,
     and watch the COMPLETE film on the big screen with its sound (pause / resume / +-10 s / fullscreen, Esc leaves).
     Progress is saved per film (S.m5.cine) and offered next time ("Continue at 34:12").
   The screen near Club Graviton (Cinema 9 · Astro-9) is a club wall: music videos and animation, no full films (owner's request).
   Data: films come from the catalogue (data/media_catalog.js, kind film / episode / film_chapter / music_video). Nothing is faked: a
   missing file shows "not on this machine" and is skipped.
   API: AV.m5.cine.open(screen|venueId) · .venues · .play(venueId, filmId, { seat, from }) · .stop() · .now · .state() */
'use strict';
(function (AV) {
const M5 = AV.m5, MD = AV.media; if (!M5 || !MD || !M5.scr) return;
const tr = AV.tr, V = M5.scr, clamp = (v, a, b) => v < a ? a : v > b ? b : v, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = s => { s = Math.max(0, Math.round(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0') };
const st = () => { const S = AV.S; S.m5 = S.m5 || {}; S.m5.cine = S.m5.cine || {}; S.m5.watched = S.m5.watched || {}; S.m5.tickets = S.m5.tickets || {}; return S.m5 };
const C = M5.cine = { venues: {}, now: null, stats: { tickets: 0, plays: 0, ended: 0, resumes: 0, fullscreen: 0 } };

/* ---------- the film library (from the catalogue) ---------- */
const CAT = () => AV.CATALOG || [];
const SB_ORDER = [[/TRAILER/i, 0, 'Star Bros - Trailer'], [/episode_1\b|episode_1\./i, 1, 'Star Bros - Episode 1'], [/Episode_2/i, 2, 'Star Bros - Episode 2: Vienna 2000s'], [/episode_4/i, 4, 'Star Bros - Episode 4: 2026'], [/meet_ztonedape/i, 5, 'Star Bros meet the ZtonedApe band (special)']];
const FILM_T = [[/LAST CLASSIC BANGERS/i, 'The Last Classic Bangers (full movie)', 'feature'], [/dreamlife/i, 'Alejo Dreamlife (short film)', 'short film'], [/emilia/i, 'Emilia - Travel Movie (trailer)', 'trailer'], [/veo_car_race/i, 'Car Race (AI short)', 'short']];
let LIB = null;
C.library = function () {
  if (LIB) return LIB; const films = [], eps = [], chapters = [], mvs = [];
  for (const c of CAT()) {
    const it = { id: c.id, file: V.url(c.file), dur: c.dur, w: c.w, h: c.h, rights: c.rights || [], kind: c.kind, title: c.title };
    if (c.kind === 'film') { const m = FILM_T.find(f => f[0].test(c.file)); if (m) { it.title = m[1]; it.genre = m[2] } films.push(it) }
    else if (c.kind === 'episode') { const m = SB_ORDER.find(f => f[0].test(c.file)); it.ep = m ? m[1] : 9; it.title = m ? m[2] : c.title; it.genre = 'Star Bros'; eps.push(it) }
    else if (c.kind === 'film_chapter') { const f = (AV.FILMS || []).find(x => x.file === c.file); it.title = f ? f.title : c.title; it.tags = f ? f.tags : []; it.genre = 'LCB chapter'; chapters.push(it) }
    else if (c.kind === 'music_video') { const f = (AV.FILMS || []).find(x => x.file === c.file); if (f) it.title = f.title; it.tags = f ? f.tags : []; it.genre = 'music video'; mvs.push(it) } }
  films.sort((a, b) => (b.dur || 0) - (a.dur || 0)); eps.sort((a, b) => a.ep - b.ep); chapters.sort((a, b) => a.file < b.file ? -1 : 1);
  return LIB = { films, eps, chapters, mvs, all: films.concat(eps, chapters, mvs) };
};
C.find = id => C.library().all.find(f => f.id === id);
/* what a cinema has on its programme (features first, then the series, then the chapters matching its tags) */
function programme(v) { const L = C.library(), tag = t => !v.tags || (t.tags || []).some(x => v.tags.includes(x));
  if (v.kind === 'club') return [];
  return L.films.concat(L.eps, L.chapters.filter(tag), v.kind === 'home' ? L.mvs : []) }
/* screening times (game clock), the same for everyone on a given game day */
const SLOTS = { outdoor: [19, 20.75, 22.5], arthouse: [14, 17, 20, 22.5], traditional: [13, 16, 19, 21.5], alien: [12, 15.5, 19, 22.5, 1], home: [] };
C.schedule = function (v, day) { const P = programme(v).filter(f => f.kind !== 'film_chapter'), sl = SLOTS[v.kind] || SLOTS.traditional; if (!P.length) return [];
  return sl.map((h, i) => { const f = P[(day * 3 + i + v.seed) % P.length]; const prem = f.kind === 'episode' && day % 3 === 0 && i === sl.length - 1; return { h, film: f, premiere: prem, price: prem ? 20 : f.kind === 'episode' ? 6 : (f.dur || 0) > 1800 ? 14 : 8 } }) };
const hourNow = () => ((AV.S.time || 0) / 60) % 24, hh = h => String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0');

/* ---------- venues: every media.js cinema screen gets a box office + an always-moving screen ---------- */
const KIND_BY_NAME = [[/OUTDOOR|SUMMER|KARLSPLATZ/i, 'outdoor'], [/ASTRO-9$/i, 'club'], [/ART AVENUE/i, 'alien'], [/JUNGLE/i, 'arthouse'], [/HOME/i, 'home'], [/GRAN V/i, 'traditional']];
let vSeq = 0;
const cs0 = MD.cinemaScreen; MD.cinemaScreen = function (ctx, x, y, z, rotY, w, opt) {
  const sm = cs0.apply(this, arguments); opt = opt || {};
  const name = sm.name || '', kind = (KIND_BY_NAME.find(k => k[0].test(name)) || [0, 'traditional'])[1], id = 'cine_' + (name.toLowerCase().replace(/[^a-z0-9]+/g, '_') || ++vSeq);
  sm.state = 'm5'; sm.list = [];   /* media.js never starts its old near-only programme on this screen again */
  sm.scr.visible = false;          /* our screen draws in its place */
  const loop = kind === 'club' ? V.items(c => (c.kind === 'music_video' || c.kind === 'music_art') && (c.dur || 0) > 8).slice(0, 40)
    : V.items(c => c.kind === 'episode' && /TRAILER/i.test(c.file)).concat(V.items(c => c.kind === 'film' && /emilia|veo_car/i.test(c.file)), V.items(c => c.kind === 'music_video' && /library/.test(c.file)).slice(0, 12));
  const scr = V.add(sm.g, { id, x: 0, y: 0, z: .06, rotY: 0, w, h: w * 9 / 16, items: loop, frame: false, name, maxD: kind === 'home' ? 25 : 160, audio: { near: kind === 'home' ? 2 : 6, far: kind === 'home' ? 7 : Math.min(30, (opt.radius || 20) * .7), prio: 1.2 } });
  /* V.add placed it in the screen's local group: world position for distance / audio */
  scr.x = x; scr.y = y; scr.z = z; scr.nx = Math.sin(rotY); scr.nz = Math.cos(rotY); if (scr.src) { scr.src.x = x + scr.nx; scr.src.z = z + scr.nz }
  const v = C.venues[id] = { id, name, kind, x, y, z, rotY, w, sm, scr, tags: opt.tags || null, seed: (name.length * 7) % 11, radius: opt.radius || 20 };
  if (kind === 'club') MD.caption(sm, '♪ ' + tr('Music videos & animation', 'Videoclips y animación'));
  else MD.caption(sm, '🎟 ' + tr('Box office: E at the kiosk · full films & Star Bros', 'Taquilla: E en el quiosco · películas completas y Star Bros'));
  return sm;
};
/* the old "choose a film" kiosks open the new box office */
const oc0 = MD.openCinema; MD.openCinema = function (screen) { const v = Object.values(C.venues).find(x => x.sm === screen) || nearest(); if (!v) return oc0.apply(this, arguments); return C.open(v.id) };
function nearest() { const P = AV.P; let b = null, bd = 1e9; for (const v of Object.values(C.venues)) { const d = Math.hypot(P.x - v.x, P.z - v.z); if (d < bd) { bd = d; b = v } } return bd < 120 ? b : null }
M5.onLeave.push(() => { C.stop(true); C.venues = {} });

/* ---------- box office panel ---------- */
C.open = function (vid) {
  const v = typeof vid === 'string' ? C.venues[vid] : vid; if (!v) return; const S = st(), day = AV.S.day || 1;
  if (v.kind === 'club') return clubPicker(v);
  const L = C.library(), prog = programme(v), sch = C.schedule(v, day), h = hourNow();
  const row = (f, price) => { const p = S.cine[f.id], cont = p && p > 30 && p < (f.dur || 1e9) - 60 ? ' · ' + tr('continue at ', 'seguir en ') + fmt(p) : '', seen = S.watched[f.id] ? ' ✓' : '';
    return '<div class="lwMis">' + (f.kind === 'episode' ? '📺' : f.kind === 'film_chapter' ? '🎞' : '🎬') + ' <b>' + esc(f.title) + '</b>' + seen + ' <small>' + fmt(f.dur) + ' · ' + esc(f.genre || '') + cont + '</small>' +
      (f.rights && f.rights.length ? '<br><small style="opacity:.6">⚠ ' + esc(f.rights[0]) + '</small>' : '') + '<div class="lwBtns"><button data-buy="' + f.id + '" data-p="' + price + '">' + (v.kind === 'home' ? tr('Watch', 'Ver') : '🎟 ' + price + ' ¢') + '</button></div></div>' };
  let html = '<h3 style="margin:0 0 4px">🎬 ' + esc(v.name) + '</h3><p style="margin:0 0 6px"><small>' + (v.kind === 'home' ? tr('Your TV: anything from your library.', 'Tu tele: cualquier cosa de tu biblioteca.') : tr('Buy a ticket, pick a seat, watch the whole film on the big screen. Esc leaves; progress is saved.', 'Compra entrada, elige asiento y mira la película entera. Esc para salir; se guarda el progreso.')) + '</small></p>';
  if (sch.length) html += '<div class="lwMis"><b>' + tr('Today\'s screenings', 'Sesiones de hoy') + '</b> <small>(' + tr('day ', 'día ') + day + ', ' + hh(h) + ')</small><br>' + sch.map(s => '<small>' + (s.h <= h && h < s.h + (s.film.dur || 3600) / 3600 ? '▶ ' : '') + hh(s.h) + ' · ' + esc(s.film.title) + (s.premiere ? ' · ⭐ ' + tr('PREMIERE', 'ESTRENO') : '') + ' · ' + s.price + ' ¢</small>').join('<br>') + '</div>';
  const feats = prog.filter(f => f.kind === 'film'), eps = prog.filter(f => f.kind === 'episode'), ch = prog.filter(f => f.kind === 'film_chapter'), mv = prog.filter(f => f.kind === 'music_video');
  const price = f => { const s = sch.find(x => x.film.id === f.id); return v.kind === 'home' ? 0 : s ? s.price : f.kind === 'episode' ? 6 : (f.dur || 0) > 1800 ? 14 : 8 };
  if (feats.length) html += '<p style="margin:8px 0 2px"><b>' + tr('Films', 'Películas') + '</b></p>' + feats.map(f => row(f, price(f))).join('');
  if (eps.length) html += '<p style="margin:8px 0 2px"><b>Star Bros</b> <small>' + tr('(episode 3 is not in the library)', '(el episodio 3 no está en la biblioteca)') + '</small></p>' + eps.map(f => row(f, price(f))).join('');
  if (ch.length) html += '<details><summary><b>' + tr('The Last Classic Bangers - chapters', 'The Last Classic Bangers - capítulos') + '</b> (' + ch.length + ')</summary>' + ch.map(f => row(f, price(f))).join('') + '</details>';
  if (mv.length) html += '<details><summary><b>' + tr('Music videos', 'Videoclips') + '</b> (' + mv.length + ')</summary>' + mv.map(f => row(f, 0)).join('') + '</details>';
  if (!prog.length) html += '<p>' + tr('No films on this machine yet (run tools/link_local_assets.mjs --library).', 'Aún no hay películas en este equipo.') + '</p>';
  html += '<div class="lwBtns"><button data-close>' + tr('Close', 'Cerrar') + '</button></div>';
  const p = AV.panel('cmp', html); p.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const f = C.find(b.dataset.buy), pr = +b.dataset.p; if (!f) return;
    if (pr > 0) { if (!AV.txn(-pr, tr('Cinema ticket: ', 'Entrada de cine: ') + f.title)) return; C.stats.tickets++; S.tickets[f.id] = (S.tickets[f.id] || 0) + 1; AV.snd && AV.snd.fx && AV.snd.fx('cash') }
    seatPicker(v, f) });
  AV.dlg && AV.dlg.event && AV.dlg.event('cinema');
};
/* seat map: rows x columns; a few seats taken (same every day); home = sofa */
function seats(v) { const rows = v.kind === 'home' ? 1 : v.kind === 'outdoor' ? 5 : 6, cols = v.kind === 'home' ? 3 : 10, out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const d = (v.kind === 'home' ? 2.4 : Math.max(7, v.w * .7)) + r * (v.kind === 'outdoor' ? 2.7 : 1.4), lat = (c - (cols - 1) / 2) * (v.kind === 'home' ? .8 : Math.min(1.6, v.w / cols));
    const nx = Math.sin(v.rotY), nz = Math.cos(v.rotY), x = v.x + nx * d + nz * lat, z = v.z + nz * d - nx * lat, seed = (r * 31 + c * 17 + (AV.S.day || 1) * 7) % 13;
    out.push({ r, c, x, z, label: String.fromCharCode(65 + r) + (c + 1), taken: v.kind !== 'home' && seed < 3 }) } return out }
function seatPicker(v, f) {
  const S = seats(v), p = st().cine[f.id], resume = p && p > 30 && p < (f.dur || 1e9) - 60;
  let html = '<h3 style="margin:0 0 4px">💺 ' + esc(f.title) + '</h3><p style="margin:0 0 6px"><small>' + tr('Choose a seat (screen at the top).', 'Elige asiento (la pantalla está arriba).') + '</small></p><div style="text-align:center;background:#7ff0ff;color:#120a30;border-radius:4px;margin:0 20px 6px;font:700 11px sans-serif">' + tr('SCREEN', 'PANTALLA') + '</div><div style="display:grid;grid-template-columns:repeat(' + (S.filter(s => s.r === 0).length) + ',1fr);gap:4px">';
  for (const s of S) html += '<button data-seat="' + s.r + '_' + s.c + '"' + (s.taken ? ' disabled style="opacity:.35"' : '') + ' style="padding:4px 0;font-size:11px">' + s.label + '</button>';
  html += '</div>' + (resume ? '<p><label><input type="checkbox" id="m5res" checked> ' + tr('Continue at ', 'Seguir en ') + fmt(p) + '</label></p>' : '') + '<div class="lwBtns"><button data-close>' + tr('Cancel', 'Cancelar') + '</button></div>';
  const q = AV.panel('cmp', html); q.querySelectorAll('[data-seat]').forEach(b => b.onclick = () => { const [r, c] = b.dataset.seat.split('_').map(Number), s = S.find(x => x.r === r && x.c === c), from = resume && $('m5res') && $('m5res').checked ? p : 0; AV.closePanel('cmp'); C.play(v.id, f.id, { seat: s, from }) });
}
/* the club wall near Graviton: choose which music video loops there (no full films) */
function clubPicker(v) { const its = v.scr.items; let html = '<h3 style="margin:0 0 6px">♪ ' + esc(v.name) + '</h3><p><small>' + tr('A club wall plays music videos and animation. Pick what plays next:', 'Una pared de club pone videoclips y animación. Elige qué sigue:') + '</small></p>';
  its.forEach((it, i) => html += '<div class="lwMis">' + esc(it.title) + ' <small>' + fmt(it.dur) + '</small><div class="lwBtns"><button data-i="' + i + '">▶</button></div></div>');
  const p = AV.panel('cmp', html + '<div class="lwBtns"><button data-close>' + tr('Close', 'Cerrar') + '</button></div>'); p.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { v.scr.idx = +b.dataset.i; v.scr.bad.clear(); AV.closePanel('cmp'); AV.toast('♪ ' + its[+b.dataset.i].title) }) }

/* ---------- watching a film ---------- */
let bar = null, keyH = null, saveAcc = 0;
C.play = function (vid, fid, o) {
  o = o || {}; const v = C.venues[vid], f = C.find(fid); if (!v || !f) return false; C.stop(true);
  const el = document.createElement('video'); el.crossOrigin = 'anonymous'; el.playsInline = true; el.preload = 'auto'; el.src = f.file;
  const tex = new THREE.VideoTexture(el); tex.encoding = THREE.sRGBEncoding; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const cur = C.now = { v, f, el, tex, started: performance.now(), err: null, src: null, graph: null };
  /* the venue screen shows the film (override: no loop, no shared pool) */
  v.scr.override(s => { if (C.now !== cur) return; if (s.mat.map !== tex) { s.mat.map = tex; s.mat.needsUpdate = true } const ar = el.videoWidth ? el.videoWidth / el.videoHeight : 16 / 9; if (ar >= s.w / s.h) s.plane.scale.set(s.w, s.w / ar, 1); else s.plane.scale.set(s.h * ar, s.h, 1) });
  v.scr.ov(v.scr);
  el.addEventListener('loadedmetadata', () => { if (o.from > 0) { try { el.currentTime = o.from; C.stats.resumes++ } catch (x) { } } }, { once: true });
  el.addEventListener('ended', () => { if (C.now !== cur) return; st().watched[f.id] = 1; delete st().cine[f.id]; C.stats.ended++; AV.toast('🎬 ' + tr('The End - ', 'Fin - ') + f.title); AV.save && AV.save(); C.stop(false, true) });
  el.addEventListener('error', () => { if (C.now !== cur) return; cur.err = 'load'; AV.toast('🎬 ' + tr('This film is not on this machine or cannot be played.', 'Esta película no está en este equipo o no se puede reproducir.')); C.stop(true) });
  /* sound: big-screen source in the priority mixer (beats every other music here) */
  cur.src = M5.mix.add({ id: 'film:' + f.id, x: v.x + Math.sin(v.rotY) * 4, z: v.z + Math.cos(v.rotY) * 4, near: v.kind === 'home' ? 4 : Math.max(12, v.w * 1.4), far: v.kind === 'home' ? 9 : Math.max(30, v.w * 3), prio: 5, on: () => C.now === cur && !el.paused, gain: g => { const A = AV.audio; if (!A || !A.ok || !M5.videoBus) { el.muted = false; el.volume = clamp(g, 0, 1); return }
      if (!cur.graph) { try { const c = A.ctx, s = c.createMediaElementSource(el), gg = c.createGain(), p = c.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'linear'; p.refDistance = 1; p.maxDistance = 400; p.rolloffFactor = .15; const pos = [v.x, v.y, v.z]; if (p.positionX) { p.positionX.value = pos[0]; p.positionY.value = pos[1]; p.positionZ.value = pos[2] } else p.setPosition(...pos); s.connect(gg); gg.connect(p); p.connect(M5.videoBus); cur.graph = { s, gg, p } } catch (x) { return } }
      cur.graph.gg.gain.setTargetAtTime(document.fullscreenElement ? 1 : g, A.ctx.currentTime, .15) } });
  /* sit down: player to the seat, facing the screen */
  if (o.seat) { const P = AV.P, sp = AV.safeSpot ? AV.safeSpot(AV.W, o.seat.x, o.seat.z) : [o.seat.x, o.seat.z]; P.x = sp[0]; P.z = sp[1]; P.y = AV.W.surface ? (AV.W.surface(P.x, P.z) || P.y) : P.y; P.vx = P.vz = 0; P.yaw = Math.atan2(-(v.x - P.x), -(v.z - P.z)); P.pitch = Math.atan2(v.y - (P.y + 1.6), Math.hypot(v.x - P.x, v.z - P.z)) * .9 }
  const p = el.play(); p && p.catch && p.catch(() => { el.muted = true; el.play().catch(() => { }) });
  C.stats.plays++; showBar(); MD.caption(v.sm, '▶ ' + f.title); AV.toast('🎬 ' + f.title + (o.from ? ' · ' + tr('from ', 'desde ') + fmt(o.from) : '')); return true;
};
C.stop = function (keepToast, ended) {
  const cur = C.now; if (!cur) return; C.now = null; const el = cur.el;
  if (!ended && el && isFinite(el.currentTime) && el.currentTime > 5) { st().cine[cur.f.id] = Math.floor(el.currentTime); AV.save && AV.save() }
  try { if (document.fullscreenElement) document.exitFullscreen() } catch (x) { }
  if (cur.src) M5.mix.remove(cur.src); try { if (cur.graph) { cur.graph.s.disconnect(); cur.graph.gg.disconnect(); cur.graph.p.disconnect() } } catch (x) { }
  try { el.pause(); el.removeAttribute('src'); el.load() } catch (x) { } cur.tex.dispose();
  const fs = $('m5fs'); if (fs) fs.remove();
  cur.v.scr.override(null); MD.caption(cur.v.sm, '🎟 ' + tr('Box office: E at the kiosk · full films & Star Bros', 'Taquilla: E en el quiosco · películas completas y Star Bros')); hideBar();
};
C.toggle = () => { const c = C.now; if (!c) return; if (c.el.paused) c.el.play().catch(() => { }); else { c.el.pause(); st().cine[c.f.id] = Math.floor(c.el.currentTime); AV.save && AV.save() } upd() };
C.seek = d => { const c = C.now; if (!c || !isFinite(c.el.duration)) return; c.el.currentTime = clamp(c.el.currentTime + d, 0, c.el.duration - 1); upd() };
C.fullscreen = () => { const c = C.now; if (!c) return; let box = $('m5fs'); if (!box) { box = document.createElement('div'); box.id = 'm5fs'; box.style.cssText = 'position:fixed;inset:0;background:#000;z-index:80;display:flex;align-items:center;justify-content:center'; document.body.appendChild(box);
    c.el.style.cssText = 'max-width:100%;max-height:100%'; c.el.controls = true; box.appendChild(c.el); box.onclick = e => { if (e.target === box) exitFs() } }
  box.style.display = 'flex'; C.stats.fullscreen++; const r = box.requestFullscreen && box.requestFullscreen(); r && r.catch && r.catch(() => { });
  document.addEventListener('fullscreenchange', function f() { if (!document.fullscreenElement) { exitFs(); document.removeEventListener('fullscreenchange', f) } }) };
function exitFs() { const box = $('m5fs'), c = C.now; if (c && box && box.contains(c.el)) { c.el.controls = false; c.el.style.cssText = ''; document.body.appendChild(c.el); c.el.style.display = 'none' } if (box) box.remove(); if (c && c.el.paused === false) { } }
/* control bar + keys while seated: Space pause, arrows seek, F fullscreen, Esc leave */
function showBar() { if (!bar) { bar = document.createElement('div'); bar.id = 'm5bar'; bar.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:61;background:rgba(12,6,30,.9);color:#e8dcc8;border:1px solid #7ff0ff;border-radius:12px;padding:6px 10px;font:13px system-ui,sans-serif;display:flex;gap:8px;align-items:center;max-width:94vw';
    bar.innerHTML = '<span id="m5bt" style="max-width:38vw;overflow:hidden;white-space:nowrap;text-overflow:ellipsis"></span><span id="m5bp"></span><button id="m5b1">⏪10</button><button id="m5b2">⏯</button><button id="m5b3">10⏩</button><button id="m5b4">⛶</button><button id="m5b5">✕</button>';
    document.body.appendChild(bar); $('m5b1').onclick = () => C.seek(-10); $('m5b2').onclick = C.toggle; $('m5b3').onclick = () => C.seek(10); $('m5b4').onclick = C.fullscreen; $('m5b5').onclick = () => C.stop() }
  bar.style.display = 'flex'; AV.pushModal && AV.pushModal('m5film', () => C.stop());
  if (!keyH) { keyH = e => { if (!C.now || AV.modals[AV.modals.length - 1].id !== 'm5film') return; if (e.code === 'Space') { e.preventDefault(); e.stopPropagation(); C.toggle() } else if (e.code === 'ArrowLeft') { e.stopPropagation(); C.seek(-10) } else if (e.code === 'ArrowRight') { e.stopPropagation(); C.seek(10) } else if (e.code === 'KeyF') { e.stopPropagation(); C.fullscreen() } }; addEventListener('keydown', keyH, true) } upd() }
function hideBar() { if (bar) bar.style.display = 'none'; if (AV.modals && AV.modals.some(m => m.id === 'm5film')) AV.popModal('m5film') }
function upd() { const c = C.now; if (!c || !bar) return; $('m5bt').textContent = '🎬 ' + c.f.title; $('m5bp').textContent = fmt(c.el.currentTime) + ' / ' + fmt(c.el.duration || c.f.dur) + (c.el.paused ? ' ⏸' : '') }
let acc = 0;
AV.frameFns.push(dt => { const c = C.now; if (!c) return; acc += dt; saveAcc += dt; if (acc > .5) { acc = 0; upd() }
  if (saveAcc > 5) { saveAcc = 0; if (c.el.currentTime > 5) st().cine[c.f.id] = Math.floor(c.el.currentTime) }
  /* walking away from the cinema pauses and keeps your place */
  const d = Math.hypot(AV.P.x - c.v.x, AV.P.z - c.v.z); if (d > (c.v.kind === 'home' ? 14 : Math.max(45, c.v.w * 4))) { AV.toast('🎬 ' + tr('You left the screening - saved at ', 'Saliste de la sesión - guardado en ') + fmt(c.el.currentTime)); C.stop() } });
C.state = () => ({ venues: Object.values(C.venues).map(v => ({ id: v.id, kind: v.kind, items: v.scr.items.length })), now: C.now ? { f: C.now.f.id, t: +C.now.el.currentTime.toFixed(1), paused: C.now.el.paused, dur: C.now.el.duration, ready: C.now.el.readyState, err: C.now.err } : null, lib: (() => { const L = C.library(); return { films: L.films.length, eps: L.eps.length, chapters: L.chapters.length, mvs: L.mvs.length } })(), stats: C.stats, saved: Object.assign({}, st().cine) });
})(window.AV);
