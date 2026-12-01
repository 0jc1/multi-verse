/* APEVERSE 5.0 media - m5_places.js : where the owner's videos appear (first milestone placements).
   - Chiang Mai, Pineapple Express: a 4.4 m screen behind the DJ booth (music videos + psychedelic animation, visuals for the DJ set:
     silent, the venue's music stays in charge). Nothing of the venue is removed; it covers the back-wall banner, whose event text moves
     onto the screen's caption strip.
   - Chiang Mai, Nuni's pool & karaoke bar: white wall finish on the inside walls (panels in front of the dark purple paint, no
     change to the city builder's file) and a 3.2 m TV on the left wall. Off-karaoke it plays ZtonedApe music videos with sound
     (priority mixer: inside the bar it wins over the bar's background set). During karaoke it shows the song (its own music video,
     muted and synced, when the song comes from one) and the karaoke song takes priority over every other music (OG venues yield).
   - Advert / music-video billboards near named places (W.places) in Ape Town, Amsterdam, Chiang Mai and Astro-9, on a free spot
     (AV.isFree), facing the place. Portrait promos get portrait boards. Personal greetings and franchise material are never placed.
   Placement interface for the city builders: AV.m5.places.add(worldId, { near: /place regex/ | {x,z}, kind, items, w, y, face })
   (a reserved spot can be passed as {x, z, rotY} to skip the search). */
'use strict';
(function (AV) {
const M5 = AV.m5; if (!M5 || !M5.scr) return;
const tr = AV.tr, V = M5.scr, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const PL = M5.places = { plans: {}, made: [], stats: { placed: 0, noSpot: [] } };
const safe = c => !(c.rights || []).some(r => /personal greeting|franchise/.test(r)) && !c.hidden;
const portrait = c => c.h && c.w && c.h > c.w * 1.15;
const POOL = {
  adverts_land: () => V.items(c => (c.kind === 'advert' || c.kind === 'promo') && safe(c) && !portrait(c) && (c.dur || 0) < 260),
  adverts_port: () => V.items(c => (c.kind === 'advert' || c.kind === 'promo' || (c.kind === 'music_art' && /WEED FLAVOURZ|paintings/i.test(c.file))) && safe(c) && portrait(c) && (c.dur || 0) < 120),
  mv: () => V.items(c => c.kind === 'music_video' && /library/.test(c.file) && safe(c)),
  art: () => V.items(c => c.kind === 'music_art' && /short music art/.test(c.file) && safe(c)),
  psych: () => V.items(c => (c.kind === 'music_art' && /psychedelic|jazz|chant/.test(c.genre)) || (c.kind === 'music_video' && /trippy|cosmic|dimensional|visions|metamorphic|wonderland|hazy|elevated/i.test(c.file))),
  space: () => V.items(c => /alien|cow|cosmic|dimensional|underwater|burning|visions/i.test(c.file) && safe(c))
};
PL.add = (world, o) => { (PL.plans[world] = PL.plans[world] || []).push(o); return o };
/* first-milestone plan */
PL.add('ape_town', { near: /finca|market/i, kind: 'billboard', pool: 'adverts_land', w: 5.2, y: 4.2 });
PL.add('ape_town', { near: /stage|lotus/i, kind: 'billboard', pool: 'adverts_port', w: 2.3, port: true, y: 3.6 });
PL.add('ape_town', { near: /gallery|cinema|vinyl|record/i, kind: 'art', pool: 'art', w: 2.3, port: true, y: 3.4 });
PL.add('amsterdam', { near: /damrak/i, kind: 'billboard', pool: 'adverts_land', w: 5.2, y: 4.4 });
PL.add('amsterdam', { near: /^dam$|Dam Square/i, kind: 'billboard', pool: 'adverts_port', w: 2.3, port: true, y: 3.6 });
PL.add('amsterdam', { near: /platen|record/i, kind: 'mv', pool: 'mv', w: 3.4, y: 3.2, audio: { near: 2.5, far: 9, prio: 1.1 } });
PL.add('amsterdam', { near: /centraal/i, kind: 'transit', pool: 'adverts_land', w: 4.6, y: 4.2 });
PL.add('chiang_mai', { near: /tha phae|gate|market/i, kind: 'billboard', pool: 'adverts_port', w: 2.3, port: true, y: 3.6 });
PL.add('astro9', { near: /plaza|spiral/i, kind: 'holo', pool: 'space', w: 6, y: 6, glow: 0x7ff0ff });
PL.add('astro9', { near: /bazaar/i, kind: 'holo', pool: 'adverts_land', w: 5, y: 5, glow: 0xff4ad2 });

function places(W) { return (W.places || []).map(p => ({ p, s: (p.id || '') + ' ' + (Array.isArray(p.name) ? p.name.join(' ') : p.name || '') })) }
function spotNear(W, x, z, rmin, rmax) {
  for (let d = rmin; d <= rmax; d += 1.5) for (let k = 0, n = Math.max(6, Math.round(d * 3)); k < n; k++) { const a = k / n * TAU + d, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    if (W.surface && W.surface(px, pz) == null) continue; let ok = true; for (const [ox, oz] of [[0, 0], [-1.6, 0], [1.6, 0], [0, 1.4], [0, -1.4]]) if (!AV.isFree(W, px + ox, pz + oz, .5)) { ok = false; break }
    if (ok && !(W.T || []).some(t => Math.hypot(t.x - px, t.z - pz) < 2.5) && !PL.made.some(m => m.W === W && Math.hypot(m.x - px, m.z - pz) < 8)) return [px, pz] }
  return null }
function board(W, o, x, z, rotY) {
  const items = (POOL[o.pool] || POOL.adverts_land)(); if (!items.length) return null; const w = o.w, h = o.port ? w * 16 / 9 : w * 9 / 16, y = Math.max(o.y || 3.5, h / 2 + 1.4);
  const g = W.group, s = Math.sin(rotY), c = Math.cos(rotY);
  /* posts (or a hovering frame on Astro-9) */
  if (o.kind !== 'holo') { const pm = AV.std(0x2a2a30, .6, .4); for (const sx of [-1, 1]) { const px = x + c * sx * (w / 2 - .15), pz = z - s * sx * (w / 2 - .15); AV.mk(AV.G.cyl, pm, px, (y - h / 2) / 2, pz, .09, y - h / 2, .09, g, true); (W.circles || (W.circles = [])).push([px, pz, .25]) } }
  const scr = V.add(g, { id: 'm5_' + W.id + '_' + PL.made.length, x, y, z, rotY, w, h, items, name: o.kind, audio: o.audio || null, glow: o.glow || (o.kind === 'mv' ? 0xff6ad5 : 0), maxD: o.kind === 'holo' ? 200 : 150 });
  PL.made.push({ W, x, z, kind: o.kind, scr }); PL.stats.placed++; return scr }
function placeWorld(W) {
  for (const o of PL.plans[W.id] || []) { try {
    let x, z, rotY; if (o.at) ({ x, z, rotY } = o.at); else { const pl = places(W).find(q => o.near.test(q.s)); if (!pl) { PL.stats.noSpot.push(W.id + ':' + o.near); continue }
      const sp = spotNear(W, pl.p.x, pl.p.z, 5, 22); if (!sp) { PL.stats.noSpot.push(W.id + ':' + o.near + ' (no free ground)'); continue }
      [x, z] = sp; rotY = Math.atan2(pl.p.x - x, pl.p.z - z) }   /* the screen faces the place */
    board(W, o, x, z, rotY) } catch (e) { console.warn('m5 place', e) } }
  if (W.id === 'chiang_mai') try { chiangMai(W) } catch (e) { console.warn('m5 chiang mai', e) }
}
/* ---------- Chiang Mai venues (4.1 coordinates, js/w41_cm.js) ---------- */
let NUNI = null, PX = null;
function chiangMai(W) {
  const W41 = AV.w41, g = W.group;
  /* Pineapple Express: screen behind the DJ booth, between the speaker stacks, in front of the back-wall banner */
  PX = V.add(g, { id: 'px_dj_screen', x: 224.5, y: 2.75, z: -49.6, rotY: 0, w: 4.4, h: 2.475, items: POOL.mv().concat(POOL.psych()), name: 'Pineapple Express', audio: null, glow: 0x4af0ff, maxD: 90 });
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64; const ct = new THREE.CanvasTexture(cv); ct.encoding = THREE.sRGBEncoding; const cap = new THREE.Mesh(AV.G.pln, new THREE.MeshBasicMaterial({ map: ct, transparent: true, toneMapped: false })); cap.scale.set(4.4, .275, 1); cap.position.set(0, -2.475 / 2 + .14, .01); PX.g.add(cap);
  let capDay = -1; PX.capTick = () => { const d = AV.S.day; if (d === capDay || !W41 || !W41.venues.cm_pineapple_express) return; capDay = d; const ev = W41.tonight(W41.venues.cm_pineapple_express), c = cv.getContext('2d'); c.clearRect(0, 0, 1024, 64); c.fillStyle = 'rgba(10,6,24,.75)'; c.fillRect(0, 0, 1024, 64); c.fillStyle = '#ffd23a'; c.font = 'bold 30px "Arial Black",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PINEAPPLE EXPRESS PRESENTS · ' + String(W41.say(ev.title || '')).toUpperCase() + ' · ' + W41.genreName(ev.genre).toUpperCase(), 512, 34); ct.needsUpdate = true };
  PX.capTick();
  /* Nuni's bar: white inside walls + TV on the left wall */
  const NB = { x0: 40.5, x1: 52.5, z0: 49.7, z1: 61.7 }, h = 4.25, wm = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: .9 }); wm.userData.g4skip = 1;   /* flat white paint: G4 would give pale walls its old-plaster texture */
  AV.mk(AV.G.box, wm, NB.x0 + .345, h / 2, (NB.z0 + NB.z1) / 2, .02, h - .05, NB.z1 - NB.z0 - .64, g, false);
  AV.mk(AV.G.box, wm, NB.x1 - .345, h / 2, (NB.z0 + NB.z1) / 2, .02, h - .05, NB.z1 - NB.z0 - .64, g, false);
  AV.mk(AV.G.box, wm, (NB.x0 + NB.x1) / 2, h / 2, NB.z1 - .345, NB.x1 - NB.x0 - .7, h - .05, .02, g, false);
  for (const sx of [NB.x0 + 1.6 / 2 + .15, NB.x1 - 1.6 / 2 - .15]) AV.mk(AV.G.box, wm, sx, 1.5, NB.z0 + .335, 1.3, 2.95, .02, g, false);   /* inside of the front wall, both sides of the door */
  NUNI = V.add(g, { id: 'nuni_tv', x: NB.x0 + .38, y: 2.45, z: 55.9, rotY: Math.PI / 2, w: 3.2, h: 1.8, items: POOL.mv(), name: "Nuni's bar TV", audio: { near: 4, far: 12, prio: 1.4 }, glow: 0xff4ad2, maxD: 60 });
  NUNI.kar = null;
}
/* ---------- karaoke on Nuni's TV ---------- */
const karaokeOn = () => { const lane = document.getElementById('w41kLane'), p = document.getElementById('cmp'); return !!(lane && p && p.style.display === 'block') };
M5.karaoke = false;
function karTick() {
  const on = karaokeOn(); if (on === M5.karaoke && !(on && NUNI && !NUNI.kar)) return; M5.karaoke = on;
  if (!NUNI) return;
  if (on) { const T = AV.audio && AV.audio.track, f = T && T.el && T.el.src || '', mp4 = /\.mp4($|\?)/i.test(f);
    const k = NUNI.kar = { el: null, tex: null, cv: null };
    if (mp4) { const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.muted = true; v.playsInline = true; v.src = f; v.play().catch(() => { }); const t = new THREE.VideoTexture(v); t.encoding = THREE.sRGBEncoding; k.el = v; k.tex = t }
    else { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 288; k.cv = cv; k.tex = new THREE.CanvasTexture(cv); k.tex.encoding = THREE.sRGBEncoding }
    NUNI.override(s => { if (!NUNI.kar) return; if (s.mat.map !== k.tex) { s.mat.map = k.tex; s.mat.needsUpdate = true; s.plane.scale.set(s.w, s.h, 1) }
      const T = AV.audio && AV.audio.track; if (k.el && T && T.el) { if (Math.abs(k.el.currentTime - T.el.currentTime) > .35) try { k.el.currentTime = T.el.currentTime } catch (e) { } if (k.el.paused) k.el.play().catch(() => { }) }
      if (k.cv) { const c = k.cv.getContext('2d'), t = performance.now() / 1000, gr = c.createLinearGradient(0, 0, 512, 288); gr.addColorStop(0, '#1a1a6a'); gr.addColorStop(1, '#5a1a6a'); c.fillStyle = gr; c.fillRect(0, 0, 512, 288);
        for (let i = 0; i < 24; i++) { const hh = 20 + 80 * Math.abs(Math.sin(t * 3 + i * .7)) * (AV.audio ? .5 + .5 * Math.sin((AV.audio.beat || 0) * Math.PI) ** 2 : 1); c.fillStyle = ['#ff6ad5', '#7ff0ff', '#ffe066'][i % 3]; c.fillRect(20 + i * 20, 250 - hh, 14, hh) }
        c.fillStyle = '#fff'; c.font = 'bold 34px "Arial Black",Impact,sans-serif'; c.textAlign = 'center'; c.fillText('🎤 KARAOKE', 256, 70); c.font = '22px Georgia'; c.fillText(String((AV.audio && AV.audio.track && AV.audio.track.title && AV.audio.track.title()) || ''), 256, 110); k.tex.needsUpdate = true } });
  } else { const k = NUNI.kar; NUNI.kar = null; if (k && k.el) { try { k.el.pause(); k.el.removeAttribute('src'); k.el.load() } catch (e) { } } if (k && k.tex) k.tex.dispose(); NUNI.override(null) }
}
/* karaoke beats every other music: OG Turntablists venues yield, video screens' sound is off (their sources check AV.blocking) */
function hookYield() { const OG = AV.ogt; if (!OG || OG.__m5k) return; const y0 = OG.yieldTo; OG.yieldTo = () => Math.max(M5.karaoke ? 1 : 0, y0 ? y0() : (M5.mix.dom ? M5.mix.dom.g : 0)); OG.__m5k = 1 }
/* more karaoke songs: ZtonedApe's songs from the music videos (sung over their own audio) */
let karFilled = false; function karSongs() { const MU = AV.MUSIC; if (karFilled || !MU || !MU.m5_ztonedape || !MU.w41_karaoke) return; karFilled = true; const have = new Set(MU.w41_karaoke.tracks.map(t => t.file)); for (const t of MU.m5_ztonedape.tracks) if (!have.has(t.file)) MU.w41_karaoke.tracks.push({ file: t.file, title: t.title + ' (music video)' }) }

const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); NUNI = PX = null; M5.karaoke = false; if (!W || !W.group) return; setTimeout(() => { if (AV.W === W) placeWorld(W) }, 60) };
let lastT = 0; AV.frameFns.push(() => { if (!AV.W) return; const now = performance.now(); if (now - lastT < 200) return; lastT = now; hookYield(); karSongs(); karTick(); if (PX && PX.capTick) PX.capTick() });
PL.state = () => ({ placed: PL.made.filter(m => m.W === AV.W).map(m => ({ kind: m.kind, x: +m.x.toFixed(1), z: +m.z.toFixed(1), items: m.scr.items.length })), px: !!PX, nuni: !!NUNI, karaoke: M5.karaoke, noSpot: PL.stats.noSpot });
})(window.AV);
