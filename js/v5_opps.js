/* APEVERSE 5.0 - v5_opps.js : opportunities that come to you (owner: "one of my favourite improvements was an NPC approaching me
   spontaneously and offering an optional mission ... expand it; players must be able to decline without consequences, postpone
   and accept later; avoid excessive interruptions and repeated dialogue").
   1. AV.interrupt  - ONE shared budget for everything that interrupts you unasked (Lila's scents, strangers in social.js, these
                      offers): at least 75 s between interruptions, never in the first 25 s after arriving in a world, never while a
                      panel / activity / vehicle is busy; every "no thanks" in a row doubles the gap (accepting resets it).
   2. Street offers - a passer-by (any world with a crowd) walks up to you and offers a small job, written from reusable TEMPLATES
                      that only need the world's own places / shops: delivery, lost-and-found with Lila's nose, a photo for their
                      blog, "bring me something from a shop", or a pointer to a real mission giver nearby.  The person really walks
                      up; a small card names them, their job, the pay. E (on them) / Accept, Later, No thanks.  Ignoring = Later.
   3. AV.opps       - the saved list (S.opps, per world, kept 3 in-game days): "Later" offers, Lila's saved sniffs are listed by
                      🔍 Find. ApePhone app 📋 Offers: accept later, show on map, forget.
   4. AV.gig        - the one active street job: objective chip, GPS marker, real steps (carry the parcel, take the photo at the
                      spot, Lila leads you to the lost thing, give the item); pays with AV.txn and the person remembers you
                      (social.js relationship +2, they greet you as a friend next time).  Nothing bad happens if you drop it.
   Templates work in every current and future world: they only read W.places, W.T (shops / services) and the crowd (W.T[].being). */
'use strict';
(function (AV) {
const tr = AV.tr, $ = AV.$, L = (en, es) => [en, es], say = l => typeof l === 'string' ? l : tr(l[0], l[1]);
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const pick = a => a[Math.floor(Math.random() * a.length)];
const now = () => AV.now ? AV.now() : performance.now() / 1000;

/* ======================= 1. interruption budget ======================= */
const IR = AV.interrupt = { last: -1e9, arrive: -1e9, streak: 0, stats: { allowed: 0, blocked: 0, declined: 0 } };
IR.gap = () => 75 * Math.pow(2, Math.min(3, IR.streak));
IR.quiet = () => !!(AV.S && AV.S.set && AV.S.set.v5quiet);
IR.ok = function (src) { const t = now(); const busy = !AV.running || !AV.W || (AV.blocking && AV.blocking()) || (AV.act && AV.act.cur) || AV.drive || (AV.S && AV.S.lucy && !AV.S.lucy.done && AV.saveKey === 'apeverse_demo_lucy');
  const ok = !busy && !IR.quiet() && t - IR.last >= IR.gap() && t - IR.arrive >= 25 && !(OF.cur); if (ok) IR.stats.allowed++; else IR.stats.blocked++; return ok };
IR.note = function () { IR.last = now() };
IR.declined = function () { IR.streak++; IR.stats.declined++; IR.last = now() };
IR.accepted = function () { IR.streak = 0 };
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); IR.arrive = now(); OF.drop(true); if (AV.S && AV.S.gig && AV.S.gig.w !== W.id) gigHud() } }

/* ======================= helpers ======================= */
const OF = AV.offers = { cur: null, stats: { offered: 0, accepted: 0, later: 0, declined: 0, done: 0 } };
const wid = () => AV.W && AV.W.id;
const placeName = p => Array.isArray(p) ? (AV.ui === 'es' ? (p[2] || p[1]) : p[1]) : (p && p.name ? say(Array.isArray(p.name) ? p.name : [p.name, p.name]) : '?');
const placeXZ = p => Array.isArray(p) ? { x: +p[3], z: +p[4] } : { x: +p.x, z: +p.z };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ppos = () => ({ x: AV.P.x, z: AV.P.z });
function places(minD, maxD) { const W = AV.W, P = ppos(), out = []; for (const p of (W && W.places) || []) { const q = placeXZ(p); if (!isFinite(q.x) || !isFinite(q.z)) continue; const d = dist(q, P), nm = placeName(p); if (/🏠|^home|condo|flat\b|studio|loft|penthouse|piso|apartment/i.test(nm)) continue; if (d >= minD && d <= maxD) out.push({ name: nm, x: q.x, z: q.z, d }) } return out }
function shops(minD, maxD) { const W = AV.W, P = ppos(), out = []; for (const t of (W && W.T) || []) { if (t.npc || t.being || t.lila || t.lwCrime || !isFinite(t.x)) continue; let l = ''; try { l = typeof t.label === 'function' ? t.label() : (t.label || '') } catch (e) { } l = String(l);
    if (!/shop|store|buy|menu|café|cafe|bar|market|bakery|records|order|tienda|comprar|carta|mercado|pedir/i.test(l) || /Steal|Robar|rent|alquil|condo|flat|studio|apartment|house|home|piso|casa|loft|penthouse|room|garage|for sale|en venta/i.test(l)) continue; const d = dist(t, P);
    if (d >= minD && d <= maxD) out.push({ name: l.replace(/^E\s*[—:-]\s*/, '').split(/ · |: | — | \(/)[0].replace(/^(Buy|Comprar|Order|Pedir|Browse|Ver)\s+/i, '').trim().slice(0, 40), x: t.x, z: t.z, d }) } return out }
function walkSpot(minD, maxD) { const W = AV.W, P = AV.P; for (let k = 0; k < 40; k++) { const a = Math.random() * Math.PI * 2, d = minD + Math.random() * (maxD - minD), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (W.surface(x, z) !== null && AV.isFree(W, x, z, .4)) return { x, z } } return null }
const relOf = name => { const S = AV.S; S.soc = S.soc || {}; const k = wid() + ':' + name; return S.soc[k] = S.soc[k] || { rel: 0, met: 0, facts: {}, done: [], shared: [], jokes: 0, stories: 0 } };
const giveItem = (id, n) => { if (AV.bag && AV.bag.add) AV.bag.add(id, n || 1, true); else { const S = AV.S; S.items = S.items || {}; S.items[id] = (S.items[id] || 0) + (n || 1) } };
const hasFood = () => { const it = (AV.S && AV.S.items) || {}; return Object.keys(it).find(id => it[id] > 0 && AV.ITEMS[id] && /^(food|drink)$/.test(AV.ITEMS[id].cat)) };

/* the parcel you carry for a delivery (shows in the backpack with a real description) */
AV.ITEMS = AV.ITEMS || {};
AV.ITEMS.v5_parcel = { n: ['Parcel (delivery job)', 'Paquete (encargo)'], cat: 'job', ic: '📦', use: 'look', keep: true, model: 'sack', col: 0xb08850, say: ['A taped-up parcel. Not yours to open.', 'Un paquete con cinta. No es tuyo, no lo abras.'], price: 0,
  desc: ['Someone asked you to deliver this. The address is on your objective chip and GPS.', 'Alguien te pidió entregarlo. La dirección está en tu objetivo y en el GPS.'], fx: ['Hand it over at the address to get paid.', 'Entrégalo en la dirección para cobrar.'] };
AV.ITEMS.v5_lost = { n: ['Lost thing (to return)', 'Objeto perdido (para devolver)'], cat: 'job', ic: '🔑', use: 'look', keep: true, model: 'card', col: 0xd8c060, say: ['Somebody is missing this.', 'Alguien lo está echando de menos.'], price: 0,
  desc: ['Lila found it. Give it back to its owner.', 'Lila lo encontró. Devuélveselo a su dueño.'], fx: ['Talk to the owner to return it.', 'Habla con su dueño para devolverlo.'] };

/* ======================= 2. templates ======================= */
const LOST = [L('keys', 'llaves'), L('earbuds', 'auriculares'), L('sunglasses', 'gafas de sol'), L('lucky cap', 'gorra de la suerte'), L('notebook full of lyrics', 'libreta llena de letras'), L('phone charger', 'cargador del móvil')];
const T = {
  delivery: { w: 3, ok: () => places(30, 160).length > 0 || shops(30, 160).length > 0, make: b => { const pl = places(30, 160), to = pick(pl.length ? pl : shops(30, 160)); const pay = 40 + Math.round(to.d * .5 / 5) * 5;
      return { title: L('Delivery to ' + to.name, 'Entrega en ' + to.name), line: pick([L('Could you drop this parcel at ' + to.name + '? I’m stuck here. ' + pay + ' credits for your trouble.', '¿Puedes llevar este paquete a ' + to.name + '? Estoy atascado aquí. ' + pay + ' créditos por la molestia.'), L('You look like you know your way around. ' + to.name + ' is waiting for this box: ' + pay + ' credits?', 'Pareces conocer la zona. En ' + to.name + ' esperan esta caja: ¿' + pay + ' créditos?')]), pay, ic: '📦', steps: [{ k: 'go', x: to.x, z: to.z, r: 6, obj: L('Deliver the parcel to ' + to.name, 'Entrega el paquete en ' + to.name), take: 'v5_parcel' }], give: 'v5_parcel' } } },
  lost: { w: 2, ok: () => !!(AV.lila && AV.lila.rig), make: b => { const it = pick(LOST), sp = walkSpot(14, 30); if (!sp) return null; const pay = 55;
      return { title: L('Lost ' + it[0], 'Perdí mis ' + it[1]), line: L('I lost my ' + it[0] + ' somewhere around here… is that a dachshund? Could she sniff them out? ' + pay + ' credits!', 'He perdido mis ' + it[1] + ' por aquí… ¿es una salchicha? ¿Podría olerlas? ¡' + pay + ' créditos!'), pay, ic: '👃',
        steps: [{ k: 'lila', x: sp.x, z: sp.z, obj: L('Follow Lila to the ' + it[0], 'Sigue a Lila hasta ' + it[1]), what: it }, { k: 'back', obj: L('Give the ' + it[0] + ' back to ' + b.name, 'Devuelve ' + it[1] + ' a ' + b.name) }] } } },
  photo: { w: 2, ok: () => places(25, 140).length > 0, make: b => { const p = pick(places(25, 140)), pay = 45;
      return { title: L('A photo of ' + p.name, 'Una foto de ' + p.name), line: L('I write a little travel blog and I still have no photo of ' + p.name + '. Take one for me? ' + pay + ' credits.', 'Escribo un blog de viajes y aún no tengo foto de ' + p.name + '. ¿Me haces una? ' + pay + ' créditos.'), pay, ic: '📷',
        steps: [{ k: 'photo', x: p.x, z: p.z, r: 9, obj: L('Take a photo at ' + p.name + ' (E at the 📷 spot)', 'Haz una foto en ' + p.name + ' (E en el punto 📷)') }] } } },
  snack: { w: 2, ok: () => shops(15, 140).length > 0 || !!hasFood(), make: b => { const s = shops(15, 140)[0], pay = 30;
      return { title: L('Something to eat for ' + b.name, 'Algo de comer para ' + b.name), line: L('I’ve been on my feet all day and I’m starving. Bring me something to eat or drink' + (s ? ' (' + s.name + ' is close)' : '') + '? I’ll pay you back plus ' + pay + '.', 'Llevo todo el día de pie y me muero de hambre. ¿Me traes algo de comer o beber' + (s ? ' (' + s.name + ' está cerca)' : '') + '? Te lo devuelvo y ' + pay + ' más.'), pay, ic: '🥤',
        steps: [{ k: 'have', obj: L('Get something to eat or drink' + (s ? ' (try ' + s.name + ')' : ''), 'Consigue algo de comer o beber' + (s ? ' (prueba ' + s.name + ')' : '')), x: s && s.x, z: s && s.z }, { k: 'back', obj: L('Bring it to ' + b.name, 'Llévaselo a ' + b.name), food: true }] } } },
  mission: { w: 4, ok: () => !!missionNear(), make: b => { const m = missionNear(); if (!m) return null;
      return { title: m.title, line: L('Hey! ' + m.who + ' is looking for someone to help with “' + say(m.title) + '”. Want me to point you over?', '¡Eh! ' + m.who + ' busca a alguien para «' + say(m.title) + '». ¿Te digo dónde está?'), pay: 0, ic: '❗', mission: m.id, steps: [{ k: 'go', x: m.x, z: m.z, r: 4, obj: L('Talk to ' + m.who, 'Habla con ' + m.who) }] } } }
};
function missionNear() { const M = AV.mis, W = AV.W; if (!M || !M.defs || !W) return null; const P = ppos(), out = [];
  for (const id of Object.keys(M.defs)) { const d = M.defs[id]; if (d.w && d.w !== W.id) continue; let ok = false; try { ok = M.available(id) } catch (e) { } if (!ok || typeof d.giver !== 'string') continue; const t = W.T.find(t => t.npc && t.npc.id === d.giver); if (!t) continue; const dd = dist(t, P); if (dd < 12 || dd > 120) continue;
    out.push({ id, who: (AV.NPCS && AV.NPCS[d.giver] && AV.NPCS[d.giver].name) || d.giver, title: Array.isArray(d.title) ? d.title : [String(d.title || id), String(d.title || id)], x: t.x, z: t.z }) } return out.length ? pick(out) : null }
OF.templates = T;

/* ======================= the encounter itself ======================= */
let card = null;
function cardEl() { if (card) return card; const css = document.createElement('style'); css.textContent = '#v5Off{position:fixed;left:50%;bottom:205px;transform:translateX(-50%);z-index:41;max-width:min(560px,92vw);background:rgba(14,18,30,.9);color:#fff;border:1px solid #7ab8ff;border-radius:12px;padding:9px 12px;font:14px/1.35 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.4);display:none}#v5Off b{color:#bfe0ff}#v5Off .k{opacity:.75;font-size:12px}#v5Off .row{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}#v5Off button{background:#1e2a44;color:#fff;border:1px solid #7ab8ff;border-radius:8px;padding:4px 9px;font:13px system-ui,sans-serif;cursor:pointer}#v5Off button:hover{background:#2c3e66}' +
  '#v5Gig{position:fixed;right:12px;top:262px;z-index:30;max-width:280px;background:rgba(14,18,30,.82);color:#fff;border-left:3px solid #7ab8ff;border-radius:8px;padding:6px 10px;font:13px/1.3 system-ui,sans-serif;display:none;pointer-events:none}#v5Gig b{color:#bfe0ff}';
  document.head.appendChild(css); card = document.createElement('div'); card.id = 'v5Off'; document.body.appendChild(card); return card }
const hideCard = () => { if (card) card.style.display = 'none' };
function chooseTemplate(b) { const seen = ((AV.S.v5 = AV.S.v5 || {}).offSeen = AV.S.v5.offSeen || {}), ks = Object.keys(T).filter(k => { try { return T[k].ok() } catch (e) { return false } }); if (!ks.length) return null;
  /* avoid repeats: the same template is less likely if it was offered recently */
  const pool = []; ks.forEach(k => { const w = T[k].w * (seen[k] && AV.S.day - seen[k] < 1 ? .3 : 1); for (let i = 0; i < Math.round(w * 3); i++) pool.push(k) }); return pick(pool) }
OF.trigger = function (type, force) { const W = AV.W; if (!W || !AV.S) return false; if (!force && !IR.ok('offer')) return false; if (OF.cur) return false; const P = AV.P, S = AV.S;
  const asked = (S.v5 = S.v5 || {}).asked = S.v5.asked || {};
  const cand = W.T.filter(t => t.being && !t.being.ko && t.being.mode !== 'dance' && t.being.mode !== 'float' && !t.being.encounter && t.being.h && !(asked[wid() + ':' + t.being.name] === S.day)).map(t => t.being).filter(b => { const d = Math.hypot(b.h.position.x - P.x, b.h.position.z - P.z); return d > 3 && d < 26 });
  if (!cand.length) return false; cand.sort((a, c) => Math.hypot(a.h.position.x - P.x, a.h.position.z - P.z) - Math.hypot(c.h.position.x - P.x, c.h.position.z - P.z)); const b = cand[0];
  const k = type && T[type] ? type : chooseTemplate(b); if (!k) return false; let job = null; try { job = T[k].make(b) } catch (e) { console.warn('offer', e) } if (!job) return false;
  job.k = k; job.who = b.name; job.w = W.id; job.day = S.day; job.id = 'o' + Date.now().toString(36); (S.v5.offSeen = S.v5.offSeen || {})[k] = S.day; asked[wid() + ':' + b.name] = S.day;
  OF.cur = { b, job, t: 0, phase: 'walk' }; OF.stats.offered++; IR.note('offer');
  /* they really walk up to you */
  b.encounter = { until: now() + 40, restore: () => restoreTg(b) }; b.browseUntil = 0; const dx = P.x - b.h.position.x, dz = P.z - b.h.position.z, d = Math.hypot(dx, dz) || 1; b.target = [P.x - dx / d * 1.5, P.z - dz / d * 1.5]; b.play && b.play('Wave', .25); b.talkT = now() - 3;
  const tg = b.tg; if (tg) { tg._v5l = tg.label; tg._v5f = tg.fn; tg.label = () => '💬 ' + b.name + tr(': “I have a job for you”', ': «Tengo un trabajo para ti»'); tg.fn = () => OF.answer('yes') }
  return job };
function restoreTg(b) { const tg = b.tg; if (tg && tg._v5f) { tg.label = tg._v5l; tg.fn = tg._v5f; tg._v5f = tg._v5l = null } b.encounter = null }
function showCard() { const c = OF.cur; if (!c) return; const j = c.job, el = cardEl(), r = relOf(j.who), friend = r.rel >= 8;
  el.innerHTML = '💬 <b>' + esc(j.who) + '</b>' + (friend ? ' <span class="k">(' + tr('your friend', 'tu amigo') + ')</span>' : '') + ': “' + esc(say(j.line)) + '”' + (j.pay ? '<div class="k">' + j.ic + ' ' + esc(say(j.title)) + ' · ' + tr('pays ', 'paga ') + j.pay + ' ¢</div>' : '') +
    '<div class="row"><button data-a="yes">✅ ' + tr('Accept (E)', 'Aceptar (E)') + '</button><button data-a="later">🔖 ' + tr('Later', 'Luego') + '</button><button data-a="no">✕ ' + tr('No thanks', 'No, gracias') + '</button></div><div class="k">' + tr('Saying no is fine. Ignore it and it is saved under 📋 Offers.', 'Decir que no está bien. Si lo ignoras, se guarda en 📋 Ofertas.') + '</div>';
  el.style.display = 'block'; el.querySelectorAll('[data-a]').forEach(x => x.onclick = () => OF.answer(x.dataset.a)) }
OF.answer = function (a) { const c = OF.cur; if (!c) return; const j = c.job, b = c.b; OF.cur = null; hideCard(); restoreTg(b);
  if (a === 'yes') { IR.accepted(); OF.stats.accepted++; OF.start(j, b); AV.toast('💬 ' + j.who + ': ' + tr('“Thank you! You’re a star.”', '«¡Gracias! Eres un sol.»')) }
  else if (a === 'no') { IR.declined('offer'); OF.stats.declined++; AV.toast('💬 ' + j.who + ': ' + tr('“No worries, have a good one!”', '«¡Tranqui, que vaya bien!»')) }
  else { OF.stats.later++; OF.save(j); AV.toast('🔖 ' + j.who + ': ' + tr('“Catch me later then.” (saved in 📋 Offers)', '«Pues luego me dices.» (guardado en 📋 Ofertas)')) }
  AV.save && AV.save() };
OF.drop = function (silent) { const c = OF.cur; if (!c) return; if (!silent) OF.save(c.job); OF.cur = null; hideCard(); restoreTg(c.b) };
OF.save = function (j) { const S = AV.S, L0 = (S.opps = S.opps || []); if (L0.some(x => x.id === j.id)) return; L0.unshift(j); if (L0.length > 15) L0.length = 15 };
OF.list = () => { const S = AV.S; S.opps = (S.opps || []).filter(j => S.day - j.day <= 3); return S.opps };
/* per frame: the walk-up, the card, expiry */
let acc = 0;
AV.frameFns.push(dt => { if (!AV.running || !AV.W || !AV.S) return; const c = OF.cur;
  if (c) { c.t += dt; const b = c.b, P = AV.P, d = b.h ? Math.hypot(b.h.position.x - P.x, b.h.position.z - P.z) : 99;
    if (c.phase === 'walk') { if (d < 3.2 || c.t > 12) { c.phase = 'ask'; c.t = 0; b.play && b.play('Talk', .25); showCard() } else if (b.mode === 'wander' && c.t % 2 < dt) { const dx = P.x - b.h.position.x, dz = P.z - b.h.position.z, l = Math.hypot(dx, dz) || 1; b.target = [P.x - dx / l * 1.5, P.z - dz / l * 1.5] } }
    else if (c.phase === 'ask' && (c.t > 22 || d > 30)) { OF.answer('later') } }
  gigTick(dt);
  acc += dt; if (acc < 4) return; const step = acc; acc = 0; if (AV.S.set && AV.S.set.noOffers) return;
  OF.next = (OF.next == null ? 70 : OF.next) - step; if (OF.next > 0) return; OF.next = 120 + Math.random() * 120; OF.trigger() });

/* ======================= 4. the active street job ======================= */
OF.start = function (j, b) { const S = AV.S; if (S.gig) { OF.save(S.gig); AV.toast(tr('Your previous street job was moved to 📋 Offers.', 'Tu encargo anterior pasó a 📋 Ofertas.')) }
  { const Ls = OF.list(), ix = Ls.findIndex(x => x.id === j.id); if (ix >= 0) Ls.splice(ix, 1) }
  if (j.mission) { const s0 = j.steps[0]; if (AV.minimap && AV.minimap.setDest) AV.minimap.setDest(s0.x, s0.z, '❗ ' + say(j.title)); return }
  j.si = 0; j.home = b && b.h ? { x: b.h.position.x, z: b.h.position.z } : { x: AV.P.x, z: AV.P.z }; S.gig = j; if (j.give) giveItem(j.give, 1); stepBegin(); gigHud() };
OF.abandon = function () { const S = AV.S, j = S.gig; if (!j) return; if (j.give) { const it = S.items || {}; if (it[j.give]) { if (AV.bag && AV.bag.remove) AV.bag.remove(j.give, it[j.give]); else delete it[j.give] } } if (it2()) AV.bag.remove('v5_lost', AV.S.items.v5_lost); S.gig = null; photoT(null); gigHud(); AV.toast(tr('Street job dropped. No hard feelings.', 'Encargo abandonado. Sin rencores.')); AV.save && AV.save() };
const it2 = () => AV.bag && AV.S.items && AV.S.items.v5_lost;
function cur() { const j = AV.S && AV.S.gig; return j && j.steps[j.si] }
function stepBegin() { const j = AV.S.gig, s = cur(); if (!s) return; photoT(null);
  if (s.k === 'go' || s.k === 'photo' || (s.k === 'have' && s.x != null)) { if (AV.minimap && AV.minimap.setDest && j.w === wid()) { const t0 = AV.toast; AV.toast = () => { }; try { AV.minimap.setDest(s.x, s.z, j.ic + ' ' + say(s.obj)) } finally { AV.toast = t0 } } }
  if (s.k === 'photo' && j.w === wid()) photoT(s);
  if (s.k === 'lila' && j.w === wid() && AV.lila && AV.lila.lead) AV.lila.lead({ x: s.x, z: s.z, kind: 'place', label: say(s.what), w: j.w, gig: true });
  if (s.k === 'back' && j.w === wid() && AV.minimap && AV.minimap.setDest) { const p = whoPos(j); if (p) { const t0 = AV.toast; AV.toast = () => { }; try { AV.minimap.setDest(p.x, p.z, '💬 ' + j.who) } finally { AV.toast = t0 } } } }
function whoPos(j) { const t = AV.W.T.find(t => t.being && t.being.name === j.who); return t && t.being.h ? { x: t.being.h.position.x, z: t.being.h.position.z, b: t.being } : j.home }
let pT = null; function photoT(s) { const W = AV.W; if (pT && W) { const i = W.T.indexOf(pT); if (i >= 0) W.T.splice(i, 1) } pT = null; if (!s || !W) return;
  pT = { x: s.x, z: s.z, r: s.r || 8, label: () => '📷 ' + tr('Take the photo for ', 'Hacer la foto para ') + AV.S.gig.who, fn: () => { AV.audio && AV.audio.blip && AV.audio.blip(1600, .05, 'square', .05); const f = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:.5;z-index:60;pointer-events:none;transition:opacity .6s'; document.body.appendChild(f); requestAnimationFrame(() => f.style.opacity = '0'); setTimeout(() => f.remove(), 700); AV.toast('📷 ' + tr('Got it, a lovely shot.', 'Hecha, qué foto más bonita.')); advance() } }; W.T.push(pT) }
function advance() { const j = AV.S.gig; if (!j) return; const s = cur(); if (s && s.take && AV.S.items && AV.S.items[s.take]) { if (AV.bag && AV.bag.remove) AV.bag.remove(s.take, 1) } j.si++; if (j.si >= j.steps.length) return finish(); stepBegin(); gigHud(); AV.save && AV.save() }
function finish() { const j = AV.S.gig; AV.S.gig = null; photoT(null); if (AV.minimap && AV.minimap.dest && /^(📦|📷|🥤|👃|💬)/.test(AV.minimap.dest.name || '')) AV.minimap.clearDest(); OF.stats.done++;
  if (j.pay) AV.txn(j.pay, tr('Street job: ', 'Encargo: ') + say(j.title)); const r = relOf(j.who); r.rel += 2; r.met++; (r.facts = r.facts || {}).helped = AV.S.day;
  AV.toast('✅ ' + say(j.title) + (j.pay ? ' · +' + j.pay + ' ¢' : '') + ' · ' + j.who + tr(' will remember this.', ' lo recordará.')); gigHud(); AV.save && AV.save() }
function gigTick(dt) { const j = AV.S.gig; if (!j || j.w !== wid()) return; const s = cur(); if (!s) return; const P = ppos();
  if (s.k === 'go' && dist(s, P) < (s.r || 6)) { AV.toast(j.ic + ' ' + tr('Delivered!', '¡Entregado!')); advance() }
  else if (s.k === 'have' && hasFood()) advance()
  else if (s.k === 'lila') { const LI = AV.lila; if (dist(s, P) < 4.5) { if (LI && LI.stopLead) LI.stopLead(); giveItem('v5_lost', 1); AV.toast('🐾 ' + tr('Lila found it: ', 'Lila lo encontró: ') + say(s.what) + '!'); advance() } }
  else if (s.k === 'back') { const p = whoPos(j); if (p && dist(p, P) < 3.2) { if (s.food) { const f = hasFood(); if (f) { const pr = (AV.ITEMS[f] && AV.ITEMS[f].price) || 10; AV.bag && AV.bag.remove ? AV.bag.remove(f, 1) : null; AV.txn(pr, tr('Paid back for ', 'Te devuelven ') + say(AV.ITEMS[f].n)) } else return } if (AV.S.items && AV.S.items.v5_lost) AV.bag.remove('v5_lost', AV.S.items.v5_lost); if (p.b && p.b.play) p.b.play('Wave', .25); advance() } } }
function gigHud() { cardEl(); let el = $('v5Gig'); if (!el) { el = document.createElement('div'); el.id = 'v5Gig'; document.body.appendChild(el) } const j = AV.S && AV.S.gig, s = j && cur();
  if (!s) { el.style.display = 'none'; return } el.innerHTML = j.ic + ' <b>' + esc(say(j.title)) + '</b><br>' + esc(say(s.obj)) + (j.w !== wid() ? '<br><i>' + tr('(in another world)', '(en otro mundo)') + '</i>' : '') + (j.pay ? '<br>💰 ' + j.pay + ' ¢' : ''); el.style.display = 'block' }
OF.hud = gigHud;
/* re-arm the current step on arrival (photo spot, Lila) */
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); pT = null; setTimeout(() => { if (AV.W === W && AV.S && AV.S.gig && AV.S.gig.w === W.id) { stepBegin(); gigHud() } else gigHud() }, 1500) } }

/* ======================= 3. the saved list: ApePhone 📋 Offers ======================= */
OF.panel = function () { const Lst = OF.list(), w = wid(), g = AV.S.gig;
  const rows = Lst.map((j, i) => '<div style="margin:6px 0">' + j.ic + ' <b>' + esc(say(j.title)) + '</b> <span style="opacity:.7">· ' + esc(j.who) + (j.pay ? ' · ' + j.pay + ' ¢' : '') + (j.w !== w ? ' · ' + esc(j.w) : '') + '</span><br>' + (j.w === w ? '<button data-y="' + i + '">✅ ' + tr('Accept now', 'Aceptar ahora') + '</button> ' : '') + '<button data-n="' + i + '">✕ ' + tr('Forget', 'Olvidar') + '</button></div>').join('');
  const p = AV.panel('cmp', '<h3>📋 ' + tr('Offers & opportunities', 'Ofertas y oportunidades') + '</h3>' + (g ? '<p>▶ ' + g.ic + ' <b>' + esc(say(g.title)) + '</b><br><span style="opacity:.8">' + esc(say(cur() ? cur().obj : '')) + '</span><br><button data-x="drop">' + tr('Drop this job', 'Dejar este encargo') + '</button></p><hr>' : '') +
    (rows || '<p>' + tr('Nothing saved. When people offer you something and you say “Later”, it waits here for 3 days.', 'Nada guardado. Cuando alguien te ofrece algo y dices «Luego», te espera aquí 3 días.') + '</p>') +
    '<p style="font-size:13px"><label><input id="v5NoOff" type="checkbox"' + (AV.S.set.noOffers ? '' : ' checked') + '> ' + tr('People may come up to me with offers', 'La gente puede acercarse con ofertas') + '</label></p><div class="lwBtns"><button data-close>' + tr('Close', 'Cerrar') + '</button></div>');
  p.querySelectorAll('[data-y]').forEach(x => x.onclick = () => { const j = Lst[+x.dataset.y]; AV.closePanel('cmp'); const t = AV.W.T.find(t => t.being && t.being.name === j.who); OF.start(j, t && t.being) });
  p.querySelectorAll('[data-n]').forEach(x => x.onclick = () => { Lst.splice(+x.dataset.n, 1); AV.save && AV.save(); OF.panel() });
  const d = p.querySelector('[data-x="drop"]'); if (d) d.onclick = () => { AV.closePanel('cmp'); OF.abandon() };
  const n = p.querySelector('#v5NoOff'); if (n) n.onchange = () => { AV.S.set.noOffers = !n.checked; AV.save && AV.save() } };
addEventListener('load', () => setTimeout(() => {
  const PH = AV.phone; if (PH && PH.APPS && !PH.APPS.find(a => a.id === 'offers')) PH.APPS.splice(2, 0, { id: 'offers', ic: '📋', n: L('Offers', 'Ofertas'), go: () => { AV.closePanel('cmp'); OF.panel() }, out: true });
  /* strangers in social.js share the same interruption budget */
  const SO = AV.social; if (SO && SO.trigger && !SO._v5) { const t0 = SO.trigger; SO.trigger = function (type) { if (!type && !IR.ok('social')) return false; const r = t0.apply(this, arguments); if (r) IR.note('social'); return r }; SO._v5 = 1 }
  /* settings: a single "fewer interruptions" switch */
  const tog0 = AV.toggleSettings; AV.toggleSettings = function () { tog0.apply(this, arguments); const p = $('set'); if (!p || p.style.display !== 'block') return; const close = p.querySelector('[data-close]'), d = document.createElement('p');
    d.innerHTML = '<label><input id="sV5q" type="checkbox"' + (AV.S.set.v5quiet ? ' checked' : '') + '> ' + tr('Quiet exploring: nobody (not even Lila) interrupts me unasked', 'Explorar tranquilo: nadie (ni Lila) me interrumpe sin pedirlo') + '</label>'; p.insertBefore(d, close); $('sV5q').onchange = e => { AV.S.set.v5quiet = e.target.checked; AV.save && AV.save() } };
  gigHud() }, 80));
})(window.AV);
