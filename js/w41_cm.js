/* APEVERSE 4.1 (Agent 4, world-building) - w41_cm.js : Milestone 1, Chiang Mai venues.  Uses js/w41_kit.js.
   PINEAPPLE EXPRESS (Tha Phae Rd, north side): white lightbox sign over a narrow gravel passage, a gold lion medallion, bunting, blue/purple
     LEDs, tropical plants -> an open-plan garden venue behind the shophouses: fire-pit garden + hammocks, a thatched deck with triangle cushions
     and low tables, a bamboo bar (staff + menu + adults-only cannabis menu), a pool & stage pavilion (two working pool tables, DJ booth, sofas).
     Music gets louder as you walk in; a different night every game day (reggae, lo-fi, hip-hop, dub, electronic...), never the Stone Ape set.
   The old Pineapple plot across the road becomes the Bamboo Leaf Café (coffee + cannabis café).
   NUNI'S POOL & KARAOKE BAR (name not confirmed by the owner, so the fascia carries no name): three doors east of Giant Hostel. Bright green
     pool table under a hanging lamp, disco lights + mirror ball, wall fans, pallet sofas, small drinks counter, blue neon leaf, karaoke corner.
     Nuni invites you from Giant Hostel (mission cm_nuni_invite: walk over together, a game of pool, a karaoke song).
   HIDDEN VENUES (not on the map until found, you hear them first): Irie Yard (reggae garden in an Old City courtyard, through a narrow alley),
     The Crate (underground hip-hop basement behind a steel door off the Warorot lane), Moonbeam (psychedelic lounge at the end of a jungle
     path on the east bank of the Ping).
   Hooks into world_chiang_mai.js: AV.w41.cmPlan() (reserved plots, a frontage gap, retire the old Pineapple sign). */
'use strict';
(function (AV) {
const W41 = AV.w41; if (!W41 || !W41.builder) return;
const tr = AV.tr, K = AV.kit, A = AV.arch, C = AV.chars, M = K.M, BG = K.BG, TAU = Math.PI * 2, say = W41.say, L = (en, es) => [en, es];
const hour = () => ((AV.S.time || 0) / 60) % 24;
const plan = { gaps: [] };
const PX = { pass: [212.9, 215.5], zIn: -19.2, dj: { x: 224.5, y: 2.4, z: -47.4 } };
const NB = { x0: 40.5, x1: 52.5, z0: 49.7, z1: 61.7 };
const RG = { alley: [-31.6, -29.2], yard: { x0: 18.4, x1: 42.6, z0: -42.6, z1: -19.4 } };
const BS = { door: [167.9, -34.75], room: { x0: 292, x1: 308, z0: 120, z1: 142 } };
const MB = { clear: { x0: 291, x1: 308, z0: -112, z1: -88 } };
const inR = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
const NOLOT = [[199.5, 233.5, -50.5, -18.6], [211.5, 216.8, -18.6, -5.4], [40.3, 52.7, 47.4, 62], [6, 42.8, -42.8, -19.2], [158.5, 170.5, -40.5, -29.5], [290, 310, 118, 144], [288, 310, -114, -40]];
W41.noLotEarly = Object.assign(W41.noLotEarly || {}, { chiang_mai: NOLOT });   /* 5.0: applied by w41_kit before the other world-enter hooks */

/* ---------- plan for world_chiang_mai.js (called at the start of every Chiang Mai build) ---------- */
W41.cmPlan = () => { plan.gaps = []; return {
  reserve: [{ id: 'px_b', x0: 199.5, x1: 216.5, z0: -31, z1: -18.6 }, { id: 'px_a', x0: 215.5, x1: 233.6, z0: -31, z1: -18.6 }, { id: 'px_c', x0: 215.5, x1: 233.6, z0: -50.6, z1: -30 }, { id: 'px_pass', x0: 211.5, x1: 216.8, z0: -19, z1: -5.6 },
    { id: 'nuni', x0: 40.3, x1: 52.7, z0: 49.5, z1: 62 }, { id: 'rg_alley', x0: 6.2, x1: 18.4, z0: -32.2, z1: -28.6 }, { id: 'rg_yard', x0: 18.2, x1: 42.8, z0: -42.8, z1: -19.2 },
    { id: 'bs_door', x0: 159.5, x1: 170.5, z0: -40.5, z1: -29.5 }, { id: 'bs_room', x0: 290, x1: 310, z0: 118, z1: 144 }, { id: 'mb_clear', x0: 289, x1: 310, z0: -114, z1: -86 }, { id: 'mb_path', x0: 287, x1: 302, z0: -88, z1: -43 }],
  gap: (R, face) => { if (face === 's' && R.x0 < 216.4 && R.x1 > 211.6 && R.z0 < -8 && R.z1 > -19) { plan.gaps.push([R.x0, R.x1]); return true } return false },
  skipPine: true } };

/* ---------- venue registry (stable ids for the music agent: AV.w41.events[id] = (day, hour) => ({ genre, title, playlist })) ---------- */
const PX_NIGHTS = [{ genre: 'reggae', title: L('Roots Reggae Night', 'Noche de roots reggae') }, { genre: 'lofi', title: L('Lo-fi Lounge', 'Lo-fi lounge') }, { genre: 'hiphop', title: L('Hip-Hop & Turntables', 'Hip-hop y platos') },
  { genre: 'dub', title: L('Dub Sound System', 'Sound system dub') }, { genre: 'electronic', title: L('Electronic Garden', 'Jardín electrónico') }, { genre: 'reggae', title: L('Saturday Skank', 'Sábado skank') }, { genre: 'lofi', title: L('Sunday Chill-out', 'Domingo chill-out') }];
W41.register({ id: 'cm_pineapple_express', world: 'chiang_mai', kind: 'venue', name: L('Pineapple Express (garden bar)', 'Pineapple Express (bar jardín)'), pos: PX.dj, hear: 58, bed: .05, door: [214.2, -6.6], area: [200, 233, -50, -7],
  genres: ['reggae', 'dub', 'lofi', 'hiphop', 'electronic'], rotation: PX_NIGHTS, open: () => { const h = hour(); return h >= 16 || h < 2 } });
W41.register({ id: 'cm_nuni_bar', world: 'chiang_mai', kind: 'venue', name: L("Nuni's pool & karaoke bar (name to be confirmed)", 'Bar de billar y karaoke de Nuni (nombre por confirmar)'), pos: { x: 44, y: 2.6, z: 60.4 }, hear: 20, bed: .05, door: [46.5, 48.6],
  genres: ['lofi', 'thai', 'funk'], rotation: [{ genre: 'lofi' }, { genre: 'thai' }, { genre: 'funk' }], open: () => { const h = hour(); return h >= 17 || h < 2 } });
W41.register({ id: 'cm_hidden_reggae_garden', world: 'chiang_mai', kind: 'hidden', name: L('Irie Yard (secret reggae garden)', 'Irie Yard (jardín reggae secreto)'), blurb: L('a courtyard sound system behind the shophouses', 'un sound system en un patio detrás de las tiendas'),
  pos: { x: 21.5, y: 2.2, z: -34 }, hear: 44, bed: .04, door: [5.6, -30.4], area: [RG.yard.x0, RG.yard.x1, RG.yard.z0, RG.yard.z1], genres: ['reggae', 'dub'], rotation: [{ genre: 'reggae', title: L('Roots session', 'Sesión roots') }, { genre: 'dub', title: L('Dub session', 'Sesión dub') }], open: () => { const h = hour(); return h >= 15 || h < 1 } });
const inBasement = () => inR(BS.room, AV.P.x, AV.P.z);
W41.register({ id: 'cm_hidden_basement', world: 'chiang_mai', kind: 'hidden', name: L('The Crate (underground hip-hop club)', 'The Crate (club de hip-hop subterráneo)'), blurb: L('down the stairs behind the steel door', 'bajando las escaleras tras la puerta de acero'),
  get pos() { return inBasement() ? { x: 300, y: 2, z: 122.5 } : { x: 165, y: .6, z: -34.75 } }, get hear() { return inBasement() ? 40 : 26 }, bed: .03, door: BS.door, area: [BS.room.x0, BS.room.x1, BS.room.z0, BS.room.z1],
  genres: ['hiphop', 'funk'], rotation: [{ genre: 'hiphop', title: L('Cypher night', 'Noche de cypher') }, { genre: 'hiphop', title: L('Turntable battle', 'Batalla de platos') }, { genre: 'funk', title: L('Funk & breaks', 'Funk y breaks') }], open: () => { const h = hour(); return h >= 20 || h < 3 } });
W41.register({ id: 'cm_hidden_moonbeam', world: 'chiang_mai', kind: 'hidden', name: L('Moonbeam (jungle lounge)', 'Moonbeam (lounge en la jungla)'), blurb: L('a psychedelic lounge at the end of the jungle path', 'un lounge psicodélico al final del sendero de la jungla'),
  pos: { x: 299.5, y: 2.2, z: -104 }, hear: 62,   /* audible from the footbridge: you follow it up the path */ bed: .04, door: [289.5, -44], area: [MB.clear.x0, MB.clear.x1, MB.clear.z0, MB.clear.z1], genres: ['psychedelic', 'electronic', 'lofi'],
  rotation: [{ genre: 'psychedelic', title: L('Full-moon drift', 'Deriva de luna llena') }, { genre: 'electronic', title: L('Jungle techno', 'Techno de jungla') }, { genre: 'psychedelic', title: L('Sound bath', 'Baño de sonido') }, { genre: 'lofi', title: L('Sunrise beats', 'Beats al amanecer') }], open: () => { const h = hour(); return h >= 18 || h < 4 } });

/* ---------- helpers ---------- */
const npcDef = (name, ten, tes, col, persona, greet, barks) => ({ name, title: [ten, tes], col, look: {}, persona, greet: c => [c.t(greet[0], greet[1])], barks: c => barks.map(b => c.t(b[0], b[1])) });
const body = seed => { try { return C.crew.guest(seed) } catch (e) { return undefined } };
const font = (c, px, f) => { c.font = px + 'px ' + f };
const fit = (c, t, x, y, mw) => { let s = parseInt(c.font.match(/(\d+)px/)[1]); while (c.measureText(t).width > mw && s > 10) { s -= 2; c.font = c.font.replace(/\d+px/, s + 'px') } c.fillText(t, x, y) };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath() };
const TH = '"Leelawadee UI","Leelawadee","Tahoma","Noto Sans Thai",sans-serif';

/* ---------- painted signs ---------- */
function drawPineSign(c, W, H) {   /* the white illuminated lightbox */
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ece8dc'); c.fillStyle = g; rr(c, 6, 6, W - 12, H - 12, 34); c.fill(); c.strokeStyle = '#d8d2c4'; c.lineWidth = 6; c.stroke();
  const px = H * .55, py = H * .54; c.fillStyle = '#f2b81e'; c.beginPath(); c.ellipse(px, py + H * .06, H * .17, H * .24, 0, 0, TAU); c.fill(); c.strokeStyle = '#b07a12'; c.lineWidth = 3; for (let k = -4; k <= 4; k++) { c.beginPath(); c.moveTo(px + k * 14 - 50, py - 50); c.lineTo(px + k * 14 + 50, py + 90); c.stroke(); c.beginPath(); c.moveTo(px + k * 14 + 50, py - 50); c.lineTo(px + k * 14 - 50, py + 90); c.stroke() }
  c.fillStyle = '#2f8a2a'; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(px, py - H * .16); c.quadraticCurveTo(px + k * 20, py - H * .36, px + k * 30, py - H * .44); c.quadraticCurveTo(px + k * 10, py - H * .32, px, py - H * .16); c.fill() }
  c.fillStyle = '#1d4a22'; font(c, H * .36 | 0, 'italic bold "Cooper Black","Bookman Old Style",Georgia,serif'); fit(c, 'Pineapple Express', W * .58, H * .42, W - H * 1.2);
  c.fillStyle = '#5a5a52'; font(c, H * .12 | 0, '"Segoe UI",Arial,sans-serif'); fit(c, 'GARDEN BAR · LIVE DJs · CHILL', W * .58, H * .73, W - H * 1.2); c.fillStyle = '#7a7a70'; font(c, H * .1 | 0, TH); fit(c, 'สับปะรด เอ็กซ์เพรส', W * .58, H * .87, W - H * 1.2) }
function drawLion(c, W, H) {   /* round gold lion medallion (fictional 'Golden Lion' beer, not a real brand) */
  const cx = W / 2, cy = H / 2, R = W * .48; c.clearRect(0, 0, W, H); c.fillStyle = '#e8b830'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill(); c.fillStyle = '#7a1414'; c.beginPath(); c.arc(cx, cy, R * .86, 0, TAU); c.fill();
  c.strokeStyle = '#f6d260'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, R * .8, 0, TAU); c.stroke(); c.fillStyle = '#f2c840';
  c.save(); c.translate(cx, cy + R * .05); const s = R / 100;   /* rampant lion: body, mane, raised paws, tail */
  c.beginPath(); c.ellipse(5 * s, 20 * s, 26 * s, 34 * s, -.35, 0, TAU); c.fill(); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; c.beginPath(); c.moveTo(-12 * s + Math.cos(a) * 18 * s, -30 * s + Math.sin(a) * 18 * s); c.lineTo(-12 * s + Math.cos(a + .2) * 34 * s, -30 * s + Math.sin(a + .2) * 34 * s); c.lineTo(-12 * s + Math.cos(a + .45) * 18 * s, -30 * s + Math.sin(a + .45) * 18 * s); c.fill() }
  c.beginPath(); c.arc(-12 * s, -30 * s, 20 * s, 0, TAU); c.fill(); c.lineWidth = 9 * s; c.strokeStyle = '#f2c840'; c.lineCap = 'round'; for (const [x0, y0, x1, y1] of [[-2, -6, -40, -22], [4, 4, -34, 8], [18, 44, 8, 72], [-4, 44, -22, 70]]) { c.beginPath(); c.moveTo(x0 * s, y0 * s); c.lineTo(x1 * s, y1 * s); c.stroke() }
  c.beginPath(); c.moveTo(28 * s, 34 * s); c.quadraticCurveTo(60 * s, 20 * s, 48 * s, -14 * s); c.stroke(); c.beginPath(); c.arc(48 * s, -18 * s, 6 * s, 0, TAU); c.fill(); c.fillStyle = '#7a1414'; c.beginPath(); c.arc(-18 * s, -34 * s, 3 * s, 0, TAU); c.fill(); c.restore();
  c.fillStyle = '#f6d260'; font(c, R * .2 | 0, 'bold Georgia,serif'); c.fillText('GOLDEN LION', cx, cy - R * .62); font(c, R * .14 | 0, 'bold Georgia,serif'); c.fillText('· LAGER ·', cx, cy + R * .66) }
function drawEvent(c, W, H) {   /* tonight's night at Pineapple Express (redrawn every game day) */
  const v = W41.venues.cm_pineapple_express, ev = W41.tonight(v), col = { reggae: ['#1a6a2a', '#ffd23a', '#e8303a'], dub: ['#141a2a', '#7ad8ff', '#ffd23a'], lofi: ['#3a2a5a', '#ffb8e0', '#9ad8ff'], hiphop: ['#111111', '#ffd23a', '#ff4ad2'], electronic: ['#0a0a2a', '#4af0ff', '#c84aff'] }[ev.genre] || ['#222', '#fff', '#ffd23a'];
  c.fillStyle = col[0]; c.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { c.fillStyle = col[1 + i % 2]; c.globalAlpha = .12; c.beginPath(); c.arc((i * 137) % W, (i * 71) % H, 30 + (i * 13) % 90, 0, TAU); c.fill() } c.globalAlpha = 1;
  c.fillStyle = col[1]; font(c, H * .12 | 0, 'bold "Segoe UI",Arial,sans-serif'); c.fillText('PINEAPPLE EXPRESS PRESENTS', W / 2, H * .14); c.fillStyle = '#ffffff'; font(c, H * .26 | 0, 'bold "Arial Black",Impact,sans-serif'); fit(c, say(ev.title || '').toUpperCase(), W / 2, H * .42, W - 60);
  c.fillStyle = col[2]; font(c, H * .13 | 0, 'italic bold Georgia,serif'); fit(c, W41.genreName(ev.genre), W / 2, H * .66, W - 60); c.fillStyle = '#ffffff'; font(c, H * .09 | 0, '"Segoe UI",Arial,sans-serif'); c.fillText('20:00 – LATE · FREE ENTRY · ' + tr('DAY ', 'DÍA ') + (AV.S.day || 1), W / 2, H * .86) }
function drawLeafCafe(c, W, H) { c.fillStyle = '#1e3a24'; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += H / 5) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, y + H / 5 - 3, W, 3) } c.strokeStyle = '#d8c890'; c.lineWidth = 8; c.strokeRect(14, 14, W - 28, H - 28);
  W41.drawLeaf(c, H * .55, H * .55, H * .42, '#8ae86a'); c.fillStyle = '#f4ecd2'; font(c, H * .34 | 0, 'italic bold "Segoe Script","Brush Script MT",Georgia,cursive'); fit(c, 'Bamboo Leaf', W * .6, H * .38, W - H * 1.1);
  c.fillStyle = '#d8c890'; font(c, H * .13 | 0, 'bold "Segoe UI",Arial,sans-serif'); fit(c, 'CAFÉ · CANNABIS · COFFEE', W * .6, H * .66, W - H * 1.1); c.fillStyle = '#b8d8a8'; font(c, H * .1 | 0, TH); fit(c, 'ใบไผ่ คาเฟ่ · 20+', W * .6, H * .84, W - H * 1.1) }
function drawPoolKaraoke(c, W, H) { c.fillStyle = '#0c0a16'; c.fillRect(0, 0, W, H); const neon = (t, x, y, f, col, bl) => { c.font = f; c.shadowColor = col; c.shadowBlur = bl; c.lineWidth = 4; c.strokeStyle = col; c.strokeText(t, x, y); c.fillStyle = '#ffffff'; c.fillText(t, x, y); c.shadowBlur = 0 };
  c.fillStyle = '#111'; c.beginPath(); c.arc(H * .5, H * .5, H * .32, 0, TAU); c.fill(); c.strokeStyle = '#7aff9a'; c.shadowColor = '#7aff9a'; c.shadowBlur = 16; c.lineWidth = 5; c.stroke(); c.shadowBlur = 0; c.fillStyle = '#fff'; c.beginPath(); c.arc(H * .5, H * .44, H * .12, 0, TAU); c.fill(); c.fillStyle = '#111'; font(c, H * .16 | 0, 'bold Arial'); c.fillText('8', H * .5, H * .45);
  c.save(); c.translate(W - H * .5, H * .5); c.rotate(.4); c.strokeStyle = '#ff4ad2'; c.shadowColor = '#ff4ad2'; c.shadowBlur = 16; c.lineWidth = 6; c.beginPath(); c.ellipse(0, -H * .14, H * .1, H * .14, 0, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, H * .3); c.stroke(); c.restore(); c.shadowBlur = 0;
  neon('POOL & KARAOKE', W / 2, H * .42, 'bold ' + (H * .3 | 0) + 'px "Arial Black",Impact,sans-serif', '#4ad8ff', 26); neon('พูล & คาราโอเกะ', W / 2, H * .78, 'bold ' + (H * .16 | 0) + 'px ' + TH, '#ff4ad2', 18) }
function drawNeonLeaf(c, W, H) { c.fillStyle = '#0a0c1a'; rr(c, 4, 4, W - 8, H - 8, 30); c.fill(); W41.drawLeaf(c, W / 2, H * .56, H * .4, '#3ab8ff'); W41.drawLeaf(c, W / 2, H * .56, H * .4, '#bfe8ff') }
function drawKaraokeTV(c, W, H) { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1a1a6a'); g.addColorStop(1, '#5a1a6a'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#ff9ad8'; font(c, H * .2 | 0, 'bold "Arial Black",Impact,sans-serif'); c.fillText('♪ KARAOKE ♪', W / 2, H * .2);
  for (let k = 0; k < 3; k++) { c.fillStyle = k === 1 ? '#7ff0ff' : '#ffffff'; rr(c, W * .14, H * (.42 + k * .17), W * (.72 - k * .12), H * .08, 10); c.fill() } c.fillStyle = '#ffd84a'; font(c, H * .07 | 0, TH + ''); c.fillText('เพลงไทย · English · 日本語', W / 2, H * .94) }
function drawIrieMural(c, W, H) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ff8a3a'); g.addColorStop(.5, '#ffd23a'); g.addColorStop(.72, '#ff6a8a'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#ffeaa0'; c.beginPath(); c.arc(W * .5, H * .62, H * .26, 0, TAU); c.fill();
  c.fillStyle = '#1a1410'; for (const [x, h] of [[.12, .7], [.24, .55], [.8, .66], [.9, .5]]) { c.fillRect(W * x - 5, H * (1 - h), 10, H * h); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI - Math.PI; c.beginPath(); c.ellipse(W * x + Math.cos(a) * 50, H * (1 - h) + Math.sin(a) * 18, 56, 10, a, 0, TAU); c.fill() } }
  const s = ['#e8303a', '#ffd23a', '#2a9a4a']; s.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, H * (.84 + i * .053), W, H * .055) });
  c.fillStyle = '#1a1410'; font(c, H * .2 | 0, 'bold "Cooper Black",Georgia,serif'); c.fillText('IRIE YARD', W / 2, H * .2); c.font = 'italic ' + (H * .07 | 0) + 'px Georgia,serif'; c.fillText('roots · dub · culture', W / 2, H * .32) }
function drawGraffiti(seed, word) { return (c, W, H) => { const r = AV.rng(seed); c.fillStyle = '#6a6a66'; c.fillRect(0, 0, W, H); for (let i = 0; i < 1200; i++) { c.fillStyle = 'rgba(' + (r() < .5 ? '40,40,40' : '200,200,200') + ',.08)'; c.fillRect(r() * W, r() * H, 3, 3) }
  for (let i = 0; i < 14; i++) { c.fillStyle = ['#ff4ad2', '#4ad8ff', '#ffd23a', '#7aff6a', '#ff6a3a'][i % 5]; c.globalAlpha = .55; c.beginPath(); c.ellipse(r() * W, r() * H, 20 + r() * 80, 10 + r() * 40, r() * 3, 0, TAU); c.fill() } c.globalAlpha = 1;
  c.lineJoin = 'round'; font(c, H * .5 | 0, 'bold "Arial Black",Impact,sans-serif'); c.lineWidth = H * .08; c.strokeStyle = '#111'; c.strokeText(word, W / 2, H * .55); const gg = c.createLinearGradient(0, H * .3, 0, H * .8); gg.addColorStop(0, '#ffd23a'); gg.addColorStop(1, '#ff4ad2'); c.fillStyle = gg; c.fillText(word, W / 2, H * .55);
  c.lineWidth = H * .02; c.strokeStyle = '#ffffff'; c.strokeText(word, W / 2, H * .55) } }
function drawMandala(c, W, H) { c.fillStyle = '#16082a'; c.fillRect(0, 0, W, H); const cx = W / 2, cy = H / 2; for (let ring = 6; ring > 0; ring--) { const n = ring * 6, R = Math.min(W, H) * .08 * ring; for (let k = 0; k < n; k++) { const a = k / n * TAU; c.fillStyle = ['#ff4ad2', '#4af0ff', '#c8ff4a', '#ffb84a', '#9a6aff'][(k + ring) % 5]; c.globalAlpha = .85; c.beginPath(); c.ellipse(cx + Math.cos(a) * R, cy + Math.sin(a) * R, R * .18, R * .07, a, 0, TAU); c.fill() } } c.globalAlpha = 1 }
function drawWoodSign(t1, t2, bg, fg) { return (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += H / 4) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, y, W, 3) } c.fillStyle = fg; font(c, H * .42 | 0, 'bold "Cooper Black",Georgia,serif'); fit(c, t1, W / 2, H * .42, W - 30); font(c, H * .17 | 0, 'italic Georgia,serif'); fit(c, t2, W / 2, H * .78, W - 30) } }

/* ======================= build ======================= */
W41.worldHooks.chiang_mai = function (W) {
  const T = (x, z, r, label, fn, show) => { const t = { x, z, r, label, fn, show }; W.T.push(t); return t };
  const anim = []; W.upd.push((dt, t) => { for (const f of anim) f(dt, t || AV.now()) });
  if (!(W.noLot || []).some(r => r === NOLOT[2])) W.noLot = (W.noLot || []).concat(NOLOT);
  buildPineapple(W, T, anim); buildLeafCafe(W, T); buildNuni(W, T, anim); buildIrie(W, T); buildBasement(W, T, anim); buildMoonbeam(W, T, anim);
  W41.stats.cm = { cols: W.cols.length, T: W.T.length, gaps: plan.gaps.length } };

/* ---------------- PINEAPPLE EXPRESS ---------------- */
function buildPineapple(W, T, anim) { const H = W41.builder(W), MT = H.MT, [p0, p1] = PX.pass, pm = (p0 + p1) / 2;
  /* the frontage either side of the passage: the shophouses that overlapped it were left out (plan.gaps); close them with two narrow buildings */
  const g0 = plan.gaps.length ? Math.min(...plan.gaps.map(g => g[0])) : 211.6, g1 = plan.gaps.length ? Math.max(...plan.gaps.map(g => g[1])) : 216.4;
  const fill = (x0, x1, col, trim) => { if (x1 - x0 < .25) return; H.box(MT.stucco, col, x0, x1, 0, 6.4, -18, -7.2); H.solid(x0, x1, -18, -7.2); H.box(MT.v, trim, x0 - .05, x1 + .05, 6.4, 6.6, -18.1, -7.1); H.box(MT.v, trim, x0, x1, 3.3, 3.45, -7.25, -7.1);
    for (let x = x0 + .7; x < x1 - .6; x += 1.6) { H.box(MT.v, 0x1a2a3a, x - .4, x + .4, 4.1, 5.6, -7.26, -7.2, .05); H.box(MT.wood, 0x6a4a2a, x - .5, x + .5, 4.0, 4.06, -7.35, -7.15) } };
  fill(g0 + .15, p0 - .02, 0x7a4a32, 0x3a2416); fill(p1 + .02, g1 - .15, 0x2f6a4a, 0x1a3a2a);
  /* gate: two dark posts + a beam carrying the WHITE illuminated sign */
  for (const x of [p0 - .08, p1 + .08]) { H.box(MT.v, 0x1a1a1e, x - .1, x + .1, 0, 4.7, -7.15, -6.95); H.circ(x, -7.05, .14) } H.box(MT.v, 0x1a1a1e, p0 - .3, p1 + .3, 4.55, 4.7, -7.15, -6.95);
  H.sign(drawPineSign, pm, 4.15, -6.92, 0, 3.8, 1.05, { frameCol: 0xf0f0f0, metal: .4, glow0: .45, glowN: 1.5, rough: .3 });
  /* gold lion medallion on a bracket, double-sided, perpendicular to the street */
  H.box(MT.v, 0x1a1a1e, p0 - 1.3, p0 - .1, 3.62, 3.68, -6.9, -6.84); for (const ry of [Math.PI / 2, -Math.PI / 2]) H.sign(drawLion, p0 - .78, 3.0, -6.87 + (ry > 0 ? .02 : -.02), ry, 1.1, 1.1, { frame: false, cut: true, px: 512, glow0: .3, glowN: 1.1 });
  /* tonight's poster on an A-frame on the pavement, right of the passage */
  const poster = H.sign(drawEvent, p1 + 1.0, 1.0, -6.1, 0, 1.05, 1.5, { frameCol: 0x2a1a0a, px: 512, glow0: .25, glowN: .7 }); poster.rotation.x = -.18; H.box(MT.wood, 0x3a2412, p1 + .5, p1 + 1.5, 0, .08, -6.5, -5.7);
  let lastDay = -1; anim.push(() => { if (AV.S.day !== lastDay) { lastDay = AV.S.day; W41.redraw(poster); W41.redraw(banner) } });
  /* the passage: gravel, bamboo-clad sides, plants, bunting, blue / purple LEDs, fairy lights */
  H.gravel(p0, p1, PX.zIn, -7.2); for (let z = -8.2; z > PX.zIn; z -= 1.1) H.box(MT.stone, 0xb8b0a0, pm - .32, pm + .32, .02, .06, z - .25, z + .25);
  H.fence(p0, -7.3, p0, PX.zIn - .1, 2.5); H.fence(p1, -7.3, p1, PX.zIn - .1, 2.5);
  for (let i = 0, z = -8.6; z > PX.zIn + .8; z -= 2.2, i++) { if (i % 2) H.pot(p0 + .35, z, 0x9a5a3a, 0x3aa84a); else H.pot(p1 - .35, z, 0x4a6aa8, 0x2f8a3a) }
  H.banana(p0 + .3, -18.2, .8); H.banana(p1 - .3, -12.6, .7);
  for (let z = -7.6; z > PX.zIn + .4; z -= 1.7) H.bunting([p0 + .05, 3.15, z], [p1 - .05, 3.0, z - .85], 6);
  H.ledStrip(p0 + .1, -7.4, p0 + .1, PX.zIn, 2.52, 0x3a5aff); H.ledStrip(p1 - .1, -7.4, p1 - .1, PX.zIn, 2.52, 0xa040ff); H.ledStrip(p0 + .08, -7.4, p0 + .08, PX.zIn, .12, 0xa040ff); H.ledStrip(p1 - .08, -7.4, p1 - .08, PX.zIn, .12, 0x3a5aff);
  H.string([[p0 + .1, 3.5, -7.4], [p1 - .1, 3.45, -10], [p0 + .1, 3.5, -12.6], [p1 - .1, 3.45, -15.2], [p0 + .1, 3.5, -17.8], [p1 - .1, 3.45, -19.6]], [0x6a8aff, 0xc86aff, 0xffffff], 9, .25);
  H.light(pm, 2.6, -12.5, 0x6a5aff, 1.1, 10);
  /* the venue perimeter (bamboo fence) */
  H.fence(200, PX.zIn, p0, PX.zIn, 2.4); H.fence(p1, PX.zIn, 233, PX.zIn, 2.4); H.fence(200, -30.5, 200, PX.zIn, 2.4); H.fence(200, -30.5, 216, -30.5, 2.4); H.fence(216, -50, 216, -30.5, 2.4); H.fence(216, -50, 233, -50, 2.6); H.fence(233, -50, 233, PX.zIn, 2.4);
  /* zone B: garden (gravel, fire pit, hammocks, jungle edge) */
  H.gravel(200, 216, -30.5, PX.zIn);
  { const fx = 207.5, fz = -25.2; H.part(MT.stone, A.geo('ring'), 0x8a8478, M(fx, .12, fz, 1, 1.4, 1, Math.PI / 2, 0, 0)); H.part(MT.v, BG.cyl, 0x2a1a10, M(fx, .06, fz, .9, .1, .9)); for (let k = 0; k < 7; k++) H.part(MT.v, BG.cone, [0xff6a1a, 0xffb83a, 0xff3a1a][k % 3], M(fx + Math.cos(k) * .3, .35, fz + Math.sin(k) * .3, .16, .5 + (k % 3) * .2, .16), 1); H.circ(fx, fz, 1.2);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + .3; H.cushion(fx + Math.cos(a) * 2.3, fz + Math.sin(a) * 2.3, -a + Math.PI / 2, [0xe8303a, 0xffd23a, 0x2a9a4a, 0x3a6ad8, 0xff8ad8, 0xff8a1a, 0x9a4ad8][k]) }
    H.light(fx, 1.2, fz, 0xff8a3a, .9, 8); T(fx + 1.6, fz, 2.2, () => tr('🔥 Sit by the fire pit (relax)', '🔥 Sentarte junto al fuego (relajarse)'), () => W41.relax(L('You sit by the fire. Someone passes a guitar around.', 'Te sientas junto al fuego. Alguien pasa una guitarra.'))) }
  H.hammock(201.4, -21, 201.4, -25.2, 0xff6a3a); H.hammock(203.4, -26.4, 203.4, -30.0, 0x3ac8c8); T(202.4, -23.2, 2, () => tr('🌴 Swing in a hammock (relax)', '🌴 Mecerte en una hamaca (relajarse)'), () => W41.relax(L('You sway in the hammock. Time slows down.', 'Te meces en la hamaca. El tiempo va más lento.'), 30));
  for (const [x, z, k] of [[200.9, -29.6, 'b'], [205.2, -29.7, 'm'], [209.6, -29.8, 'b'], [212.4, -29.6, 'p'], [204.4, -20, 'h'], [208.8, -19.9, 'h'], [211.8, -20.2, 'm'], [200.9, -20.1, 'p']]) { if (k === 'b') H.banana(x, z, 1); else if (k === 'p') H.palm(x, z, 5.5); else if (k === 'm') H.monstera(x, z, 1.2); else H.heliconia(x, z) }
  H.string([[200.2, 3.2, -19.4], [208, 3.6, -25], [215.8, 3.2, -30.3]], [0xffe8a0, 0xffd080], 14, .4); H.string([[200.2, 3.2, -30.3], [208, 3.6, -25], [215.8, 3.2, -19.4]], [0x9a7aff, 0x6ab8ff], 14, .4);
  /* zone A: thatched deck - cushions + low tables, sofas, bar */
  H.deck(216, 233, -30.5, PX.zIn, .06);
  for (const [x, z] of [[216.4, -19.6], [216.4, -30.1], [224.6, -19.6], [224.6, -30.1], [232.6, -19.6], [232.6, -30.1]]) { H.part(MT.wood, A.geo('cyl6'), 0x5a3a1e, M(x, 1.75, z, .14, 3.5, .14)); H.circ(x, z, .2) }
  for (const s of [-1, 1]) H.part(H.thatch, BG.box, 0xd8b878, M(224.6, 4.05, -24.85 + s * 2.75, 17.4, .22, 5.9, s * .21, 0, 0));
  H.box(MT.wood, 0x5a3a1e, 216.2, 233, 4.6, 4.72, -24.95, -24.75);
  H.ledStrip(216.4, -19.5, 232.8, -19.5, 3.35, 0x3a5aff); H.ledStrip(216.4, -30.2, 232.8, -30.2, 3.35, 0xa040ff);
  for (const [x, z] of [[219, -22.6], [219, -27.4], [223.4, -25]]) { H.lowTable(x, z); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + Math.PI / 4; H.cushion(x + Math.cos(a) * 1.1, z + Math.sin(a) * 1.1, -a + Math.PI / 2, [0xe8303a, 0xffd23a, 0x3aa8a8, 0xff8ad8][(k + Math.round(x)) % 4]) } }
  H.sofa(225.6, -20.1, Math.PI, 0x7a3aa8, 2.4); H.beanbag(214.2, -27.6, 0xff6a3a); H.beanbag(213.4, -29.2, 0x3ac8ff);
  T(221, -25, 2.4, () => tr('🛋️ Sink into the floor cushions (relax)', '🛋️ Hundirte en los cojines (relajarse)'), () => W41.relax(L('Cushions, a cold drink, the bass in your chest. Perfect.', 'Cojines, algo frío, el bajo en el pecho. Perfecto.')));
  /* bamboo bar along the east fence */
  H.box(MT.wood, 0xc8a060, 229.7, 230.7, 0, 1.05, -29.2, -21.2); H.box(MT.wood, 0x6a4024, 229.55, 230.85, 1.05, 1.12, -29.3, -21.1); H.solid(229.7, 230.7, -29.2, -21.2);
  for (let z = -28.9; z < -21.3; z += .26) H.part(MT.wood, A.geo('cyl6'), 0xd8b870, M(229.66, .52, z, .05, 1.04, .05));
  H.box(MT.wood, 0x5a3a1e, 232.3, 232.8, 0, 2.6, -29, -21.4); H.solid(232.3, 232.8, -29, -21.4); for (let k = 0; k < 3; k++) H.box(MT.wood, 0x8a6a3a, 232.0, 232.8, 1.2 + k * .55, 1.25 + k * .55, -29, -21.4);
  for (let k = 0; k < 30; k++) { const z = -28.7 + (k % 15) * .48, y = 1.25 + (k / 15 | 0) * .55; H.part(MT.dbl, A.geo('cyl'), [0x2a7a3a, 0x8a5a1a, 0xd8d8d8, 0xffd23a, 0x3a3aa8][k % 5], M(232.15, y + .16, z, .045, .32, .045), .15) }
  H.sign(drawWoodSign('Fresh fruit shakes', 'Golden Lion · buckets · coconuts', '#3a2412', '#ffd23a'), 232.25, 2.95, -25.2, -Math.PI / 2, 3.2, .8, { frameCol: 0x2a1a0a, px: 768 });
  for (let z = -28.4; z < -21.6; z += 1.25) H.stool(228.9, z, 0x3a2a1a);
  H.light(230.4, 3.0, -25.2, 0xffb070, .8, 9);
  const barMenu = () => W41.menu('🍍 Pineapple Express', [['pineapple_shake', 15, .8], ['w41_mango_lassi', 9, .6], ['w41_coco', 8, .3], ['w41_lion_lager', 14, .3], ['beer', 12, .3], ['w41_bucket', 30, 1], ['thai_tea', 8, .5], ['w41_roti', 7, 1], ['water', 5]], { prep: L('Joy blends it with ice and a whole pineapple...', 'Joy lo bate con hielo y una piña entera...'), served: L('Served in a pineapple. U to drink.', 'Servido en una piña. U para beber.') });
  T(228.7, -24, 2.2, () => tr('🍍 Pineapple Express bar: order (shakes, Golden Lion, buckets)', '🍍 Barra del Pineapple Express: pedir (batidos, Golden Lion, cubos)'), barMenu);
  T(228.7, -28.3, 2, () => tr('🌿 Pineapple Express cannabis menu (adults only)', '🌿 Carta de cannabis del Pineapple Express (solo adultos)'), () => W41.menu('🌿 Pineapple Express · 20+', [['pre', 28, .6], ['herb', 24], ['w41_space_cake', 28, .4], ['w41_coco', 8]], { note: tr('Adults only. Legal under this fictional Chiang Mai’s rules. Take it slow.', 'Solo adultos. Legal según las normas de este Chiang Mai ficticio. Con calma.') }));
  /* zone C: pool & stage pavilion */
  H.box(MT.v, 0x8a8478, 216, 233, 0, .05, -50, -30.5);
  for (const [x, z] of [[216.4, -49.6], [224.6, -49.6], [232.6, -49.6], [216.4, -31], [232.6, -31]]) { H.part(MT.shiny, A.geo('cyl6'), 0x6a6a70, M(x, 1.95, z, .1, 3.9, .1)); H.circ(x, z, .15) }
  H.part(MT.v, BG.box, 0x8a9098, M(224.6, 4.05, -40.3, 17.4, .12, 19.6, .06, 0, 0));
  for (const z of [-35.6, -43.6]) { H.poolTable(220.6, z, Math.PI / 2, 0x1a8a3a); H.poolLamp(220.6, 2.35, z, Math.PI / 2, 0x1a5a2a); T(222.6, z, 1.9, () => tr('🎱 Play pool at the pool table', '🎱 Jugar al billar en la mesa'), () => AV.pool && AV.pool.openGame({ opponent: 'regular', skill: 2.6, title: 'Pineapple Express' })) }
  H.box(MT.wood, 0x5a3a1e, 216.1, 216.3, .8, 2.0, -40.5, -38.5); for (let k = 0; k < 5; k++) H.part(MT.wood, A.geo('cyl'), 0xd8b080, M(216.35, 1.4, -40.3 + k * .45, .02, 1.6, .02));
  /* stage + DJ booth + speaker stacks + tonight's banner */
  H.box(MT.wood, 0x2a2a2e, 220.6, 228.4, 0, .45, -49.8, -46.4); H.solid(220.6, 228.4, -49.8, -46.4);
  H.box(MT.v, 0x111114, 223.3, 225.7, .45, 1.5, -47.9, -47.0); H.box(MT.v, 0x2a2a30, 223.2, 225.8, 1.5, 1.56, -48.0, -46.9);
  for (const x of [223.85, 225.15]) { H.part(MT.v, A.geo('disc'), 0x0a0a0a, M(x, 1.6, -47.45, .25, .03, .25)); H.part(MT.v, A.geo('disc'), 0x4af0ff, M(x, 1.62, -47.45, .06, .02, .06), 1) }
  for (const x of [221.3, 227.7]) { H.box(MT.v, 0x16161a, x - .55, x + .55, .45, 2.4, -49.6, -48.6); for (const y of [.95, 1.75]) H.part(MT.v, A.geo('disc'), 0x2a2a2e, M(x, y, -48.58, .32, .04, .32, Math.PI / 2, 0, 0)) }
  const banner = H.sign(drawEvent, 224.5, 2.9, -49.78, 0, 5.4, 2.0, { frame: false, px: 1024, glow0: .35, glowN: 1.0 });
  H.string([[216.5, 3.6, -31], [224.6, 3.9, -40.3], [232.5, 3.6, -49.5]], [0xff4ad2, 0x4af0ff, 0xffd23a], 18, .3); H.string([[232.5, 3.6, -31], [224.6, 3.9, -40.3], [216.5, 3.6, -49.5]], [0x9a6aff, 0x6ab8ff], 18, .3);
  H.light(224.5, 3.2, -46, 0xc04aff, 1.2, 14);
  const beams = []; for (let k = 0; k < 3; k++) { const bm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); bm.userData.lin = 1; const b = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 1, true), bm); b.position.set(222.3 + k * 2.2, 2.2, -46.6); b.scale.set(1.1, 3.4, 1.1); W.group.add(b); beams.push(b) }
  anim.push((dt, t) => { const on = W41.venues.cm_pineapple_express.open() && (AV.nightK || 0) > .2; for (let k = 0; k < 3; k++) { beams[k].visible = on; beams[k].material.color.setHSL((t * .03 + k * .3) % 1, .9, .55); beams[k].rotation.z = Math.sin(t * .5 + k) * .35 } });
  T(224.5, -45.4, 2.2, () => tr('🎧 DJ booth: what’s on tonight / request a track', '🎧 Cabina del DJ: qué hay esta noche / pedir un tema'), () => { const ev = W41.tonight(W41.venues.cm_pineapple_express), m = W41.stats.music; AV.toast('🎧 ' + say(ev.title) + ' · ' + W41.genreName(ev.genre) + (m && m.venue === 'cm_pineapple_express' && m.list ? tr(' · next track coming up', ' · siguiente tema') : m && m.procedural ? tr(' · live set (the DJ is improvising)', ' · set en directo (el DJ improvisa)') : '')); if (m && m.list && AV.audio && AV.audio.nextTrack) AV.audio.nextTrack() });
  /* chill zone in front of the stage */
  H.palletSofa(230.4, -38.5, -Math.PI / 2, 0x3a8ad8, 2.6); H.palletSofa(230.4, -42.6, -Math.PI / 2, 0xd83a7a, 2.6); H.lowTable(228.6, -40.5); H.beanbag(227.2, -35.6, 0xffd23a); H.beanbag(228.6, -34.2, 0x7a3aa8);
  for (const [x, z] of [[232.3, -45.2], [216.8, -46.5], [232.3, -33.2]]) H.monstera(x, z, 1.1); H.palm(232.2, -31.2, 6); H.banana(216.8, -32, 1.1);
  T(229.2, -40.5, 2.2, () => tr('🛋️ Chill on the pallet sofas (relax)', '🛋️ Relajarte en los sofás de palés (relajarse)'), () => W41.relax(L('You watch the dance floor from the sofa.', 'Miras la pista desde el sofá.')));
  T(p1 + .9, -6.0, 1.8, () => tr('📋 Pineapple Express: this week’s nights', '📋 Pineapple Express: las noches de esta semana'), () => { const v = W41.venues.cm_pineapple_express, d0 = AV.S.day || 1; const rows = []; for (let k = 0; k < 7; k++) { const e = W41.events[v.id] ? W41.tonight(v) : v.rotation[(d0 + k + 700) % v.rotation.length]; rows.push('<div class="lwMis">' + (k ? tr('Day ', 'Día ') + (d0 + k) : '<b>' + tr('Tonight', 'Esta noche') + '</b>') + ' · ' + say(e.title) + ' <small>(' + W41.genreName(e.genre) + ')</small></div>') }
    AV.panel('cmp', '<h3 style="margin:0 0 6px">🍍 Pineapple Express</h3><p style="margin:0 0 6px"><small>' + tr('Open 16:00 – 02:00 · free entry · music from 20:00', 'Abierto 16:00 – 02:00 · entrada libre · música desde las 20:00') + '</small></p>' + rows.join('') + '<div class="lwBtns"><button data-close>' + tr('OK', 'OK') + '</button></div>') });
  /* staff + a few regulars */
  W41.staff(W, 'w41_px_joy', npcDef('Joy', 'Pineapple Express bar', 'barra del Pineapple Express', '#ffd23a', 'Joy, the cheerful bartender at Pineapple Express in Chiang Mai: fruit shakes in a real pineapple, knows every DJ in town.', ['Sawasdee! Shake, beer, or a bucket for the table?', '¡Sawasdee! ¿Batido, cerveza o un cubo para la mesa?'], [['Pineapple shakes, best in town!', '¡Batidos de piña, los mejores!'], ['The DJ starts at eight.', 'El DJ empieza a las ocho.']]), body(301), 231.4, -25.2, -Math.PI / 2, { tagY: 2.25 });
  W41.staff(W, 'w41_px_ton', npcDef('DJ Ton', 'resident selector', 'selector residente', '#c84aff', 'DJ Ton, resident selector at Pineapple Express: reggae on Mondays, hip-hop on Wednesdays, electronic on Fridays.', ['Tonight is a good one. Stay till late.', 'Esta noche es buena. Quédate hasta tarde.'], [['One more tune!', '¡Una más!'], ['Feel that bass?', '¿Sientes ese bajo?']]), body(302), 224.5, -48.3, 0, { tagY: 2.7 });
  [[218.4, -38.2, 303, -Math.PI / 2], [222.4, -21.4, 305, Math.PI]].forEach(([x, z, sd, yaw], i) => W41.staff(W, 'w41_px_g' + i, npcDef(['Lena', 'Kai', 'Ploy'][i], 'regular', 'habitual', '#c8e0ff', 'A friendly regular at Pineapple Express.', [['This place is a secret. Well, it was.', 'Este sitio era secreto. Bueno, lo era.'], ['Best garden bar in Chiang Mai.', 'El mejor bar jardín de Chiang Mai.'], ['Pool? Winner stays on.', '¿Billar? El que gana se queda.']][i], [['Rack them up!', '¡Coloca las bolas!'], ['Cheers!', '¡Salud!']]), body(sd), x, z, yaw, { tagY: 2.25 }));
  try { AV.snd && AV.snd.zone && AV.snd.zone({ world: 'chiang_mai', id: 'w41_px_pav', box: [216, 233, -50, -30.5], space: 'bar' }) } catch (e) { }
  H.flush() }

/* ---------------- BAMBOO LEAF CAFÉ (the old Pineapple plot, south side of Tha Phae Rd) ---------------- */
function buildLeafCafe(W, T) { const H = W41.builder(W); H.sign(drawLeafCafe, 204, 3.95, 6.88, Math.PI, 7.4, 1.9, { frameCol: 0x2a1a0a, glow0: .12, glowN: .55 });
  W.places.push({ id: 'leafcafe', name: L('Bamboo Leaf Café (cannabis café)', 'Bamboo Leaf Café (café cannábico)'), x: 204, z: 5.4, yaw: Math.PI });
  T(199, 16.9, 2.2, () => tr('🌿 Bamboo Leaf Café: coffee, cake & cannabis menu', '🌿 Bamboo Leaf Café: café, tarta y carta de cannabis'), () => W41.menu('🌿 Bamboo Leaf Café', [['thai_tea', 8, .5], ['w41_mango_lassi', 9, .5], ['w41_roti', 7, .8], ['w41_coco', 8], ['pre', 26, .5], ['herb', 22], ['w41_space_cake', 26, .3]], { note: tr('Coffee for everyone; the cannabis menu is adults only (fictional rules).', 'Café para todos; la carta de cannabis es solo para adultos (normas ficticias).') }));
  W41.staff(W, 'w41_leaf_mew', npcDef('Mew', 'Bamboo Leaf Café', 'Bamboo Leaf Café', '#8ae86a', 'Mew runs the Bamboo Leaf Café, a quiet cannabis café on Tha Phae Road: strong coffee, mango lassi, a careful adults-only menu.', ['Coffee first, then we talk.', 'Primero café, luego hablamos.'], [['Fresh roti!', '¡Roti recién hecho!']]), body(311), 199, 18.4, Math.PI, { tagY: 2.25 });
  H.flush() }

/* ---------------- NUNI'S POOL & KARAOKE BAR (unnamed) ---------------- */
function buildNuni(W, T, anim) { const H = W41.builder(W), MT = H.MT, { x0, x1, z0, z1 } = NB, h = 4.3, mx = (x0 + x1) / 2;
  const ext = 0x2f8a8a, inn = 0x2a2450;
  H.wall(x0, x0 + .3, z0, z1, h, ext); H.wall(x1 - .3, x1, z0, z1, h, ext); H.wall(x0, x1, z1 - .3, z1, h, ext);
  H.wall(x0, x0 + 1.6, z0, z0 + .3, h, ext); H.wall(x1 - 1.6, x1, z0, z0 + .3, h, ext); H.box(MT.stucco, ext, x0, x1, 3.0, h, z0, z0 + .3);
  H.box(MT.v, inn, x0 + .3, x0 + .32, 0, h, z0 + .3, z1 - .3); H.box(MT.v, inn, x1 - .32, x1 - .3, 0, h, z0 + .3, z1 - .3); H.box(MT.v, inn, x0 + .3, x1 - .3, 0, h, z1 - .32, z1 - .3);
  H.box(MT.stucco, 0x1f6a6a, x0 - .2, x1 + .2, h, h + .3, z0 - .2, z1 + .2);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) H.box(MT.v, (i + j) % 2 ? 0x2a2a30 : 0x3a3a44, x0 + .3 + i * 0.99, x0 + .3 + (i + 1) * .99, 0, .03, z0 + .3 + j * .99, z0 + .3 + (j + 1) * .99);
  for (let k = 0; k < 7; k++) H.box(MT.v, k % 2 ? 0x5a6070 : 0x6a7080, x0 + 1.6, x1 - 1.6, 2.55 + k * .065, 2.61 + k * .065, z0 - .02, z0 + .05);   /* rolled-up shutter */
  H.sign(drawPoolKaraoke, mx, 3.62, z0 - .06, Math.PI, 5.2, 1.1, { frameCol: 0x101018, glow0: .3, glowN: 1.2, px: 1024 });
  /* pool table + hanging lamp */
  H.poolTable(mx, 55.6, 0, 0x22c83a); H.poolLamp(mx, 2.45, 55.6, 0, 0x1a7a2a); H.light(mx, 2.3, 55.6, 0xfff0c0, .9, 7);
  H.box(MT.wood, 0x4a2a14, x0 + .34, x0 + .5, 1.0, 2.2, 57.6, 59.4); for (let k = 0; k < 4; k++) H.part(MT.wood, A.geo('cyl'), 0xd8b080, M(x0 + .55, 1.55, 57.8 + k * .45, .02, 1.5, .02));
  /* pallet sofas, small table */
  H.palletSofa(x0 + .95, 55.4, Math.PI / 2, 0x3a7ad8, 2.6); H.palletSofa(mx - 2.4, z1 - .95, Math.PI, 0xd83a7a, 2.6); H.lowTable(x0 + 2.2, 58.7, .8);
  /* small drinks counter, fridge, shelf */
  H.box(MT.wood, 0x8a5a2a, x1 - 3.3, x1 - .5, 0, 1.05, 59.2, 59.95); H.box(MT.v, 0x1a1a1a, x1 - 3.35, x1 - .45, 1.05, 1.1, 59.15, 60.0); H.solid(x1 - 3.3, x1 - .5, 59.2, 59.95);
  H.box(MT.v, 0xd8e8f0, x1 - 1.1, x1 - .35, 0, 1.9, 60.4, 61.35, .25); H.solid(x1 - 1.1, x1 - .35, 60.4, 61.35); for (let k = 0; k < 12; k++) H.part(MT.dbl, A.geo('cyl'), [0x2a7a3a, 0x8a5a1a, 0xd8d8d8][k % 3], M(x1 - .95 + (k % 3) * .22, .4 + (k / 3 | 0) * .4, 60.7, .05, .26, .05), .3);
  H.box(MT.wood, 0x5a3a1e, x1 - 3.3, x1 - 1.3, 1.6, 1.65, 61.1, 61.38); for (let k = 0; k < 8; k++) H.part(MT.dbl, A.geo('cyl'), [0xffd23a, 0x3a3aa8, 0xd83a3a][k % 3], M(x1 - 3.1 + k * .24, 1.82, 61.25, .045, .32, .045), .2);
  for (const x of [x1 - 2.8, x1 - 1.8]) H.stool(x, 58.6, 0xd83a3a);
  /* blue neon cannabis leaf, karaoke TV + mic, posters */
  H.sign(drawNeonLeaf, mx - .8, 2.55, z1 - .36, Math.PI, 1.5, 1.5, { frame: false, px: 512, glow0: .7, glowN: 1.4 });
  H.sign(drawKaraokeTV, x0 + .38, 2.0, 51.8, Math.PI / 2, 1.5, .85, { frameCol: 0x0a0a0a, px: 512, glow0: .6, glowN: .9 });
  H.part(MT.shiny, A.geo('cyl'), 0x2a2a2a, M(x0 + 1.6, .75, 52.4, .02, 1.5, .02)); H.part(MT.shiny, BG.sph, 0x3a3a3a, M(x0 + 1.6, 1.55, 52.4, .06, .09, .06)); H.circ(x0 + 1.6, 52.4, .2);
  H.sign(drawWoodSign('POOL NIGHT', 'every Thursday · 8-ball', '#1a5a2a', '#ffffff'), x1 - .36, 2.2, 53.6, -Math.PI / 2, 1.1, .7, { frameCol: 0x1a1a1a, px: 512 });
  /* disco: mirror ball, colour cans, colour pools on the floor; wall fans */
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.28, 1), new THREE.MeshStandardMaterial({ color: 0xd8d8e0, roughness: .1, metalness: 1, flatShading: true, emissive: 0x444466 })); ball.material.userData.lin = 1; ball.position.set(mx + 1.5, 3.7, 58.4); W.group.add(ball);
  H.box(MT.v, 0x1a1a1a, mx + 1.48, mx + 1.52, 3.98, h, 58.38, 58.42); H.box(MT.v, 0x1a1a1a, x0 + 1, x1 - 1, 3.95, 4.0, 53.1, 53.2);
  const pools = [], HUES = [.9, .55, .15, .75]; for (let k = 0; k < 4; k++) { H.part(MT.v, A.geo('cyl'), 0x2a2a2a, M(x0 + 2.5 + k * 2.4, 3.8, 53.15, .16, .25, .16)); const pm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .32, depthWrite: false, blending: THREE.AdditiveBlending }); pm.userData.lin = 1; const p = new THREE.Mesh(new THREE.CircleGeometry(.9, 20), pm); p.rotation.x = -Math.PI / 2; p.position.set(x0 + 2.5 + k * 2.4, .05, 53.8 + (k % 2) * 4.2); W.group.add(p); pools.push(p) }
  const disco = H.light(mx, 3.4, 57, 0xff4ad2, .9, 9), col = new THREE.Color();
  const fans = []; for (const [x, z, ry] of [[x0 + .45, 53.6, Math.PI / 2], [x1 - .45, 57.4, -Math.PI / 2]]) { const f = new THREE.Group(); f.position.set(x, 3.3, z); f.rotation.y = ry; const m = AV.std ? AV.std(0xe8e8e0, .5) : new THREE.MeshStandardMaterial({ color: 0xe8e8e0 }); const hub = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .16, 10), m); hub.rotation.x = Math.PI / 2; hub.position.z = .2; f.add(hub); const rot = new THREE.Group(); rot.position.z = .3; for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.13, .42, .02), m); b.position.y = .22; const a = new THREE.Group(); a.rotation.z = k / 3 * TAU; a.add(b); rot.add(a) } f.add(rot); const cage = new THREE.Mesh(new THREE.TorusGeometry(.48, .015, 4, 24), AV.std ? AV.std(0x9a9a9a, .4, .6) : m); cage.position.z = .3; f.add(cage); AV.lin && AV.lin(f); W.group.add(f); fans.push(rot) }
  anim.push((dt, t) => { const d = Math.hypot(AV.P.x - mx, AV.P.z - 55.6); if (d > 40) return; ball.rotation.y = t * .6; for (const r of fans) r.rotation.z = t * 9; const on = W41.venues.cm_nuni_bar.open(); for (let k = 0; k < 4; k++) { col.setHSL((HUES[k] + t * .05) % 1, .9, .55); pools[k].material.color.copy(col); pools[k].visible = on; pools[k].position.x += Math.sin(t * .7 + k) * .004 } if (disco) disco.color.setHSL((t * .07) % 1, .9, .55) });
  /* interactions */
  T(x1 - 2, 58.4, 2, () => tr('🍺 Drinks counter (pool & karaoke bar)', '🍺 Barra de bebidas (bar de billar y karaoke)'), () => W41.menu('🎱 ' + tr('Pool & karaoke bar', 'Bar de billar y karaoke'), [['beer', 10, .3], ['w41_lion_lager', 12, .3], ['w41_bucket', 26, 1], ['thai_tea', 7, .4], ['w41_coco', 8], ['water', 5], ['snack', 6], ['pre', 26, .5]], { prep: L('Fon cracks open a cold one...', 'Fon abre una bien fría...'), served: L('Cold and on the counter. U to drink.', 'Fría y en la barra. U para beber.') }));
  T(mx + 2.1, 55.6, 2.2, () => tr('🎱 Play pool at the pool table (green baize)', '🎱 Jugar al billar en la mesa (tapete verde)'), () => { const n = AV.cm && AV.cm.crew && AV.cm.crew.nuni, here = n && Math.hypot(n.g.position.x - mx, n.g.position.z - 55.6) < 6; AV.pool && AV.pool.openGame({ opponent: here ? 'nuni' : 'regular', skill: here ? 1.2 : 2.4, title: here ? tr('Nuni, at her bar', 'Nuni, en su bar') : tr('Pool & karaoke bar', 'Bar de billar y karaoke'), onEnd: win => { const s = W41.st(); s.nuni.pool = (s.nuni.pool || 0) + 1; if (win) s.nuni.wins = (s.nuni.wins || 0) + 1; if (here && AV.npc.bark) AV.npc.bark(n, win ? tr('Okay, okay. Rematch on Thursday.', 'Vale, vale. Revancha el jueves.') : tr('My table, my rules!', '¡Mi mesa, mis reglas!')); AV.save() } }) });
  T(x0 + 1.9, 52.0, 2, () => tr('🎤 Karaoke: pick a song', '🎤 Karaoke: elige una canción'), () => W41.karaoke({ venue: 'cm_nuni_bar', title: tr('Karaoke corner', 'Rincón del karaoke'), pos: { x: x0 + .5, y: 2, z: 51.8 }, onEnd: sc => { W41.st().nuni.kar = Math.max(W41.st().nuni.kar || 0, sc + 1) } }));
  T(x0 + 1.4, 57.6, 1.8, () => tr('🛋️ Sit on the pallet sofa (relax)', '🛋️ Sentarte en el sofá de palés (relajarse)'), () => W41.relax(L('You sink into the pallet sofa. Someone is murdering a power ballad. Great.', 'Te hundes en el sofá de palés. Alguien destroza una balada. Genial.')));
  W41.staff(W, 'w41_nb_fon', npcDef('Fon', 'behind the bar', 'detrás de la barra', '#4ad8ff', 'Fon pours the drinks at the little pool and karaoke bar three doors from Giant Hostel. Warm, funny, knows Nuni since school.', ['Welcome! Nuni’s friend? Then you’re family.', '¡Bienvenido! ¿Amigo de Nuni? Entonces eres familia.'], [['Karaoke machine is warmed up!', '¡La máquina de karaoke está lista!'], ['Pool table is free!', '¡La mesa de billar está libre!']]), body(321), x1 - 1.9, 60.6, Math.PI, { tagY: 2.25 });
  W41.staff(W, 'w41_nb_g0', npcDef('Ake', 'pool regular', 'habitual del billar', '#c8e0ff', 'Ake, a pool regular at the little karaoke bar.', ['Next game is mine.', 'La siguiente es mía.'], [['Nice shot!', '¡Buen tiro!']]), body(322), mx - 1.8, 53.9, Math.PI / 2, { tagY: 2.25 });
  try { AV.snd && AV.snd.zone && AV.snd.zone({ world: 'chiang_mai', id: 'w41_nuni', box: [x0, x1, z0, z1], space: 'bar' }) } catch (e) { }
  H.flush() }

/* ---------------- IRIE YARD (hidden reggae garden in an Old City courtyard) ---------------- */
function buildIrie(W, T) { const H = W41.builder(W), MT = H.MT, Y = RG.yard, [a0, a1] = RG.alley;
  /* close the shophouse row either side of the alley (the row left a gap where it overlapped the reserved strip) */
  const row = W.cols.filter(c => c[0] >= 5.9 && c[1] <= 18.7 && c[3] > -44 && c[2] < -18); let lo = -42.4, hi = -19.6; for (const c of row) { if (c[3] <= a0 + .3) lo = Math.max(lo, c[3]); if (c[2] >= a1 - .3) hi = Math.min(hi, c[2]) }
  const blk = (z0, z1, col) => { if (z1 - z0 < .3) return; H.box(MT.stucco, col, 6.35, 18.2, 0, 6.8, z0, z1); H.solid(6.35, 18.2, z0, z1); H.box(MT.v, 0x3a3a3a, 6.3, 18.25, 6.8, 7, z0 - .05, z1 + .05); for (let z = z0 + .8; z < z1 - .6; z += 1.7) H.box(MT.v, 0x1a2a3a, 6.28, 6.36, 4.2, 5.6, z - .45, z + .45, .05) };
  blk(lo + .1, a0, 0xd8c8a8); blk(a1, hi - .1, 0xc8b0a0);
  /* the alley: worn concrete, graffiti, hanging plants, a string of bulbs */
  H.box(MT.v, 0x7a766e, 6.2, 18.4, 0, .03, a0, a1); H.sign(drawGraffiti(51, 'irie'), 12.2, 2.0, a0 + .02, 0, 6, 2.6, { frame: false, px: 1024, glow0: .05, glowN: .2 }); H.sign(drawGraffiti(52, 'roots'), 12.2, 2.0, a1 - .02, Math.PI, 6, 2.6, { frame: false, px: 1024, glow0: .05, glowN: .2 });
  H.string([[6.4, 3.4, (a0 + a1) / 2], [18.2, 3.2, (a0 + a1) / 2]], [0xffd8a0], 12, .25); for (const x of [9, 13.5, 17]) H.part(MT.v, A.geo('cyl'), 0x9a5a3a, M(x, 3.0, a0 + .25, .18, .26, .18));
  /* the yard */
  H.gravel(Y.x0, Y.x1, Y.z0, Y.z1); for (const [x, z, r] of [[24, -26, 3.2], [36, -26, 2.6], [27, -37, 2.4]]) H.part(MT.v, A.geo('disc'), 0x4a8a3a, M(x, .035, z, r, .02, r));
  H.sign(drawIrieMural, 30.5, 3.2, Y.z0 + .08, 0, 9, 3.6, { frame: false, px: 1024, glow0: .08, glowN: .35 });
  /* bamboo shack bar */
  H.box(MT.wood, 0xc8a060, 30, 38, 0, 1.05, -38.8, -38.2); H.solid(30, 38, -38.8, -38.2); H.box(MT.wood, 0x6a4024, 29.9, 38.1, 1.05, 1.12, -38.9, -38.1);
  for (const x of [30, 38]) { H.part(MT.wood, A.geo('cyl6'), 0x5a3a1e, M(x, 1.6, -38.5, .1, 3.2, .1)); H.part(MT.wood, A.geo('cyl6'), 0x5a3a1e, M(x, 1.6, -42.3, .1, 3.2, .1)) } H.part(H.thatch, BG.box, 0xd8b878, M(34, 3.35, -40.4, 9, .2, 5, -.12, 0, 0));
  H.sign(drawWoodSign('IRIE YARD', 'roots · dub · culture', '#1a1a10', '#ffd23a'), 34, 2.6, -38.15, 0, 3, .75, { frameCol: 0x2a1a0a, px: 768 }); for (const [i, c] of [0xe8303a, 0xffd23a, 0x2a9a4a].entries()) H.box(MT.v, c, 30.2, 37.8, .2 + i * .25, .45 + i * .25, -38.15, -38.1);
  /* sound system: a wall of speaker boxes */
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const y = .55 + j * 1.05, z = -36.6 + i * 1.15; H.box(MT.wood, [0xe8303a, 0xffd23a, 0x2a9a4a][(i + j) % 3], 19, 20, y - .52, y + .52, z - .55, z + .55); H.part(MT.v, A.geo('disc'), 0x1a1a1a, M(20.01, y, z, .38, .03, .38, 0, 0, Math.PI / 2)) } H.solid(18.9, 20.1, -37.3, -33.4);
  H.box(MT.wood, 0x3a2412, 21, 22.4, 0, .9, -35.6, -34.4); H.part(MT.v, A.geo('disc'), 0x0a0a0a, M(21.7, .93, -35, .3, .02, .3)); H.solid(21, 22.4, -35.6, -34.4);
  /* hammocks, cushions, fire bowl, plants, lights */
  H.hammock(39.5, -23, 39.5, -27.5, 0x2a9a4a); H.hammock(41.4, -29, 41.4, -33.5, 0xe8303a);
  for (const [x, z] of [[26, -26], [33, -24.5]]) { H.lowTable(x, z); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; H.cushion(x + Math.cos(a) * 1.1, z + Math.sin(a) * 1.1, -a + Math.PI / 2, [0xe8303a, 0xffd23a, 0x2a9a4a, 0xff8a1a][k]) } }
  H.part(MT.shiny, BG.hem, 0x3a3a3a, M(29, .5, -31, .6, .4, .6, Math.PI, 0, 0)); for (let k = 0; k < 5; k++) H.part(MT.v, BG.cone, 0xff6a1a, M(29 + Math.cos(k) * .2, .75, -31 + Math.sin(k) * .2, .1, .35, .1), 1); H.circ(29, -31, .7);
  for (const [x, z, k] of [[19.4, -21, 'p'], [41.6, -41.8, 'p'], [19.2, -41.5, 'b'], [41.8, -20.2, 'b'], [24.5, -41.8, 'm'], [38.8, -20.4, 'h'], [22.8, -20, 'h'], [41.6, -37.2, 'm']]) { if (k === 'b') H.banana(x, z, 1.1); else if (k === 'p') H.palm(x, z, 6.2); else if (k === 'm') H.monstera(x, z, 1.2); else H.heliconia(x, z) }
  H.string([[19, 3.6, -20], [30.5, 4.2, -31], [42, 3.6, -42]], [0xe8303a, 0xffd23a, 0x2a9a4a], 22, .5); H.string([[42, 3.6, -20], [30.5, 4.2, -31], [19, 3.6, -42]], [0xffd8a0], 22, .5); H.light(30.5, 3.4, -31, 0xffb060, 1, 14);
  T(34, -37.3, 2.2, () => tr('🥥 Irie Yard bar: order', '🥥 Barra de Irie Yard: pedir'), () => W41.menu('🦁 Irie Yard', [['w41_coco', 7], ['w41_lion_lager', 12, .3], ['w41_mango_lassi', 8, .5], ['w41_roti', 6, .8], ['pre', 24, .5], ['herb', 20]], { note: tr('Ital food, cold drinks, good vibes. Adults only for the herb.', 'Comida ital, bebidas frías, buen rollo. Hierba solo para adultos.') }));
  T(26, -27.6, 2.2, () => tr('🛋️ Lie back on the cushions (relax)', '🛋️ Tumbarte en los cojines (relajarse)'), () => W41.relax(L('Bass you feel in the ground, stars between the rooftops.', 'Un bajo que sientes en el suelo, estrellas entre los tejados.'), 30));
  T(22.6, -33.6, 2, () => tr('🎶 Ask the selector for a tune', '🎶 Pedir un tema al selector'), () => { const m = W41.stats.music; if (m && m.list && AV.audio.nextTrack) AV.audio.nextTrack(); AV.toast('🎶 ' + tr('Ras Noi drops the needle: ', 'Ras Noi baja la aguja: ') + W41.genreName(W41.tonight(W41.venues.cm_hidden_reggae_garden).genre)) });
  W41.staff(W, 'w41_rg_rasnoi', npcDef('Ras Noi', 'selector, Irie Yard', 'selector, Irie Yard', '#ffd23a', 'Ras Noi runs Irie Yard, a secret reggae garden in an Old City courtyard: a home-built sound system, coconuts, ital food. Only people who follow the bass find it.', ['You followed the bass? Then you belong here. Welcome to the Yard.', '¿Seguiste el bajo? Entonces este es tu sitio. Bienvenido al Yard.'], [['Easy, easy.', 'Tranqui, tranqui.'], ['Feel the riddim.', 'Siente el riddim.']]), body(331), 34, -40.6, 0, { tagY: 2.25 });
  W41.staff(W, 'w41_rg_g0', npcDef('Mali', 'Yard regular', 'habitual del Yard', '#c8e0ff', 'Mali, a regular at the secret reggae yard.', ['Don’t tell everyone about this place, okay?', 'No se lo cuentes a todo el mundo, ¿vale?'], [['Big tune!', '¡Temazo!']]), body(332), 27.6, -29.4, -.6, { tagY: 2.25 });
  H.flush() }

/* ---------------- THE CRATE (hidden underground hip-hop club) ---------------- */
function buildBasement(W, T, anim) { const H = W41.builder(W), MT = H.MT, R = BS.room, [dx, dz] = BS.door;
  /* street level: a concrete stairwell house off the lane to Warorot, a steel door with a red bulb, graffiti */
  H.box(MT.stucco, 0x7a7a76, 162.6, 167.6, 0, 2.9, -37, -32.5); H.solid(162.6, 167.6, -37, -32.5); H.part(MT.v, BG.box, 0x4a4a4a, M(165.1, 3.05, -34.75, 5.4, .2, 4.9, 0, 0, .08));
  H.box(MT.shiny, 0x3a3e44, 167.55, 167.68, 0, 2.2, -35.4, -34.1); H.box(MT.v, 0x111111, 167.6, 167.72, 1.0, 1.1, -35.25, -35.1); H.part(MT.v, BG.sph, 0xff2a1a, M(167.75, 2.45, -34.75, .08, .08, .08), 1);
  H.sign(drawGraffiti(61, '↓ CRATE'), 167.66, 2.4, -36.2, Math.PI / 2, 1.2, .5, { frame: false, px: 512, glow0: .1, glowN: .3 });
  H.box(MT.stucco, 0x8a8a84, 160.4, 160.9, 0, 3.2, -40, -30); H.solid(160.4, 160.9, -40, -30); H.sign(drawGraffiti(62, 'BOOM BAP'), 160.92, 1.7, -35, Math.PI / 2, 9.6, 3.0, { frame: false, px: 1024, glow0: .06, glowN: .25 });
  for (let k = 0; k < 3; k++) H.part(MT.v, A.geo('cyl'), [0x2a6a3a, 0x4a4a4a, 0x1a3a6a][k], M(168.8, .45, -37.2 + k * .7, .3, .9, .3)); H.circ(168.8, -36.5, .6);
  T(dx + .5, dz, 1.8, () => tr('🚪 A heavy steel door. Bass thumps underneath. Go down?', '🚪 Una pesada puerta de acero. Retumba un bajo debajo. ¿Bajar?'), () => W41.teleport(300, 139.2, 0, L('Down a steep concrete stair... into The Crate.', 'Bajas una escalera de hormigón empinada... a The Crate.')));
  /* the basement (built on the closed-off east bank, read as an old riverside godown from outside) */
  const wh = 4.2, brick = 0x7a3a2a; H.wall(R.x0, R.x0 + .4, R.z0, R.z1, wh, brick, MT.stone); H.wall(R.x1 - .4, R.x1, R.z0, R.z1, wh, brick, MT.stone); H.wall(R.x0, R.x1, R.z0, R.z0 + .4, wh, brick, MT.stone); H.wall(R.x0, R.x1, R.z1 - .4, R.z1, wh, brick, MT.stone);
  H.box(MT.v, 0x1a1a1c, R.x0, R.x1, wh, wh + .25, R.z0, R.z1); for (const s of [-1, 1]) H.part(MT.v, BG.box, 0x7a8288, M((R.x0 + R.x1) / 2 + s * 4.2, wh + 1.2, (R.z0 + R.z1) / 2, 8.8, .12, R.z1 - R.z0 + .6, 0, 0, s * -.28));
  H.sign(drawWoodSign('PING RIVER GODOWN', 'est. 1962 · no entry', '#4a3a2a', '#d8c8a0'), R.x0 - .05, 3.2, (R.z0 + R.z1) / 2, -Math.PI / 2, 5, 1.1, { frameCol: 0x2a2a2a, px: 768, glow0: .02, glowN: .05 });
  H.box(MT.v, 0x2a2a2c, R.x0 + .4, R.x1 - .4, 0, .04, R.z0 + .4, R.z1 - .4);
  for (let k = 0; k < 6; k++) H.box(MT.stucco, 0x5a5a5a, 298.4, 301.6, 0, .25 + k * .32, 140.2 - k * .3, 141.6); H.box(MT.shiny, 0x3a3e44, 298.9, 301.1, 1.9, 4.0, 141.5, 141.6);
  T(300, 139.4, 1.9, () => tr('🚪 Stairs up to the street', '🚪 Escaleras a la calle'), () => W41.teleport(dx + 1.4, dz, -Math.PI / 2, L('Back up in the warm night air.', 'De vuelta al aire cálido de la noche.')));
  /* DJ booth, crates, speakers, graffiti walls, bar, cypher ring, LED strips */
  H.box(MT.wood, 0x2a1a10, 296.5, 303.5, 0, .5, R.z0 + .4, 123.2); H.solid(296.5, 303.5, R.z0 + .4, 123.2); H.box(MT.v, 0x111114, 298.4, 301.6, .5, 1.5, 121.6, 122.5);
  for (const x of [299.2, 300.8]) { H.part(MT.v, A.geo('disc'), 0x0a0a0a, M(x, 1.55, 122.05, .26, .03, .26)); H.part(MT.v, A.geo('disc'), 0xff2a3a, M(x, 1.57, 122.05, .06, .02, .06), 1) }
  for (let k = 0; k < 4; k++) { H.box(MT.wood, 0x8a6a3a, 296.8 + k * .55, 297.3 + k * .55, .5, .95, 122.4, 122.9); for (let j = 0; j < 8; j++) H.box(MT.v, [0x1a1a1a, 0xd83a3a, 0x3a6ad8, 0xffd23a][j % 4], 296.85 + k * .55, 297.25 + k * .55, .95, 1.3, 122.45 + j * .055, 122.48 + j * .055) }
  for (const x of [293.4, 306.6]) { H.box(MT.v, 0x111114, x - .7, x + .7, 0, 2.6, R.z0 + .5, R.z0 + 1.6); H.solid(x - .7, x + .7, R.z0 + .5, R.z0 + 1.6); for (const y of [.8, 1.9]) H.part(MT.v, A.geo('disc'), 0x2a2a2e, M(x, y, R.z0 + 1.62, .4, .04, .4, Math.PI / 2, 0, 0)) }
  H.sign(drawGraffiti(63, 'THE CRATE'), 300, 2.9, R.z0 + .42, 0, 9, 2.2, { frame: false, px: 1024, glow0: .2, glowN: .2 });
  H.sign(drawGraffiti(64, 'cypher'), R.x0 + .42, 2.2, 131, Math.PI / 2, 12, 3, { frame: false, px: 1024, glow0: .15, glowN: .15 });
  H.box(MT.wood, 0x3a2a1a, 305.2, 306.2, 0, 1.05, 125.5, 134.5); H.solid(305.2, 306.2, 125.5, 134.5); H.box(MT.v, 0x1a1a1a, 305.1, 306.3, 1.05, 1.1, 125.4, 134.6);
  for (let k = 0; k < 24; k++) H.part(MT.dbl, A.geo('cyl'), [0x2a7a3a, 0x8a5a1a, 0xd8d8d8, 0xffd23a][k % 4], M(R.x1 - .55, 1.3 + (k / 12 | 0) * .55, 126 + (k % 12) * .7, .05, .32, .05), .25);
  for (let z = 126.4; z < 134; z += 1.3) H.stool(304.4, z, 0xd83a3a);
  H.part(MT.v, A.geo('ring'), 0xffffff, M(297, .03, 131, 2.2, 2.2, .3, Math.PI / 2, 0, 0), .4);
  H.ledStrip(R.x0 + .45, R.z0 + .45, R.x0 + .45, R.z1 - .45, 4.0, 0xff2a3a); H.ledStrip(R.x1 - .45, R.z0 + .45, R.x1 - .45, R.z1 - .45, 4.0, 0x2a5aff); H.ledStrip(R.x0 + .45, R.z0 + .45, R.x1 - .45, R.z0 + .45, 4.0, 0xc84aff);
  H.light(300, 3.6, 124.5, 0xff2a4a, 1.3, 14); H.light(300, 3.6, 134, 0x3a5aff, 1.1, 14);
  T(R.x1 - 2.4, 130, 2.2, () => tr('🥤 The Crate bar: order', '🥤 Barra de The Crate: pedir'), () => W41.menu('📦 The Crate', [['beer', 12, .3], ['w41_lion_lager', 14, .3], ['w41_bucket', 30, 1], ['water', 5], ['pre', 28, .5]], { note: tr('Underground rules: respect the cypher, tip the DJ.', 'Reglas del subsuelo: respeta el cypher, da propina al DJ.') }));
  T(297, 129, 2.4, () => tr('🎤 Jump into the cypher (freestyle on the beat)', '🎤 Entrar en el cypher (freestyle al ritmo)'), () => W41.karaoke({ venue: 'cm_hidden_basement', title: tr('Freestyle cypher', 'Cypher de freestyle'), onEnd: sc => { if (sc >= 70) AV.toast('🔥 ' + tr('The crowd goes "ohhhh!" Respect earned.', 'El público hace "¡ohhhh!". Respeto ganado.')) } }));
  W41.staff(W, 'w41_bs_krit', npcDef('Krit', 'The Crate', 'The Crate', '#ff4a4a', 'Krit runs The Crate, an underground hip-hop basement in Chiang Mai: turntables, cyphers on Thursdays, no phones on the dance floor.', ['You found the door. Respect. Drinks are at the bar, the cypher is in the circle.', 'Encontraste la puerta. Respeto. Bebidas en la barra, el cypher en el círculo.'], [['Hands up!', '¡Manos arriba!'], ['Scratch that!', '¡Rasca eso!']]), body(341), R.x1 - 1, 130, -Math.PI / 2, { tagY: 2.25 });
  W41.staff(W, 'w41_bs_dj', npcDef('DJ Nok', 'turntablist', 'turntablista', '#ff9a3a', 'DJ Nok, turntablist at The Crate.', ['No requests. Just vibes.', 'Sin peticiones. Solo vibra.'], [['Wiki-wiki!', '¡Wiki-wiki!']]), body(342), 300, 121.6, 0, { tagY: 2.8 });
  [[296, 127, 343], [302.5, 128.5, 345]].forEach(([x, z, sd], i) => W41.staff(W, 'w41_bs_g' + i, npcDef(['Bank', 'Mint', 'Toey'][i], 'in the crowd', 'en el público', '#c8e0ff', 'A hip-hop head at The Crate.', ['Did you hear that drop?', '¿Oíste ese drop?'], [['Ayyy!', '¡Ayyy!']]), body(sd), x, z, Math.PI, { tagY: 2.25 }));
  try { AV.snd && AV.snd.zone && AV.snd.zone({ world: 'chiang_mai', id: 'w41_crate', box: [R.x0, R.x1, R.z0, R.z1], space: 'club' }) } catch (e) { }
  H.flush() }

/* ---------------- MOONBEAM (hidden psychedelic lounge at the end of a jungle path, east bank) ---------------- */
function buildMoonbeam(W, T, anim) { const H = W41.builder(W), MT = H.MT, Cl = MB.clear, r = AV.rng(4141);
  const PATH = [[289.4, -42], [290.6, -50], [293.2, -57], [292.4, -64], [294.8, -71], [297.6, -78], [298.8, -85], [299.4, -90]];
  for (let i = 0; i < PATH.length - 1; i++) { const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1], L2 = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax); H.part(MT.v, BG.box, 0x6a5034, M((ax + bx) / 2, .03, (az + bz) / 2, L2 + .6, .03, 1.7, 0, ry, 0)); for (let k = 0; k < L2; k += 1.4) H.part(MT.stone, BG.cyl, 0x9a9488, M(ax + (bx - ax) * k / L2 + (r() - .5) * .4, .05, az + (bz - az) * k / L2 + (r() - .5) * .4, .28, .05, .24)) }
  /* dense jungle both sides + UV lanterns on bamboo sticks */
  for (let i = 0; i < PATH.length - 1; i++) { const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1], L2 = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L2, uz = (bz - az) / L2;
    for (let k = 0; k < L2; k += 1.6) for (const s of [-1, 1]) { const off = 1.7 + r() * 3.4, x = ax + ux * k - uz * off * s, z = az + uz * k + ux * off * s; if (x < 288.8 || x > 309) continue; const q = r(); if (q < .3) H.banana(x, z, .8 + r() * .5); else if (q < .48) H.palm(x, z, 5 + r() * 3); else if (q < .78) H.monstera(x, z, 1 + r() * .6); else H.heliconia(x, z) }
    if (i % 1 === 0) { const s = i % 2 ? 1 : -1, x = ax - uz * 1.15 * s, z = az + ux * 1.15 * s; H.part(MT.wood, A.geo('cyl6'), 0x8a7a4a, M(x, .6, z, .03, 1.2, .03)); H.part(MT.v, BG.sph, [0xc84aff, 0x4af0ff, 0x7aff6a][i % 3], M(x, 1.25, z, .12, .16, .12), 1) } }
  /* the clearing: a raised sala under thatch, UV canopies, cushions, glowing fungi sculptures, a sound-bowl DJ corner, a bar cart */
  H.gravel(Cl.x0, Cl.x1, Cl.z0, Cl.z1); const sx = 299.5, sz = -100; H.deck(sx - 4.5, sx + 4.5, sz - 3.5, sz + 3.5, .14);
  for (const [x, z] of [[sx - 4.3, sz - 3.3], [sx + 4.3, sz - 3.3], [sx - 4.3, sz + 3.3], [sx + 4.3, sz + 3.3]]) { H.part(MT.wood, A.geo('cyl6'), 0x5a3a1e, M(x, 1.75, z, .13, 3.5, .13)); H.circ(x, z, .18) } for (const s of [-1, 1]) H.part(H.thatch, BG.box, 0xc8a868, M(sx, 4.0, sz + s * 2, 9.6, .2, 4.4, s * .32, 0, 0));
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; H.cushion(sx + Math.cos(a) * 2.6, sz + Math.sin(a) * 2.2, -a + Math.PI / 2, [0x9a4ad8, 0x4af0ff, 0xff4ad2, 0xc8ff4a][k % 4]) } H.lowTable(sx, sz, 1.1);
  for (const [x, z, ry] of [[sx - 6.5, sz - 7, .5], [sx + 6.5, sz - 7, -.5], [sx, sz + 8.5, Math.PI]]) H.sign(drawMandala, x, 2.6, z, ry, 4.2, 2.4, { frame: false, px: 512, glow0: .25, glowN: 1.3 });
  for (let k = 0; k < 14; k++) { const a = r() * TAU, d = 6 + r() * 3, x = sx + Math.cos(a) * d * 1.1, z = sz + Math.sin(a) * d * 1.05; if (!inR(Cl, x, z)) continue; const h = .3 + r() * .7, col = [0x4af0ff, 0xc84aff, 0x7aff6a, 0xff4ad2][k % 4]; H.part(MT.v, A.geo('cyl'), 0xe8e0d0, M(x, h / 2, z, .07, h, .07)); H.part(MT.v, BG.hem, col, M(x, h, z, .28 + h * .2, .18, .28 + h * .2), .9) }
  for (const [x, z, k] of [[Cl.x0 + .8, Cl.z0 + 1, 'p'], [Cl.x1 - .8, Cl.z0 + 1.4, 'p'], [Cl.x0 + 1, Cl.z1 - 2, 'b'], [Cl.x1 - 1.2, Cl.z1 - 2.4, 'b'], [Cl.x0 + 1.4, sz, 'm'], [Cl.x1 - 1.4, sz + 2, 'm'], [Cl.x1 - 1.4, sz - 5, 'h']]) { if (k === 'b') H.banana(x, z, 1.2); else if (k === 'p') H.palm(x, z, 7); else if (k === 'm') H.monstera(x, z, 1.4); else H.heliconia(x, z) }
  H.box(MT.wood, 0x6a4a2a, sx - 1.6, sx + 1.6, 0, .95, Cl.z0 + 2.4, Cl.z0 + 3.2); H.solid(sx - 1.6, sx + 1.6, Cl.z0 + 2.4, Cl.z0 + 3.2); for (let k = 0; k < 6; k++) H.part(MT.dbl, A.geo('cyl'), [0x5a7ad8, 0xe8e0d0, 0x7ab84a][k % 3], M(sx - 1.3 + k * .5, 1.1, Cl.z0 + 2.8, .08, .26, .08), .3);
  H.sign(drawWoodSign('MOONBEAM', 'follow the lanterns', '#16082a', '#c8a8ff'), PATH[PATH.length - 1][0] + 1.6, 1.6, PATH[PATH.length - 1][1] + 1.2, -Math.PI / 2, 1.6, .6, { frameCol: 0x3a2412, px: 512, glow0: .2, glowN: .9 });
  H.string([[Cl.x0 + .5, 3.4, Cl.z0 + .5], [sx, 4.5, sz], [Cl.x1 - .5, 3.4, Cl.z1 - .5]], [0xc84aff, 0x4af0ff, 0x7aff6a], 24, .6); H.string([[Cl.x1 - .5, 3.4, Cl.z0 + .5], [sx, 4.5, sz], [Cl.x0 + .5, 3.4, Cl.z1 - .5]], [0xff4ad2, 0x9a6aff], 24, .6); H.light(sx, 3, sz, 0x9a4aff, 1.2, 14);
  T(sx, Cl.z0 + 4, 2.2, () => tr('🫖 Moonbeam tea cart: order', '🫖 Carrito de té de Moonbeam: pedir'), () => W41.menu('🌙 Moonbeam', [['w41_blue_lotus', 12, .8], ['w41_coco', 8], ['w41_mango_lassi', 9, .5], ['pre', 26, .5], ['herb', 22], ['w41_space_cake', 28, .3]], { note: tr('Fictional jungle-lounge menu. Adults only for the herbal corner. Drink water.', 'Carta ficticia de lounge en la jungla. Rincón herbal solo para adultos. Bebe agua.') }));
  T(sx + 2.4, sz, 2.6, () => tr('🌙 Lie back and watch the canopies glow (relax)', '🌙 Tumbarte a ver brillar las telas (relajarse)'), () => W41.relax(L('The canopies breathe colours. The jungle hums along.', 'Las telas respiran colores. La jungla tararea.'), 40));
  W41.staff(W, 'w41_mb_fern', npcDef('Fern', 'Moonbeam', 'Moonbeam', '#c8a8ff', 'Fern keeps Moonbeam, a hidden jungle lounge on the east bank of the Ping: blue lotus tea, UV canopies, ambient sets under the stars.', ['You followed the lanterns. Shoes off, mind open.', 'Seguiste los farolillos. Zapatos fuera, mente abierta.'], [['Breathe in... breathe out.', 'Inspira... espira.']]), body(351), sx, Cl.z0 + 1.6, 0, { tagY: 2.25 });
  W41.staff(W, 'w41_mb_g0', npcDef('Sky', 'drifter', 'nómada', '#c8e0ff', 'Sky, a long-term traveller who never left Moonbeam.', ['Been here three weeks. Or days?', 'Llevo aquí tres semanas. ¿O días?'], [['Whoa...', 'Uau...']]), body(352), sx - 2.6, sz + 1.2, 1, { tagY: 2.25 });
  H.flush() }

/* ======================= Nuni invites you to her bar (mission) ======================= */
(function nuniMission() { const M2 = AV.mis, LW = AV.LW; if (!M2 || !LW) return; const ID = 'cm_nuni_invite', mx = (NB.x0 + NB.x1) / 2;
  const nuni = () => AV.cm && AV.cm.crew && AV.cm.crew.nuni, inCM = () => AV.W && AV.W.id === 'chiang_mai'; let esc = null;
  const startEscort = () => { const n = nuni(); if (!n || !inCM() || !AV.escort) return; if (esc) esc.stop(); n.seat = null; n.mode = 'walk'; esc = AV.escort(n, { waitLine: () => tr('Slow down, it’s right here!', '¡Despacio, que está aquí al lado!') }); AV.npc.bark && AV.npc.bark(n, tr('Out the door, turn left, three doors. Come!', 'Sales, a la izquierda, tres puertas. ¡Ven!')) };
  const settle = () => { const n = nuni(); if (esc) { esc.stop(); esc = null } if (!n) return; n.busy = true; n.path = null; n.g.position.set(mx - 1.2, 0, 53.6); n.yaw = n.g.rotation.y = 0 };
  M2.def(ID, { w: 'chiang_mai', cat: 'social', giver: 'nuni', title: L('Nuni’s local', 'El bar de Nuni'),
    blurb: L('Nuni wants to show you her favourite little pool and karaoke bar, three doors from Giant Hostel.', 'Nuni quiere enseñarte su barecito favorito de billar y karaoke, a tres puertas del Giant Hostel.'),
    offer: { say: L('You know where I really live? A tiny pool and karaoke bar three doors down. Green table, terrible singers, best people. Come, I’ll show you. Loser buys the next round.', '¿Sabes dónde vivo de verdad? En un barecito de billar y karaoke a tres puertas. Mesa verde, cantantes terribles, la mejor gente. Ven, te lo enseño. El que pierda paga la siguiente.'), yes: L('Show me!', '¡Enséñamelo!'), no: L('Another night.', 'Otra noche.') },
    stages: [
      { k: 'test', at: [mx, 48.4], obj: L('Walk with Nuni to her bar (three doors east of Giant)', 'Ve con Nuni a su bar (tres puertas al este del Giant)'), onStart: () => startEscort(), fn: () => { const n = nuni(), P = AV.P; return !!n && Math.hypot(P.x - mx, P.z - 52) < 5.5 && Math.hypot(n.g.position.x - mx, n.g.position.z - 52) < 7 } },
      { k: 'test', at: [mx + 2.1, 55.6], obj: L('Play a game of pool against Nuni on the green table', 'Juega una partida de billar contra Nuni en la mesa verde'), onStart: mv => { settle(); mv.p0 = W41.st().nuni.pool || 0; const n = nuni(); n && AV.npc.bark && AV.npc.bark(n, tr('Welcome to my living room! Rack them up.', '¡Bienvenido a mi salón! Coloca las bolas.')) }, fn: (S, mv) => (W41.st().nuni.pool || 0) > (mv.p0 || 0) },
      { k: 'test', at: [NB.x0 + 1.9, 52], obj: L('Sing one song at the karaoke corner', 'Canta una canción en el rincón del karaoke'), onStart: mv => { mv.k0 = W41.stats.karaoke || 0; const n = nuni(); n && AV.npc.bark && AV.npc.bark(n, tr('Now the important part: karaoke. I don’t make the rules.', 'Ahora lo importante: karaoke. Yo no pongo las normas.')) }, fn: (S, mv) => (W41.stats.karaoke || 0) > (mv.k0 || 0) },
      { k: 'talk', npc: 'nuni', obj: L('Have a last drink with Nuni', 'Tómate la última con Nuni'), nodes: { start: { say: L('See? Best bar in Chiang Mai, and it doesn’t even need a sign. Come back any night, Fon knows you now.', '¿Ves? El mejor bar de Chiang Mai, y ni le hace falta nombre. Vuelve cuando quieras, Fon ya te conoce.'), opts: [
        { t: L('Same time tomorrow?', '¿Mañana a la misma hora?'), adv: true, end: true, aff: 2 }, { t: L('I owe you a round.', 'Te debo una ronda.'), adv: true, end: true, aff: 1 } ] } } } ],
    reward: { money: 40, rep: 2 },
    onDone: () => { const n = nuni(); if (n) n.busy = false; try { LW.rel('nuni').f.bar = AV.S.day } catch (e) { } AV.cm && AV.cm.replan && AV.cm.replan('nuni'); AV.save() } });
  /* evenings at Giant: Nuni mentions her bar once a day until you have been */
  let lastBark = -1; AV.frameFns.push(() => { if (!inCM() || AV.blocking()) return; const n = nuni(), h = hour(); if (!n || h < 17.5 || h > 23.5 || lastBark === AV.S.day) return; const m = M2.st && M2.st(); if (m && ((m.a && m.a[ID]) || (m.d && m.d[ID]))) return;
    if (Math.hypot(AV.P.x - n.g.position.x, AV.P.z - n.g.position.z) < 3.6) { lastBark = AV.S.day; AV.npc.bark && AV.npc.bark(n, tr('Hey! Later I’m at my pool & karaoke bar, three doors down. Ask me and I’ll take you!', '¡Eh! Luego estoy en mi bar de billar y karaoke, a tres puertas. ¡Pregúntame y te llevo!')) } });
  W41.nuniMission = { id: ID, settle, startEscort } })();
})(window.AV);
