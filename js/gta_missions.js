/* APEVERSE 3.2 - gta_missions.js : STREET JOBS - seven GTA-style missions in every city with streets (105 missions).
     🎭 Hot Wheels      steal any car and deliver it to the local chop shop before the timer runs out
     🎭 Heat Check      get 2 ★ and then shake the police off
     🎭 Most Wanted     reach 4 ★ and survive a full minute without being busted or knocked out
     🚕 Night Rider     three taxi fares across town (any vehicle you are riding)
     🏆 Street Race     five checkpoints against the clock
     🎸 Crate Run       collect a crate of rare records and deliver to three venues
     🎉 Sound System    lift a festival sound-system truck and get it to the party (the police are told)
   Taken from the 🎭 Hustle phone app or from the street payphone near each city's arrival.  Places are chosen per run from the
   world's real places, so every run goes somewhere different.  Uses the 2.3 mission engine (AV.mis). */
'use strict';
(function (AV) {
const tr = AV.tr, LW = AV.LW, M = AV.mis, G = AV.gta, VEH = AV.veh;
if (!LW || !M || !G) { console.warn('gta_missions: missing deps'); return }
const L = LW.L, say = LW.say;
const CITY = { ape_town: ['Ape Town', 'Ape Town'], amsterdam: ['Amsterdam', 'Ámsterdam'], chiang_mai: ['Chiang Mai', 'Chiang Mai'], madrid: ['Madrid', 'Madrid'], pai: ['Pai', 'Pai'], koh_tao: ['Koh Tao', 'Koh Tao'], tokyo: ['Tokyo', 'Tokio'], paris: ['Paris', 'París'], barcelona: ['Barcelona', 'Barcelona'], vienna: ['Vienna', 'Viena'], sevilla: ['Sevilla', 'Sevilla'], cadiz: ['Cádiz', 'Cádiz'], oaxaca: ['Oaxaca', 'Oaxaca'], rio: ['Rio', 'Río'], chefchaouen: ['Chefchaouen', 'Chefchaouen'] };
const CHOP = { ape_town: 'Mojo’s Mushroom Garage', amsterdam: 'Garage De Roestige Spijker', chiang_mai: 'Lek’s Chop Shop', madrid: 'Taller El Gato', pai: 'Pai Moto Doctor', koh_tao: 'Island Wrench', tokyo: 'Midnight Tuning 夜', paris: 'Garage du Canal', barcelona: 'Taller Raval', vienna: 'Werkstatt Wienfluss', sevilla: 'Taller Triana', cadiz: 'Taller La Viña', oaxaca: 'Taller El Zapote', rio: 'Oficina do Zé', chefchaouen: 'Garage Bleu' };
const PARTY = { ape_town: 'the Lotus Stage', amsterdam: 'the NDSM wharf', chiang_mai: 'the Nimman block party', madrid: 'Matadero', pai: 'the Pai jam field', koh_tao: 'Sairee beach', tokyo: 'the Shibuya rooftop', paris: 'the quay of the Seine', barcelona: 'the Barceloneta', vienna: 'the Donaukanal', sevilla: 'the Alameda', cadiz: 'La Caleta', oaxaca: 'the zócalo', rio: 'Copacabana', chefchaouen: 'Ras El Maa' };
const riding = () => AV.act && AV.act.cur && AV.act.cur.id === 'ride';
const curRec = () => riding() ? AV.act.cur.rec : null;
const stars = () => (LW.police && LW.police.stars) || 0;
const dist = (x, z) => Math.hypot(AV.P.x - x, AV.P.z - z);
/* places of the current world, usable as destinations */
function places() { const W = AV.W; return ((W && W.places) || []).filter(p => isFinite(p.x) && isFinite(p.z) && !/^(home_|lw_|vent_|gta_)/.test(p.id) && W.surface(p.x, p.z) !== null) }
function pick(min, max, from, avoid) { const ps = places(), fx = from ? from[0] : AV.P.x, fz = from ? from[1] : AV.P.z; let c = ps.filter(p => { const d = Math.hypot(p.x - fx, p.z - fz); return d >= min && d <= max && !(avoid || []).includes(p.id) });
  if (!c.length) c = ps.filter(p => !(avoid || []).includes(p.id) && Math.hypot(p.x - fx, p.z - fz) > 25); if (!c.length) c = ps; if (!c.length) return null; const p = c[(Math.random() * c.length) | 0], sp = AV.safeSpot(AV.W, p.x, p.z); return { id: p.id, x: sp[0], z: sp[1], n: p.name ? say(p.name) : p.id } }
const nm = (mv, k) => mv && mv[k] ? mv[k].n : '...';
/* a 'test' stage that is reached at a place (with a marker + GPS target) */
const at = (k, r, extra, o) => Object.assign({ k: 'test', at: mv => mv[k] ? [mv[k].x, mv[k].z] : null, fn: (S, mv) => !!mv[k] && dist(mv[k].x, mv[k].z) < (r || 7) && (!extra || extra(mv)) }, o);

function defs(w) { const C = CITY[w], cn = C[0], cs = C[1], chop = CHOP[w] || 'the chop shop', party = PARTY[w] || 'the party', P0 = 'gta_' + w + '_', giver = { name: L('Street contact', 'Contacto de la calle') };
  /* 1. Hot Wheels */
  M.def(P0 + 'boost', { w, cat: 'crime', giver, repeat: true, title: L('Hot Wheels: ' + cn, 'Ruedas calientes: ' + cs), blurb: L(chop + ' pays for any car with four wheels and no questions. Steal one, bring it in before it gets hot.', chop + ' paga por cualquier coche de cuatro ruedas sin preguntas. Roba uno y tráelo antes de que se caliente.'),
    stages: [ { k: 'test', obj: L('Steal a car (jack one from traffic or hot-wire a parked one)', 'Roba un coche (sácalo del tráfico o haz el puente a uno aparcado)'), fn: () => { const r = curRec(); return !!(r && r.stolen && G.isCar(r.kind)) } },
      at('c', 8, () => { const r = curRec(); return !!(r && r.stolen) }, { time: 240, onStart: mv => { mv.c = pick(140, 420); mv.c && (mv.c.n = chop) }, obj: L('Deliver the car to ' + chop + ' (4 min)', 'Entrega el coche en ' + chop + ' (4 min)') }) ],
    reward: { money: 380, rep: 2 }, onDone: () => { const r = curRec(); if (r) { AV.act.end('leave'); VEH.giveBack(r) } AV.toast('🔧 ' + tr('"Nice ride. It never existed." Cash in hand.', '"Bonito coche. Nunca existió." Dinero en mano.')) } });
  /* 2. Heat Check */
  M.def(P0 + 'heat', { w, cat: 'crime', giver, repeat: true, title: L('Heat Check: ' + cn, 'Prueba de calor: ' + cs), blurb: L('Show the crew you can lose the cops in ' + cn + '. Get two stars on you, then make them disappear.', 'Demuestra que sabes despistar a la policía en ' + cs + '. Consigue dos estrellas y luego hazlas desaparecer.'),
    stages: [ { k: 'test', obj: L('Get a 2 ★ wanted level (steal or jack something in public)', 'Consigue 2 ★ (roba algo delante de testigos)'), fn: () => stars() >= 2 },
      { k: 'test', time: 240, obj: L('Lose the police (get out of sight, hide indoors)', 'Despista a la policía (sal de su vista, escóndete dentro)'), fn: () => stars() === 0 } ],
    reward: { money: 320, rep: 2 } });
  /* 3. Most Wanted */
  M.def(P0 + 'wanted', { w, cat: 'crime', giver, repeat: true, after: [P0 + 'heat'], title: L('Most Wanted: ' + cn, 'El más buscado: ' + cs), blurb: L('Legends are made at four stars. Survive one minute with the whole force after you.', 'Las leyendas nacen con cuatro estrellas. Sobrevive un minuto con toda la policía detrás.'),
    stages: [ { k: 'test', obj: L('Reach 4 ★ (keep stealing, ram the police)', 'Llega a 4 ★ (sigue robando, embiste a la policía)'), fn: () => stars() >= 4 },
      { k: 'test', onStart: mv => { mv.t0 = AV.now() }, obj: L('Survive 60 s at 3 ★ or more without being busted', 'Sobrevive 60 s con 3 ★ o más sin que te detengan'), fn: (S, mv) => { if (stars() < 3) { setTimeout(() => M.fail(P0 + 'wanted', L('The heat died down too soon (or they got you).', 'Se enfrió demasiado pronto (o te pillaron).')), 0); return false } return AV.now() - mv.t0 > 60 } } ],
    reward: { money: 700, rep: 4 } });
  /* 4. Night Rider (taxi) */
  const fares = []; for (let i = 0; i < 3; i++) { const pk = 'p' + i, dk = 'd' + i;
    fares.push(at(pk, 6, () => riding(), { onStart: mv => { mv[pk] = pick(60, 260); }, obj: L('Fare ' + (i + 1) + '/3: pick up the passenger (ride there)', 'Carrera ' + (i + 1) + '/3: recoge al pasajero (ve en vehículo)') }),
      at(dk, 7, () => riding(), { time: 150, onStart: mv => { mv[dk] = pick(120, 420, mv[pk] ? [mv[pk].x, mv[pk].z] : null, [mv[pk] && mv[pk].id]); AV.toast('🚕 ' + tr('Passenger in: "' + (mv[dk] ? mv[dk].n : 'downtown') + ', and step on it!"', 'Pasajero dentro: "' + (mv[dk] ? mv[dk].n : 'al centro') + ', ¡y rápido!"')) }, obj: L('Fare ' + (i + 1) + '/3: drop off the passenger (2.5 min)', 'Carrera ' + (i + 1) + '/3: deja al pasajero (2,5 min)') })) }
  M.def(P0 + 'taxi', { w, cat: 'transport', giver, repeat: true, title: L('Night Rider: ' + cn, 'Taxista nocturno: ' + cs), blurb: L('Three fares across ' + cn + '. Any wheels will do: rented, owned... or borrowed.', 'Tres carreras por ' + cs + '. Vale cualquier vehículo: alquilado, tuyo... o prestado.'), stages: fares, reward: { money: 300, rep: 2 } });
  /* 5. Street Race */
  const cps = []; for (let i = 0; i < 5; i++) { const k = 'c' + i; cps.push(at(k, 9, () => riding(), { time: i ? 40 : 90, onStart: mv => { const prev = i ? mv['c' + (i - 1)] : null; mv[k] = pick(70, 190, prev ? [prev.x, prev.z] : null, Object.keys(mv).filter(x => /^c\d/.test(x)).map(x => mv[x] && mv[x].id)); if (i === 1) AV.toast('🏁 ' + tr('GO GO GO!', '¡VAMOS!')) }, obj: L('Checkpoint ' + (i + 1) + '/5' + (i ? ' (40 s)' : ' — get to the start line on wheels'), 'Control ' + (i + 1) + '/5' + (i ? ' (40 s)' : ' — ve a la salida en vehículo')) })) }
  M.def(P0 + 'race', { w, cat: 'sport', giver, repeat: true, title: L('Street Race: ' + cn, 'Carrera callejera: ' + cs), blurb: L('Five checkpoints, forty seconds each. Traffic does not stop for racers.', 'Cinco controles, cuarenta segundos cada uno. El tráfico no para por los pilotos.'), stages: cps, reward: { money: 320, rep: 3 } });
  /* 6. Crate Run (records) */
  M.def(P0 + 'vinyl', { w, cat: 'music', giver, repeat: true, title: L('Crate Run: ' + cn, 'Reparto de vinilos: ' + cs), blurb: L('A box of rare dub plates landed in ' + cn + '. The DJs want them before tonight.', 'Ha llegado una caja de dub plates raros a ' + cs + '. Los DJs los quieren antes de esta noche.'),
    stages: [ at('a', 5, null, { onStart: mv => { mv.a = pick(40, 220) }, obj: L('Pick up the record crate', 'Recoge la caja de discos') }),
      at('b', 6, null, { time: 160, onStart: mv => { mv.b = pick(90, 300, mv.a && [mv.a.x, mv.a.z]); AV.toast('💿 ' + tr('Crate loaded. Three drops.', 'Caja cargada. Tres entregas.')) }, obj: L('Drop 1/3: deliver to the first DJ', 'Entrega 1/3: al primer DJ') }),
      at('c', 6, null, { time: 160, onStart: mv => { mv.c = pick(90, 300, mv.b && [mv.b.x, mv.b.z], [mv.a && mv.a.id, mv.b && mv.b.id]) }, obj: L('Drop 2/3: next venue', 'Entrega 2/3: siguiente local') }),
      at('d', 6, null, { time: 160, onStart: mv => { mv.d = pick(90, 300, mv.c && [mv.c.x, mv.c.z], [mv.a && mv.a.id, mv.b && mv.b.id, mv.c && mv.c.id]) }, obj: L('Drop 3/3: the last selector', 'Entrega 3/3: el último selector') }) ],
    reward: { money: 260, rep: 2, items: AV.ITEMS && AV.ITEMS.vinyl ? { vinyl: 1 } : undefined } });
  /* 7. Sound System heist */
  M.def(P0 + 'sound', { w, cat: 'festival', giver, repeat: true, after: [P0 + 'boost'], title: L('Sound System Heist: ' + cn, 'Golpe del sound system: ' + cs), blurb: L('A promoter "forgot" to pay the crew. Their speaker stack is in a truck across town. Liberate it and get it to ' + party + '.', 'Un promotor "olvidó" pagar al equipo. Su torre de altavoces está en una camioneta al otro lado de la ciudad. Libérala y llévala a ' + party + '.'),
    stages: [ at('t', 4, null, { onStart: mv => { mv.t = pick(90, 260); spawnTruck(mv) }, obj: L('Find the sound-system truck', 'Encuentra la camioneta del sound system') }),
      { k: 'test', obj: L('Take the truck (E)', 'Llévate la camioneta (E)'), at: mv => mv.t ? [mv.t.x, mv.t.z] : null, fn: (S, mv) => { const r = curRec(); return !!(r && mv.rec && r.id === mv.rec) } },
      at('f', 10, (mv) => { const r = curRec(); return !!(r && r.id === mv.rec) }, { time: 300, onStart: mv => { mv.f = pick(200, 600); mv.f && (mv.f.n = party) }, obj: L('Drive the stack to ' + party + ' (5 min, keep it in one piece)', 'Lleva la torre a ' + party + ' (5 min, sin romperla)') }) ],
    reward: { money: 560, rep: 4 }, onDone: () => { const r = curRec(); if (r) { AV.act.end('leave'); VEH.giveBack(r) } AV.toast('🔊 ' + tr('The crew cheers. Bass at midnight, your name on the flyer.', 'El equipo aplaude. Graves a medianoche, tu nombre en el flyer.')) } });
}
/* the truck for the heist: a parked pickup with a speaker stack; taking it reports you (2 ★) */
function spawnTruck(mv) { const W = AV.W; if (!W || !mv.t) return; try { const sp = AV.safeSpot(W, mv.t.x + 3, mv.t.z), g = new THREE.Group(), m = new THREE.Mesh(VEH.geo('pickup', 0x2a2a2e), AV.city.vehMat(null)); g.add(m);
    for (const [x, y, z] of [[-.4, 1.4, -1.8], [.4, 1.4, -1.8], [0, 2.1, -1.8]]) { const b = new THREE.Mesh(AV.G.box, AV.std(0x141414, .7)); b.scale.set(.75, .7, .75); b.position.set(x, y, z); g.add(b); const c = new THREE.Mesh(AV.G.sph || new THREE.SphereGeometry(1, 8, 6), AV.std(0x3a3a3a, .5)); c.scale.set(.24, .24, .05); c.position.set(x, y, z - .39); g.add(c) }
    g.position.set(sp[0], W.surface(sp[0], sp[1]) || 0, sp[1]); g.rotation.y = Math.PI; W.ctx.group.add(g); AV.lin(g); let gone = false;
    const t = { x: sp[0] + 1.8, z: sp[1], r: 2.6, show: () => !gone && !(AV.act && AV.act.cur), label: () => '🎭 ' + tr('Take the sound-system truck', 'Llévate la camioneta del sound system'), fn: () => { gone = true; g.parent && g.parent.remove(g); const i = W.T.indexOf(t); if (i >= 0) W.T.splice(i, 1); const rec = VEH.rent('pickup', sp[0], sp[1], 0, { price: 0, col: 0x2a2a2e, stand: 'stolen', ride: true }); if (rec) { rec.stolen = true; rec.hp = 100; mv.rec = rec.id } const fw = LW._forceWitness; LW._forceWitness = true; LW.crime && LW.crime(2, L('stealing a festival truck', 'robar una camioneta de festival')); LW._forceWitness = fw }, gta: true };
    W.T.push(t); mv.t.x = sp[0]; mv.t.z = sp[1] } catch (e) { console.warn('truck', e) } }
for (const w in CITY) defs(w);
const ids = w => Object.keys(M.defs).filter(id => id.startsWith('gta_' + w + '_'));
LW.gtaIds = ids;

/* ---------- the Hustle panel (phone app + payphones) ---------- */
const css = document.createElement('style'); css.textContent = '#gtaHus{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:85;width:min(560px,94vw);max-height:84vh;overflow:auto;background:linear-gradient(160deg,#1a0f24,#0c0a14);color:#fff;border:1px solid #ff4ad2;border-radius:16px;box-shadow:0 10px 40px #000;font:14px Georgia,serif;padding:14px 16px;display:none}#gtaHus h3{margin:2px 0 10px;color:#ffd23a;font-size:20px}#gtaHus .m{border:1px solid #3a2a4a;border-radius:10px;padding:8px 10px;margin:6px 0;background:#160e20}#gtaHus .m b{color:#ff8ad8}#gtaHus small{opacity:.8}#gtaHus button{font:13px Georgia,serif;padding:5px 12px;border-radius:8px;border:1px solid #ffd23a;background:#2a1a40;color:#fff;cursor:pointer;margin-top:4px}#gtaHus .x{float:right}';
document.head.appendChild(css); const pan = document.createElement('div'); pan.id = 'gtaHus'; document.body.appendChild(pan);
LW.hustle = function () { const W = AV.W; if (!W) return; const list = ids(W.id); const row = id => { const d = M.defs[id], act = M.active(id), av = M.available(id), r = d.reward || {}; return '<div class="m">' + (M.CAT[d.cat] || '🎭') + ' <b>' + LW.esc(say(d.title)) + '</b> <small>· ' + (typeof r.money === 'number' ? r.money + ' ¢' : '') + (M.done(id) ? ' · ✔×' + M.done(id) : '') + '</small><br><small>' + LW.esc(say(d.blurb)) + '</small><br>' +
    (act ? '<i>' + LW.esc(M.objective(id)) + '</i> <button data-a="' + id + '">' + tr('Drop it', 'Abandonar') + '</button>' : av ? '<button data-s="' + id + '">' + tr('Take the job', 'Aceptar') + '</button>' : '<small>' + (d.after && !d.after.every(x => M.done(x)) ? tr('Locked: finish ', 'Bloqueada: termina ') + d.after.map(x => say(M.defs[x].title)).join(', ') : tr('Done for today. Back tomorrow.', 'Hecho por hoy. Vuelve mañana.')) + '</small>') + '</div>' };
  pan.innerHTML = '<button class="x" id="gtaHx">✕</button><h3>🎭 ' + tr('Hustle', 'Trapicheos') + ' · ' + LW.esc(W.name) + '</h3><small>' + tr('Street jobs. Crime is optional and only ever pixels: the police chase, ram and shoot, and you wake up at the station or hospital.', 'Trabajos de calle. El crimen es opcional y solo son píxeles: la policía persigue, embiste y dispara, y despiertas en comisaría o en el hospital.') + '</small>' + (list.length ? list.map(row).join('') : '<p>' + tr('No street jobs here.', 'No hay trabajos de calle aquí.') + '</p>');
  pan.style.display = 'block'; AV.hustleOpen = true; pan.querySelector('#gtaHx').onclick = close;
  pan.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { close(); M.start(b.dataset.s) }); pan.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { M.abandon(b.dataset.a); LW.hustle() }); if (document.exitPointerLock) try { document.exitPointerLock() } catch (e) { } };
function close() { pan.style.display = 'none'; AV.hustleOpen = false }
addEventListener('keydown', e => { if (e.code === 'Escape' && AV.hustleOpen) close() });
{ const b0 = AV.blocking; if (b0) AV.blocking = () => !!AV.hustleOpen || b0() }
addEventListener('load', () => { const PH = AV.phone; if (PH && PH.APPS && !PH.APPS.find(a => a.id === 'hustle')) PH.APPS.push({ id: 'hustle', ic: '🎭', n: L('Hustle', 'Trapicheos'), go: () => { AV.closePanel && AV.closePanel('cmp'); LW.hustle() }, out: true, badge: () => AV.W ? ids(AV.W.id).filter(id => M.active(id)).length : 0 }) });
/* a payphone near every city's arrival */
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); if (!W || !W.ctx || !CITY[W.id]) return; setTimeout(() => { if (AV.W !== W) return; try { const ar = W.arrivals[W.defaultArrival] || W.arrivals.default || Object.values(W.arrivals)[0]; let sp = null; for (let r = 7; r < 30 && !sp; r += 3) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, x = ar.x + Math.cos(a) * r, z = ar.z + Math.sin(a) * r; if (AV.isFree(W, x, z, .8) && !W.T.some(t => Math.hypot(t.x - x, t.z - z) < 2.5)) { sp = [x, z]; break } } if (!sp) return;
    const y = W.surface(sp[0], sp[1]) || 0, K = AV.kit, M2 = K.M, B = K.BG.box, g = new THREE.Mesh(K.merge([[B, 0x1a1a24, M2(0, 1.1, 0, .7, 2.2, .45)], [B, 0xff4ad2, M2(0, 2.1, .23, .6, .25, .02), 1], [B, 0x2a2a30, M2(0, 1.3, .24, .3, .5, .06)], [B, 0x101010, M2(.18, 1.35, .3, .08, .3, .08)], [B, 0xffd23a, M2(0, .4, .23, .5, .1, .02), 1]]), K.floraMat(0, { rough: .5 })); g.position.set(sp[0], y, sp[1]); g.rotation.y = Math.atan2(ar.x - sp[0], ar.z - sp[1]); W.ctx.group.add(g); W.circles.push([sp[0], sp[1], .5]);
    W.T.push({ x: sp[0], z: sp[1], r: 2.2, label: () => '📞 ' + tr('Payphone: street jobs (Hustle)', 'Teléfono público: trabajos de calle'), fn: () => LW.hustle(), gta: true }); LW.payphone = { W, x: sp[0], z: sp[1] } } catch (e) { console.warn('payphone', e) } }, 3100) } }
})(window.AV);
