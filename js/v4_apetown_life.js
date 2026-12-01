/* APEVERSE 4.0 - v4_apetown_life.js : MILESTONE D (gameplay) for the starting city.
   1) LIVES for Ape Town's named residents (AV.life, the system Chiang Mai uses): Zil, Luma, Pip, Sol, Kiko each get a job, what they do,
      money situation, interests, a personal goal, friends and a greeting; "💬 How's life?" in their talk, memories of what you did
      together, friends chatting when they meet, and they COME TO YOU at the right hour with paid jobs (Zil's rush hour, Sol's prep,
      Kiko's stall, Luma's gallery tour, Pip's welcome desk).
   2) LILA'S NOSE, a branching mission chain built on Lila (v4_lila.js) and the mission system (AV.mis):
        v4_lila_tag   (Pip)  Lila's lost tag: the lotus pond, Lila sniffs, Kiko has it - pay, haggle, or let Lila "sit pretty"
        v4_lila_band  (Sol)  lunch for the Stone Ape Band at the lotus stage - walk with Lila or take the scooter; the drummer wants fetch
        v4_dog_corner (Zil)  a business choice: invest 400 in "Lila's Corner" at Zil's Café (daily profit) OR become Ape Town's dog walker
                             (unlocks a repeatable paid job) OR say no (Zil remembers)
        v4_dogwalk    (Zil)  repeatable: walk the café's regulars' dogs on a three-stop loop with Lila
   Consequences are saved (S.v4) and change later lines, money and jobs.  Lila events feed the missions: lila_found, lila_pet, lila_fetch. */
'use strict';
(function (AV) {
const tr = AV.tr, L = (e, s) => [e, s], LF = AV.life, M = AV.mis;
const st = () => { const S = AV.S; S.v4 = S.v4 || {}; return S.v4 };
const lilaHere = () => !!(AV.lila && AV.lila.rig && AV.W && AV.lila.rig.root.parent === AV.W.ctx.group);

/* ---------- 1) lives ---------- */
if (LF && LF.def) LF.def('ape_town', {
  people: {
    zil: { job: L('Bartender, owner of Zil’s Café', 'Camarero, dueño del Café de Zil'), work: L('Drinks, gossip and the only espresso machine on this planet that never breaks. Well. Rarely.', 'Bebidas, cotilleos y la única cafetera de este planeta que nunca se rompe. Bueno. Casi nunca.'),
      money: L('Mornings pay the rent. Nights pay for my bad decisions.', 'Las mañanas pagan el alquiler. Las noches, mis malas decisiones.'), interests: [L('cocktails', 'los cócteles'), L('gossip', 'los cotilleos'), L('dogs (do not tell anyone)', 'los perros (no se lo digas a nadie)')],
      goal: L('A second bar on Astro-9. With a view of the rings.', 'Un segundo bar en Astro-9. Con vistas a los anillos.'), friends: ['sol', 'kiko'], hello: () => st().dogCorner ? L('Your dog’s corner made money again. I hate that I love it.', 'El rincón de tu perra volvió a dar dinero. Odio que me encante.') : L('You again. Sit. Coffee?', 'Tú otra vez. Siéntate. ¿Café?') },
    luma: { job: L('Gallery guide, Gallery Gardens', 'Guía de los Jardines Galería'), work: L('I walk people through the Living Paintings and tell them what the frames are dreaming.', 'Guío a la gente por las Pinturas Vivas y les cuento lo que sueñan los marcos.'),
      money: L('Enough for paint and tea.', 'Lo justo para pintura y té.'), interests: [L('painting', 'la pintura'), L('poetry', 'la poesía'), L('the waterfalls', 'las cascadas')], goal: L('Curate a show of Ztonedape’s new work.', 'Comisariar una exposición de la obra nueva de Ztonedape.'), friends: ['pip', 'sol'] },
    pip: { job: L('Greeter at La Finca', 'Anfitriona de La Finca'), work: L('Every visitor, every question, every lost tourist. That is me.', 'Cada visitante, cada pregunta, cada turista perdido. Esa soy yo.'),
      money: L('Tips are tiny but the views are huge.', 'Las propinas son pequeñas pero las vistas enormes.'), interests: [L('the waterfalls', 'las cascadas'), L('festivals', 'los festivales'), L('dogs', 'los perros')], goal: L('Run the Stoned Ape Carnival one year.', 'Organizar el Carnaval del Simio un año.'), friends: ['luma', 'kiko'],
      hello: () => st().tag ? L('Lila! With her tag! Look at her shine.', '¡Lila! ¡Con su chapa! Mira cómo brilla.') : L('Welcome, welcome! Need directions?', '¡Bienvenido! ¿Necesitas indicaciones?') },
    sol: { job: L('Cook, Vegan Café', 'Cocinera del Café Vegano'), work: L('Jackfruit, mushrooms, colours. If it grows, I cook it.', 'Yaca, setas, colores. Si crece, lo cocino.'), money: L('The garden pays in vegetables. The café pays in coins.', 'El huerto paga en verduras. El café, en monedas.'),
      interests: [L('gardening', 'la jardinería'), L('cooking', 'la cocina'), L('live music', 'la música en directo')], goal: L('A rooftop farm feeding the whole Music District.', 'Una granja en la azotea que alimente todo el Distrito Musical.'), friends: ['zil', 'luma'] },
    kiko: { job: L('Market trader, La Finca lane', 'Comerciante del mercado de La Finca'), work: L('Snacks, postcards, glow beads. Fixed prices, fair prices, loud prices.', 'Snacks, postales, abalorios. Precios fijos, justos y a gritos.'), money: L('Festival weeks I am rich. The rest, I am creative.', 'En semana de festival soy rico. El resto, creativo.'),
      interests: [L('bargaining jokes', 'los chistes de regateo'), L('festivals', 'los festivales'), L('gossip', 'los cotilleos')], goal: L('A real shop with a roof. And a sign. With lights.', 'Una tienda de verdad con techo. Y un letrero. Con luces.'), friends: ['zil', 'pip'] } },
  chat: (a, b, topic) => [[topic ? 'Did you hear about ' + topic + '?' : 'Busy day?', topic ? 'Everyone has. Everyone.' : 'Always, in Ape Town.'], ['That dachshund was here again.', 'Lila? She has better manners than you.'], ['Band at the lotus stage tonight?', 'Front row. As always.']],
  invites: [
    { id: 'v4_zil_rush', who: 'zil', ask: [7.5, 11], what: L('the morning rush at Zil’s Café', 'la hora punta de la mañana en el Café de Zil'), say: L('Morning rush, half the town wants coffee and my helper is asleep. Forty minutes behind the bar? 90 credits.', 'Hora punta: medio pueblo quiere café y mi ayudante duerme. ¿Cuarenta minutos en la barra? 90 créditos.'),
      yes: L('Apron on.', 'Delantal puesto.'), no: L('Not now, Zil.', 'Ahora no, Zil.'), job: { pay: 90, mins: 40, done: L('Thirty coffees, two spilled, nobody died. Zil pays you 90.', 'Treinta cafés, dos derramados, nadie murió. Zil te paga 90.') } },
    { id: 'v4_sol_prep', who: 'sol', ask: [10, 13], what: L('lunch prep at the Vegan Café', 'preparar el almuerzo en el Café Vegano'), say: L('Twenty kilos of jackfruit and only two hands. Help me prep for an hour? 110, and you eat first.', 'Veinte kilos de yaca y solo dos manos. ¿Me ayudas una hora? 110, y comes el primero.'),
      yes: L('Knife ready.', 'Cuchillo listo.'), job: { pay: 110, mins: 60, done: L('Chopped, marinated, plated. Sol pays you 110 and a taco.', 'Picado, marinado, emplatado. Sol te paga 110 y un taco.') } },
    { id: 'v4_kiko_stall', who: 'kiko', ask: [15, 18], what: L('minding Kiko’s stall', 'cuidar el puesto de Kiko'), say: L('I need to run to the station for stock. Watch the stall for half an hour? Keep 15 % of what you sell.', 'Tengo que correr a la estación a por género. ¿Vigilas el puesto media hora? Te quedas el 15 % de lo que vendas.'),
      yes: L('Go, I have got it.', 'Ve, yo me encargo.'), job: { pay: 70, mins: 30, done: L('You sold postcards, beads and a coconut. Kiko gives you 70.', 'Vendiste postales, abalorios y un coco. Kiko te da 70.') } },
    { id: 'v4_luma_tour', who: 'luma', ask: [13, 17], what: L('a gallery tour for a school group', 'una visita guiada para un colegio'), say: L('A school group is coming and my voice is gone. Lead the tour with me? I will whisper the stories. 80.', 'Viene un colegio y me he quedado sin voz. ¿Guías la visita conmigo? Yo te susurro las historias. 80.'),
      yes: L('I will be your voice.', 'Seré tu voz.'), job: { pay: 80, mins: 45, done: L('Twelve kids, eleven questions about the paintings, one about Lila. Luma pays you 80.', 'Doce niños, once preguntas sobre los cuadros, una sobre Lila. Luma te paga 80.') } },
    { id: 'v4_pip_desk', who: 'pip', ask: [9, 12], what: L('the welcome desk at La Finca', 'el mostrador de bienvenida de La Finca'), say: L('A tour bus! I can’t greet forty people alone. Help me for half an hour? 60 and eternal gratitude.', '¡Un autobús turístico! No puedo recibir a cuarenta personas sola. ¿Media hora? 60 y gratitud eterna.'),
      yes: L('Smile on.', 'Sonrisa puesta.'), job: { pay: 60, mins: 30, done: L('Forty welcomes, forty maps, one lost hat returned. Pip pays you 60.', 'Cuarenta bienvenidas, cuarenta mapas, un sombrero devuelto. Pip te paga 60.') } } ] });

/* ---------- 2) Lila's Nose: missions ---------- */
if (M && M.def) {
  M.def('v4_lila_tag', { w: 'ape_town', cat: 'friend', giver: 'pip', after: ['at_welcome'], req: () => lilaHere(), title: L('Lila’s lost tag', 'La chapa perdida de Lila'),
    blurb: L('Lila’s collar tag is missing. Pip saw something shiny near the lotus pond.', 'A Lila le falta la chapa del collar. Pip vio algo brillante junto al estanque de los lotos.'),
    offer: { say: L('Is that your dachshund? She is missing her tag! I saw something shiny by the lotus pond this morning…', '¿Es tu salchicha? ¡Le falta la chapa! Esta mañana vi algo brillante junto al estanque de los lotos…'), yes: L('Let’s go look.', 'Vamos a mirar.'), no: L('Later.', 'Luego.') },
    stages: [
      { k: 'go', x: 0, z: 56, r: 9, obj: L('Go to the lotus pond (south of the plaza)', 'Ve al estanque de los lotos (al sur de la plaza)') },
      { k: 'ev', ev: 'lila_found', n: 1, obj: L('Ask Lila to sniff it out (E near Lila → “Find something to do”)', 'Pide a Lila que lo busque (E junto a Lila → «Busca algo que hacer»)') },
      { k: 'talk', npc: 'kiko', obj: L('Lila followed the smell to Kiko’s stall: talk to Kiko', 'Lila siguió el olor hasta el puesto de Kiko: habla con Kiko'), nodes: {
        start: { say: L('A little tag with a paw on it? Fished it out of the pond this morning. Finder’s fee is 20, friend. Business is business.', '¿Una chapita con una huella? La saqué del estanque esta mañana. La tarifa del que encuentra es 20, amigo. Negocios son negocios.'), opts: [
          { t: L('Fair. Here are 20.', 'Justo. Aquí tienes 20.'), adv: true, end: true, do: c => { if (!AV.txn(-20, 'Kiko: finder’s fee')) return; st().tagPaid = 1 } },
          { t: L('Lila, sit pretty!', '¡Lila, sienta guapa!'), if: () => lilaHere(), go: 'pretty' },
          { t: L('Come on, it is her tag.', 'Venga, es su chapa.'), go: 'haggle' } ] },
        pretty: { say: L('…oh no. Not the eyes. Not the little paws. FINE. Free. Take it before I cry.', '…oh no. Los ojos no. Las patitas no. VALE. Gratis. Llévatela antes de que llore.'), opts: [
          { t: L('Thank you, Kiko!', '¡Gracias, Kiko!'), adv: true, end: true, aff: 2, do: c => { st().tagCharm = 1; if (AV.lila) { AV.lila.stay('sit', 4); AV.lila.pet() } } } ] },
        haggle: { say: L('Ten, then. And you tell everyone my stall is the best on the lane.', 'Diez, entonces. Y le dices a todo el mundo que mi puesto es el mejor de la calle.'), opts: [
          { t: L('Deal. Ten.', 'Trato. Diez.'), adv: true, end: true, aff: -1, do: () => { if (!AV.txn(-10, 'Kiko: finder’s fee (haggled)')) return; st().tagPaid = 1 } } ] } } } ],
    reward: { rep: 2 }, onDone: () => { st().tag = 1; AV.toast('🏷️ ' + tr('Lila wears her tag again. She looks very proud.', 'Lila vuelve a llevar su chapa. Parece muy orgullosa.')) }, next: ['v4_lila_band'] });

  M.def('v4_lila_band', { w: 'ape_town', cat: 'delivery', giver: 'sol', after: ['v4_lila_tag'], title: L('Lunch for the band', 'Almuerzo para la banda'),
    blurb: L('Sol has lunch boxes for the Stone Ape Band at the lotus stage. The drummer has heard about Lila.', 'Sol tiene almuerzos para la Stone Ape Band en el escenario del estanque. El batería ha oído hablar de Lila.'),
    stages: [
      { k: 'talk', npc: 'sol', obj: L('Pick up the lunch boxes from Sol', 'Recoge los almuerzos de Sol'), nodes: {
        start: { say: L('Five lunch boxes, still warm. The band rehearses at the lotus stage. How will you go?', 'Cinco almuerzos, aún calientes. La banda ensaya en el escenario del estanque. ¿Cómo vas a ir?'), opts: [
          { t: L('Walking, with Lila. She knows the way.', 'Andando, con Lila. Se sabe el camino.'), adv: true, end: true, do: c => { st().bandWalk = 1; AV.vibe && AV.vibe(4) } },
          { t: L('Scooter. Hot food, fast.', 'En moto. Comida caliente, rápido.'), adv: true, end: true, do: c => { st().bandWalk = 0 } } ] } } },
      { k: 'go', x: 0, z: 76, r: 9, obj: L('Bring the lunch to the lotus stage', 'Lleva el almuerzo al escenario del estanque') },
      { k: 'ev', ev: 'lila_fetch', n: 1, obj: L('The drummer wants to see Lila fetch: play fetch with her (E near Lila)', 'El batería quiere ver a Lila buscar la pelota: juega con ella (E junto a Lila)') } ],
    reward: { money: 90, rep: 3 }, onDone: () => { st().bandFriends = 1; AV.toast('🥁 ' + tr('The band cheers for Lila. You are on the guest list for tonight.', 'La banda aplaude a Lila. Estás en la lista de invitados de esta noche.')) }, next: ['v4_dog_corner'] });

  M.def('v4_dog_corner', { w: 'ape_town', cat: 'business', giver: 'zil', after: ['v4_lila_band'], title: L('A corner for Lila', 'Un rincón para Lila'),
    blurb: L('Since Lila started visiting, Zil’s Café is full of dog people. Zil has an idea. And an opinion.', 'Desde que Lila viene, el Café de Zil está lleno de gente con perros. Zil tiene una idea. Y una opinión.'),
    stages: [
      { k: 'talk', npc: 'zil', obj: L('Hear Zil out', 'Escucha a Zil'), nodes: {
        start: { say: L('Half my customers now bring dogs. A water bowl, a few cushions, treats on the counter: a dog corner. Named after your sausage. I need a partner.', 'La mitad de mis clientes ya traen perro. Un cuenco de agua, unos cojines, premios en la barra: un rincón para perros. Con el nombre de tu salchicha. Necesito un socio.'), opts: [
          { t: L('I’m in. Here are 400 for “Lila’s Corner”.', 'Me apunto. Aquí tienes 400 para «El Rincón de Lila».'), go: 'invest' },
          { t: L('No money, but I could walk your customers’ dogs.', 'Sin dinero, pero podría pasear los perros de tus clientes.'), go: 'walker' },
          { t: L('Not for me, Zil.', 'No es lo mío, Zil.'), go: 'no' } ] },
        invest: { say: L('Partners. Do not hug me. You get a share of the corner every morning.', 'Socios. No me abraces. Te llevas una parte del rincón cada mañana.'), opts: [
          { t: L('To Lila’s Corner!', '¡Por el Rincón de Lila!'), adv: true, end: true, do: () => { if (!AV.txn(-400, 'Investment: Lila’s Corner at Zil’s Café')) return; st().dogCorner = { day: AV.S.day, n: 0 } } } ] },
        walker: { say: L('Ape Town’s first dog walker. I will send you the regulars. Come by when you want a shift.', 'El primer paseador de perros de Ape Town. Te mandaré a los habituales. Pásate cuando quieras un turno.'), opts: [
          { t: L('Deal.', 'Trato.'), adv: true, end: true, aff: 1, do: () => { st().walker = 1 } } ] },
        no: { say: L('Your loss. The dog would have been a better partner anyway.', 'Tú te lo pierdes. La perra habría sido mejor socia de todos modos.'), opts: [
          { t: L('Probably.', 'Seguramente.'), adv: true, end: true, aff: -1, do: () => { st().cornerNo = 1 } } ] } } } ],
    reward: { rep: 4 }, next: ['v4_dogwalk'] });

  M.def('v4_dogwalk', { w: 'ape_town', cat: 'job', giver: 'zil', after: ['v4_dog_corner'], repeat: true, req: () => !!st().walker, title: L('Dog-walking shift', 'Turno de paseo de perros'),
    blurb: L('Three regulars’ dogs, one loop through Ape Town, Lila leading the pack.', 'Tres perros de los habituales, una vuelta por Ape Town, Lila a la cabeza.'),
    stages: [
      { k: 'go', x: 6, z: 92, r: 6, obj: L('Stop 1: La Finca gate', 'Parada 1: la entrada de La Finca') },
      { k: 'go', x: -28, z: 88, r: 6, obj: L('Stop 2: Kiko’s market lane', 'Parada 2: el mercado de Kiko') },
      { k: 'go', x: 0, z: 56, r: 8, obj: L('Stop 3: the lotus pond', 'Parada 3: el estanque de los lotos') },
      { k: 'ev', ev: 'lila_pet', n: 1, obj: L('Give Lila a well-earned pat (E near Lila)', 'Dale a Lila una caricia bien ganada (E junto a Lila)') } ],
    reward: { money: 75, rep: 1 } });
}

/* ---------- consequences that run every day ---------- */
let lastDay = null;
(AV.frameFns = AV.frameFns || []).push(() => { const S = AV.S; if (!S || !AV.running) return; if (lastDay === null) { lastDay = S.day; return } if (S.day === lastDay) return; lastDay = S.day;
  const c = st().dogCorner; if (c && c.paidDay !== S.day) { c.paidDay = S.day; c.n++; const pay = 35 + Math.min(40, c.n * 3) + (AV.fest && AV.fest.today && AV.fest.today() ? 30 : 0); AV.txn(pay, 'Lila’s Corner (Zil’s Café): your share'); AV.toast('🐾 ' + tr('Lila’s Corner earned you ' + pay + ' credits yesterday.', 'El Rincón de Lila te dio ' + pay + ' créditos ayer.')) } });
})(window.AV);
