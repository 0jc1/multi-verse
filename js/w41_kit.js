/* APEVERSE 4.1 (Agent 4, world-building) - w41_kit.js : the reusable kit every city uses for its venues and hidden places.
   1. Venue registry  AV.w41.register({ id, world, name, kind: 'venue'|'hidden', genres, rotation, pos, hear, area, open() })
      Venue ids are stable strings ('cm_pineapple_express', 'cm_nuni_bar', 'cm_hidden_reggae_garden', ...) so the music agent can attach
      programmes to them: AV.w41.events[id] = (day, hour) => ({ genre, title, playlist }) overrides the built-in rotation.
   2. Genre music  One real track plays at a time (audio.js).  Near an open venue the track switches to the venue's genre for tonight and is
      placed at the venue (it gets louder and clearer as you approach; audio2.js muffles it through walls).  A genre with recordings plays
      them (AV.MUSIC playlists, owner's tracks only, never the old Stone Ape band set); a genre without recordings yet uses the game's
      procedural generator in a matching style (dub, boom bap, four-on-the-floor, lounge, ambient) and the report says so.
   3. Hidden venues  Not on the map until found.  Their music carries further than their signs; walking into the venue area discovers it
      (toast, map entry, saved in S.w41.found, counted for the 'hidden discoveries' stats).
   4. Shared interactions  W41.menu (a venue's own menu, real items into your hand), W41.karaoke (a rhythm-timing karaoke game any bar can
      use), W41.pool (a table that works with pool.js and lw_games.js tournaments + wagers), W41.staff (staff with a persona).
   5. Set dressing  bamboo fences, gravel, tropical plants, cushions, sofas, low tables, bunting, fairy lights, painted sign canvases.
   No npm packages, no network.  Everything builds into K.batch merged meshes (a venue = a handful of draw calls). */
'use strict';
(function (AV) {
const tr = AV.tr, K = AV.kit, A = AV.arch, TAU = AV.TAU || Math.PI * 2, M = K.M, BG = K.BG;
const W41 = AV.w41 = AV.w41 || {};
Object.assign(W41, { venues: W41.venues || {}, events: W41.events || {}, stats: { built: {}, found: 0, music: null }, worldHooks: W41.worldHooks || {} });
const st = () => { const S = AV.S; S.w41 = S.w41 || { found: {}, visits: {}, kar: {}, nuni: {} }; for (const k of ['found', 'visits', 'kar', 'nuni']) S.w41[k] = S.w41[k] || {}; return S.w41 };
W41.st = st;
const L = (en, es) => [en, es], say = a => Array.isArray(a) ? (AV.ui === 'es' ? a[1] : a[0]) : String(a || '');
W41.say = say;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ======================= genres + playlists ======================= */
/* style = the procedural fallback in audio.js (dub | boom | space | sky | amb); lists = playlists tried in order (recordings first) */
const GENRES = W41.GENRES = {
  reggae: { n: L('Reggae', 'Reggae'), style: 'dub', bpm: 76, root: 43, scale: [0, 2, 4, 7, 9], lists: ['w41_reggae'] },
  dub: { n: L('Dub sound system', 'Sound system dub'), style: 'dub', bpm: 70, root: 41, scale: [0, 3, 5, 7, 10], lists: ['w41_dub'] },
  lofi: { n: L('Lo-fi & travel beats', 'Lo-fi y travel beats'), style: 'sky', bpm: 82, root: 45, scale: [0, 2, 4, 7, 9], lists: ['w41_lofi'] },
  hiphop: { n: L('Hip-hop & turntablism', 'Hip-hop y turntablism'), style: 'boom', bpm: 90, root: 43, scale: [0, 3, 5, 7, 10], lists: ['og_turntablists', 'w41_hiphop'] },
  electronic: { n: L('Electronic', 'Electrónica'), style: 'space', bpm: 124, root: 45, scale: [0, 3, 5, 7, 10], lists: ['w41_electronic'] },
  house: { n: L('House', 'House'), style: 'space', bpm: 122, root: 48, scale: [0, 2, 3, 7, 10], lists: ['w41_house'] },
  jazz: { n: L('Jazz', 'Jazz'), style: 'sky', bpm: 96, root: 46, scale: [0, 2, 3, 5, 7, 9, 10], lists: ['w41_jazz'] },
  funk: { n: L('Funk', 'Funk'), style: 'boom', bpm: 104, root: 40, scale: [0, 3, 5, 7, 10], lists: ['w41_funk'] },
  psychedelic: { n: L('Psychedelic ambient', 'Ambient psicodélico'), style: 'amb', bpm: 84, root: 42, scale: [0, 1, 4, 5, 7, 8, 10], lists: ['w41_psych'] },
  thai: { n: L('Thai pop & luk thung', 'Pop tailandés y luk thung'), style: 'boom', bpm: 96, root: 45, scale: [0, 2, 4, 7, 9], lists: ['w41_thai'] } };
/* recordings that exist in this build: the owner's own dub and travel-beat albums (data/music.js); the Stone Ape band set is excluded on purpose */
function buildLists() { const MU = AV.MUSIC; if (!MU || MU.w41_reggae) return; const pick = (key, re) => ((MU[key] && MU[key].tracks) || []).filter(t => re.test(t.title || t.file));
  const set = (id, name, bpm, tracks) => { if (tracks.length) MU[id] = { name, bpm, shuffle: true, tracks, w41: 1 } };
  set('w41_reggae', 'Reggae nights (ZtonedApe dub vocals)', 76, pick('jungle_dub', /Stand|Brighter|Sunshine|Dubbul/i));
  set('w41_dub', 'Dub sound system (Dub Hype I-V)', 70, pick('jungle_dub', /Dub Hype/i));
  set('w41_lofi', 'Lo-fi & travel beats (ZtonedApe)', 82, pick('chiang_mai', /instrumental|Morning|Wanderlust|Explore|Road/i));
  set('w41_karaoke', 'Karaoke (ZtonedApe songs)', 92, pick('chiang_mai', /Travel the World|Wanderlust|Happy|Adventure/i).concat(pick('jungle_dub', /Sunshine/i))) }
W41.listFor = genre => { buildLists(); const g = GENRES[genre]; if (!g) return null; for (const k of g.lists) { const P = AV.MUSIC && AV.MUSIC[k]; if (P && P.tracks && P.tracks.length && !/stone_ape/i.test(k)) return k } return null };
W41.genreName = g => say((GENRES[g] || GENRES.lofi).n);

/* ======================= registry ======================= */
W41.register = v => { if (v.hear == null) v.hear = 45; if (!v.open) v.open = () => true; W41.venues[v.id] = v; return v };   /* pos / hear may be getters (a venue with an inside and an outside) */
W41.list = world => Object.values(W41.venues).filter(v => v.world === world);
const hourNow = () => ((AV.S.time || 0) / 60) % 24;
/* tonight's event: a music-agent programme wins; else the venue's weekly rotation (day of the game week) */
W41.tonight = v => { const S = AV.S, day = S.day || 1, h = hourNow(), ext = W41.events[v.id]; if (ext) { try { const e = ext(day, h); if (e && e.genre) return e } catch (e) { } }
  const rot = v.rotation || [{ genre: (v.genres || ['lofi'])[0] }], e = rot[(day + (h < 6 ? -1 : 0) + 700) % rot.length]; return Object.assign({ title: v.name && say(v.name) }, e) };

/* ======================= venue music engine ======================= */
let cur = null, curKey = '', sticky = null;
function restoreWorld() { const A = AV.audio, W = AV.W; if (!A || !W) return; A.prof = W.musicProfile || { bpm: 88, root: 45, scale: [0, 3, 5, 7, 10], style: 'boom' }; A.bpm = A.prof.bpm; A.stage = W.stage ? W.stage.pos : null; try { A.track.setWorld(W) } catch (e) { } }
function startVenue(v) { const A = AV.audio, T = A && A.track; if (!T) return; const ev = W41.tonight(v), g = GENRES[ev.genre] || GENRES.lofi, list = ev.playlist || W41.listFor(ev.genre);
  W41.stats.music = { venue: v.id, genre: ev.genre, list: list || null, procedural: !list, title: ev.title || '' };
  if (list) { A.stage = null; T.setWorld({ music: { playlist: list, pos: v.pos, bed: v.bed != null ? v.bed : .04 } }) }
  else { try { T.stop() } catch (e) { } T.key = null; A.prof = { bpm: g.bpm, root: g.root, scale: g.scale, style: g.style }; A.bpm = g.bpm; A.stage = v.pos } }
W41.hold = v => { sticky = v; cur = null };   /* karaoke etc.: a feature owns the music for a while (null releases it) */
W41.musicTick = function () { const W = AV.W, A = AV.audio; if (!W || !A || !A.track || sticky) return; const P = AV.P; let best = null, bd = 1e9;
  for (const v of W41.list(W.id)) { if (!v.open()) continue; const d = Math.hypot(P.x - v.pos.x, P.z - v.pos.z), r = v.hear + (cur === v ? 8 : 0); if (d < r && d < bd) { bd = d; best = v } }
  const key = best ? best.id + ':' + (W41.tonight(best).genre) : ''; if (key !== curKey) { curKey = key; cur = best; if (best) startVenue(best); else { W41.stats.music = null; restoreWorld() } }
  pinVenue() };
/* the world's own nearest-venue logic (e.g. world_chiang_mai.js) writes track.pos every frame: re-pin ours after it (also run from W.upd) */
function pinVenue() { const A = AV.audio; if (!cur || !A || !A.track || sticky) return; const T = A.track; if (T.active) T.pos = cur.pos; else A.stage = cur.pos }
W41.pinVenue = pinVenue;

/* ======================= hidden venues: discovery ======================= */
W41.isFound = id => !!st().found[id];
W41.discover = function (v) { const s = st(); if (s.found[v.id]) return false; s.found[v.id] = AV.S.day || 1; W41.stats.found = Object.keys(s.found).length; addPlace(AV.W, v);
  AV.toast('🔎 ' + tr('Hidden venue discovered: ', 'Local escondido descubierto: ') + say(v.name) + (v.blurb ? ' · ' + say(v.blurb) : '')); try { AV.snd && AV.snd.fx && AV.snd.fx('ok') } catch (e) { }
  try { AV.LW && AV.LW.rep && AV.LW.rep(v.world, 1) } catch (e) { } try { AV.mis && AV.mis.emit && AV.mis.emit('w41_found', v.id) } catch (e) { } AV.save && AV.save(); return true };
function addPlace(W, v) { if (!W || !W.places || W.places.some(p => p.id === v.id)) return; W.places.push({ id: v.id, name: v.name, x: v.door ? v.door[0] : v.pos.x, z: v.door ? v.door[1] : v.pos.z, yaw: 0, w41: v.kind }) }
W41.discoverTick = function () { const W = AV.W; if (!W) return; const P = AV.P; for (const v of W41.list(W.id)) { if (v.kind !== 'hidden' || W41.isFound(v.id) || !v.area) continue; const a = v.area; if (P.x > a[0] && P.x < a[1] && P.z > a[2] && P.z < a[3]) W41.discover(v) } };

/* ======================= menus ======================= */
/* items: [[itemId, price, prepSeconds?]] (AV.ITEMS ids).  Cannabis lines only where the world's fictional rules allow (LW.RULES). */
W41.menu = function (title, items, o) { o = o || {}; const W = AV.W, LWm = AV.LW, legal = !LWm || !LWm.cannabisLegal || LWm.cannabisLegal(W && W.id);
  const rows = items.filter(r => { const it = AV.ITEMS[r[0]]; return it && (legal || it.cat !== 'smoke') });
  const p = AV.panel('cmp', '<h3 style="margin:0 0 4px">' + esc(title) + '</h3>' + (o.note ? '<p style="margin:0 0 6px"><small>' + o.note + '</small></p>' : '') + '<p style="margin:0 0 6px"><small>' + tr('Credits: ', 'Créditos: ') + AV.S.money + '</small></p>' +
    rows.map(([id, pr]) => { const it = AV.ITEMS[id]; return '<div class="lwMis">' + it.ic + ' <b>' + esc(say(it.n)) + '</b> · ' + pr + ' ¢<div class="lwBtns"><button data-w41="' + id + '"' + (AV.S.money < pr ? ' disabled' : '') + '>' + (it.keep ? tr('Buy', 'Comprar') : tr('Order', 'Pedir')) + '</button></div></div>' }).join('') +
    '<div class="lwBtns"><button data-close>' + tr('Done', 'Listo') + '</button></div>');
  p.querySelectorAll('[data-w41]').forEach(b => b.onclick = () => { const row = rows.find(r => r[0] === b.dataset.w41); if (!row) return; const [id, pr, prep] = row, it = AV.ITEMS[id]; if (!AV.txn(-pr, title + ': ' + say(it.n))) return; AV.closePanel('cmp');
    W41.stats.orders = (W41.stats.orders || 0) + 1; try { AV.snd && AV.snd.fx && AV.snd.fx(it.cat === 'drink' ? 'clink' : 'cash') } catch (e) { } if (prep) AV.toast('⏳ ' + (o.prep ? say(o.prep) : tr('Coming right up...', 'Marchando...')));
    setTimeout(() => { if (AV.bag) { AV.bag.add(id, 1, true); if (!it.keep) AV.bag.equip(id) } else { AV.S.items = AV.S.items || {}; AV.S.items[id] = (AV.S.items[id] || 0) + 1 } AV.toast(it.ic + ' ' + (o.served ? say(o.served) : tr('Served! U to use it.', '¡Servido! U para usarlo.'))); AV.mis && AV.mis.emit && AV.mis.emit('bought', id) }, (prep || .4) * 1000) });
  return p };
/* fictional drinks for the new venues (no real brands) */
Object.assign(AV.ITEMS, {
  w41_lion_lager: { n: L('Golden Lion lager', 'Cerveza Golden Lion'), cat: 'drink', ic: '🍺', use: 'drink', fx: { type: 'drink', amt: .35 }, model: 'bottle', col: 0xd8a83a, say: L('Ice cold, a gold lion on the label.', 'Helada, con un león dorado en la etiqueta.'), price: 14 },
  w41_coco: { n: L('Fresh coconut', 'Coco fresco'), cat: 'drink', ic: '🥥', use: 'drink', fx: { type: 'sober', amt: .2 }, model: 'fruit', col: 0x7ab84a, say: L('Straight from the shell. Sweet and cold.', 'Directo de la cáscara. Dulce y frío.'), price: 8 },
  w41_mango_lassi: { n: L('Mango lassi', 'Lassi de mango'), cat: 'drink', ic: '🥭', use: 'drink', fx: { type: 'buzz', amt: .15 }, model: 'cup', col: 0xffb02a, say: L('Thick, cold, tastes like June.', 'Espeso, frío, sabe a junio.'), price: 9 },
  w41_bucket: { n: L('Party bucket (shared)', 'Cubo de fiesta (para compartir)'), cat: 'drink', ic: '🪣', use: 'drink', fx: { type: 'drink', amt: .55 }, model: 'cup', col: 0xff4ad2, say: L('Rum, soda, ice and four straws.', 'Ron, refresco, hielo y cuatro pajitas.'), price: 30 },
  w41_space_cake: { n: L('Pineapple space cake (adults only)', 'Space cake de piña (solo adultos)'), cat: 'smoke', ic: '🍰', use: 'eat', fx: { type: 'smoke', amt: .45 }, model: 'fruit', col: 0xe8c060, say: L('Take it slow. It creeps up on you.', 'Despacio. Sube poco a poco.'), price: 28 },
  w41_blue_lotus: { n: L('Blue lotus tea', 'Té de loto azul'), cat: 'drink', ic: '🫖', use: 'drink', fx: { type: 'buzz', amt: .25 }, model: 'cup', col: 0x5a7ad8, say: L('Floral, calming, faintly dreamy.', 'Floral, relajante, levemente onírico.'), price: 12 },
  w41_roti: { n: L('Banana roti', 'Roti de plátano'), cat: 'food', ic: '🥞', use: 'eat', model: 'fruit', col: 0xe8c070, say: L('Crispy, sweet, condensed milk on top.', 'Crujiente, dulce, con leche condensada.'), price: 7 } });

/* ======================= karaoke (shared: any bar) ======================= */
/* A rhythm-timing game on the real song: catch each marker on the beat line with SPACE / E / tap.  Score 0-100.
   W41.karaoke({ venue, title, onEnd(score) })  - the song is one of the owner's own tracks (titles only, no lyrics shown). */
W41.karaoke = function (o) { o = o || {}; buildLists(); const P0 = AV.MUSIC && AV.MUSIC.w41_karaoke, songs = (P0 && P0.tracks) || [];
  if (o.auto) return run(-1);   /* 5.0: rhythm games over the venue music (DJ juggling, b-boy battles...) skip the song list */
  const p = AV.panel('cmp', '<h3 style="margin:0 0 6px">🎤 ' + esc(o.title || tr('Karaoke', 'Karaoke')) + '</h3><p style="margin:0 0 6px"><small>' + tr('Pick a song. Hit SPACE (or tap) when a marker crosses the line.', 'Elige canción. Pulsa ESPACIO (o toca) cuando un marcador cruce la línea.') + '</small></p>' +
    (songs.length ? songs.map((t, i) => '<div class="lwMis">🎵 <b>' + esc(t.title) + '</b><div class="lwBtns"><button data-ks="' + i + '">' + tr('Sing', 'Cantar') + '</button></div></div>').join('') : '<div class="lwMis">🎵 <b>' + tr('House backing track', 'Base de la casa') + '</b><div class="lwBtns"><button data-ks="-1">' + tr('Sing', 'Cantar') + '</button></div></div>') +
    '<div class="lwBtns"><button data-close>' + tr('Not now', 'Ahora no') + '</button></div>');
  p.querySelectorAll('[data-ks]').forEach(b => b.onclick = () => run(+b.dataset.ks));
  function run(i) { const song = songs[i], bpm = (P0 && P0.bpm) || 92, A = AV.audio;
    if (song && A && A.track) { AV.MUSIC.w41_kar_now = { name: 'karaoke', bpm, tracks: [song] }; W41.hold({ id: 'karaoke' }); A.stage = null; A.track.setWorld({ music: { playlist: 'w41_kar_now', pos: o.pos || null, bed: .6 } }) }
    const html = '<h3 style="margin:0 0 6px">🎤 ' + esc(song ? song.title : tr('House backing track', 'Base de la casa')) + '</h3><div id="w41kLane" style="position:relative;height:64px;background:#120a20;border-radius:10px;overflow:hidden;border:2px solid #ff4ad2"><div style="position:absolute;left:18%;top:0;bottom:0;width:4px;background:#7ff0ff;box-shadow:0 0 12px #7ff0ff"></div></div><p id="w41kSc" style="margin:6px 0">' + tr('Score: ', 'Puntos: ') + '0</p><div class="lwBtns"><button id="w41kHit">' + tr('HIT (Space)', 'GOLPE (Espacio)') + '</button><button id="w41kStop">' + tr('Stop', 'Parar') + '</button></div>';
    const q = AV.panel('cmp', html), lane = q.querySelector('#w41kLane'), sc = q.querySelector('#w41kSc'), notes = [], LEN = 32, spb = 60 / bpm; let t0 = performance.now(), hits = 0, judged = 0, raf = 0, done = false, streak = 0;
    for (let k = 0; k < LEN; k++) { const d = document.createElement('div'); d.style.cssText = 'position:absolute;top:20px;width:24px;height:24px;border-radius:50%;background:' + ['#ff4ad2', '#ffd84a', '#7aff9a', '#7ff0ff'][k % 4] + ';box-shadow:0 0 10px #fff'; lane.appendChild(d); notes.push({ d, t: 2 + k * spb * 2, hit: 0 }) }
    const now = () => (performance.now() - t0) / 1000, hit = () => { if (done) return; const t = now(); let best = null, bd = 1; for (const n of notes) { if (n.hit) continue; const d = Math.abs(n.t - t); if (d < bd) { bd = d; best = n } } if (best && bd < .22) { best.hit = bd < .09 ? 2 : 1; hits += best.hit; streak++; best.d.style.background = '#ffffff'; best.d.style.transform = 'scale(1.6)'; try { AV.snd && AV.snd.fx && AV.snd.fx('clink') } catch (e) { } } else streak = 0 };
    const key = e => { if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); e.stopPropagation(); hit() } }; addEventListener('keydown', key, true);
    q.querySelector('#w41kHit').onclick = hit; lane.onpointerdown = hit; q.querySelector('#w41kStop').onclick = () => end(true);
    const frame = () => { if (done) return; const t = now(), W = lane.clientWidth || 400; judged = 0; for (const n of notes) { const x = .18 * W + (n.t - t) * W * .35; n.d.style.left = (x - 12) + 'px'; n.d.style.display = x < -30 || x > W + 30 ? 'none' : 'block'; if (t > n.t + .25) judged++ }
      sc.textContent = tr('Score: ', 'Puntos: ') + Math.round(hits / (LEN * 2) * 100) + (streak > 3 ? ' · 🔥 x' + streak : ''); if (judged >= LEN) return end(false); raf = requestAnimationFrame(frame) }; raf = requestAnimationFrame(frame);
    W41._karTest = { hitAll: () => { for (const n of notes) { n.hit = 2 } hits = LEN * 2 }, end: () => end(false) };
    function end(quit) { if (done) return; done = true; cancelAnimationFrame(raf); removeEventListener('keydown', key, true); const score = Math.round(hits / (LEN * 2) * 100); AV.closePanel('cmp'); W41.hold(null); curKey = '';
      const s = st(), k = (AV.W && AV.W.id) + ':' + (o.venue || 'bar'); s.kar[k] = Math.max(s.kar[k] || 0, score); W41.stats.karaoke = (W41.stats.karaoke || 0) + 1;
      AV.vitals && AV.vitals.add && AV.vitals.add(-3, Math.round(score / 8)); if (!o.auto) AV.toast('🎤 ' + (quit ? tr('You stop halfway. ', 'Paras a medias. ') : '') + tr('Score ', 'Puntuación ') + score + (score >= 85 ? tr(' - the whole bar sings the chorus with you!', ' - ¡todo el bar canta el estribillo contigo!') : score >= 55 ? tr(' - big applause.', ' - gran aplauso.') : tr(' - brave. Very brave.', ' - valiente. Muy valiente.')));
      AV.mis && AV.mis.emit && AV.mis.emit('w41_karaoke', score); if (o.onEnd) o.onEnd(score, quit); AV.save && AV.save() } } };

/* ======================= builders (into a batch; colliders into W.cols) ======================= */
const PRISM = new THREE.CylinderGeometry(1, 1, 1, 3);
W41.builder = function (W) { const MT = A.mats(), B = K.batch(), g = W.group, cols = W.cols, circles = W.circles;
  const gravel = K.floraMat(0, { map: W41.tex('gravel'), rough: 1 }), deck = K.floraMat(0, { map: A.tex('wood'), rough: .8 }), thatch = K.floraMat(0, { map: W41.tex('thatch'), rough: 1, double: true }), leaf = K.floraMat(.06, { rough: .6, double: true });
  const H = { MT, B, gravel, deck, thatch, leaf, extra: [], lights: [] };
  H.box = (mat, col, x0, x1, y0, y1, z0, z1, gl) => B.add(mat, BG.box, col, M((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0), gl);
  H.solid = (x0, x1, z0, z1) => cols.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]);
  H.circ = (x, z, r) => circles.push([x, z, r]);
  H.part = (mat, geo, col, m, gl) => B.add(mat, geo, col, m, gl);
  /* rotated helper: P(u, y, v, ...) in a local frame at (x, z) turned by ry */
  H.frame = (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return (mat, geo, col, u, y, v, su, sy, sv, gl, rx, rz) => B.add(mat, geo, col, M(x + u * c + v * s, y, z - u * s + v * c, su, sy, sv, rx || 0, ry, rz || 0), gl) };
  /* bamboo fence from (x0,z0) to (x1,z1): poles, two rails, a screen of canes; collider unless o.open */
  H.fence = (x0, z0, x1, z1, h, o) => { o = o || {}; h = h || 2.2; const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, ry = Math.atan2(-uz, ux), n = Math.max(1, Math.round(L / .16));
    for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, hh = h * (.92 + ((i * 37) % 9) / 90); B.add(MT.wood, A.geo('cyl6'), i % 9 === 0 ? 0x8a6a3a : 0xc8a860, M(x, hh / 2, z, .045, hh, .045), 0) }
    for (const y of [.5, h * .8]) B.add(MT.wood, BG.box, 0x7a5a2a, M((x0 + x1) / 2, y, (z0 + z1) / 2, L, .07, .07, 0, ry, 0));
    if (!o.open) H.solid(Math.min(x0, x1) - (Math.abs(uz) > .5 ? .12 : 0), Math.max(x0, x1) + (Math.abs(uz) > .5 ? .12 : 0), Math.min(z0, z1) - (Math.abs(ux) > .5 ? .12 : 0), Math.max(z0, z1) + (Math.abs(ux) > .5 ? .12 : 0)) };
  /* render wall (stucco / brick look) with collider */
  H.wall = (x0, x1, z0, z1, h, col, mat) => { H.box(mat || MT.stucco, col || 0xe8dcc8, x0, x1, 0, h, z0, z1); H.solid(x0, x1, z0, z1) };
  H.gravel = (x0, x1, z0, z1) => { const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0); geo.rotateX(-Math.PI / 2); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 3, uv.getY(i) * (z1 - z0) / 3); B.add(gravel, geo, 0xffffff, M((x0 + x1) / 2, .025, (z0 + z1) / 2, 1, 1, 1)) };
  H.deck = (x0, x1, z0, z1, y) => { y = y || .12; H.box(deck, 0xd8b088, x0, x1, 0, y, z0, z1); for (let x = x0 + .3; x < x1; x += 1.2) H.box(MT.v, 0x5a3a1e, x - .01, x + .01, y, y + .005, z0, z1) };
  /* tropical plants */
  H.banana = (x, z, s) => { s = s || 1; B.add(MT.wood, A.geo('cyl6'), 0x8a8a4a, M(x, 1.2 * s, z, .12 * s, 2.4 * s, .12 * s)); for (let k = 0; k < 7; k++) { const a = k * 2.4 + x, el = .5 + (k % 3) * .25; B.add(leaf, A.geo('petal'), k % 2 ? 0x4aa83a : 0x3a8a2e, M(x + Math.cos(a) * .5 * s, 2.3 * s, z + Math.sin(a) * .5 * s, .55 * s, 1.7 * s, .12 * s, 0, -a, 0).multiply(M(0, 0, 0, 1, 1, 1, -.9 - el * .3, 0, 0)), .04) } H.circ(x, z, .3 * s) };
  H.palm = (x, z, h) => { h = h || 6; for (let k = 0; k < 6; k++) { const t = k / 6; B.add(MT.wood, A.geo('cyl6'), 0x8a7458, M(x + Math.sin(t * 2) * .3, h * (t + 1 / 12), z, .2 - t * .06, h / 6 + .05, .2 - t * .06)) } for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; B.add(leaf, A.geo('petal'), k % 2 ? 0x3a9a3a : 0x2f7a2a, M(x + .3 + Math.cos(a) * 1.3, h + .1, z + Math.sin(a) * 1.3, .5, 2.6, .1, 0, -a, 0).multiply(M(0, 0, 0, 1, 1, 1, -1.25, 0, 0)), .03) } H.circ(x, z, .35) };
  H.monstera = (x, z, s) => { s = s || 1; for (let k = 0; k < 9; k++) { const a = k * 2.2, r = .3 + (k % 3) * .15; B.add(leaf, BG.sphL, k % 2 ? 0x2f7a3a : 0x3a8a40, M(x + Math.cos(a) * r * s, (.4 + (k % 4) * .2) * s, z + Math.sin(a) * r * s, .42 * s, .04 * s, .3 * s, .4, -a, 0), .02) } H.circ(x, z, .5 * s) };
  H.heliconia = (x, z) => { for (let k = 0; k < 5; k++) { const a = k * 1.3; B.add(leaf, A.geo('petal'), 0x3a8a3a, M(x + Math.cos(a) * .2, .9, z + Math.sin(a) * .2, .25, 1.4, .08, 0, -a, 0).multiply(M(0, 0, 0, 1, 1, 1, -.25, 0, 0))); B.add(MT.v, BG.cone, k % 2 ? 0xff3a2a : 0xffc81a, M(x + Math.cos(a) * .28, 1.5 + k * .08, z + Math.sin(a) * .28, .06, .22, .06, .3, a, 0), .25) } H.circ(x, z, .3) };
  H.pot = (x, z, col, plantCol) => { B.add(MT.v, A.geo('cyl'), col || 0x9a5a3a, M(x, .3, z, .34, .6, .34)); for (let k = 0; k < 8; k++) { const a = k * 2.39; B.add(leaf, A.geo('petal'), plantCol || 0x3a9a3a, M(x + Math.cos(a) * .1, .55, z + Math.sin(a) * .1, .14, .9, .06, 0, -a, 0).multiply(M(0, 0, 0, 1, 1, 1, -.5, 0, 0)), .03) } H.circ(x, z, .4) };
  /* seating */
  /* Thai triangle (axe) cushion: a flat mat with a triangular back-rest lying across its back edge */
  H.cushion = (x, z, ry, col) => { const P = H.frame(x, z, ry), c = Math.cos(ry), s = Math.sin(ry); P(MT.v, BG.box, col, 0, .06, .1, .62, .12, .82); P(MT.v, BG.box, 0xf4e8c8, 0, .125, .1, .64, .012, .05); B.add(MT.v, PRISM, col, M(x - .26 * s, .26, z - .26 * c, .2, .62, .2, 0, ry, Math.PI / 2)) };
  H.lowTable = (x, z, s) => { s = s || 1; H.box(MT.wood, 0x6a4024, x - .6 * s, x + .6 * s, .3, .36, z - .4 * s, z + .4 * s); for (const [dx, dz] of [[-.5, -.3], [.5, -.3], [-.5, .3], [.5, .3]]) H.box(MT.wood, 0x4a2c18, x + dx * s - .04, x + dx * s + .04, 0, .3, z + dz * s - .04, z + dz * s + .04); H.circ(x, z, .55 * s) };
  H.sofa = (x, z, ry, col, w) => { w = w || 2.2; const P = H.frame(x, z, ry); P(MT.v, BG.box, col, 0, .22, 0, w, .44, .85); P(MT.v, BG.box, col, 0, .62, -.36, w, .55, .16); P(MT.v, BG.box, col, -w / 2, .45, 0, .16, .45, .85); P(MT.v, BG.box, col, w / 2, .45, 0, .16, .45, .85); for (let k = 0; k < 3; k++) P(MT.v, BG.box, [0xffd84a, 0x4ac8c8, 0xff6a8a][k], -w / 3 + k * w / 3, .55, -.15, .4, .3, .14, .05); H.circ(x, z, Math.min(1.1, w / 2)) };
  H.palletSofa = (x, z, ry, col, w) => { w = w || 2.4; const P = H.frame(x, z, ry); for (const y of [.07, .21]) { P(MT.wood, BG.box, 0xc8a070, 0, y, 0, w, .1, .9); for (let k = 0; k < 3; k++) P(MT.wood, BG.box, 0xa8804a, -w / 2 + .1 + k * (w - .2) / 2, y - .03, 0, .1, .12, .9) } P(MT.v, BG.box, col, 0, .34, 0, w - .1, .14, .85); P(MT.wood, BG.box, 0xc8a070, 0, .62, -.42, w, .55, .1); P(MT.v, BG.box, col, 0, .62, -.32, w - .2, .45, .12); H.circ(x, z, Math.min(1.15, w / 2)) };
  H.stool = (x, z, col) => { B.add(MT.v, A.geo('cyl'), col || 0x2a2a2a, M(x, .74, z, .2, .06, .2)); B.add(MT.shiny, A.geo('cyl'), 0x9a9aa0, M(x, .37, z, .03, .74, .03)); H.circ(x, z, .22) };
  H.beanbag = (x, z, col) => { B.add(MT.v, BG.sph, col, M(x, .3, z, .55, .38, .55)); H.circ(x, z, .45) };
  H.hammock = (x0, z0, x1, z1, col) => { const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0); for (const [x, z] of [[x0, z0], [x1, z1]]) { B.add(MT.wood, A.geo('cyl6'), 0x6a4a2a, M(x, 1.1, z, .09, 2.2, .09)); H.circ(x, z, .15) } for (let k = 0; k < 8; k++) { const t = (k + .5) / 8, y = 1.05 - Math.sin(t * Math.PI) * .5; B.add(MT.dbl, BG.box, [col, 0xffffff, 0xffd84a][k % 3], M(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, L / 8 + .02, .04, .75, 0, ry, 0), .05) } };
  /* pool table (works with pool.js + lw_games tournaments/wagers via its 'pool table' label) */
  H.poolTable = (x, z, ry, cloth) => { const P = H.frame(x, z, ry); P(MT.v, BG.box, cloth || 0x1a9a3a, 0, .8, 0, 2.6, .05, 1.35, .04); P(MT.wood, BG.box, 0x4a2410, 0, .72, 0, 2.95, .18, 1.7); for (const u of [-1.2, 1.2]) for (const v of [-.6, .6]) P(MT.wood, BG.box, 0x3a1a0c, u, .32, v, .16, .64, .16);
    for (const sd of [-1, 1]) { P(MT.wood, BG.box, 0x5a2e14, 0, .86, sd * .79, 2.95, .1, .12); P(MT.wood, BG.box, 0x5a2e14, sd * 1.42, .86, 0, .12, .1, 1.7) } for (const [u, v] of [[-1.36, -.7], [0, -.73], [1.36, -.7], [-1.36, .7], [0, .73], [1.36, .7]]) P(MT.v, BG.box, 0x0a0a0a, u, .845, v, .12, .03, .12);
    const bc = [0xf2c41a, 0x1a4ad8, 0xd8281a, 0x5a2a9a, 0xf07a1a, 0x1a8a3a, 0x111111, 0xf4f0e4]; for (let k = 0; k < 8; k++) P(MT.shiny, BG.sph, bc[k], .45 + (k % 3) * .06 - (k === 7 ? 1.1 : 0), .855, ((k % 3) - 1) * .06, .03, .03, .03);
    const c = Math.cos(ry), s = Math.sin(ry); for (const k of [-.9, 0, .9]) H.circ(x + k * c, z - k * s, .9) };
  H.poolLamp = (x, y, z, ry, col) => { const P = H.frame(x, z, ry); P(MT.v, BG.box, 0x1a1a1a, 0, y + .5, 0, .02, 1, .02); P(MT.v, BG.box, col || 0x1a6a3a, 0, y, 0, 1.6, .14, .38); P(MT.v, BG.box, 0xfff0c0, 0, y - .08, 0, 1.4, .02, .3, 1) };
  /* lights: emissive bulbs in the batch + optional real point lights (High+ only, capped) */
  H.string = (pts, cols, per, sag) => { cols = cols || [0xffd84a, 0xff4ad2, 0x7ff0ff, 0x7aff8a]; per = per || 10; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; for (let k = 0; k <= per; k++) { const t = k / per; B.add(MT.v, BG.sph, cols[(i * per + k) % cols.length], M(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * (sag || .35), a[2] + (b[2] - a[2]) * t, .06, .06, .06), 1) } B.add(MT.v, BG.box, 0x1a1a1a, M((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - (sag || .35) * .6, (a[2] + b[2]) / 2, Math.hypot(b[0] - a[0], b[2] - a[2]), .01, .01, 0, Math.atan2(-(b[2] - a[2]), b[0] - a[0]), 0)) } };
  H.bunting = (a, b, n) => { n = n || 14; const C = [0xe8303a, 0xffd23a, 0x2a9a4a, 0x3a6ad8, 0xff8ad8, 0xff8a1a]; const ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); for (let k = 0; k < n; k++) { const t = (k + .5) / n, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * .45; B.add(MT.dbl, A.geo('cone4'), C[k % C.length], M(a[0] + (b[0] - a[0]) * t, y - .18, a[2] + (b[2] - a[2]) * t, .2, .36, .02, Math.PI, ry, 0), .12) } B.add(MT.v, BG.box, 0xf4f0e8, M((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .3, (a[2] + b[2]) / 2, Math.hypot(b[0] - a[0], b[2] - a[2]), .008, .008, 0, ry, 0)) };
  H.light = (x, y, z, col, i, d) => { const q = K.q(); if (q < 2 || H.lights.length >= (q > 2 ? 4 : 2)) return null; const l = new THREE.PointLight(col, 0, d || 12, 1.6); l.position.set(x, y, z); l.userData.w41 = i || 1; g.add(l); H.lights.push(l); return l };
  H.ledStrip = (x0, z0, x1, z1, y, col) => { const L = Math.hypot(x1 - x0, z1 - z0); B.add(MT.v, BG.box, col, M((x0 + x1) / 2, y, (z0 + z1) / 2, L, .05, .05, 0, Math.atan2(-(z1 - z0), x1 - x0), 0), 1) };
  /* a painted sign: canvas face + frame; glow follows night */
  H.sign = (draw, x, y, z, ry, w, h, o) => { o = o || {}; const tex = W41.canvas(o.px || 1024, Math.round((o.px || 1024) * h / w), draw), grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry;
    const fm = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: o.glow0 || .15, roughness: o.rough || .6, transparent: !!o.cut, alphaTest: o.cut ? .4 : 0, side: o.cut ? THREE.DoubleSide : THREE.FrontSide }); fm.userData.lin = 1;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fm); face.position.z = o.frame === false ? 0 : .06; grp.add(face);
    if (o.frame !== false) { const fr = new THREE.Mesh(new THREE.BoxGeometry(w + .12, h + .12, .08), AV.std ? AV.std(o.frameCol || 0x1a1a1a, .6, o.metal || 0) : new THREE.MeshStandardMaterial({ color: o.frameCol || 0x1a1a1a })); grp.add(fr) }
    grp.userData.tex = tex; grp.userData.draw = draw; AV.lin && AV.lin(grp); g.add(grp); H.extra.push({ fm, base: o.glow0 || .15, night: o.glowN != null ? o.glowN : .8 }); return grp };
  H.flush = () => { const out = B.flush({ group: g }); W.upd.push(() => { const k = AV.nightK || 0; for (const e of H.extra) e.fm.emissiveIntensity = e.base + k * e.night; for (const l of H.lights) l.intensity = k * 1.4 * l.userData.w41 }); return out };
  return H };

/* ======================= canvases + textures ======================= */
W41.canvas = function (w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle'; draw(c, w, h); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.userData = { keep: true }; return t };
W41.redraw = grp => { const t = grp && grp.userData.tex; if (!t) return; const cv = t.image, c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.textAlign = 'center'; c.textBaseline = 'middle'; grp.userData.draw(c, cv.width, cv.height); t.needsUpdate = true };
W41.relax = (what, mins) => { const S = AV.S; S.time += mins || 20; while (S.time >= 1440) { S.time -= 1440; S.day++ } AV.vitals && AV.vitals.add && AV.vitals.add(8, 7); AV.hud && AV.hud(); AV.toast('🌴 ' + say(what)) };
/* fade, move, fade back (interiors placed elsewhere in the world: basements, upstairs rooms) */
W41.teleport = (x, z, yaw, msg) => { AV.fadeTo(1, 280); setTimeout(() => { const P = AV.P, W = AV.W; if (!W) return; P.x = x; P.z = z; P.y = W.surface(x, z) || 0; P.vx = P.vy = P.vz = 0; P.yaw = yaw || 0; P.pitch = 0; AV.fadeTo(0, 420); if (msg) AV.toast(say(msg)) }, 300) };
/* a stylised neon cannabis leaf (7 leaflets) - shared by bars and shops */
W41.drawLeaf = (c, cx, cy, s, col) => { for (let i = -3; i <= 3; i++) { const a = -Math.PI / 2 + i * .42, len = s * (1 - Math.abs(i) * .17), w = len * .16; c.save(); c.translate(cx, cy); c.rotate(a + Math.PI / 2); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(w, -len * .5, 0, -len); c.quadraticCurveTo(-w, -len * .5, 0, 0); c.strokeStyle = col; c.lineWidth = s * .035; c.shadowColor = col; c.shadowBlur = s * .12; c.stroke(); c.stroke(); c.restore() } c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy + s * .35); c.strokeStyle = col; c.lineWidth = s * .035; c.stroke() };
const TX = {};
W41.tex =name => TX[name] || (TX[name] = ({
  gravel: () => { const t = W41.canvas(256, 256, (c, w, h) => { const r = AV.rng(41); c.fillStyle = '#9a8e7a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 110 + r() * 110 | 0, s = 2 + r() * 5; c.fillStyle = 'rgb(' + v + ',' + (v - 8 - r() * 12 | 0) + ',' + (v - 24 - r() * 16 | 0) + ')'; c.beginPath(); c.ellipse(r() * w, r() * h, s, s * (.6 + r() * .4), r() * 3, 0, TAU); c.fill() } for (let i = 0; i < 400; i++) { c.fillStyle = 'rgba(30,25,20,.35)'; c.fillRect(r() * w, r() * h, 2, 2) } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t },
  thatch: () => { const t = W41.canvas(256, 256, (c, w, h) => { const r = AV.rng(42); c.fillStyle = '#c8a868'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { const x = r() * w, y = r() * h, l = 10 + r() * 30, v = 170 + r() * 70 | 0; c.strokeStyle = 'rgba(' + v + ',' + (v * .78 | 0) + ',' + (v * .45 | 0) + ',.8)'; c.lineWidth = 1 + r() * 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 6, y + l); c.stroke() } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t } })[name]());

/* ======================= staff ======================= */
W41.staff = function (W, id, def, body, x, z, yaw, o) { o = o || {}; AV.NPCS[id] = AV.NPCS[id] || def; const n = AV.npc.spawn(W.ctx, id, { x, z, yaw, body, r: 2.4, speed: 1.1 }); n.home = { x, z, yaw };
  /* venue characters are full skinned bodies (~50k triangles each): only draw them within 70 m (they stay put in their venue) */
  if (!W.w41Staff) { W.w41Staff = []; let acc = 0; W.upd.push(dt => { if ((acc += dt || .016) < .4) return; acc = 0; const P = AV.P; for (const s of W.w41Staff) s.g.visible = Math.hypot(s.g.position.x - P.x, s.g.position.z - P.z) < 70 }) } W.w41Staff.push(n); if (o.tagY) { n.tag.position.y = o.tagY; n.bub.position.y = o.tagY + .7 } return n };

/* ======================= keep auto-placement out of the venues ======================= */
/* lw_interiors.js raises buildings on "free lots" and v4_dress.js drops street props wherever AV.isFree says yes. A venue garden or courtyard is
   open ground, so W.noLot ([x0,x1,z0,z1] rects) makes AV.isFree say no there. Players are not affected (collision uses AV.resolve);
   W41.isFreeRaw keeps the original test for walkability checks. */
W41.isFreeRaw = AV.isFree;
AV.isFree = function (W, x, z, m) { const nl = W && W.noLot; if (nl) for (const r of nl) if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return false; return W41.isFreeRaw.apply(this, arguments) };

/* ======================= per-frame + world hooks ======================= */
AV.frameFns.push(dt => { if (!AV.W || !AV.running) return; try { W41.musicTick(); W41.discoverTick() } catch (e) { if (!W41._warned) { W41._warned = 1; console.warn('w41', e) } } });
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { const nl0 = W && W41.noLotEarly && W41.noLotEarly[W.id]; if (nl0) W.noLot = (W.noLot || []).concat(nl0);   /* 5.0: reserved 4.1 plots exist BEFORE the rest of the enter chain places kiosks and stores (they had landed inside Nuni's bar) */
  if (pe) pe(W); cur = null; curKey = ''; sticky = null; if (!W) return; const h = W41.worldHooks[W.id]; if (!h) return;
  W.upd.push(pinVenue); const t0 = performance.now(); try { h(W); W41.stats.built[W.id] = { ms: Math.round(performance.now() - t0) } } catch (e) { console.error('w41 build', W.id, e); W41.stats.built[W.id] = { err: String(e && e.message || e) } }
  const s = st(); for (const v of W41.list(W.id)) if (v.kind !== 'hidden' || s.found[v.id]) addPlace(W, v); W41.stats.found = Object.keys(s.found).length } }
})(window.AV);
