/* APEVERSE 3.1 - lw_life.js : living people, reusable by any city (owner: "NPCs must behave like inhabitants rather than decorations").
   A world registers its residents' lives with AV.life.def(worldId, { people, invites, route, at }) and gets, with no AI service:
     - LIVES: home, workplace, job, interests, a personal goal, money situation, conversation style, friends.  "💬 How's life?" in any
       chat with them tells you about it, plus what they are doing right now and what they remember about you.
     - MEMORY: a short diary per person of what you did together (met, accepted / skipped an invitation, showed up, worked for them,
       missions).  Capped at 8 entries, saved (S.life.m), shown in their talk and used in greetings.
     - FRIENDS TALK TO EACH OTHER: two friends standing near each other chat (alternating lines picked from shared interests).
     - THEY COME TO YOU: at the right hour, someone who likes you walks up and invites you (a gig, food at the market) or offers a
       job.  Accept and they go there at that time; turn up and it counts (affinity, memory); stand them up and they remember that too.
       Jobs pay on the spot (a short fade, time passes).  At most one approach every 2 real minutes, never during a mission talk,
       never while a panel is open; easy to ignore (walk away).
   Movement stays with the world (its schedules); this layer only borrows a person (n.busy) while approaching you or keeping a date.
   AV.life = { def, note(id, en, es), mem(id), lifeTalk(id), stats } */
'use strict';
(function (AV) {
const LW = AV.LW; if (!LW) return;
const tr = AV.tr, L = LW.L, say = LW.say;
const LF = AV.life = { defs: {}, stats: { approaches: 0, accepted: 0, kept: 0, stood: 0, chats: 0, jobs: 0 } };
const st = () => { const S = AV.S; S.life = S.life || { m: {}, inv: null, done: {} }; S.life.m = S.life.m || {}; S.life.done = S.life.done || {}; return S.life };
const hour = () => (AV.S.time / 60) % 24, inH = (h, a, b) => a < b ? h >= a && h < b : h >= a || h < b;
const npc = id => AV.npc && AV.npc.find && AV.npc.find(id);
const nm = id => (AV.NPCS && AV.NPCS[id] && AV.NPCS[id].name) || id;
const here = () => AV.W && LF.defs[AV.W.id];
LF.def = (w, d) => { LF.defs[w] = Object.assign({ people: {}, invites: [] }, d) };
LF.mem = id => st().m[id] || (st().m[id] = []);
LF.note = (id, en, es) => { const m = LF.mem(id); m.push({ d: AV.S.day, t: [en, es || en] }); while (m.length > 8) m.shift() };
const ago = d => { const k = AV.S.day - d; return k <= 0 ? tr('today', 'hoy') : k === 1 ? tr('yesterday', 'ayer') : tr(k + ' days ago', 'hace ' + k + ' días') };

/* ---------- "How's life?" ---------- */
LF.lifeTalk = function (id) { const D = here(), p = D && D.people[id]; if (!p) return false; const n = npc(id), mem = LF.mem(id), rel = LW.rel(id);
  const doing = n && n.mode ? ({ pool: L('Shooting pool. I never lose. Almost never.', 'Jugando al billar. Nunca pierdo. Casi nunca.'), sit: L('Taking it easy.', 'Tranquilo, descansando.'), stand: L('Just hanging out.', 'Por aquí, sin más.'), listen: L('Listening to the band.', 'Escuchando a la banda.'), desk: L('Working the desk.', 'Atendiendo el mostrador.'), stage: L('Playing!', '¡Tocando!'), walk: L('On my way somewhere.', 'De camino a algún sitio.') })[n.mode] : null;
  const last = mem.length ? mem[mem.length - 1] : null;
  const tree = { name: nm(id), title: p.job, nodes: {
    start: { say: c => tr('', '') + say(p.hello ? p.hello(c) : L("Life's good.", 'La vida va bien.')) + (doing ? ' ' + say(doing) : '') + (last ? ' ' + tr('(Last time, ' + ago(last.d) + ': ' + last.t[0] + ')', '(La última vez, ' + ago(last.d) + ': ' + last.t[1] + ')') : ''), opts: [
      { t: L('What do you do here?', '¿A qué te dedicas aquí?'), go: 'job' }, { t: L("What are you into?", '¿Qué te gusta?'), go: 'int' }, { t: L("What's your plan, long term?", '¿Cuál es tu plan a largo plazo?'), go: 'goal' },
      { t: L('Who are your people here?', '¿Quiénes son tu gente aquí?'), go: 'fr' }, { t: L('What do you remember about me?', '¿Qué recuerdas de mí?'), go: 'mem', if: () => mem.length > 0 }, { t: L('See you around.', 'Nos vemos.'), end: true } ] },
    job: { say: c => say(p.work) + ' ' + say(p.money || L('', '')), opts: [{ t: L('Back', 'Volver'), go: 'start' }] },
    int: { say: c => tr('I love ', 'Me encanta ') + (p.interests || []).map(say).join(', ') + '.', opts: [{ t: L('Back', 'Volver'), go: 'start' }] },
    goal: { say: c => say(p.goal || L('Take it one day at a time.', 'Ir día a día.')), opts: [{ t: L('Back', 'Volver'), go: 'start' }] },
    fr: { say: c => (p.friends || []).length ? tr('Mostly ', 'Sobre todo ') + p.friends.map(nm).join(', ') + '. ' + tr("You'll find us together after dark.", 'Nos verás juntos cuando anochece.') : say(L('I keep to myself.', 'Voy a mi aire.')), opts: [{ t: L('Back', 'Volver'), go: 'start' }] },
    mem: { say: () => mem.slice(-4).map(e => tr(ago(e.d) + ', ' + e.t[0], ago(e.d) + ', ' + e.t[1])).join(' · ') + (rel.aff >= 6 ? ' ' + tr("You're one of us now.", 'Ya eres de los nuestros.') : ''), opts: [{ t: L('Back', 'Volver'), go: 'start' }] } } };
  if (!rel.met) LF.note(id, 'we met', 'nos conocimos'); return AV.convo.open(id, tree) };
/* a chip in every classic chat with someone who has a registered life */
const oc0 = AV.openChat; AV.openChat = function (who) { const r = oc0.apply(this, arguments); try { const D = here(); if (D && D.people[who] && AV.chat && AV.chat.open && AV.chat.who === who) { const row = document.getElementById('lwChips'); if (row && !row.querySelector('[data-life]')) { const b = document.createElement('button'); b.className = 'qc'; b.dataset.life = 1; b.textContent = '💬 ' + tr("How's life?", '¿Qué tal la vida?'); b.onclick = () => { AV.closeChat(); LF.lifeTalk(who) }; row.insertBefore(b, row.firstChild) } } } catch (e) { } return r };

/* ---------- friends chatting with each other ---------- */
const pairT = {}; let chatT = 0;
function friendChats(D) { const P = AV.P; for (const id in D.people) { const p = D.people[id]; for (const f of p.friends || []) { if (f < id) continue; const a = npc(id), b = npc(f); if (!a || !b || a.busy || b.busy || a.path || b.path) continue;
    const pa = a.g.position, pb = b.g.position; if (Math.hypot(pa.x - pb.x, pa.z - pb.z) > 3.8 || Math.hypot(pa.x - P.x, pa.z - P.z) > 22) continue; const k = id + '|' + f; if ((pairT[k] || 0) > AV.now()) continue; pairT[k] = AV.now() + 38;
    const shared = (p.interests || []).filter(i => (D.people[f].interests || []).some(j => say(j) === say(i))), topic = shared.length ? say(shared[Math.random() * shared.length | 0]) : null;
    const lines = D.chat ? D.chat(id, f, topic) : [[tr('Busy day?', '¿Mucho lío hoy?'), tr('The usual. You?', 'Lo de siempre. ¿Y tú?')]]; const [l1, l2] = lines[Math.random() * lines.length | 0];
    AV.npc.bark(a, l1); setTimeout(() => { if (AV.W && npc(f) === b) AV.npc.bark(b, l2) }, 2300); LF.stats.chats++; return } } }

/* ---------- approaches: invitations and jobs ---------- */
let ap = null, apNext = 0;
function tryApproach(D) { if (LF.off || ap || AV.now() < apNext || AV.blocking() || (AV.convo && AV.convo.cur) || (AV.act && AV.act.cur)) return; const S = st(), h = hour(), P = AV.P;
  for (const v of D.invites) { if (S.done[v.id] === AV.S.day || (S.inv && S.inv.id === v.id) || !inH(h, v.ask[0], v.ask[1])) continue; if (v.if && !v.if()) continue; const n = npc(v.who); if (!n || n.busy) continue;
    if ((LW.rel(v.who).aff || 0) < (v.minAff || 0)) continue; const d = Math.hypot(n.g.position.x - P.x, n.g.position.z - P.z); if (d > 30 || d < 1.5) continue;
    ap = { v, n, t0: AV.now() }; n.busy = true; n.seat = null; LF.stats.approaches++; AV.npc.bark(n, tr('Hey! ', '¡Eh! ') + (AV.S.name || tr('you', 'tú')) + '!'); return } }
function approachTick() { if (!ap) return; const { v, n } = ap, P = AV.P, p = n.g.position, d = Math.hypot(P.x - p.x, P.z - p.z);
  const end = done => { n.busy = false; n.path = null; ap = null; apNext = AV.now() + 120; if (!done) AV.npc.bark(n, tr('Another time, then!', '¡Otra vez será!')); const D = here(); D && D.replan && D.replan(v.who) };
  if (!AV.W || AV.now() - ap.t0 > 28 || d > 38) return end(false);
  if (d > 3.4) { if (!n.path || AV.now() - (ap.go || 0) > .8) { ap.go = AV.now(); const k = (d - 2.4) / d; n.go([[p.x + (P.x - p.x) * k, p.z + (P.z - p.z) * k]], { speed: 1.9 }) } return }
  if (AV.blocking()) return; n.path = null; n.yaw = Math.atan2(P.x - p.x, P.z - p.z); st().done[v.id] = AV.S.day; ap = null; apNext = AV.now() + 120;
  AV.convo.open(v.who, { name: nm(v.who), nodes: { start: { say: v.say, opts: [
    { t: v.yes, end: true, do: () => { LF.stats.accepted++; if (v.job) { work(v) } else { st().inv = { id: v.id, who: v.who, day: AV.S.day }; LF.note(v.who, 'said yes to ' + say(v.what), 'dije que sí a ' + say(v.what)); AV.toast && AV.toast('📅 ' + say(v.what) + ' · ' + v.at.from + ':00') } LW.aff(v.who, 1); return null } },
    { t: v.no || L('Not today, sorry.', 'Hoy no, lo siento.'), end: true, do: () => { LF.note(v.who, 'turned down ' + say(v.what), 'rechacé ' + say(v.what)); return null } } ] } }, onEnd: () => { n.busy = false; const D = here(); D && D.replan && D.replan(v.who) } }) }
function work(v) { LF.stats.jobs++; st().jobs = (st().jobs || 0) + 1; AV.fadeTo && AV.fadeTo(1, 500); setTimeout(() => { AV.S.time += v.job.mins; AV.txn && AV.txn(v.job.pay, say(v.what)); LF.note(v.who, 'worked: ' + say(v.what), 'trabajé: ' + say(v.what)); AV.vitals && AV.vitals.add && AV.vitals.add(-8, 4); AV.hud && AV.hud(); AV.fadeTo && AV.fadeTo(0, 700); AV.toast && AV.toast('💼 ' + say(v.job.done)) }, 650) }
/* a date you accepted: they go there; you turn up (or not) */
let dateBusy = null;
function dateTick(D) { const S = st(), I = S.inv; if (!I) return; const v = D.invites.find(x => x.id === I.id); if (!v) { S.inv = null; return } const h = hour(), n = npc(I.who), P = AV.P, A = v.at;
  const over = AV.S.day > I.day + 1 || (AV.S.day === I.day + 1 && h >= 4) || (AV.S.day === I.day && A.to > A.from && h >= A.to);
  if (over) { S.inv = null; LF.stats.stood++; LF.note(I.who, "didn't show up for " + say(v.what), 'no aparecí a ' + say(v.what)); LW.aff(I.who, -1); if (dateBusy) { dateBusy.busy = false; dateBusy = null } D.replan && D.replan(I.who); return }
  if (!inH(h, A.from, A.to)) return;
  if (n && !n.busy && D.route) { n.busy = true; dateBusy = n; n.seat = null; n.mode = 'stand'; D.route(n, A.x, A.z, A.yaw || 0, A.via) }
  if (Math.hypot(P.x - A.x, P.z - A.z) < (A.r || 6)) { S.inv = null; LF.stats.kept++; LF.note(I.who, 'came to ' + say(v.what), 'vine a ' + say(v.what)); LW.aff(I.who, 2); n && AV.npc.bark(n, say(v.met || L('You made it!', '¡Has venido!'))); AV.toast && AV.toast('🤝 ' + say(v.what)); AV.mis && AV.mis.emit && AV.mis.emit('life_date', I.id);
    setTimeout(() => { if (dateBusy) { dateBusy.busy = false; dateBusy = null } D.replan && D.replan(I.who) }, 60000) } }

LF.soon = () => { apNext = 0 };   /* tests: allow the next approach now */
LF.approaching = () => ap && ap.v.id;
let tick = 0, lastW = null;
AV.frameFns.push(dt => { const D = here(); if (!D) { ap = null; return } if (AV.W !== lastW) { lastW = AV.W; ap = null; dateBusy = null; apNext = AV.now() + 25 } approachTick(); tick += dt || 0; if (tick < 1) return; tick = 0;
  try { tryApproach(D); friendChats(D); dateTick(D) } catch (e) { console.warn('life', e) } });
})(window.AV);
