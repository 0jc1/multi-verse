/* APEVERSE 4.0 - v4_lucy.js : LUCY, your ApePhone + home AI, and the GAMEPLAY DEMO she runs (replaces the Chiang Mai tour + Family demo
   buttons on the title screen, owner's request 2026-12-01).
   Title screen -> "🎮 Gameplay demo with Lucy": a SEPARATE demo save (key apeverse_demo_lucy; your real save is never touched) that
   starts like a real new game (Ape Town, two furnished starter homes, car + bicycle + scooter outside, starter snacks), then Lucy walks
   you through how to play and how to be successful - one objective at a time, each one completed by actually doing it:
     walk -> ApePhone -> eat/drink -> Maps -> ride your own vehicle -> take a job -> earn 100 -> the law and wanted stars ->
     Empire (business ladders) -> Calendar (festivals) -> sleep at home -> Lucy's rules of success.
   Lucy can TAKE HUMAN FORM: a realistic skinned woman (the CC0 grab3d model also used for pedestrians) with a soft cyan hologram glow
   and a light ring at her feet; she materialises next to you, walks with you, faces you while she talks and goes back into the phone
   when you drive.  L = call Lucy / send her back into the phone.  Works in every city; the guide is only active in the demo save.
   AV.lucy = { start(), step, STEPS, form: { on, show(), hide() }, stats } */
'use strict';
(function (AV) {
const tr = AV.tr, KEY = 'apeverse_demo_lucy', $ = id => document.getElementById(id);
const L = AV.lucy = { stats: { started: 0, done: 0, shown: 0, form: 0, err: null } };
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const st = () => AV.S && AV.S.lucy;
const lila = () => { const s = st(); return !!(s && s.g === 'lila') };   /* 4.0: the demo guide is Lila (the owner's dachshund); Lucy stays as the optional home AI */
const ph = () => (AV.phone && AV.phone.stats) || { opened: 0, apps: {} };
const app = id => (ph().apps || {})[id] || 0;
const activeMis = () => { try { return Object.keys((AV.mis && AV.mis.st && AV.mis.st().a) || {}).length } catch (e) { return 0 } };

/* ---------- counters the steps read (wrapped once, cheap) ---------- */
const C = L.count = { use: 0, earned: 0, atlas: 0 };
{ const t0 = AV.txn; if (t0) AV.txn = function (amount, why) { const r = t0.apply(this, arguments); if (r !== false && amount > 0) C.earned += amount; return r } }
addEventListener('load', () => { if (AV.bag && AV.bag.use) { const u0 = AV.bag.use; AV.bag.use = function () { const r = u0.apply(this, arguments); C.use++; return r } }
  if (AV.minimap && AV.minimap.atlas) { const a0 = AV.minimap.atlas; AV.minimap.atlas = function () { C.atlas++; return a0.apply(this, arguments) } } });

/* ---------- the steps ---------- */
const P0 = {};   /* baselines captured when a step starts */
const STEPS = L.STEPS = [
  { id: 'hello', lila: ["Woof! I'm Lila, your dachshund. Your ApePhone translates my barks (it's a very good phone). I go everywhere with you and I sniff out the good stuff. Let's explore Ape Town!","¡Guau! Soy Lila, tu perrita salchicha. Tu ApePhone traduce mis ladridos (es un teléfono muy bueno). Voy contigo a todas partes y olfateo lo bueno. ¡Vamos a explorar Ape Town!"], ic: '👋', say: ["Hi, I'm Lucy. I live in your ApePhone and I run your home, and when you need me I can take human form, like now. Welcome to Ape Town! Let me show you how to make it here.",
      'Hola, soy Lucy. Vivo en tu ApePhone y llevo tu casa, y cuando me necesitas puedo tomar forma humana, como ahora. ¡Bienvenido a Ape Town! Te enseño cómo triunfar aquí.'],
    goal: ['Walk around: W A S D to move, mouse to look, Shift to run, C for third person.', 'Camina: W A S D para moverte, ratón para mirar, Shift para correr, C para tercera persona.'],
    begin() { P0.x = AV.P.x; P0.z = AV.P.z }, done: () => Math.hypot(AV.P.x - P0.x, AV.P.z - P0.z) > 10 },
  { id: 'phone', lila: ["You walk funny but okay. Your phone has everything: messages, maps, jobs, money, homes. Also my photos. Mostly my photos.","Caminas raro, pero vale. Tu teléfono lo tiene todo: mensajes, mapas, trabajos, dinero, casas. Y mis fotos. Sobre todo mis fotos."], ic: '📱', say: ['Nice moves. Everything in your life goes through me, your ApePhone: messages, contacts, maps, bank, jobs, your homes and businesses.', 'Bien. Todo en tu vida pasa por mí, tu ApePhone: mensajes, contactos, mapas, banco, trabajos, tus casas y negocios.'],
    goal: ['Press Z to open the ApePhone.', 'Pulsa Z para abrir el ApePhone.'], begin() { P0.o = ph().opened || 0 }, done: () => (ph().opened || 0) > P0.o },
  { id: 'eat', lila: ["I smell snacks in your backpack! You get slow and grumpy when your energy is low. Eat something. (Drop a crumb for me.)","¡Huelo snacks en tu mochila! Si tienes poca energía te vuelves lento y gruñón. Come algo. (Deja caer una miguita para mí.)"], ic: '🥤', say: ["Energy matters: when it runs low you slow down and earn less. I packed water, a cola and street snacks in your backpack.", 'La energía importa: si baja, vas más lento y ganas menos. Te he puesto agua, una cola y snacks en la mochila.'],
    goal: ['Eat or drink something: press B to pick an item and use it, or open 🎒 Bag in the phone.', 'Come o bebe algo: pulsa B para elegir y úsalo, o abre 🎒 Mochila en el teléfono.'], begin() { P0.u = C.use }, done: () => C.use > P0.u },
  { id: 'map', lila: ["Ape Town is huge: thirteen districts of smells. Music, night clubs, markets, canals, the station with trains to every world.","Ape Town es enorme: trece distritos llenos de olores. Música, discotecas, mercados, canales, la estación con trenes a todos los mundos."], ic: '🗺️', say: ['Ape Town has thirteen districts around the garden heart: music, nightlife, markets, canals, the station with trains to every world.', 'Ape Town tiene trece distritos alrededor del jardín central: música, noche, mercados, canales, la estación con trenes a todos los mundos.'],
    goal: ['Open 🗺️ Maps in the phone (or J for the atlas) and pick a place: a GPS line takes you there.', 'Abre 🗺️ Mapas en el teléfono (o J para el atlas) y elige un sitio: una línea GPS te lleva.'], begin() { P0.m = app('maps'); P0.a = C.atlas }, done: () => app('maps') > P0.m || C.atlas > P0.a },
  { id: 'ride', lila: ["Your car, bike and scooter are parked by your home. They're yours, so no trouble. I'll hop in with you, I love the wind in my ears!","Tu coche, tu bici y tu moto están junto a tu casa. Son tuyos, así que nada de líos. Me subo contigo, ¡me encanta el viento en las orejas!"], ic: '🛵', say: ["Your car, bicycle and scooter are parked outside your home. They're yours, so riding them never gets you in trouble. I'll hop back into the phone while you drive.", 'Tu coche, bici y moto están aparcados frente a tu casa. Son tuyos: usarlos nunca te mete en líos. Vuelvo al teléfono mientras conduces.'],
    goal: ['Walk up to one of your vehicles and press E to ride it.', 'Acércate a uno de tus vehículos y pulsa E para montarte.'], done: () => !!AV.drive },
  { id: 'job', lila: ["Follow me! I can smell people who need help, and help means money. I'll run to one and sit next to them. You can also check the 🎭 Hustle app.","¡Sígueme! Huelo a la gente que necesita ayuda, y ayudar es dinero. Correré hacia alguien y me sentaré a su lado. También puedes mirar la app 🎭 Hustle."], ic: '💼', say: ['Money comes from work. People with a ❗ have jobs for you, the 🎭 Hustle app lists street jobs in every city, and venues hire for shifts.', 'El dinero sale del trabajo. La gente con ❗ tiene encargos, la app 🎭 Hustle lista trabajos en cada ciudad y los locales contratan por turnos.'],
    goal: ['Accept any job or mission (Hustle app, a ❗ person or a venue shift).', 'Acepta cualquier trabajo o misión (app Hustle, una persona con ❗ o un turno en un local).'],
    begin() { P0.s = (AV.mis && AV.mis.stats && AV.mis.stats.started) || 0; P0.a = activeMis() }, done: () => ((AV.mis && AV.mis.stats && AV.mis.stats.started) || 0) > P0.s || activeMis() > P0.a },
  { id: 'earn', lila: ["Good human! Now finish it, or do any paid work: deliveries, bar shifts, busking, gigs. Money means treats.","¡Buen humano! Ahora termínalo o haz cualquier trabajo pagado: repartos, turnos de bar, tocar en la calle, conciertos. Dinero significa premios."], ic: '💰', say: ["Now finish it, or do any paid work: deliveries, bar shifts, busking, gigs. Small jobs build your first savings.", 'Ahora termínalo, o haz cualquier trabajo pagado: repartos, turnos de bar, tocar en la calle, conciertos. Los trabajos pequeños hacen tus primeros ahorros.'],
    goal: ['Earn 100 credits from work.', 'Gana 100 créditos trabajando.'], begin() { P0.e = C.earned }, done: () => C.earned - P0.e >= 100, prog: () => Math.min(100, Math.round(C.earned - P0.e)) + ' / 100' },
  { id: 'law', lila: ["Serious ears now. Crime is optional; you can do everything legally. Steal a car or fight where people see you and someone calls the police: ★ stars. Two stars, a chase; four, roadblocks; five, a helicopter. Hide and they fade. Busted means a fine at the station; knocked out means hospital. Astro-9 and the peaceful worlds have their own rules. I prefer squirrels.","Orejas serias. El crimen es opcional; puedes hacerlo todo legalmente. Si robas un coche o te peleas donde te vean, alguien llama a la policía: ★ estrellas. Dos, persecución; cuatro, controles; cinco, helicóptero. Escóndete y bajan. Si te arrestan, multa en la comisaría; si te noquean, hospital. Astro-9 y los mundos tranquilos tienen sus reglas. Yo prefiero las ardillas."], ic: '🚓', say: ["About the law: crime is optional, and you can play the whole universe legally. Steal a car or start a fight in front of witnesses and someone calls the police: ★ wanted stars. Two stars, a pursuit; four, roadblocks; five, a helicopter. Get out of sight and the stars fade. Busted means a fine at the police station; knocked out means you wake up in hospital. Astro-9 and the peaceful worlds have their own rules.",
      'Sobre la ley: el crimen es opcional y puedes jugar todo el universo legalmente. Si robas un coche o te peleas delante de testigos, alguien llama a la policía: ★ estrellas de búsqueda. Dos, persecución; cuatro, controles; cinco, helicóptero. Escóndete y las estrellas bajan. Si te arrestan, multa en la comisaría; si te noquean, despiertas en el hospital. Astro-9 y los mundos tranquilos tienen sus propias reglas.'],
    goal: ['Read, then press "Got it".', 'Lee y pulsa "Entendido".'], ok: true },
  { id: 'empire', lila: ["Think big, like a big dog. Market stall, then shop, then fashion brand. Pub crawls, then club nights, then festivals. Hostel job, then your own hostel chain.","Piensa en grande, como un perro grande. Puesto de mercado, luego tienda, luego marca de moda. Pub crawls, luego noches de club, luego festivales. Trabajo en hostal, luego tu propia cadena."], ic: '🏆', say: ['Think bigger. Every career is a ladder: market stall to clothing shop to fashion brand; pub crawls to club nights to festivals; hostel job to your own hostel chain; busker to band to record label.', 'Piensa en grande. Cada carrera es una escalera: puesto de mercado, tienda, marca de moda; pub crawls, noches de club, festivales; trabajo en hostal, tu propia cadena; músico callejero, banda, sello discográfico.'],
    goal: ['Open 🏆 Empire in the phone to see your ladders.', 'Abre 🏆 Imperio en el teléfono para ver tus escaleras.'], begin() { P0.m = app('empire') }, done: () => app('empire') > P0.m },
  { id: 'events', lila: ["Festivals! Crowds, music, food on the floor. People spend more, venues pay more and everyone wants to be your friend.","¡Festivales! Gente, música, comida por el suelo. La gente gasta más, los locales pagan más y todos quieren ser tus amigos."], ic: '🎉', say: ['Festivals and events are where the money and the friends are: crowds buy more, venues pay more and people invite you out.', 'Los festivales y eventos son donde están el dinero y los amigos: la gente compra más, los locales pagan más y te invitan a salir.'],
    goal: ["Open 📅 Calendar in the phone to see what's on.", 'Abre 📅 Calendario en el teléfono para ver qué hay.'], begin() { P0.m = app('cal') }, done: () => app('cal') > P0.m },
  { id: 'sleep', lila: ["I'm sleepy. Let's go home: sleeping saves the game, fills your energy and brings a new day of jobs, messages and sales. I get the pillow.","Tengo sueño. Vamos a casa: dormir guarda la partida, recarga tu energía y trae un nuevo día de trabajos, mensajes y ventas. La almohada es mía."], ic: '🛏️', say: ['End the day at home. Sleeping saves your game, restores your energy and moves the world to tomorrow: new jobs, new messages, rent and sales.', 'Termina el día en casa. Dormir guarda la partida, recupera energía y pasa el mundo a mañana: trabajos nuevos, mensajes, alquileres y ventas.'],
    goal: ['Go home (🏠 Home in the phone shows the way), press E at the bed and sleep.', 'Ve a casa (🏠 Casa en el teléfono te guía), pulsa E en la cama y duerme.'], begin() { P0.d = AV.S.day }, done: () => AV.S.day > P0.d },
  { id: 'rules', lila: ["You did it! My five rules of success:\n1. Eat, drink, sleep (and walk the dog).\n2. A job by day, gigs or shifts by night.\n3. Start a small business early: a stall, a bar shift, a hostel room.\n4. Make friends: they bring invitations and better jobs.\n5. Big sales and events at festival time.\nI'll keep sniffing out jobs and adventures for you. Press E near me to pet me, play fetch or ask me to find something!","¡Lo lograste! Mis cinco reglas del éxito:\n1. Come, bebe, duerme (y saca a pasear al perro).\n2. Trabajo de día, conciertos o turnos de noche.\n3. Empieza pronto un negocio pequeño: un puesto, un turno de bar, una habitación de hostal.\n4. Haz amigos: traen invitaciones y mejores trabajos.\n5. Grandes ventas y eventos en época de festivales.\nSeguiré olfateando trabajos y aventuras para ti. ¡Pulsa E junto a mí para acariciarme, tirarme la pelota o pedirme que busque algo!"], ic: '🌟', say: ["You've got it. My five rules for success:\n1. Keep your energy up: eat, drink, sleep.\n2. Stack legal income: a job by day, gigs or shifts by night.\n3. Reinvest early: your first business (a stall, a bar shift, a hostel room) beats cash in the bank.\n4. Make friends: they bring invitations, better jobs and partners.\n5. Time big sales and events to festivals.\nI'm always in your phone. Press L if you want me in person.",
      'Ya lo tienes. Mis cinco reglas del éxito:\n1. Mantén la energía: come, bebe, duerme.\n2. Suma ingresos legales: trabajo de día, conciertos o turnos de noche.\n3. Reinvierte pronto: tu primer negocio (un puesto, un turno de bar, una habitación de hostal) vale más que el dinero en el banco.\n4. Haz amigos: traen invitaciones, mejores trabajos y socios.\n5. Haz coincidir las grandes ventas y eventos con los festivales.\nSiempre estoy en tu teléfono. Pulsa L si me quieres en persona.'],
    goal: ['Demo complete. Keep playing this save, or start your own New game.', 'Demo completada. Sigue jugando esta partida o empieza tu propia Nueva partida.'], ok: true, last: true }];

/* ---------- start the demo ---------- */
L.start = function (opt) { L._guide = (opt && opt.guide) || 'lila';
  const LW = AV.LW; AV.saveKey = KEY; try { const old = localStorage.getItem(KEY); if (old) localStorage.setItem(KEY + '_prev', old); localStorage.removeItem(KEY) } catch (e) { }
  L.stats.started++; L._pending = true;
  if (LW && LW.startNew && LW.STARTER_HOMES && AV.home && AV.home.PROPS) {
    const P = AV.home.PROPS, ok = id => P[id], at = LW.STARTER_HOMES.find(id => ok(id) && P[id].w === 'ape_town'), other = LW.STARTER_HOMES.find(id => ok(id) && P[id].w !== 'ape_town');
    const me = Object.assign(LW.defaultMe ? LW.defaultMe() : {}, { name: tr('Visitor', 'Visitante') });
    if (at && other) { LW.startNew(me, { city: 'ape_town', homes: [at, other], tut: false }); return }
  }
  const f = AV.fresh(); f.name = tr('Visitor', 'Visitante'); f.world = 'ape_town'; AV.boot.begin(f) };
/* the demo save carries S.lucy = { i: step index, done: bool }; anything else (your real save) never sees the guide */
function attach() { const S = AV.S; if (!S) return; if (L._pending) { S.lucy = { i: 0, done: false, t0: Date.now(), g: L._guide || 'lila' }; L._pending = false; try { AV.save && AV.save() } catch (e) { } } }

/* ---------- the card ---------- */
function css() { if ($('lucyCss')) return; const s = document.createElement('style'); s.id = 'lucyCss'; s.textContent =
  '#lucyCard{position:fixed;left:14px;bottom:96px;z-index:62;width:340px;max-width:calc(100vw - 28px);background:linear-gradient(160deg,rgba(14,22,44,.94),rgba(34,14,52,.94));color:#eef6ff;border:1px solid #6ae4ff;border-radius:14px;padding:10px 12px 10px;font:13px/1.4 system-ui,Segoe UI,sans-serif;box-shadow:0 0 22px rgba(80,220,255,.35)}' +
  '#lucyCard .lh{display:flex;align-items:center;gap:9px;margin-bottom:6px}#lucyCard .lav{width:38px;height:38px;border-radius:50%;flex:none;background:radial-gradient(circle at 35% 30%,#fff 0,#9ef3ff 22%,#3aa8ff 58%,#5a2ad8 100%);box-shadow:0 0 14px #6ae4ff;animation:lucyP 2.4s ease-in-out infinite}' +
  '@keyframes lucyP{50%{box-shadow:0 0 24px #b46aff}}@media (prefers-reduced-motion:reduce){#lucyCard .lav{animation:none}}' +
  '#lucyCard .lav.lila{background:radial-gradient(circle at 50% 70%,#c8844a 0,#b06a32 26%,#17120e 58%);display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 0 12px #ffb46a}#lucyCard b.ln{color:#9ef3ff;font-size:14px}#lucyCard small{opacity:.75}#lucyCard .lsay{white-space:pre-line;margin:4px 0 8px}#lucyCard .lgoal{background:rgba(106,228,255,.12);border-radius:8px;padding:6px 8px;margin-bottom:8px}' +
  '#lucyCard .lgoal.ok{background:rgba(122,255,106,.18)}#lucyCard .lbar{height:4px;border-radius:2px;background:rgba(255,255,255,.15);margin:6px 0 8px;overflow:hidden}#lucyCard .lbar i{display:block;height:100%;background:linear-gradient(90deg,#6ae4ff,#b46aff)}' +
  '#lucyCard button{background:#1c3a5a;color:#fff;border:1px solid #6ae4ff;border-radius:8px;padding:4px 10px;margin-right:6px;cursor:pointer;font:inherit}#lucyCard button.x{float:right;background:none;border:0;margin:0;padding:0 2px}' +
  '#lucyCard.min .lsay,#lucyCard.min .lbtn{display:none}'; document.head.appendChild(s) }
let shownI = -1, okFlash = 0;
function card() { const s = st(); if (!s || s.done) { const d = $('lucyCard'); if (d) d.remove(); return } css(); let d = $('lucyCard');
  if (!d) { d = document.createElement('div'); d.id = 'lucyCard'; document.body.appendChild(d); L.stats.shown++ }
  const S = STEPS[Math.min(s.i, STEPS.length - 1)], n = STEPS.length, ok = okFlash > 0;
  const G = lila(); d.innerHTML = '<div class="lh"><div class="lav' + (G ? ' lila' : '') + '">' + (G ? '🐾' : '') + '</div><div><b class="ln">' + (G ? 'Lila' : 'Lucy') + '</b> <small>· ' + (G ? tr('your dachshund · ApePhone dog translator', 'tu salchicha · traductor canino del ApePhone') : tr('your ApePhone & home AI', 'tu IA del ApePhone y de casa')) + '</small><br><small>' + tr('Gameplay demo', 'Demo de juego') + ' · ' + (Math.min(s.i, n - 1) + 1) + ' / ' + n + '</small></div><button class="x" title="' + tr('Minimise', 'Minimizar') + '" data-l="min">' + (d.classList.contains('min') ? '▢' : '–') + '</button></div>' +
    '<div class="lbar"><i style="width:' + Math.round(100 * Math.min(s.i, n) / n) + '%"></i></div>' +
    '<div class="lsay">' + esc(G && S.lila ? tr(S.lila[0], S.lila[1]) : tr(S.say[0], S.say[1])) + '</div>' +
    '<div class="lgoal' + (ok ? ' ok' : '') + '">' + (ok ? '✅ ' : S.ic + ' ') + esc(tr(S.goal[0], S.goal[1])) + (S.prog && !ok ? ' <b>' + S.prog() + '</b>' : '') + '</div>' +
    '<div class="lbtn">' + (S.ok ? '<button data-l="ok">' + (S.last ? tr('Finish demo', 'Terminar demo') : tr('Got it', 'Entendido')) + '</button>' : '<button data-l="skip">' + tr('Skip', 'Saltar') + '</button>') +
    (G ? '<button data-l="pet">🤲 ' + tr('Pet Lila', 'Acariciar a Lila') + '</button>' : '<button data-l="form">' + (F.on ? tr('Back to the phone', 'Vuelve al teléfono') : tr('Take human form', 'Toma forma humana')) + ' (L)</button>') + '</div>';
  d.querySelectorAll('[data-l]').forEach(b => b.onclick = e => { e.stopPropagation(); const a = b.dataset.l; if (a === 'min') { d.classList.toggle('min'); card() } else if (a === 'ok' || a === 'skip') next(); else if (a === 'form') F.toggle(); else if (a === 'pet' && AV.lila) AV.lila.pet(); b.blur() }) }
function next() { const s = st(); if (!s) return; s.i++; okFlash = 0; if (s.i >= STEPS.length) { s.done = true; L.stats.done++; if (AV.lila) AV.lila.hold = false; F.hide(); const d = $('lucyCard'); if (d) d.remove(); AV.toast && AV.toast('📱 ' + tr('Lucy: I am in your phone whenever you need me.', 'Lucy: estoy en tu teléfono cuando me necesites.')); try { AV.save() } catch (e) { } return }
  begin(); card(); try { AV.save() } catch (e) { } }
function begin() { const s = st(), S = STEPS[s.i]; if (S && S.begin) try { S.begin() } catch (e) { } shownI = s.i; if (lila()) { const LI = AV.lila; if (LI) { LI.hold = true; if (S && S.id === 'job') setTimeout(() => LI.discover(true), 1500); else if (S && S.id === 'hello') LI.bark(2) } } else if (S && !AV.drive && S.id !== 'ride') F.show(); if (AV.audio && AV.audio.blip) AV.audio.blip(1320, .08, 'sine', .05) }

/* ---------- human form ---------- */
const F = L.form = { on: false, obj: null, loading: null, want: false };
const HOLO = new THREE.Color(0x6ae4ff);
function buildForm() { if (F.loading) return F.loading; F.loading = fetch('assets/models/people/ape_woman.glb').then(r => { if (!r.ok) throw new Error('lucy model ' + r.status); return r.arrayBuffer() })
  .then(b => new Promise((res, rej) => new THREE.GLTFLoader().parse(b, '', res, rej))).then(g => { const root = g.scene; let mesh = null; root.traverse(o => { if (o.isSkinnedMesh && !mesh) mesh = o }); if (!mesh) throw new Error('no skinned mesh');
    /* the optimised GLB stores interleaved vertex data; the Babylon mirror copies attribute arrays directly -> plain buffers (as gta_people.js) */
    { const geo = mesh.geometry; for (const k of Object.keys(geo.attributes)) { const a = geo.attributes[k]; if (!a.isInterleavedBufferAttribute) continue; const n = a.count, s = a.itemSize, out = new a.array.constructor(n * s); for (let i = 0; i < n; i++) { out[i * s] = a.getX(i); if (s > 1) out[i * s + 1] = a.getY(i); if (s > 2) out[i * s + 2] = a.getZ(i); if (s > 3) out[i * s + 3] = a.getW(i) } geo.setAttribute(k, new THREE.BufferAttribute(out, s, a.normalized)) } }
    const m = mesh.material.clone(); m.color = new THREE.Color(0xe8f4ff).convertSRGBToLinear(); if ('emissive' in m) { m.emissive = HOLO.clone().convertSRGBToLinear(); m.emissiveIntensity = .38 } m.userData.lin = 1; m.side = THREE.FrontSide; mesh.material = m; mesh.frustumCulled = false; mesh.castShadow = true;
    const grp = new THREE.Group(); grp.add(root);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.42, .55, 40), new THREE.MeshBasicMaterial({ color: 0x6ae4ff, transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; ring.material.userData.glow = 1; grp.add(ring);
    const mixer = new THREE.AnimationMixer(root), clips = {}; for (const c of g.animations) { const cc = c.clone(); for (const t of cc.tracks) if (/Hips\.position$/.test(t.name)) { const v = t.values; for (let k = 0; k < v.length; k += 3) { v[k] = v[0]; v[k + 2] = v[2] } } clips[c.name] = mixer.clipAction(cc) }
    const walk = clips.walk || Object.values(clips)[0]; if (walk) walk.play();
    F.obj = { grp, mixer, walk, ring, mat: m, x: 0, z: 0, yaw: 0, fade: 0 }; L.stats.form++; return F.obj }).catch(e => { L.stats.err = String(e); console.warn('lucy', e); return null }); return F.loading }
F.show = function () { F.want = true; buildForm().then(o => { if (!o || !F.want || !AV.W) return; const W = AV.W, P = AV.P; if (o.grp.parent !== W.ctx.group) { const a = P.yaw + .55, x = P.x - Math.sin(a) * 2.2, z = P.z - Math.cos(a) * 2.2; o.x = x; o.z = z; o.grp.position.set(x, W.surface(x, z) || P.y || 0, z); o.fade = 0; W.ctx.group.add(o.grp) } F.on = true; card() }) };
F.hide = function () { F.want = false; F.on = false; const o = F.obj; if (o && o.grp.parent) o.grp.parent.remove(o.grp); if ($('lucyCard')) card() };
F.toggle = () => F.on ? F.hide() : F.show();
AV.keymap = AV.keymap || {}; { const k0 = AV.keymap.KeyL; AV.keymap.KeyL = e => { if ((st() && !lila()) || F.on || (AV.S && AV.S.lucyAI)) { F.toggle(); return } if (k0) k0(e); else F.show() } }
function tickForm(dt) { const o = F.obj, W = AV.W, P = AV.P; if (!o || !F.on || !W || !o.grp.parent) return;
  if (o.grp.parent !== W.ctx.group) { o.grp.parent.remove(o.grp); F.on = false; return }
  if (AV.drive) { F.hide(); F._driveHid = true; return }
  const dx = P.x - o.x, dz = P.z - o.z, d = Math.hypot(dx, dz); let sp = 0;
  if (d > 14) { const a = P.yaw + .55; o.x = P.x - Math.sin(a) * 2.2; o.z = P.z - Math.cos(a) * 2.2 }   /* teleported / fell behind: step out of the phone again */
  else if (d > 2.4) { sp = Math.min(d > 5 ? 5.2 : 1.7, (d - 2.2) * 2.2); const nx = o.x + dx / d * sp * dt, nz = o.z + dz / d * sp * dt; if (W.surface(nx, nz) !== null) { o.x = nx; o.z = nz } }
  const ty = Math.atan2(dx, dz); let dy = ty - o.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; o.yaw += dy * Math.min(1, dt * 6);
  o.grp.position.set(o.x, W.surface(o.x, o.z) || 0, o.z); o.grp.rotation.y = o.yaw;
  if (o.walk) o.walk.timeScale = sp > .1 ? Math.min(1.6, .45 + sp * .38) : 0; o.mixer.update(dt);
  o.fade = Math.min(1, o.fade + dt * 1.5); const t = AV.now ? AV.now() : performance.now() / 1000;
  if (o.mat.emissive) o.mat.emissiveIntensity = .25 + .18 * Math.sin(t * 2.2) * (1 - (AV.S && AV.S.set && AV.S.set.reduceMotion ? 1 : 0)) + (1 - o.fade) * .8;
  o.ring.scale.setScalar(.85 + .15 * Math.sin(t * 3)); }

/* ---------- per frame ---------- */
let acc = 0;
const tick = dt => { if (!AV.running) return; attach(); tickForm(dt || .016); acc += dt || .016; if (acc < .25) return; acc = 0; const s = st();
  if (!s || s.done) { const d = $('lucyCard'); if (d) d.remove(); return }
  if (shownI !== s.i) begin(); if (!$('lucyCard')) card();
  const S = STEPS[s.i]; if (F._driveHid && !AV.drive) { F._driveHid = false; F.show() }
  if (okFlash > 0) { okFlash -= .25; if (okFlash <= 0) next(); return }
  if (S && !S.ok && S.done) { let d0 = false; try { d0 = S.done() } catch (e) { } if (d0) { okFlash = 1.6; card(); AV.audio && AV.audio.blip && AV.audio.blip(1760, .12, 'sine', .06) } else if (S.prog) { const g = document.querySelector('#lucyCard .lgoal b'); if (g) g.textContent = S.prog() } } };
(AV.frameFns = AV.frameFns || []).push(tick);
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); if (F.on || F.want) { F.on = false; const o = F.obj; if (o && o.grp.parent) o.grp.parent.remove(o.grp); setTimeout(() => { if (st() && !st().done) F.show() }, 1500) } } }

/* ---------- title screen: one demo button (replaces the Chiang Mai tour + Family demo) ---------- */
addEventListener('load', () => { const bN = $('bNew'); if (!bN || $('bLucy') || LW_AUTO()) return; for (const id of ['bTour', 'bFam']) { const b = $(id); if (b) b.remove() }
  const b = document.createElement('button'); b.id = 'bLucy'; b.textContent = '🐾 ' + tr('Gameplay demo with Lila', 'Demo de juego con Lila'); b.className = bN.className;
  b.title = tr('A separate demo save: Lila, your dachshund, walks you through how to play and succeed. Your real save is not touched.', 'Partida de demo aparte: Lila, tu perrita salchicha, te enseña a jugar y triunfar. Tu partida real no se toca.');
  b.style.cssText = 'background:linear-gradient(90deg,#17120e,#b06a32);color:#fff;border-color:#ffd28a'; bN.parentNode.insertBefore(b, bN); b.onclick = () => L.start() });
function LW_AUTO() { return /autotest/.test(location.hash) && !/lucy/.test(location.hash) }
/* ---------- Lucy, optional home AI (ApePhone app 🤖) ---------- */
L.PRICE = 2500;
L.app = function () { const S = AV.S, own = !!(S && S.lucyAI), p = AV.panel('cmp', '<h3>🤖 Lucy</h3><p>' + (own ? tr('Your home AI. She runs your homes, reminds you about rent, events and jobs, and can take human form to keep you company (L).', 'Tu IA de casa. Lleva tus casas, te recuerda alquileres, eventos y trabajos, y puede tomar forma humana para acompañarte (L).') : tr('Lucy is a home AI assistant for your ApePhone: she runs your homes, reminds you about rent, events and jobs, and can take human form to keep you company.', 'Lucy es una asistente de IA para tu ApePhone: lleva tus casas, te recuerda alquileres, eventos y trabajos, y puede tomar forma humana para acompañarte.')) + '</p><div class="lwBtns">' +
  (own ? '<button data-lu="form">' + (F.on ? tr('Back to the phone', 'Vuelve al teléfono') : tr('Take human form', 'Toma forma humana')) + '</button>' : '<button data-lu="buy">' + tr('Install Lucy · ', 'Instalar a Lucy · ') + L.PRICE + ' ¢</button>') + '<button data-close>' + tr('Close', 'Cerrar') + '</button></div>');
  const b = p.querySelector('[data-lu]'); if (b) b.onclick = () => { if (b.dataset.lu === 'buy') { if (!AV.txn(-L.PRICE, 'Lucy home AI')) return; S.lucyAI = { day: S.day }; if (AV.save) AV.save(); AV.toast('🤖 ' + tr('Lucy installed. Press L to call her.', 'Lucy instalada. Pulsa L para llamarla.')); AV.closePanel('cmp'); F.show() } else { AV.closePanel('cmp'); F.toggle() } } };
addEventListener('load', () => { const PH = AV.phone; if (PH && PH.APPS && !PH.APPS.find(a => a.id === 'lucy')) PH.APPS.splice(5, 0, { id: 'lucy', ic: '🤖', n: ['Lucy AI', 'Lucy IA'], go: () => { AV.closePanel('cmp'); L.app() }, out: true }) });
})(window.AV);

