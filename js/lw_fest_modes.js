/* APEVERSE 3.1 M3 - lw_fest_modes.js : festivals you can actually go to, in every city (owner: "Festivals must actually happen
   inside the game ... culturally distinctive ... selectable festival modes ... normal off-season gameplay").
   1. New festivals on the shared calendar (AV.fest.LIST, so the 📅 Events app, What's Happening? and the guide list them):
        Día de Muertos (Oaxaca) · Carnaval de Cádiz · Carnaval do Rio · San Isidro + Nochevieja en la Puerta del Sol (Madrid) ·
        Christkindlmarkt (Vienna) · Hanami (Tokyo).   (Medellín's Feria de las Flores waits for a Medellín world.)
   2. Themed dressing around each festival centre (overhead, never blocking a path; ground pieces only on free ground):
        muertos: papel picado, cempasúchil (marigold) arches and petal paths, ofrendas with candles and photos frames
        carnival: confetti bunting, streamers, a chirigota / samba stage backdrop          samba: feathers + green-yellow bunting
        verbena: red-white bunting with carnations, organillo cart                        nye: gold lights, the countdown clock
        xmas: wooden huts with warm lights, a big tree with baubles                      hanami: cherry trees in bloom, chōchin lanterns, picnic mats
      plus a crowd palette per theme (orange-purple catrinas, carnival costumes, chulapos' black-white, winter coats, spring pastels).
   3. F in any city that has festivals: a picker - "Start now" (forced on, time jumps to the start) or "Normal city" (back to the calendar).
      Chiang Mai keeps its own F modes (Yi Peng, Songkran, Sunday Walking Street).
   Every festival already brings (lw_festivals.js): dense dancing crowds, food / drinks / merch stalls with real menus, a paid DJ set on
   the festival stage, and festival jobs on the board (stall shift, photo challenge) - so you can attend, perform, work and earn. */
'use strict';
(function (AV) {
const FE = AV.fest, LW = AV.LW; if (!FE || !FE.LIST || !LW || !LW.fest) return;
const tr = AV.tr, L = LW.L, say = LW.say, F = LW.fest;
/* ---------- 1. new festivals ---------- */
const NEW = {
  dia_muertos: { w: 'oaxaca', theme: 'muertos', wd: 1, h: 17, len: 9 * 60, where: L('Oaxaca: the Zócalo and the streets around it', 'Oaxaca: el Zócalo y sus calles'), n: L('Día de Muertos', 'Día de Muertos'), head: { h: 21, len: 120, n: L('Comparsa through the Zócalo', 'Comparsa por el Zócalo') } },
  carnaval_cadiz: { w: 'cadiz', theme: 'carnival', wd: 5, h: 12, len: 13 * 60, where: L('Cádiz: the old town squares', 'Cádiz: las plazas del casco antiguo'), n: L('Carnaval de Cádiz', 'Carnaval de Cádiz'), head: { h: 22, len: 90, n: L('Chirigotas in the street', 'Chirigotas callejeras') } },
  carnaval_rio: { w: 'rio', theme: 'samba', wd: 6, h: 16, len: 11 * 60, where: L('Rio: the beachfront and the bloco streets', 'Río: el paseo marítimo y las calles del bloco'), n: L('Carnaval do Rio', 'Carnaval de Río'), head: { h: 21, len: 150, n: L('Bloco with the bateria', 'Bloco con la bateria') } },
  san_isidro: { w: 'madrid', theme: 'verbena', wd: 3, h: 12, len: 12 * 60, where: L('Madrid: La Latina and the old centre', 'Madrid: La Latina y el centro'), n: L('San Isidro', 'San Isidro'), head: { h: 21, len: 120, n: L('Chotis and verbena music', 'Chotis y verbena') } },
  nochevieja: { w: 'madrid', theme: 'nye', wd: 0, h: 21, len: 5 * 60, where: L('Madrid: Puerta del Sol', 'Madrid: Puerta del Sol'), n: L('Nochevieja', 'Nochevieja'), head: { h: 23.5, len: 60, n: L('The twelve grapes countdown', 'Las doce uvas') } },
  christkindl: { w: 'vienna', theme: 'xmas', c: 'steph', wd: 4, h: 16, len: 7 * 60, where: L('Vienna: the old town squares', 'Viena: las plazas del casco antiguo'), n: L('Christkindlmarkt', 'Mercado navideño (Christkindlmarkt)'), head: { h: 19, len: 90, n: L('Brass band and Punsch', 'Banda de metales y Punsch') } },
  hanami: { w: 'tokyo', theme: 'hanami', wd: 2, h: 10, len: 10 * 60, where: L('Tokyo: the park and the river', 'Tokio: el parque y el río'), n: L('Hanami (cherry blossom)', 'Hanami (cerezos en flor)'), head: { h: 18, len: 120, n: L('Yozakura: blossoms under lanterns', 'Yozakura: cerezos con farolillos') } } };
for (const id in NEW) if (!FE.LIST[id]) FE.LIST[id] = NEW[id];
/* themes for the festivals that already existed */
const T0 = { koningsdag: 'kings', la_merce: 'carnival', festa_gracia: 'verbena', fete_musique: 'carnival', feria_abril: 'feria', bon_odori: 'hanami', stoned_ape_carnival: 'carnival', dub_moon: 'jungle', yi_peng: 'lantern' };
for (const id in T0) if (FE.LIST[id] && !FE.LIST[id].theme) FE.LIST[id].theme = T0[id];

/* ---------- 2. theme palettes (crowd clothes) + dressing ---------- */
F.THEMES = {
  muertos: { shirt: [0xff8a1a, 0x7a2ab8, 0xe83a8a, 0x1a1a1a, 0xffffff, 0xffc81a], flags: [0xff4ad2, 0xff8a1a, 0x7a2ab8, 0x2ad8a8, 0xffd84a], kind: 'picado' },
  carnival: { shirt: [0xff2a6a, 0x2ac8ff, 0xffd81a, 0x7aff4a, 0xb04aff, 0xffffff], flags: [0xff2a6a, 0x2ac8ff, 0xffd81a, 0x7aff4a, 0xb04aff], kind: 'bunting' },
  samba: { shirt: [0x1aa84a, 0xffd81a, 0x2a5ad8, 0xff4ad2, 0xffffff, 0xff8a1a], flags: [0x1aa84a, 0xffd81a, 0x2a5ad8, 0xffffff], kind: 'bunting' },
  verbena: { shirt: [0x1a1a1a, 0xffffff, 0xd81a2a, 0x2a2a3a, 0xf4f0e8], flags: [0xd81a2a, 0xffffff], kind: 'bunting' },
  feria: { shirt: [0xd81a2a, 0xffffff, 0x2a8ad8, 0xffd81a, 0x1a1a1a, 0xff8ab8], flags: [0xd81a2a, 0xffffff, 0x2aa84a], kind: 'farolillo' },
  nye: { shirt: [0x1a1a1a, 0xd81a2a, 0xffd84a, 0x2a2a3a, 0xf4f0e8], flags: [0xffd84a, 0xffe8a0, 0xffffff], kind: 'lights' },
  xmas: { shirt: [0x7a1a1a, 0x2a4a2a, 0x3a3a4a, 0x8a6a4a, 0x1a2a4a, 0xf4f0e8], flags: [0xffd8a0, 0xffe8b0], kind: 'lights' },
  hanami: { shirt: [0xffb8d8, 0xf4f0e8, 0x8ad8ff, 0xd8f0a0, 0x2a2a3a, 0xffd8a0], flags: [0xff6a4a, 0xffffff], kind: 'chochin' },
  kings: { shirt: [0xff7a1a, 0xff7a1a, 0xff8a2a, 0xffffff, 0x1a3a8a, 0xff6a0a], flags: [0xff7a1a, 0xffffff, 0x1a3a8a, 0xd81a2a], kind: 'bunting' },
  jungle: { shirt: [0x2aa84a, 0xffd81a, 0xff6a3a, 0x7a3ab8, 0x1a1a1a], flags: [0x2aa84a, 0xffd81a, 0xd81a2a], kind: 'bunting' },
  lantern: { shirt: [0xe8b830, 0xc83a5a, 0x7a3ab8, 0xf4f0e8], flags: [0xffb04a, 0xff6a3a], kind: 'chochin' } };
F.themeKey = id => { const D = FE.LIST[id]; return D && (D.theme || T0[id]) };   /* cities register some festivals on load, after this file */
F.themeOf = id => F.THEMES[F.themeKey(id)];
/* dressing: one merged mesh (2 draw calls) per festival - overhead strings across the centre + theme ground pieces on free ground */
F.dress = function (W, id, cs) { const th = F.themeOf(id), D = FE.LIST[id]; if (!th) return null; const K = AV.kit, B = K.BG, M = K.M, parts = [], rng = AV.rng(id.length * 977 + W.id.length * 31), g = new THREE.Group(); g.name = 'fest_dress_' + id;
  const free = (x, z, r) => W.surface(x, z) !== null && AV.isFree(W, x, z, r || .8) && !W.T.some(t => Math.hypot(t.x - x, t.z - z) < (t.r || 1) + .6);
  for (const [cx, cz] of cs) {
    /* overhead strings: 10 radial-ish lines across the square, 4.6-6 m up */
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + rng() * .3, r = 12 + rng() * 10, x0 = cx + Math.cos(a) * r, z0 = cz + Math.sin(a) * r, x1 = cx - Math.cos(a + .6) * r, z1 = cz - Math.sin(a + .6) * r, n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / .7);
      for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = 5.6 - Math.sin(t * Math.PI) * 1.1, c = th.flags[(i + k) % th.flags.length], yaw = Math.atan2(x1 - x0, z1 - z0);
        if (th.kind === 'picado') parts.push([B.box, c, M(x, y - .22, z, .02, .42, .52, 0, yaw + Math.PI / 2, 0)]);
        else if (th.kind === 'bunting') parts.push([B.cone, c, M(x, y - .18, z, .2, .36, .03, Math.PI, yaw + Math.PI / 2, 0)]);
        else if (th.kind === 'chochin' || th.kind === 'farolillo') { if (i % 2 === 0) parts.push([B.sph, c, M(x, y - .3, z, th.kind === 'chochin' ? .2 : .26, th.kind === 'chochin' ? .3 : .26, th.kind === 'chochin' ? .2 : .26)]) }
        else parts.push([B.sph, c, M(x, y, z, .07, .07, .07)]) } }
    /* ground pieces (free ground only) */
    const ring = (n, r0, r1, fn) => { for (let k = 0, tries = 0; k < n && tries < n * 8; tries++) { const a = rng() * Math.PI * 2, r = r0 + rng() * (r1 - r0), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (!free(x, z, 1.4)) continue; fn(x, z, a); k++ } };
    const TK = F.themeKey(id); if (TK === 'muertos') { ring(6, 9, 20, (x, z, a) => { const ry = a + Math.PI; /* ofrenda: 3 tiers, marigolds, candles, a frame */ for (let t = 0; t < 3; t++) parts.push([B.box, [0xf4ece0, 0x7a2ab8, 0xff8a1a][t], M(x, .3 + t * .35, z, 1.6 - t * .4, .3, .8 - t * .15, 0, ry, 0)]);
        for (let i = 0; i < 6; i++) parts.push([B.sph, 0xff9a1a, M(x + Math.cos(i) * .6, 1.25, z + Math.sin(i) * .3, .12, .12, .12)]); for (let i = 0; i < 5; i++) parts.push([B.cyl, 0xfff0d0, M(x - .6 + i * .3, .72, z, .04, .16, .04)]); parts.push([B.box, 0x2a1a0a, M(x, 1.45, z, .4, .5, .04, 0, ry, 0)]); W.circles.push([x, z, .9]) });
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2, x = cx + Math.cos(a) * 8, z = cz + Math.sin(a) * 8; for (let i = 0; i < 12; i++) parts.push([B.sph, 0xff8a1a, M(x + Math.cos(a + 1.57) * (i - 6) * .32, 3.2 + Math.sin(i / 11 * Math.PI) * 1.2, z + Math.sin(a + 1.57) * (i - 6) * .32, .2, .2, .2)]) }   /* marigold arches overhead */
      for (let i = 0; i < 140; i++) { const a = rng() * Math.PI * 2, r = rng() * 7; parts.push([B.box, 0xff8a1a, M(cx + Math.cos(a) * r, .02, cz + Math.sin(a) * r, .14, .02, .14)]) } }   /* petal paths */
    if (TK === 'xmas') ring(8, 8, 20, (x, z, a) => { const ry = a + Math.PI; parts.push([B.box, 0x8a5a30, M(x, 1.2, z, 2.4, 2.4, 1.8, 0, ry, 0)], [B.box, 0xf4f0e8, M(x, 2.6, z, 2.8, .25, 2.2, 0, ry, 0)]); for (let i = 0; i < 6; i++) parts.push([B.sph, 0xffd8a0, M(x + Math.cos(ry) * (i - 2.5) * .45, 2.42, z - Math.sin(ry) * (i - 2.5) * .45, .06, .06, .06)]); W.cols.push([x - 1.2, x + 1.2, z - 1.2, z + 1.2]) });
    if (TK === 'xmas' || TK === 'nye') { const tx = cx + 4, tz = cz + 4; if (free(tx, tz, 1.6)) { if (TK === 'xmas') { for (let t = 0; t < 4; t++) parts.push([B.cone, 0x1a5a2a, M(tx, 1.6 + t * 1.5, tz, 2.6 - t * .55, 2.4, 2.6 - t * .55)]); for (let i = 0; i < 24; i++) { const a = i * 2.4, h = 1 + (i % 12) * .5, r = 2.3 - h * .3; parts.push([B.sph, [0xd81a2a, 0xffd84a, 0x2a8ad8][i % 3], M(tx + Math.cos(a) * r, h, tz + Math.sin(a) * r, .16, .16, .16)]) } }
        else { parts.push([B.box, 0x3a2a1a, M(tx, 3, tz, .5, 6, .5)], [B.box, 0xf4f0e8, M(tx, 6.4, tz, 1.6, 1.6, .3)], [B.cyl, 0x1a1a1a, M(tx, 6.4, tz + .16, .7, .05, .7, Math.PI / 2, 0, 0)]) } W.circles.push([tx, tz, 1.4]) } }
    if (TK === 'hanami') { ring(8, 10, 22, (x, z) => { parts.push([B.cyl, 0x4a3020, M(x, 1.4, z, .18, 2.8, .18)]); for (let i = 0; i < 6; i++) parts.push([B.sph, [0xffc8e0, 0xffb0d0, 0xffe0f0][i % 3], M(x + Math.cos(i) * 1.1, 3.2 + (i % 2) * .5, z + Math.sin(i) * 1.1, 1.3, .9, 1.3)]); W.circles.push([x, z, .3]) });
      ring(6, 4, 12, (x, z, a) => parts.push([B.box, [0x2a6ad8, 0xd83a3a, 0xf4d84a][Math.floor(rng() * 3)], M(x, .02, z, 2, .02, 1.6, 0, a, 0)])) }
    if (TK === 'verbena' || TK === 'carnival' || TK === 'samba') ring(4, 6, 16, (x, z, a) => { for (let i = 0; i < 8; i++) parts.push([B.box, th.flags[i % th.flags.length], M(x, 2.2 + i * .25, z, .05, .2, 1.2, 0, a + i * .4, 0)]); parts.push([B.cyl, 0xd8d8d8, M(x, 2, z, .05, 4, .05)]); W.circles.push([x, z, .2]) });   /* streamer poles */
  }
  if (!parts.length) return null; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, emissive: 0x000000 }); mat.userData.lin = 1; const mesh = new THREE.Mesh(K.merge(parts), mat); g.add(mesh); W.ctx.group.add(g); F.stats.dressed = (F.stats.dressed || 0) + 1; return g };

/* ---------- 3. F: festival picker in any city with festivals ---------- */
F.modesFor = w => Object.keys(FE.LIST).filter(id => FE.LIST[id].w === w);
F.picker = function () { const W = AV.W; if (!W) return; const ids = F.modesFor(W.id); if (!ids.length) return AV.toast(tr('No festival in this city yet.', 'Aún no hay fiestas en esta ciudad.'));
  const on = F.now()[0], row = id => { const D = FE.LIST[id], live = FE.active(id), d = FE.next(id); return '<button data-fm="' + id + '" class="' + (live ? 'on' : '') + '">🎪 ' + LW.esc(say(D.n)) + '<small>' + LW.esc(say(D.where || L('', ''))) + (live ? ' · ' + tr('ON NOW', 'AHORA') : d != null ? ' · ' + tr('next: day ', 'próximo: día ') + d : '') + '</small></button>' };
  const p = AV.panel('cmp', '<b>🎪 ' + tr('Festivals in ', 'Fiestas en ') + LW.esc((AV.worldMeta && (AV.worldMeta(W.id) || {}).name) || W.id) + '</b><div class="grid">' + ids.map(row).join('') + (W.id === 'vienna' && AV.vienna && AV.vienna.toggleSeason ? '<button data-season=1>❄️ ' + tr('Summer / winter', 'Verano / invierno') + '<small>' + tr('Shift+F', 'Mayús+F') + '</small></button>' : '') + '<button data-fm="">🏙️ ' + tr('Normal city', 'Ciudad normal') + '<small>' + tr('back to the calendar', 'volver al calendario') + '</small></button></div><div class="note">' + tr('Every festival: crowds, stalls with real menus, a stage with a paid DJ set, and festival jobs on the board.', 'Cada fiesta: gente, puestos con menús, un escenario con sesión de DJ pagada y trabajos en el tablón.') + '</div><button data-close>' + tr('Close', 'Cerrar') + '</button>');
  p.querySelectorAll('[data-season]').forEach(b => b.onclick = () => { AV.closePanel('cmp'); AV.vienna.toggleSeason() }); p.querySelectorAll('[data-fm]').forEach(b => b.onclick = () => { AV.closePanel('cmp'); F.mode(b.dataset.fm || null) }) };
F.mode = function (id) { const W = AV.W; if (!W) return; for (const k of F.modesFor(W.id)) FE.force(k, k === id ? true : id ? false : null);
  if (id === 'christkindl' && AV.vienna && AV.vienna.toggleSeason && (AV.S.vienna || {}).season !== 'winter') { AV.vienna.toggleSeason(); setTimeout(() => F.sync(), 3500) }   /* the Christmas market is a winter thing */
  if (id) { const D = FE.LIST[id], S = AV.S; S.time = Math.max(S.time % 1440, D.h * 60 + 30) % 1440; AV.hud && AV.hud(); AV.toast('🎪 ' + say(D.n) + ' · ' + say(D.where || L('', '')) + tr(' (F: festivals)', ' (F: fiestas)')) }
  else AV.toast(tr('Back to the everyday city. (F: festivals)', 'De vuelta a la ciudad de cada día. (F: fiestas)')); F.sync() };
const kf0 = AV.keymap.KeyF; AV.keymap.KeyF = e => { const W = AV.W; if (W && W.id !== 'chiang_mai' && F.modesFor(W.id).length && !(W.id === 'vienna' && e && e.shiftKey)) return F.picker(); if (kf0) kf0(e) };
/* a hint when you arrive somewhere with festivals */
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); const ids = W && W.id !== 'chiang_mai' ? F.modesFor(W.id) : []; if (ids.length) setTimeout(() => { if (AV.W === W && AV.toast) AV.toast('🎪 ' + ids.map(id => say(FE.LIST[id].n)).join(' · ') + tr(' — press F for festivals', ' — pulsa F para las fiestas')) }, 4500) } }
})(window.AV);
