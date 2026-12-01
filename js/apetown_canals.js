/* APEVERSE 3.1 M6 - apetown_canals.js : the CANAL QUARTER, a new connected neighbourhood for Ape Town (owner: "interconnected artistic
   neighbourhoods, jungle vegetation, canals, live bands, street vendors and distinctive architecture ... meaningful destinations rather
   than empty space").  Built on ground outside the old town's oval, reached through the JUNGLE GATE, a lantern-lit arch cut through the
   eastern bank (z = 0).  Nothing in the old town is moved.
     Jungle Avenue (x 124 - 172): paved, palms / banana / giant ferns both sides, festoons, vendor stalls with real menus.
     The canal (x 182 - 190, north-south): stone quays, three arched bridges (z -40, 0, 40), painted boats drifting.
     Canal houses: 24 narrow colourful houses on both banks (gables, balconies, shutters, plants, ground-floor shops), 12 businesses
     with real counters (café, records, kitchen, gallery, bar, clothing, lassi house, print studio, bakery, hostel, dispensary, noodles).
     Canal Square (east of the east bank, x 202 - 244): a live-band stage with lights, food trucks, benches, the crowd dancing at night.
   Walkable (surface + collisions), on the minimap (roads, places), with its own crowd (lite people + stand-ins) on its own walk graph.
   AV.canals = { stats, BIZ } */
'use strict';
(function (AV) {
const tr = AV.tr, TAU = Math.PI * 2;
const CN = AV.canals = { stats: {} };
const Y = .6, CX0 = 182, CX1 = 190, Z0 = -72, Z1 = 72, X0 = 121, X1 = 248, BRIDGES = [-40, 0, 40];
const inAnnex = (x, z) => x >= X0 && x <= X1 && z >= Z0 && z <= Z1;
const inGate = (x, z) => x >= 104 && x < X0 + 1 && Math.abs(z) <= 3.4;
const inCanal = (x, z) => x > CX0 && x < CX1 && z > Z0 + 2 && z < Z1 - 2 && !BRIDGES.some(b => Math.abs(z - b) < 2.6);
const BIZ = CN.BIZ = [   /* [side, z, name, kind, colour] side w = west bank (faces +x), e = east bank (faces -x) */
  ['w', -60, 'Lotus Leaf Café', 'cafe', 0x7ad8a8], ['w', -48, 'Canalside Records', 'shop', 0xff8ad8], ['w', -26, 'Bamboo Kitchen', 'restaurant', 0xffd84a], ['w', -14, 'Fungi Gallery', 'gallery', 0xb08aff],
  ['w', 14, 'Dub Barge Bar', 'bar', 0x4ac8ff], ['w', 26, 'Ape Threads', 'shop', 0xff6a3a], ['e', -60, 'Mango Lassi House', 'cafe', 0xffb04a], ['e', -48, 'Psy Print Studio', 'shop', 0x7aff8a],
  ['e', -26, 'Banana Bakery', 'bakery', 0xffe08a], ['e', 26, 'Moonlight Hostel', 'hostel', 0x9a7aff], ['e', 48, 'Green Leaf Dispensary', 'coffeeshop', 0x5ad86a], ['e', 60, 'Noodle Boat', 'food', 0xff5a7a]];
const PAL = [0xff8ad8, 0x7ad8ff, 0xffd84a, 0x9aff8a, 0xffa86a, 0xb08aff, 0xff6a8a, 0x6ad8c8, 0xf4e8c8, 0xd8a8ff];

function build(W) { const t0 = performance.now(), K = AV.kit, A = AV.arch, MT = A.mats(), BG = K.BG, M = K.M, B = { s: K.batch(), g: K.batch() }, ctx = W.ctx, rng = AV.rng(60606);
  const box = (b, mat, col, x0, x1, y0, y1, z0, z1, gl) => b.add(mat, BG.box, col, M((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0), gl);
  const col = (x0, x1, z0, z1) => W.cols.push([x0, x1, z0, z1]);
  /* walkable ground: wrap the world's surface */
  const s0 = W.surface; W.surface = (x, z) => inGate(x, z) ? Y : inAnnex(x, z) ? (inCanal(x, z) ? -.35 : Y) : s0(x, z); CN.surface0 = s0;
  /* ground: jungle green, paving on streets, the canal bed */
  box(B.s, MT.v, 0x3a7a3a, X0, CX0 - .3, 0, Y - .02, Z0, Z1); box(B.s, MT.v, 0x3a7a3a, CX1 + .3, X1, 0, Y - .02, Z0, Z1); box(B.s, MT.v, 0x3a7a3a, CX0 - .3, CX1 + .3, 0, Y - .02, Z0, Z0 + 2); box(B.s, MT.v, 0x3a7a3a, CX0 - .3, CX1 + .3, 0, Y - .02, Z1 - 2, Z1);   /* ground around the canal, not over it */
  box(B.s, MT.tile, 0xd8c8b0, 104, X0, 0, Y + .01, -3.4, 3.4); box(B.s, MT.tile, 0xd8c8b0, X0, 172, Y - .02, Y + .02, -3.2, 3.2);   /* gate + avenue paving */
  box(B.s, MT.tile, 0xe0d0b8, 172, CX0, Y - .02, Y + .02, Z0 + 2, Z1 - 2); box(B.s, MT.tile, 0xe0d0b8, CX1, 200, Y - .02, Y + .02, Z0 + 2, Z1 - 2);   /* quay streets */
  box(B.s, MT.tile, 0xe8d8c0, 210, 244, Y - .02, Y + .02, -14, 14); box(B.s, MT.tile, 0xe0d0b8, 200, 210, Y - .02, Y + .02, -3.2, 3.2);   /* Canal Square + its passage */
  box(B.s, MT.v, 0x203a40, CX0, CX1, -1.2, -.4, Z0 + 2, Z1 - 2);   /* canal bed */
  { const wm = K.water({ deep: 0x1a5a6a, shallow: 0x3ab0b8, sky: 0xc8b0ff, opacity: .9, iri: .22 }), w = new THREE.Mesh(new THREE.PlaneGeometry(CX1 - CX0, Z1 - Z0 - 4), wm); w.rotation.x = -Math.PI / 2; w.position.set((CX0 + CX1) / 2, .15, 0); ctx.group.add(w); CN.water = w }
  for (const x of [CX0, CX1]) { box(B.s, MT.stone, 0xb8a890, x - .3, x + .3, -.4, Y + .1, Z0 + 2, Z1 - 2); for (let z = Z0 + 3; z < Z1 - 2; z += 2.2) { if (BRIDGES.some(b => Math.abs(z - b) < 3)) continue; box(B.s, MT.shiny, 0x2a2a30, x - .05, x + .05, Y, Y + 1, z, z + .08) }   /* quay walls + railing posts */
    for (const [a, b2] of [[Z0 + 2, -42.6], [-37.4, -2.6], [2.6, 37.4], [42.6, Z1 - 2]]) { box(B.s, MT.shiny, 0x2a2a30, x - .05, x + .05, Y + .95, Y + 1.03, a, b2); col(x - .35, x + .35, a, b2) } }
  /* the Jungle Gate: an arch through the bank */
  for (const s of [-1, 1]) { box(B.s, MT.stone, 0x8a6a8a, 104, X0 + 1, 0, 6.2, s * 3.4, s * 5.6); col(104, X0 + 1, Math.min(s * 3.4, s * 5.6), Math.max(s * 3.4, s * 5.6)) }
  box(B.s, MT.stone, 0x9a7a9a, 104, X0 + 1, 5.4, 6.6, -5.6, 5.6); for (let x = 106; x < X0; x += 3) B.g.add(MT.v, BG.sph, [0xff8ad8, 0xffd84a, 0x7ad8ff][x % 3], M(x, 4.6, 0, .28, .36, .28), 1);
  ctx.sign('CANAL QUARTER', X0 + 1.4, 5.0, 0, Math.PI / 2, 4.6, '#ffd84a'); ctx.sign('CANAL QUARTER', 104.4, 5.0, 0, -Math.PI / 2, 4.6, '#ffd84a');
  /* jungle: palms, bananas, giant ferns, flowers (off the streets) */
  const palm = (x, z, h) => { B.s.add(MT.wood, BG.cyl, 0x7a5a3a, M(x, Y + h / 2, z, .22, h, .22)); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; B.s.add(MT.v, BG.cone, 0x2a8a3a, M(x + Math.cos(a) * 1.3, Y + h - .3, z + Math.sin(a) * 1.3, .45, 2.6, .12, Math.PI / 2 - .35, -a + Math.PI / 2, 0)) } W.circles.push([x, z, .35]) };
  const banana = (x, z) => { B.s.add(MT.v, BG.cyl, 0x6a8a3a, M(x, Y + 1.1, z, .14, 2.2, .14)); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; B.s.add(MT.v, BG.sph, 0x3aa84a, M(x + Math.cos(a) * .9, Y + 2.3, z + Math.sin(a) * .9, 1.1, .08, .38, 0, -a, .4)) } W.circles.push([x, z, .25]) };
  const fern = (x, z) => { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; B.s.add(MT.v, BG.sph, 0x2f7a3a, M(x + Math.cos(a) * .6, Y + .55, z + Math.sin(a) * .6, .9, .07, .3, 0, -a, .5)) } };
  const flower = (x, z) => B.g.add(MT.v, BG.sph, PAL[Math.floor(rng() * PAL.length)], M(x, Y + .35, z, .22, .22, .22), .4);
  const freeJ = (x, z) => !(Math.abs(z) < 5.5 && x < 175) && !(x > 160 && x < 212) && !(x >= 205 && Math.abs(z) < 18);
  for (let i = 0; i < 260; i++) { const x = X0 + 2 + rng() * (X1 - X0 - 4), z = Z0 + 2 + rng() * (Z1 - Z0 - 4); if (!freeJ(x, z)) continue; const r = rng(); if (r < .3) palm(x, z, 6 + rng() * 4); else if (r < .55) banana(x, z); else if (r < .85) fern(x, z); else flower(x, z) }
  /* Jungle Avenue: festoons + vendor stalls with menus */
  for (let x = 124; x <= 170; x += 1.1) for (const zz of [-2.8, 2.8]) B.g.add(MT.v, BG.sph, PAL[Math.round(x / 1.1) % PAL.length], M(x, Y + 4.1 - Math.abs(Math.sin(x / 5.5 * Math.PI)) * .45, zz, .08, .08, .08), 1);
  const VENDORS = [['Jackfruit chips', 'food'], ['Psychedelic tie-dye', 'shop'], ['Coconut stand', 'bar'], ['Crystal & incense', 'shop'], ['Jungle curry pot', 'food'], ['Kombucha bar', 'bar'], ['Banana pancakes', 'dessert'], ['Wood carvings', 'shop']];
  VENDORS.forEach(([nm, kind], i) => { const x = 130 + i * 5.2, s = i % 2 ? 1 : -1, z = s * 4.6, c = PAL[i % PAL.length]; box(B.s, MT.wood, 0x8a5a30, x - 1.3, x + 1.3, Y, Y + .95, z - .4 * s, z + .4 * s); for (const dx of [-1.2, 1.2]) B.s.add(MT.v, BG.cyl, 0xd8d8d8, M(x + dx, Y + 1.3, z + .5 * s, .04, 2.6, .04));
    B.s.add(MT.roof, BG.box, c, M(x, Y + 2.6, z + .2 * s, 3, .1, 1.9, s * .18, 0, 0)); col(x - 1.3, x + 1.3, Math.min(z - .4 * s, z + .4 * s), Math.max(z - .4 * s, z + .4 * s)); const v = { name: nm, kind };
    W.T.push({ x, z: z - 1.6 * s, r: 1.5, label: () => '🛍️ ' + nm + tr(' (Canal Quarter market)', ' (mercado del Barrio del Canal)'), fn: () => AV.LW && AV.LW.venueCounter ? AV.LW.venueCounter(v) : AV.toast(nm), canal: 1 }) });
  /* canal houses: narrow, colourful, gabled, with balconies, shutters, plants; a shop on the ground floor where listed */
  const house = (side, z0, z1, i) => { const fx = side === 'w' ? 1 : -1, xf = side === 'w' ? 172 : 200, xb = side === 'w' ? 162 - (i % 3) : 210 + (i % 3), x0 = Math.min(xf, xb), x1 = Math.max(xf, xb), h = 8 + (i * 7 % 5) + (i % 2) * 2, c = PAL[(i * 3) % PAL.length], zc = (z0 + z1) / 2, w = z1 - z0;
    box(B.s, MT.stucco, c, x0, x1, Y, Y + h, z0, z1); col(x0, x1, z0, z1);
    B.s.add(MT.roof, A.geo('hip'), [0x8a3a2a, 0x3a4a6a, 0x5a3a6a, 0x2a5a4a][i % 4], M((x0 + x1) / 2, Y + h + 1.2, zc, x1 - x0 + .4, 2.4, w + .3));
    for (let f = 1; f * 3 + 1 < h; f++) for (let k = 0; k < 2; k++) { const wz = z0 + w * (k + 1) / 3, wy = Y + f * 3 + .4; box(B.s, MT.v, 0x22283a, xf + fx * .02, xf + fx * .08, wy, wy + 1.5, wz - .5, wz + .5); box(B.s, MT.v, PAL[(i + f + k) % PAL.length], xf + fx * .05, xf + fx * .12, wy, wy + 1.5, wz - .85, wz - .55); box(B.s, MT.v, PAL[(i + f + k) % PAL.length], xf + fx * .05, xf + fx * .12, wy, wy + 1.5, wz + .55, wz + .85) }
    if (i % 2 === 0) { const by = Y + 3.4; box(B.s, MT.wood, 0x6a4a2a, xf, xf + fx * 1.1, by, by + .12, zc - w * .35, zc + w * .35); box(B.s, MT.shiny, 0x2a2a30, xf + fx * 1.05, xf + fx * 1.1, by, by + 1, zc - w * .35, zc + w * .35); for (let k = 0; k < 3; k++) B.g.add(MT.v, BG.sph, PAL[(i + k) % PAL.length], M(xf + fx * .8, by + .35, zc - w * .25 + k * w * .25, .22, .22, .22), .3) }
    box(B.s, MT.wood, 0x4a2a1a, xf + fx * .02, xf + fx * .1, Y, Y + 2.3, zc - .55, zc + .55); };
  for (const side of ['w', 'e']) { let i = side === 'w' ? 0 : 50; for (let z = Z0 + 4; z < Z1 - 4;) { const w = 5 + (i * 13 % 3); if (Math.abs(z + w / 2) < 6) { z = 6; continue } if (side === 'e' && z + w > -4 && z < 4) { z = 4; continue } house(side, z, z + w, i++); z += w + .25 } }
  /* businesses: shop sign + counter at the door of the house nearest each listed spot */
  BIZ.forEach(([side, z, nm, kind, c]) => { const fx = side === 'w' ? 1 : -1, xf = side === 'w' ? 172 : 200, v = { name: nm, kind };
    ctx.sign(nm, xf + fx * .25, Y + 2.9, z, side === 'w' ? Math.PI / 2 : -Math.PI / 2, 2.8, '#' + c.toString(16).padStart(6, '0'));
    box(B.s, MT.dbl, c, xf + fx * .05, xf + fx * 1.6, Y + 2.45, Y + 2.55, z - 1.4, z + 1.4);   /* awning */
    W.T.push({ x: xf + fx * 1.6, z, r: 1.8, label: () => ({ cafe: '☕ ', shop: '🛍️ ', restaurant: '🍽️ ', gallery: '🖼️ ', bar: '🍹 ', bakery: '🥐 ', hostel: '🛏️ ', coffeeshop: '🌿 ', food: '🍜 ' })[kind] + nm, fn: () => AV.LW && AV.LW.venueCounter ? AV.LW.venueCounter(v) : AV.toast(nm), canal: 1 });
    (W.places = W.places || []).push({ id: 'canal_' + nm.toLowerCase().replace(/[^a-z]+/g, '_'), name: [nm, nm], x: xf + fx * 2, z, yaw: side === 'w' ? -Math.PI / 2 : Math.PI / 2 }) });
  /* bridges: arched walkways */
  for (const bz of BRIDGES) { for (let k = 0; k <= 8; k++) { const x = CX0 - 1 + k * (CX1 - CX0 + 2) / 8, y = Y + Math.sin(k / 8 * Math.PI) * .9; box(B.s, MT.wood, 0xa8704a, x - .55, x + .55, y - .15, y, bz - 2.2, bz + 2.2) } for (const s of [-1, 1]) for (let k = 0; k <= 8; k++) { const x = CX0 - 1 + k * (CX1 - CX0 + 2) / 8, y = Y + Math.sin(k / 8 * Math.PI) * .9; B.s.add(MT.shiny, BG.cyl, 0xff8ad8, M(x, y + .5, bz + s * 2.15, .04, 1, .04)) } }
  { const s1 = W.surface; W.surface = (x, z) => { for (const bz of BRIDGES) if (x > CX0 - 1.2 && x < CX1 + 1.2 && Math.abs(z - bz) < 2.2) return Y + Math.sin(Math.max(0, Math.min(1, (x - CX0 + 1) / (CX1 - CX0 + 2))) * Math.PI) * .9; return s1(x, z) } }
  /* Canal Square: stage, lights, food trucks, benches */
  box(B.s, MT.wood, 0x3a2a4a, 236, 244, Y, Y + 1, -7, 7); col(236, 244, -7, 7); for (const z of [-6.6, 6.6]) B.s.add(MT.shiny, BG.cyl, 0x2a2a30, M(240, Y + 3.2, z, .12, 4.4, .12)); box(B.s, MT.shiny, 0x2a2a30, 239.8, 240.2, Y + 5.3, Y + 5.5, -6.8, 6.8);
  const beams = []; for (let k = 0; k < 4; k++) { const m = new THREE.MeshBasicMaterial({ color: PAL[k * 2], transparent: true, opacity: .18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); m.userData.lin = 1; const b = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.6, 16, 1, true), m); b.position.set(239.5, Y + 3.2, -4.5 + k * 3); b.rotation.z = -.25; ctx.group.add(b); beams.push(b) }
  ctx.sign('CANAL SQUARE · LIVE', 244.2, Y + 6.6, 0, -Math.PI / 2, 5.2, '#ff8ad8');
  for (const [x, z, c, nm, kind] of [[214, -11, 0xffd84a, 'Taco Truck "Ape-Ritivo"', 'food'], [222, 11, 0xff6a8a, 'Frozen Fruit Truck', 'dessert'], [228, -11, 0x7ad8ff, 'Dub Coffee Van', 'cafe']]) { box(B.s, MT.shiny, c, x - 2, x + 2, Y + .5, Y + 2.8, z - 1.1, z + 1.1); col(x - 2, x + 2, z - 1.1, z + 1.1); const v = { name: nm, kind }; W.T.push({ x, z: z + (z < 0 ? 1.9 : -1.9), r: 1.6, label: () => '🚚 ' + nm, fn: () => AV.LW && AV.LW.venueCounter ? AV.LW.venueCounter(v) : AV.toast(nm), canal: 1 }) }
  for (const [x, z] of [[214, 4], [220, -4], [226, 5], [218, 12.5]]) { box(B.s, MT.wood, 0x8a5a30, x - 1, x + 1, Y + .4, Y + .5, z - .3, z + .3) }
  /* painted boats drifting along the canal */
  const boats = []; for (let k = 0; k < 3; k++) { const g = new THREE.Group(), bm = new THREE.MeshStandardMaterial({ color: PAL[k * 3 + 1], roughness: .6 }); bm.userData.noFreeze = true; const hull = new THREE.Mesh(BG.box, bm); hull.scale.set(1.6, .5, 4.2); hull.position.y = .25; g.add(hull); ctx.group.add(g); boats.push({ g, z: -60 + k * 45, v: (k % 2 ? -1 : 1) * 1.1 }) }
  ctx.upd.push((dt, t) => { for (const b of boats) { b.z += b.v * dt; if (b.z > 64 || b.z < -64) b.v = -b.v; b.g.position.set(CX0 + 4, .25 + Math.sin(t * 1.4 + b.z) * .05, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI } const h = (AV.S.time / 60) % 24, on = h >= 18 || h < 2; for (const b of beams) b.visible = on && !(AV.S.set && AV.S.set.reduce && false) });
  /* the band's sound: at night near Canal Square, your Jungle Dub album plays from the stage (positional), the town's music comes back when you leave */
  { let mine = null, prev = null; const STG = { x: 240, y: Y + 2.2, z: 0 }; ctx.upd.push(() => { const Wc = AV.W; if (!Wc || Wc.id !== 'ape_town') return; const h = (AV.S.time / 60) % 24, want = (h >= 18 || h < 2) && Math.hypot(AV.P.x - STG.x, AV.P.z - STG.z) < 55;
      if (want && !mine) { prev = Wc.music || false; mine = { playlist: (AV.MUSIC || {}).jungle_dub ? 'jungle_dub' : 'stone_ape_band', pos: STG, bed: .18 }; Wc.music = mine; AV.audio && AV.audio.setWorld && AV.audio.setWorld(Wc); CN.stats.music = mine.playlist }
      else if (!want && mine) { if (Wc.music === mine) { Wc.music = prev || undefined; AV.audio && AV.audio.setWorld && AV.audio.setWorld(Wc) } mine = null; prev = null; CN.stats.music = null } }); ctx.leave.push(() => { mine = null; prev = null }) }
  B.s.flush(ctx); B.g.flush(ctx, { noShadow: true });
  /* walk graph + crowd */
  const nodes = [], edges = [], chain = pts => { let prev = null, first = nodes.length; for (const p of pts) { const id = nodes.length; nodes.push(p); if (prev != null) edges.push([prev, id]); prev = id } return first };
  const av = chain([[110, 0], [124, 0], [136, 1.5], [150, -1.5], [164, 0], [176, 0]]), qw = chain([[176, -68], [176, -40], [176, -20], [176, 0], [176, 20], [176, 40], [176, 68]]), qe = chain([[195, -68], [195, -40], [195, -20], [195, 0], [195, 20], [195, 40], [195, 68]]), sq = chain([[205, 0], [214, 0], [222, -6], [230, 0], [222, 7], [214, 0]]);
  edges.push([av + 5, qw + 3], [qw + 1, qe + 1], [qw + 3, qe + 3], [qw + 5, qe + 5], [qe + 3, sq], [sq + 5, sq + 1]);
  const NAV = AV.city.nav(nodes, edges), crowd = AV.city.crowd(ctx), lr = AV.rng(70707), q = ctx.q != null ? ctx.q : 1, VS = ['man', 'woman', 'tourist', 'woman', 'man', 'tourist'];
  for (let i = 0; i < [24, 45, 70][q]; i++) { const n0 = nodes[lr() * nodes.length | 0]; crowd.add({ lite: true, rng: lr, v: VS[i % 6], x: n0[0], z: n0[1], y: Y, nav: NAV, idleProb: .25 }) }
  const night = []; for (let i = 0; i < [10, 20, 30][q]; i++) night.push(crowd.add({ lite: true, rng: lr, v: VS[i % 6], x: 226 + lr() * 8, z: -9 + lr() * 18, y: Y, yaw: Math.PI / 2, mode: lr() < .7 ? 'dance' : 'idle' }));
  const band = [crowd.add({ v: 'drummer', x: 241, z: -1.5, y: Y + 1, yaw: -Math.PI / 2, mode: 'drum' }), crowd.add({ v: 'man', x: 240.5, z: 2, y: Y + 1, yaw: -Math.PI / 2, mode: 'dance' })];
  VENDORS.forEach((_, i) => crowd.add({ lite: true, rng: lr, v: VS[i % 6], x: 130 + i * 5.2, z: (i % 2 ? 1 : -1) * 5.5, y: Y, yaw: i % 2 ? Math.PI : 0, mode: 'idle' }));
  crowd.build(); { let vt = 0; const vis = () => { const h = (AV.S.time / 60) % 24, on = h >= 18 || h < 2; night.forEach(w => w.vis = on); band.forEach(w => w.vis = on) }; vis(); ctx.upd.push(dt => { vt -= dt; if (vt <= 0) { vt = 3; vis() } }) } CN.crowd = crowd;
  /* map: roads + places; the minimap rebuilds its base to include the quarter */
  W.mapRoads = (W.mapRoads || []).concat([[104, 0, 176, 0, 6.4], [177, -70, 177, 70, 9], [195, -70, 195, 70, 9], [176, -40, 196, -40, 4], [176, 0, 210, 0, 5], [176, 40, 196, 40, 4]]);
  W.places.push({ id: 'canal_gate', name: ['Jungle Gate → Canal Quarter', 'Puerta de la Jungla → Barrio del Canal'], x: 108, z: 0, yaw: -Math.PI / 2 }, { id: 'canal_square', name: ['Canal Square (live music)', 'Plaza del Canal (música en directo)'], x: 226, z: 0, yaw: -Math.PI / 2 });
  if (AV.minimap) AV.minimap.base = null;
  CN.stats = { ms: Math.round(performance.now() - t0), houses: W.cols.length, biz: BIZ.length + VENDORS.length + 3, people: crowd.list.length, area: (X1 - X0) * (Z1 - Z0) };
}
/* the old town's horizon peaks stood where the quarter now is: push those out behind it */
if (AV.arch) AV.arch.mountainsPush = (ctx, x, z) => ctx && ctx.id === 'ape_town' && x > 130 && Math.abs(z) < 130 ? [x + 90, z * 1.1] : null;
const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); if (!W || W.id !== 'ape_town' || W.__canals || !W.ctx) return; W.__canals = true; try { build(W) } catch (e) { console.warn('canal quarter failed', e); CN.stats.err = String(e && e.stack || e).slice(0, 300) } };
})(window.AV);
