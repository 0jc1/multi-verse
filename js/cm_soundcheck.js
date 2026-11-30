/* APEVERSE 3.1 - cm_soundcheck.js : "Soundcheck at Big Blues" (Chiang Mai), the owner's optional story mission, plus the reusable
   NPC escort helper it needs.
     Nuni (Giant Hostel) - Big Blues has a soundcheck and Steve has wandered off with his ukulele.  You can ask where he is, take it on,
     or say you'll come back to it (the mission simply stays available: easy to ignore when you just want to explore).
     Steve is at Tha Phae Gate, listening to the busker (on the walk from the hostel to the Night Bazaar).  Talk to him and he walks
     back across town WITH you (he keeps up, waits if you run ahead, catches up if you get far).  At Big Blues the band starts: the
     stage lights come up and Steve calls the soundcheck.  Back to Nuni: she remembers it from then on.
   Completable once.  Saved at every stage by the mission engine (S.mis); after loading a half-way save the escort resumes on its own.
   AV.escort(npc, opts) is generic (any world): the NPC follows the player on foot, keeps ~1.8 m behind, waits when you are > 22 m ahead.
   Needs world hooks: AV.cm.crew / routeTo / replan / bluesStage (world_chiang_mai.js 3.1). */
'use strict';
(function (AV) {
const LW = AV.LW, M = AV.mis; if (!LW || !M) return;
const tr = AV.tr, L = LW.L, ID = 'cm_soundcheck';
/* ---------- generic escort: an NPC that walks with you ---------- */
AV.escort = function (n, o) { o = o || {}; const E = { n, on: true, waitT: 0, gap: o.gap || 1.8, wait: o.wait || 22, speed: o.speed || 2.5 }; n.busy = true;
  E.tick = dt => { if (!E.on || !AV.W) return; const P = AV.P, p = n.g.position, d = Math.hypot(P.x - p.x, P.z - p.z);
    if (d > 70) { p.set(P.x - Math.sin(P.yaw) * -2, 0, P.z - Math.cos(P.yaw) * -2); n.path = null; return }   /* got separated (loading, a tuk-tuk ride): catch up */
    if (d > E.wait) { if (!n.path && AV.now() > E.waitT && AV.npc.bark) { AV.npc.bark(n, o.waitLine ? o.waitLine() : tr('Wait up!', '¡Espera!')); E.waitT = AV.now() + 9 } n.path = null; n.yaw = Math.atan2(P.x - p.x, P.z - p.z); return }
    if (d > E.gap + .6) { const k = (d - E.gap) / d; n.go([[p.x + (P.x - p.x) * k, p.z + (P.z - p.z) * k]], { speed: d > 5 ? E.speed * 1.5 : E.speed }) } else if (n.path && d < E.gap) n.path = null };
  E.stop = () => { E.on = false; n.busy = false; n.path = null }; return E };
let escort = null; AV.frameFns.push(dt => { if (escort) escort.tick(dt) });

const crew = id => AV.cm && AV.cm.crew && AV.cm.crew[id];
const inCM = () => AV.W && AV.W.id === 'chiang_mai';
const STEVE_AT = [131.6, 12.6];   /* Tha Phae Gate plaza, by the busker stage */
const stageIdx = () => { const a = M.st && M.st().a && M.st().a[ID]; return a ? a.s : -1 };

M.def(ID, { w: 'chiang_mai', cat: 'music', giver: 'nuni', title: L('Soundcheck at Big Blues', 'Prueba de sonido en Big Blues'),
  blurb: L('The band at Big Blues needs Steve for the soundcheck, and Steve has wandered off with his ukulele. Find him and walk him back.', 'La banda de Big Blues necesita a Steve para la prueba de sonido y Steve se ha ido con su ukelele. Encuéntralo y tráelo de vuelta.'),
  offer: { say: L("Big Blues does its soundcheck soon and Steve wandered off again. Can you find him? No rush, really.", 'Big Blues hace la prueba de sonido pronto y Steve se ha vuelto a ir. ¿Lo buscas? Sin prisa, de verdad.'), yes: L("Sure, I'll find him.", 'Claro, lo busco.'), no: L("I'll come back to it.", 'Luego vuelvo a eso.') },
  stages: [
    { k: 'talk', npc: 'nuni', obj: L('Ask Nuni about Steve', 'Pregúntale a Nuni por Steve'),
      onStart: () => setTimeout(() => { const n = crew('nuni'); if (n && inCM() && stageIdx() === 0 && !AV.blocking() && Math.hypot(AV.P.x - n.g.position.x, AV.P.z - n.g.position.z) < 5) M.talkStage(ID) }, 450),   /* she carries straight on after you say yes */
      nodes: {
      start: { say: L("He always ends up at Tha Phae Gate when there's a busker. Out the door, along to the moat, through the gate.", 'Siempre acaba en la Puerta Tha Phae cuando hay un músico callejero. Sales, vas hacia el foso y cruzas la puerta.'), opts: [
        { t: L('Which way exactly?', '¿Por dónde exactamente?'), go: 'dir' },
        { t: L("On my way.", 'Voy para allá.'), adv: true, end: true, aff: 1 },
        { t: L("Actually, I'll come back to this.", 'Mejor vuelvo luego a esto.'), fail: true, end: true } ] },
      dir: { say: L("Turn right out of the door, walk to the end of the street, left along the moat, then right through the big brick gate. Your phone will point the way too.", 'Sal a la derecha, sigue hasta el final de la calle, a la izquierda junto al foso y a la derecha por la gran puerta de ladrillo. El móvil también te guía.'), opts: [
        { t: L("Got it, I'll get him.", 'Entendido, voy a por él.'), adv: true, end: true, do: c => { c.mv.dir = 1 } },
        { t: L("Later, maybe.", 'Luego, quizá.'), fail: true, end: true } ] } } },
    { k: 'talk', npc: 'steve', obj: L('Find Steve at Tha Phae Gate', 'Encuentra a Steve en la Puerta Tha Phae'), at: STEVE_AT, onStart: () => placeSteve(), nodes: {
      start: { say: L("Is it soundcheck already? Man, this busker plays a mean slide. Okay, okay. Walk with me?", '¿Ya es la prueba de sonido? Este músico toca un slide brutal. Vale, vale. ¿Vienes conmigo?'), opts: [
        { t: L("Let's go, Nuni's waiting.", 'Vamos, Nuni espera.'), adv: true, end: true, aff: 1 },
        { t: L("Take your time, I'll wait.", 'Tómate tu tiempo, te espero.'), adv: true, end: true } ] } } },
    { k: 'test', at: [17, 42.6], obj: L('Walk back to Big Blues with Steve', 'Vuelve a Big Blues con Steve'), onStart: () => startEscort(),
      fn: () => { const s = crew('steve'); if (!s || !inCM()) return false; const P = AV.P, B = AV.cm.bluesStage, near = Math.hypot(P.x - B.front[0], P.z - B.front[1]) < 7, sNear = Math.hypot(s.g.position.x - B.front[0], s.g.position.z - B.front[1]) < 8; return near && sNear } },
    { k: 'test', at: [17, 33], obj: L('Watch the soundcheck at Big Blues', 'Mira la prueba de sonido en Big Blues'), onStart: mv => { mv.t0 = AV.now(); startSoundcheck() }, fn: (S, mv) => !!mv.t0 && AV.now() - mv.t0 > 14 },
    { k: 'talk', npc: 'nuni', obj: L('Tell Nuni the band is ready', 'Dile a Nuni que la banda está lista'), nodes: {
      start: { say: L("You found him! I heard the soundcheck from here. That's one I owe you.", '¡Lo encontraste! Oí la prueba desde aquí. Te debo una.'), opts: [
        { t: L("He found a busker. Of course.", 'Encontró a un músico callejero. Cómo no.'), adv: true, end: true, aff: 2 },
        { t: L("Anytime.", 'Cuando quieras.'), adv: true, end: true, aff: 1 } ] } } } ],
  reward: { money: 60, rep: 3 },
  onDone: () => { const r = LW.rel('nuni'); r.f.soundcheck = AV.S.day; LW.rel('steve').f.soundcheck = AV.S.day; AV.cm.soundcheckLive = false; if (escort) { escort.stop(); escort = null } AV.cm.replan && AV.cm.replan('steve'); AV.save() } });

function placeSteve() { const s = crew('steve'); if (!s || !inCM()) return; s.busy = true; s.mode = 'listen'; s.seat = null; const p = s.g.position;
  if (Math.hypot(p.x - STEVE_AT[0], p.z - STEVE_AT[1]) > 4) { p.set(STEVE_AT[0], 0, STEVE_AT[1]); s.path = null } s.yaw = s.g.rotation.y = Math.atan2(130 - STEVE_AT[0], 11 - STEVE_AT[1]) }
function startEscort() { const s = crew('steve'); if (!s || !inCM()) return; if (escort) escort.stop(); s.seat = null; s.mode = 'walk';
  escort = AV.escort(s, { waitLine: () => tr("Hey, wait up! These sandals aren't for running.", '¡Eh, espera! Estas chanclas no son para correr.') }); if (AV.npc.bark) AV.npc.bark(s, tr("Lead the way. Big Blues, right?", 'Tú guías. Big Blues, ¿no?')) }
function startSoundcheck() { if (escort) { escort.stop(); escort = null } AV.cm.soundcheckLive = true; const s = crew('steve'), B = AV.cm.bluesStage;
  if (s && B && AV.cm.routeTo) { s.busy = true; s.mode = 'listen'; AV.cm.routeTo(s, B.audience[0], B.audience[1], Math.PI, { via: [[B.front[0], B.front[1]], [B.front[0], 36]] }) } if (s && AV.npc.bark) AV.npc.bark(s, tr('Check, one, two... ladies and gentlemen, the band!', 'Probando, uno, dos... ¡damas y caballeros, la banda!'));
  AV.toast && AV.toast('🎸 ' + tr('Soundcheck at Big Blues: the band starts.', 'Prueba de sonido en Big Blues: empieza la banda.')); AV.mis && AV.mis.emit && AV.mis.emit('soundcheck') }

/* resume after a half-way save / a world change; keep Steve with the mission while it runs */
let lastW = null, memT = 0;
AV.frameFns.push(() => { if (!inCM() || !AV.cm || !AV.cm.crew) { lastW = AV.W && AV.W.id; if (escort && !inCM()) { escort = null } return }
  const i = stageIdx(), s = crew('steve');
  if (AV.W !== lastW) { lastW = AV.W; if (i === 1) placeSteve(); if (i === 2) startEscort(); if (i === 3) { AV.cm.soundcheckLive = true; if (s) s.busy = true } }
  if (i === 2 && !escort) startEscort(); if (i === -1 && escort) { escort.stop(); escort = null; AV.cm.replan && AV.cm.replan('steve') } if (i !== 3 && i !== -1 && AV.cm.soundcheckLive && i < 3) AV.cm.soundcheckLive = false;
  /* Nuni remembers (once a visit, when you come close after the mission) */
  const n = crew('nuni'), r = LW.rel('nuni'); if (n && r.f.soundcheck && i === -1 && AV.now() > memT) { const d = Math.hypot(AV.P.x - n.g.position.x, AV.P.z - n.g.position.z); if (d < 3.4) { memT = AV.now() + 600; AV.npc.bark && AV.npc.bark(n, r.f.soundcheck === AV.S.day ? tr("Steve hasn't stopped talking about that soundcheck.", 'Steve no para de hablar de la prueba de sonido.') : tr("My soundcheck hero! Steve still owes you a beer.", '¡Mi héroe de la prueba de sonido! Steve aún te debe una cerveza.')) } } });
/* during the mission, E on Steve / Nuni goes straight into the mission talk (no extra chip to find) */
const oc0 = AV.openChat; AV.openChat = function (who) { if (inCM() && (who === 'steve' || who === 'nuni') && M.talkStagesFor(who).some(a => a.id === ID)) return M.talkStage(ID); return oc0.apply(this, arguments) };
AV.cmSoundcheck = { id: ID, stage: stageIdx, escort: () => escort };
})(window.AV);
