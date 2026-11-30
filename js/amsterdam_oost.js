/* APEVERSE 3.2 - amsterdam_oost.js : AMSTERDAM EAST - the city doubles in size, following the owner's illustrated master map.
   world_amsterdam.js asks AMS.extSurf first (everything east of the old edge, x > 92) and calls AMS.oost(ctx) to build it.
   1 m = 1 m, north is -z.  Layout (not a survey of the real city):
     Prins Hendrikkade (main road, east from Stationsplein) -> the Oosterdok with Het Wetenschapsschip (a green ship-shaped science
       museum on a pier, rooftop deck)
     Amstelstraat (east from Dam) -> Rembrandtplein (nightlife square: statue, terraces, neon clubs, Club De Wolk walk-in, a coffeeshop)
       -> the Blauwbrug over the AMSTEL (a real river with quays) -> Plantage
     the Magere Brug (white wooden drawbridge with its balance beams, lit at night), the Hogesluis and the Ceintuurbaan bridge
     DE PLANTAGE: Dierentuin De Plantage (a zoo: ticket gate, giraffes, elephants, flamingo pond, gorilla island, aquarium hall, zoo
       café), the Hortus glass house, the Nieuwe Herengracht
     DE PIJP (south of the Singelgracht): grid of brick rows, the Cuypmarkt (stalls you buy from), Brouwerij De Rode Ster (brewery
       tour), Sarphatipark
     OOST: Oosterpark (pond, bandstand), Oostpoort food hall
     OOSTELIJKE DOCKLANDS: two piers of modern blocks in the IJ, De Walvis (a whale-shaped block), the red Pythonbrug,
       the Smoke & Tea Lounge
   Every business is fictional.  All new streets are in mapRoads, so traffic, police and street jobs reach them (gta_streets.js).
   AMS.EX = { roads, places, nav } */
'use strict';
(function (AV) {
const tr = AV.tr, L = (e, s) => [e, s], say = a => tr(a[0], a[1]), TAU = Math.PI * 2;
const AMS = AV.amsterdam; if (!AMS) return;
const I = (id, o) => { if (!AV.ITEMS[id]) AV.ITEMS[id] = o };
I('nl_rodester', { n: L('De Rode Ster lager', 'Cerveza De Rode Ster'), cat: 'drink', ic: '🍺', use: 'drink', fx: { type: 'drink', amt: .3 }, model: 'bottle', col: 0x2a7a2a, price: 5, say: L('Brewed four streets away. Cold, crisp, a little bit smug.', 'Hecha a cuatro calles. Fría, limpia y un poco presumida.') });
I('nl_haring', { n: L('Raw herring with onions', 'Arenque crudo con cebolla'), cat: 'food', ic: '🐟', use: 'eat', model: 'bowl', col: 0xb8c0c8, price: 4, say: L('Hold it by the tail, head back, bite. Very Dutch.', 'Por la cola, cabeza atrás, mordisco. Muy holandés.') });
I('nl_poffertjes', { n: L('Poffertjes (powdered sugar)', 'Poffertjes (azúcar glas)'), cat: 'food', ic: '🥞', use: 'eat', model: 'bowl', col: 0xe8c890, price: 4, say: L('Tiny fluffy pancakes drowning in butter and sugar.', 'Mini tortitas esponjosas ahogadas en mantequilla y azúcar.') });
I('nl_kibbeling', { n: L('Kibbeling with garlic sauce', 'Kibbeling con salsa de ajo'), cat: 'food', ic: '🍤', use: 'eat', model: 'bowl', col: 0xd8a050, price: 5, say: L('Battered cod bites, hot from the fryer.', 'Bocados de bacalao rebozado, recién fritos.') });
I('nl_zoopass', { n: L('Zoo day pass (De Plantage)', 'Entrada del zoo (De Plantage)'), cat: 'misc', ic: '🎟', use: 'none', model: 'card', col: 0x3a8a4a, price: 16 });

const WY = -1.4, XE = 600, ZS = 372;
/* water: the Oosterdok (opens to the IJ), the Amstel, the Singelgracht east, the Nieuwe Herengracht, park + zoo ponds */
const WAT = [[120, 262, -190, -153], [300, 326, -120, 371], [122, 300, 134, 148], [326, 520, -120, -106], [440, 470, 40, 62], [400, 430, 280, 300], [214, 232, 284, 297]];
/* bridges: [x0, x1, z0, z1, axis ('x' = deck runs along x), rise] */
const BRG = [[294, 332, -28, -16, 'x', .9], [294, 332, 47, 53, 'x', 1.6], [294, 332, 149, 161, 'x', .8], [294, 332, 243, 257, 'x', .8], [331, 341, -126, -100, 'z', .7], [415, 425, -126, -100, 'z', .7], [145, 155, 128, 154, 'z', .7], [175, 185, 128, 154, 'z', .7], [245, 255, 128, 154, 'z', .7], [447, 453, -270, -242, 'z', 3.2], [200, 212, -158, -150, 'z', .2]];
const PIERS = [[540, 600, -336, -150], [380, 540, -300, -268], [380, 540, -244, -212], [180, 232, -186, -153]];   /* docklands land strip + two piers + the science ship pier */
const inW = (x, z) => WAT.some(w => x > w[0] && x < w[1] && z > w[2] && z < w[3]);
function brY(x, z) { for (const b of BRG) if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) { const t = b[4] === 'x' ? (x - (b[0] + b[1]) / 2) / ((b[1] - b[0]) / 2) : (z - (b[2] + b[3]) / 2) / ((b[3] - b[2]) / 2); return .05 + b[5] * (1 - t * t) } return null }
const dom = (x, z) => z < -190 ? x >= 360 && x <= XE && z >= -336 : z <= ZS && x <= XE && (z < 116 ? x > 92 : x > 122);
const onPier = (x, z) => PIERS.some(p => x > p[0] && x < p[1] && z > p[2] && z < p[3]);
AMS.extSurf = (x, z) => { if (!dom(x, z)) return undefined; const b = brY(x, z); if (b !== null) return b; if (onPier(x, z)) return 0; if (z < -190 || inW(x, z)) return null; return 0 };
AMS.extWater = WAT;

/* ---------- signs (canvas atlas, same kit as the other districts) ---------- */
const neon = (top, sub, bg, c1, c2) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.shadowColor = c1; g.shadowBlur = 18; g.strokeStyle = c1; g.lineWidth = 4; AMS.kit.rr(g, 8, 8, w - 16, h - 16, 14); g.stroke(); g.fillStyle = c1; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = h * .46; do { g.font = 'bold ' + fs + 'px Impact, Arial Black'; fs -= 2 } while (g.measureText(top).width > w - 40 && fs > 10); g.fillText(top, w / 2, sub ? h * .42 : h / 2); if (sub) { g.shadowColor = c2; g.fillStyle = c2; g.font = 'italic ' + (h * .2) + 'px Georgia'; g.fillText(sub, w / 2, h * .78) } };
const board = (top, sub, bg, fg) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = h * .42; do { g.font = 'bold ' + fs + 'px Georgia'; fs -= 2 } while (g.measureText(top).width > w - 30 && fs > 10); g.fillText(top, w / 2, sub ? h * .4 : h / 2); if (sub) { g.font = (h * .2) + 'px Georgia'; g.fillText(sub, w / 2, h * .76) } };
const SIGNS = [['o_wolk', 512, 128, neon('CLUB DE WOLK', 'house · techno · till 5', '#0a0612', '#ff4ad2', '#4ad8ff')], ['o_tulp', 512, 128, neon('DE GROENE TULP', 'coffeeshop · 18+', '#06120a', '#7aff6a', '#ffd23a')], ['o_neonv', 512, 128, neon('NEONVLINDER', 'cocktails', '#100616', '#ffd23a', '#ff4ad2')], ['o_oor', 512, 128, neon("REMBRANDT'S OOR", 'live jazz · bar', '#160a06', '#ff9a3a', '#ffffff')],
  ['o_schip', 1024, 160, board('HET WETENSCHAPSSCHIP', 'science museum · rooftop deck', '#1a4a3a', '#f0e8c0')], ['o_zoo', 1024, 200, board('DIERENTUIN DE PLANTAGE', 'zoo · est. 1838 · open daily', '#2a4a1a', '#f4e8b8')], ['o_ster', 1024, 200, neon('★ BROUWERIJ DE RODE STER ★', 'brewery tours daily', '#1a0606', '#ff2a2a', '#ffffff')],
  ['o_cuyp', 1024, 140, board('CUYPMARKT', 'daily market · since 1905', '#1a2a4a', '#ffd23a')], ['o_smoke', 512, 128, neon('SMOKE & TEA', 'lounge · docklands', '#0a1010', '#4ad8ff', '#7aff6a')], ['o_poort', 512, 128, board('OOSTPOORT', 'food hall', '#3a1a10', '#f4e0c0')], ['o_hortus', 512, 128, board('HORTUS GLASHUIS', 'tropical glasshouse', '#1a3a2a', '#e8f4e0')],
  ['o_walvis', 512, 128, board('DE WALVIS', 'apartments', '#2a3a4a', '#ffffff')], ['o_sarphati', 512, 128, board('SARPHATIPARK', '', '#1a3a1a', '#f0f0e0')], ['o_ooster', 512, 128, board('OOSTERPARK', '', '#1a3a1a', '#f0f0e0')], ['o_mager', 512, 128, board('MAGERE BRUG', '', '#f4f4f0', '#1a1a1a')]];
const ASP = {}; for (const s of SIGNS) ASP[s[0]] = s[1] / s[2];

AMS.oost = function (ctx, E) {
  const K = AV.kit, BG = K.BG, KI = AMS.kit, rng = ctx.rng, cols = ctx.cols, grp = ctx.group, q = ctx.q || 0, S = AV.S;
  const CH = {}; let C = null; const chunk = n => C = CH[n] || (CH[n] = { P: [], Gl: [] });
  const box = (hex, x0, x1, y0, y1, z0, z1, gl) => (gl ? C.Gl : C.P).push([BG.box, hex, K.M((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), gl ? 1 : 0]);
  const part = (geo, hex, m, gl) => (gl ? C.Gl : C.P).push([geo, hex, m, gl ? 1 : 0]);
  const Q = [], sign = (k, x, y, z, w, h, ry) => Q.push({ k, x, y, z, w, h, ry }), SG = {};
  const out = { roads: [], places: [], nav: [], spots: {}, lots: {} }, PL = (id, en, es, x, z, yaw) => out.places.push([id, en, es, x, z, yaw || 0]);
  const STY = ['cornice', 'neck', 'step', 'bell', 'cornice', 'spout', 'cornice'];
  const RES = [];   /* reserved rectangles: no rows of houses here */
  const res = (x0, x1, z0, z1) => RES.push([x0, x1, z0, z1]);
  /* ---------- roads (all axis-aligned) ---------- */
  const R = [[60, -136, 92, -143, 12], [92, -143, 600, -143, 12], [45, -22, 600, -22, 10], [120, 155, 600, 155, 10], [122, 250, 520, 250, 12], [122, 320, 296, 320, 8], [292, -143, 292, 372, 8], [336, -143, 336, 372, 8],
    [150, 155, 150, 372, 8], [180, -22, 180, 155, 8], [200, 155, 200, 372, 8], [250, -143, 250, 372, 8], [380, 155, 380, 372, 8], [460, 155, 460, 372, 8], [420, -143, 420, 155, 8], [524, -143, 524, 372, 8], [130, -143, 130, -22, 8],
    [570, -143, 570, -330, 10], [570, -284, 430, -284, 8], [570, -228, 392, -228, 8], [336, 0, 520, 0, 10]];
  for (const r of R) out.roads.push(r);
  const onRoad = (x0, x1, z0, z1, pad) => R.some(r => { if (r[0] !== r[2] && r[1] !== r[3]) return false; const hw = r[4] / 2 + (pad == null ? 2.4 : pad), hx = r[1] === r[3], rx0 = hx ? Math.min(r[0], r[2]) : r[0] - hw, rx1 = hx ? Math.max(r[0], r[2]) : r[0] + hw, rz0 = hx ? r[1] - hw : Math.min(r[1], r[3]), rz1 = hx ? r[1] + hw : Math.max(r[1], r[3]); return x1 > rx0 && x0 < rx1 && z1 > rz0 && z0 < rz1 });
  const hitsWater = (x0, x1, z0, z1) => WAT.some(w => x1 > w[0] - 2 && x0 < w[1] + 2 && z1 > w[2] - 2 && z0 < w[3] + 2);
  const blocked = (x0, x1, z0, z1) => RES.some(r => x1 > r[0] && x0 < r[1] && z1 > r[2] && z0 < r[3]) || hitsWater(x0, x1, z0, z1) || !dom(x0, z0) || !dom(x1, z1) || !dom(x0, z1) || !dom(x1, z0);

  /* ---------- reserved: squares, parks, zoo, landmarks, venue lots ---------- */
  res(146, 216, -17, 36);                    /* Rembrandtplein */
  res(346, 512, 6, 140);                     /* zoo */
  res(340, 412, -100, -30);                  /* Hortus */
  res(206, 246, 258, 314);                   /* Sarphatipark */
  res(386, 456, 162, 244); res(386, 456, 256, 336);   /* Oosterpark (both halves of the Ceintuurbaan) */
  res(124, 296, 184, 200);                   /* Cuypmarkt street */
  res(256, 286, 160, 190);                   /* brewery */
  res(96, 300, -153, -149);                  /* Oosterdok quay edge */
  const LOTS = { wolk: [198, 48], tulp: [226, 48], oor: [140, 56], poort: [490, 344], smoke: [586, -262], zoocafe: [480, 120], pijp: [176, 286] };
  for (const k in LOTS) { const [x, z] = LOTS[k]; res(x - 9, x + 9, z - 8, z + 8); out.lots[k] = LOTS[k] }

  /* ---------- ground: klinker paving with holes for the water, asphalt roads, red bike lanes ---------- */
  { const kc = document.createElement('canvas'); kc.width = kc.height = 256; const g = kc.getContext('2d'); g.fillStyle = '#6a4a3c'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 32) { const o = (y / 16) % 2 ? 16 : 0; g.fillStyle = ['#7a5444', '#6e4c3e', '#83594a', '#744e40'][(x + y * 3) % 4 === 0 ? 0 : ((x * 7 + y) >> 4) % 4]; g.fillRect(x + o + 1, y + 1, 30, 14) }
    const tex = new THREE.CanvasTexture(kc); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1 / 8, 1 / 8); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    const sh = new THREE.Shape([[92, -190], [120, -190], [120, -153], [262, -153], [262, -190], [600, -190], [600, 372], [122, 372], [122, 116], [92, 116]].map(p => new THREE.Vector2(p[0], -p[1])));
    for (const w of WAT) { if (w[2] < -189) continue; const hl = new THREE.Path([[w[0], w[2]], [w[1], w[2]], [w[1], w[3]], [w[0], w[3]]].map(p => new THREE.Vector2(p[0], -Math.min(372, p[1])))); sh.holes.push(hl) }
    const gg = new THREE.ShapeGeometry(sh); gg.rotateX(-Math.PI / 2); const uv = gg.attributes.uv, pa = gg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pa.getX(i), pa.getZ(i)); const gm = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ map: tex, roughness: .88 })); gm.material.userData.lin = 1; gm.position.y = -.012; gm.receiveShadow = true; gm.name = 'ams_o_ground'; grp.add(gm);
    /* the Oosterdok cut-out at the north edge (the shape starts at -190): paint the dock water area over with water below */
  }
  chunk('o_roads');
  for (const r of R) { const hx = r[1] === r[3], w = r[4]; if (!hx && r[0] !== r[2]) { /* the short diagonal link from Stationsplein */ const dx = r[2] - r[0], dz = r[3] - r[1], l = Math.hypot(dx, dz); part(BG.box, 0x3a3a3e, K.M((r[0] + r[2]) / 2, .02, (r[1] + r[3]) / 2, w, .04, l, 0, Math.atan2(dx, dz), 0)); continue }
    const x0 = Math.min(r[0], r[2]), x1 = Math.max(r[0], r[2]), z0 = Math.min(r[1], r[3]), z1 = Math.max(r[1], r[3]);
    /* split around water so the asphalt never floats over a canal (bridges carry their own deck) */
    const segs = []; if (hx) { let a = x0; for (const wt of WAT.filter(wt => r[1] > wt[2] && r[1] < wt[3] && wt[1] > x0 && wt[0] < x1).sort((p, q2) => p[0] - q2[0])) { if (wt[0] > a) segs.push([a, wt[0] - .5]); a = wt[1] + .5 } if (a < x1) segs.push([a, x1]); for (const [a2, b2] of segs) { box(0x3a3a3e, a2, b2, 0, .03, r[1] - w / 2, r[1] + w / 2); if (w >= 10) { box(0xa83a2a, a2, b2, 0, .035, r[1] + w / 2 - 1.8, r[1] + w / 2); box(0xa83a2a, a2, b2, 0, .035, r[1] - w / 2, r[1] - w / 2 + 1.8) } for (let x = a2 + 2; x < b2 - 2; x += 6) box(0xe8e8e0, x, x + 3, .03, .04, r[1] - .08, r[1] + .08) } }
    else { let a = z0; for (const wt of WAT.filter(wt => r[0] > wt[0] && r[0] < wt[1] && wt[3] > z0 && wt[2] < z1).sort((p, q2) => p[2] - q2[2])) { if (wt[2] > a) segs.push([a, wt[2] - .5]); a = wt[3] + .5 } if (a < z1) segs.push([a, z1]); for (const [a2, b2] of segs) { if (!dom(r[0], (a2 + b2) / 2) && (a2 + b2) / 2 > -190) continue; box(0x3a3a3e, r[0] - w / 2, r[0] + w / 2, 0, .03, a2, b2); for (let z = a2 + 2; z < b2 - 2; z += 6) box(0xe8e8e0, r[0] - .08, r[0] + .08, .03, .04, z, z + 3) } } }
  /* ---------- water, quay walls, bridges ---------- */
  const wm = K.water({ deep: 0x1f2e26, shallow: 0x3e5244, sky: 0xb8c4cc, opacity: .93, iri: .04 });
  for (const w of WAT) { const g = new THREE.PlaneGeometry(w[1] - w[0], w[3] - w[2]), m = new THREE.Mesh(g, w[0] === 440 ? K.water({ deep: 0x5a3a4a, shallow: 0x8a6a7a, sky: 0xd8c4cc, opacity: .9, iri: .06 }) : wm); m.rotation.x = -Math.PI / 2; m.position.set((w[0] + w[1]) / 2, WY + (w[0] === 440 || w[0] === 400 || w[0] === 214 ? 1.0 : 0), (w[2] + w[3]) / 2); m.renderOrder = 1; grp.add(m) }
  chunk('o_quays');
  for (const w of WAT) { const d = w[0] === 440 || w[0] === 400 || w[0] === 214 ? .5 : 1.5; box(0x5a3a2e, w[0] - .4, w[0], WY - d, 0, w[2], w[3]); box(0x5a3a2e, w[1], w[1] + .4, WY - d, 0, w[2], w[3]); if (w[2] > -189) box(0x5a3a2e, w[0], w[1], WY - d, 0, w[2] - .4, w[2]); box(0x5a3a2e, w[0], w[1], WY - d, 0, w[3], w[3] + .4);
    box(0x9a968c, w[0] - .45, w[0] + .05, 0, .12, w[2], w[3]); box(0x9a968c, w[1] - .05, w[1] + .45, 0, .12, w[2], w[3]) }
  for (const p of PIERS) { if (p[3] > -190 && p[0] < 300) { box(0x6a6a66, p[0], p[1], WY - 1.5, 0, p[2], p[3]); box(0x8a8a84, p[0], p[1], -.02, .02, p[2], p[3]); continue } box(0x5a5a58, p[0], p[1], WY - 2, -.02, p[2], p[3]); box(0x8a8680, p[0], p[1], -.03, .01, p[2], p[3]); for (let x = p[0] + 6; x < p[1]; x += 12) for (const z of [p[2] + .4, p[3] - .4]) if (p[1] - p[0] > 60) box(0x2a2a2a, x - .2, x + .2, 0, .6, z - .2, z + .2) }
  const archG = (len, wid, rise, flip) => { const g = new THREE.PlaneGeometry(len, wid, 28, 1); g.rotateX(-Math.PI / 2); const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { const t = pa.getX(i) / (len / 2); pa.setY(i, .05 + rise * (1 - t * t) + (flip ? -.35 : 0)) } if (flip) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a } } g.computeVertexNormals(); return g };
  for (const b of BRG) { const cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, len = b[4] === 'x' ? b[1] - b[0] : b[3] - b[2], wid = b[4] === 'x' ? b[3] - b[2] : b[1] - b[0], ry = b[4] === 'x' ? 0 : Math.PI / 2, snake = b[5] > 3, mager = b[2] === 47;
    const col = snake ? 0xc82a2a : mager ? 0xf4f2ea : 0x8a5a4a; part(archG(len, wid, b[5]), col, new THREE.Matrix4().makeRotationY(ry).premultiply(new THREE.Matrix4().makeTranslation(cx, 0, cz))); part(archG(len, wid, b[5], true), mager ? 0xd8d4c8 : 0x6a3a2e, new THREE.Matrix4().makeRotationY(ry).premultiply(new THREE.Matrix4().makeTranslation(cx, 0, cz)));
    for (const s of [-1, 1]) for (let k = 0; k <= 12; k++) { const u = -len / 2 + k * len / 12, t = u / (len / 2), y = .05 + b[5] * (1 - t * t), px = b[4] === 'x' ? cx + u : cx + s * (wid / 2 - .1), pz = b[4] === 'x' ? cz + s * (wid / 2 - .1) : cz + u; box(snake ? 0xc82a2a : mager ? 0xf4f2ea : 0x2a2a2a, px - .05, px + .05, y, y + 1.05, pz - .05, pz + .05) }
    if (b[4] === 'x') for (const s of [-1, 1]) cols.push([b[0] + 3, b[1] - 3, cz + s * (wid / 2) - .15, cz + s * (wid / 2) + .15]); else for (const s of [-1, 1]) cols.push([cx + s * (wid / 2) - .15, cx + s * (wid / 2) + .15, b[2] + 3, b[3] - 3]) }
  /* the Magere Brug: two white portal frames with balance beams + chains, bulbs along the beams (lit at night) */
  chunk('o_mager');
  for (const x of [307, 319]) { for (const z of [46.2, 53.8]) box(0xf4f2ea, x - .25, x + .25, 0, 7.2, z - .25, z + .25); box(0xf4f2ea, x - .3, x + .3, 6.8, 7.3, 45.8, 54.2); part(BG.box, 0xf4f2ea, K.M(x, 7.6, 50, .3, .4, 14, .12, 0, 0)); for (let k = 0; k < 9; k++) box(0xfff0b0, x - .1, x + .1, 7.85 + Math.sin(.12) * (k - 4) * 1.5 * -1, 8.05 + Math.sin(.12) * (k - 4) * 1.5 * -1, 44 + k * 1.5 - .1, 44 + k * 1.5 + .1, 1) }
  for (const z of [46, 54]) for (let k = 0; k <= 10; k++) { const x = 296 + k * 3.6; box(0xfff0b0, x - .08, x + .08, 1.45 + 1.6 * (1 - ((x - 313) / 19) ** 2), 1.6 + 1.6 * (1 - ((x - 313) / 19) ** 2), z - .08, z + .08, 1) }
  sign('o_mager', 313, 9.4, 46, 3, .75, Math.PI);

  /* ---------- canal-house rows along the streets (auto-filled, budgeted by graphics quality) ---------- */
  const budget = [230, 360, 500][q]; let nH = 0;
  const DIST = (x, z) => z < -100 && x > 360 ? 'dock' : x > 336 && z > 150 ? 'oost' : x < 296 && z > 150 ? 'pijp' : x > 336 ? 'plant' : 'centrum';
  function rowAlong(r, side) { const hx = r[1] === r[3], w = r[4], a0 = hx ? Math.min(r[0], r[2]) : Math.min(r[1], r[3]), a1 = hx ? Math.max(r[0], r[2]) : Math.max(r[1], r[3]); let a = a0 + 6;
    while (a < a1 - 6 && nH < budget) { const fw = 6.5 + rng() * 4, d = 9 + rng() * 3, off = w / 2 + 2.6, mid = a + fw / 2;
      const fx = hx ? mid : r[0] + side * off, fz = hx ? r[1] + side * off : mid, x0 = hx ? a : (side > 0 ? fx : fx - d), x1 = hx ? a + fw : (side > 0 ? fx + d : fx), z0 = hx ? (side > 0 ? fz : fz - d) : a, z1 = hx ? (side > 0 ? fz + d : fz) : a + fw;
      if (blocked(x0, x1, z0, z1) || onRoad(x0 + .3, x1 - .3, z0 + .3, z1 - .3, 1.2)) { a += 3; continue }
      const dist = DIST(fx, fz), modern = dist === 'dock', yaw = hx ? (side > 0 ? Math.PI : 0) : (side > 0 ? -Math.PI / 2 : Math.PI / 2);
      chunk('o_' + dist + '_' + Math.floor((hx ? a : a) / 120)); const h = modern ? 16 + rng() * 12 : (dist === 'pijp' || dist === 'oost' ? 12 + rng() * 4 : 10.5 + rng() * 6), shop = rng() < (dist === 'centrum' ? .55 : dist === 'pijp' ? .45 : .2), brick = rng() < (dist === 'pijp' || dist === 'oost' ? .85 : .6);
      if (modern) modernBlock(fx, fz, yaw, fw, h, d); else KI.house(C.P, C.Gl, fx, fz, yaw, fw, h, d, { rng, style: dist === 'pijp' || dist === 'oost' ? (rng() < .7 ? 'cornice' : 'neck') : STY[(rng() * STY.length) | 0], col: brick ? KI.BRICK[(rng() * KI.BRICK.length) | 0] : KI.PAINT[(rng() * KI.PAINT.length) | 0], shop, lit: shop && rng() < .8, shopCol: [0x1a1a1a, 0x1e3a2a, 0x3a1a1a, 0x1a2a4a][(rng() * 4) | 0] });
      cols.push([x0 + .05, x1 - .05, z0 + .05, z1 - .05]); RES.push([x0, x1, z0, z1]); nH++; a += fw + .02 } }
  function modernBlock(fx, fz, yaw, w, h, d) { const m = new THREE.Matrix4().makeRotationY(yaw).premultiply(new THREE.Matrix4().makeTranslation(fx, 0, fz)), put = (geo, hex, x, y, z, sx, sy, sz, gl) => { const mm = K.M(x, y, z, sx, sy, sz); mm.premultiply(m); (gl ? C.Gl : C.P).push([geo, hex, mm, gl ? 1 : 0]) }, col = [0xe8e6e0, 0xc8c4bc, 0x8a8a8e, 0x6a4a3a, 0x3a3a40][(rng() * 5) | 0];
    put(BG.box, col, 0, h / 2, -d / 2, w, h, d); for (let y = 3.5; y < h - 1; y += 3) { put(BG.box, 0x1e2a32, 0, y, .02, w - .6, 1.6, .06, rng() < .25); put(BG.box, 0xd8d8d8, 0, y - 1.1, .35, w, .12, .7) } put(BG.box, 0x2a2a2a, 0, h + .2, -d / 2, w + .2, .4, d + .2) }
  /* specials first (they reserve their ground), then the rows */

  /* ---------- 1. Rembrandtplein ---------- */
  chunk('o_rembrandt');
  box(0x8a8478, 146, 216, 0, .025, -17, 36); box(0x5a8a3a, 162, 200, .025, .06, -6, 26); for (let x = 163; x <= 199; x += 4) for (const z of [-5.8, 25.8]) box(0x1a1a1a, x - .04, x + .04, .06, .9, z - .04, z + .04); box(0x1a1a1a, 162, 200, .82, .88, -5.85, -5.75); box(0x1a1a1a, 162, 200, .82, .88, 25.75, 25.85);
  /* the painter on his pedestal (bronze), facing north */
  box(0x8a8a84, 177, 185, .06, 2.4, 6, 14); box(0x6a6a64, 176.5, 185.5, 2.4, 2.7, 5.5, 14.5); { const bx = 181, bz = 10, BR = 0x4a3a24; part(BG.sph, BR, K.M(bx, 4.1, bz, .55, .9, .45)); part(BG.sph, BR, K.M(bx, 5.25, bz, .3, .34, .3)); part(BG.cone, BR, K.M(bx, 5.6, bz, .5, .12, .5)); part(BG.cyl, BR, K.M(bx - .25, 3.1, bz, .14, 1.0, .14)); part(BG.cyl, BR, K.M(bx + .25, 3.1, bz, .14, 1.0, .14)); part(BG.cyl, BR, K.M(bx + .55, 4.4, bz - .2, .1, .9, .1, .6, 0, -.5)); part(BG.box, BR, K.M(bx - .7, 4.3, bz - .2, .5, .04, .35, 0, 0, .3)); part(BG.cone, BR, K.M(bx, 3.3, bz, .7, 1.4, .6)) }
  cols.push([177, 185, 6, 14]);
  for (let k = 0; k < 10; k++) { const x = 150 + k * 6.5; if (x > 212) break; for (const z of [-12, 31]) { part(BG.cyl, 0x2a2a2a, K.M(x, .37, z, .06, .74, .06)); part(BG.cyl, 0xe8e4da, K.M(x, .75, z, .4, .04, .4)); part(BG.cone, [0xd82a2a, 0x2a6a3a, 0xf0c030][k % 3], K.M(x, 2.45, z, 1.4, .5, 1.4)); part(BG.cyl, 0xd8d0c0, K.M(x, 1.2, z, .03, 2.4, .03)); ctx.circles.push([x, z, .9]) } }
  for (const [x, z] of [[150, 10], [212, 10], [181, -14], [181, 34]]) { box(0x1a2a22, x - .07, x + .07, 0, 4.2, z - .07, z + .07); box(0xffe0a0, x - .25, x + .25, 4.1, 4.5, z - .25, z + .25, 1); ctx.circles.push([x, z, .12]) }
  /* neon frontages on the east + south sides (the walk-in club and coffeeshop are built on their lots by lw_interiors) */
  for (const [k, x, z, ry] of [['o_neonv', 219, 0, -Math.PI / 2], ['o_oor', 219, 22, -Math.PI / 2]]) { const fx = 221; KI.house(C.P, C.Gl, fx, z, -Math.PI / 2, 9, 13, 10, { rng, style: 'cornice', col: KI.PAINT[(rng() * KI.PAINT.length) | 0], shop: true, lit: true, shopCol: 0x101010 }); cols.push([fx, fx + 10, z - 4.5, z + 4.5]); sign(k, x + 2.1, 3.4, z, 3.6, .9, -Math.PI / 2); void ry }
  res(219, 232, -6, 28);
  PL('rembrandtplein', 'Rembrandtplein', 'Rembrandtplein', 181, 0, 0); out.nav.push([[146, -14], [216, -14], [216, 34], [146, 34], [146, -14]], [[181, -17], [181, 4]], [[146, 10], [176, 10]], [[186, 10], [216, 10]], [[180, 34], [180, 60]]);

  /* ---------- 2. Het Wetenschapsschip on its pier in the Oosterdok ---------- */
  chunk('o_schip');
  { const sh = new THREE.Shape([[0, 0], [44, 0], [44, 6], [30, 26], [0, 12]].map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(sh, { depth: 34, bevelEnabled: false }); g.translate(0, 0, -17); g.rotateY(-Math.PI / 2); part(g, 0x3a8a6a, new THREE.Matrix4().makeTranslation(206, 0, -153));
    for (let y = 4; y < 22; y += 4) box(0x1e2a32, 189.1, 222.9, y, y + 1.4, -164 + y * .4, -164.2 + y * .4); box(0xf0e8c0, 190, 222, 26, 26.4, -184, -176); for (let x = 192; x < 222; x += 5) box(0xd82a2a, x, x + 2.4, 26.4, 27, -183, -182.4); cols.push([189, 223, -197, -153]); sign('o_schip', 206, 9, -152.6, 14, 2.2, 0) }
  PL('wetenschapsschip', 'Het Wetenschapsschip (science museum)', 'Het Wetenschapsschip (museo de ciencia)', 206, -146, Math.PI); out.spots.schip = [206, -149];
  /* ---------- 3. De Plantage: the zoo ---------- */
  chunk('o_zoo');
  { const X0 = 346, X1 = 512, Z0 = 6, Z1 = 140; box(0x5a7a3a, X0, X1, 0, .03, Z0, Z1); for (let x = X0; x < X1; x += 2.5) { if (Math.abs(x - 420) < 4) continue; box(0x2a3a2a, x - .05, x + .05, 0, 2.2, Z0 - .05, Z0 + .05) } box(0x2a3a2a, X0, 416, 2, 2.15, Z0 - .06, Z0 + .06); box(0x2a3a2a, 424, X1, 2, 2.15, Z0 - .06, Z0 + .06);
    cols.push([X0, 416, Z0 - .15, Z0 + .15], [424, X1, Z0 - .15, Z0 + .15], [X0 - .15, X0 + .15, Z0, Z1], [X1 - .15, X1 + .15, Z0, Z1], [X0, X1, Z1 - .15, Z1 + .15]); for (let z = Z0; z < Z1; z += 2.5) for (const x of [X0, X1]) box(0x2a3a2a, x - .05, x + .05, 0, 2.2, z - .05, z + .05);
    /* the gate: stone pillars, an arch board, a turnstile that opens with a ticket */
    for (const x of [415, 425]) box(0xd8d0c0, x - .8, x + .8, 0, 5, Z0 - .8, Z0 + .8); box(0x2a4a1a, 414, 426, 5, 6.6, Z0 - .2, Z0 + .2); sign('o_zoo', 420, 5.8, Z0 - .25, 9.6, 1.9, Math.PI); out.spots.gate = [420, Z0 - 2]; out.spots.gateCol = [416, 424, Z0 - .2, Z0 + .2];
    /* paths */ box(0xc8b89a, 417, 423, .03, .05, Z0, Z1 - 4); box(0xc8b89a, X0 + 4, X1 - 4, .03, .05, 74, 80); box(0xc8b89a, X0 + 4, 352, .03, .05, 20, 132); box(0xc8b89a, X1 - 8, X1 - 4, .03, .05, 20, 132); box(0xc8b89a, X0 + 4, X1 - 4, .03, .05, 128, 132);
    /* enclosure fences (low rails) */ const pen = (x0, x1, z0, z1) => { for (const [a, b, c, d] of [[x0, x1, z0 - .05, z0 + .05], [x0, x1, z1 - .05, z1 + .05], [x0 - .05, x0 + .05, z0, z1], [x1 - .05, x1 + .05, z0, z1]]) { box(0x6a4a2a, a, b, .9, 1.05, c, d); cols.push([a, b, c, d]) } for (let x = x0; x <= x1; x += 3) for (const z of [z0, z1]) box(0x6a4a2a, x - .06, x + .06, 0, 1.1, z - .06, z + .06) };
    pen(360, 408, 26, 70); pen(430, 500, 86, 124); pen(358, 404, 90, 124); pen(436, 474, 36, 66);
    /* gorilla island: a rock mound with a climbing frame */ part(BG.dod, 0x6a6a5a, K.M(381, .5, 107, 9, 3.2, 7)); for (const [x, z] of [[376, 102], [388, 110]]) { box(0x5a3a24, x - .15, x + .15, 0, 6, z - .15, z + .15); box(0x5a3a24, x - .1, x + .1, 4.5, 4.7, z - .1, z + 8) }
    /* elephant pool + giraffe feeding tower */ part(BG.cyl, 0x3e5244, K.M(480, .06, 116, 7, .06, 5)); box(0x5a3a24, 400, 401, 0, 6, 30, 31); box(0x5a3a24, 397, 404, 5.6, 6, 28, 33);
    /* aquarium hall (exterior) + glass roof */ box(0xd8cfc0, 470, 506, 0, 9, 14, 40); box(0x9ad0e8, 470, 506, 9, 10.5, 14, 40, 0); cols.push([470, 506, 14, 40]);
    /* trees */ for (let k = 0; k < 22; k++) { const x = X0 + 6 + rng() * (X1 - X0 - 12), z = Z0 + 6 + rng() * (Z1 - Z0 - 12); if ((x > 356 && x < 410 && z > 22 && z < 74) || (x > 426 && x < 504 && z > 30 && z < 128) || (x > 354 && x < 408 && z > 86 && z < 128) || (x > 466 && z < 44) || Math.abs(x - 420) < 5 || Math.abs(z - 77) < 4) continue; tree(x, z, 10 + rng() * 5) } }
  /* ---------- the Hortus glass house ---------- */
  chunk('o_hortus');
  { const x0 = 350, x1 = 400, z0 = -92, z1 = -42; box(0xc8b89a, x0, x1, 0, .03, z0, z1); const gx = 375, gz = -66; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; box(0xf4f4f0, gx + Math.cos(a) * 12 - .1, gx + Math.cos(a) * 12 + .1, 0, 7, gz + Math.sin(a) * 12 - .1, gz + Math.sin(a) * 12 + .1); if (Math.abs(a - Math.PI / 2) > .3) cols.push([gx + Math.cos(a) * 12 - .5, gx + Math.cos(a) * 12 + .5, gz + Math.sin(a) * 12 - .5, gz + Math.sin(a) * 12 + .5]) }
    part(BG.hem, 0xbfe0e8, K.M(gx, 6.8, gz, 12.4, 6, 12.4), 0); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; palm(gx + Math.cos(a) * 6, gz + Math.sin(a) * 6, 6 + rng() * 3) } sign('o_hortus', gx, 3.2, gz + 12.6, 3.2, .8, 0); PL('hortus', 'Hortus Glashuis (tropical glasshouse)', 'Hortus Glashuis (invernadero tropical)', gx, gz + 15, 0) }
  /* ---------- 4. De Pijp: the Cuypmarkt + brewery + Sarphatipark ---------- */
  chunk('o_cuyp');
  { const z = 192; box(0x6a6460, 124, 296, 0, .03, 184, 200); let n = 0; for (let x = 128; x < 290; x += 7.5) for (const s of [-1, 1]) { const sz = z + s * 4.6, awn = [0xd82a2a, 0x2a6ad8, 0xf0c030, 0x2a8a4a, 0xffffff][(n++) % 5]; box(0x8a6a4a, x - 2.8, x + 2.8, 0, .95, sz - .9, sz + .9); box(0xe8d8b0, x - 2.7, x + 2.7, .95, 1.0, sz - .85, sz + .85); for (const dx of [-2.6, 2.6]) for (const dz of [-.8, .8]) box(0x5a5a5a, x + dx - .04, x + dx + .04, 0, 2.5, sz + dz - .04, sz + dz + .04); part(BG.box, awn, K.M(x, 2.6, sz, 5.8, .08, 2.2, s * .18, 0, 0)); for (let k = 0; k < 5; k++) part(BG.sph, [0xd84a2a, 0xf0c030, 0x7aaa3a, 0xe8e0c8, 0xc8906a][(k + n) % 5], K.M(x - 2 + k, 1.12, sz, .32, .18, .32)); cols.push([x - 2.8, x + 2.8, sz - .9, sz + .9]) }
    sign('o_cuyp', 130, 4.2, 184.2, 6.6, .9, Math.PI); out.spots.cuyp = [[150, 188.5], [195, 195.5], [240, 188.5], [270, 195.5]] }
  chunk('o_ster');
  { const x0 = 256, x1 = 286, z0 = 162, z1 = 190; box(0x7a3a2a, x0, x1, 0, 14, z0, z1); for (let y = 3; y < 13; y += 3.5) for (let x = x0 + 2; x < x1 - 2; x += 4) box(y < 5 ? 0xffd79a : 0x1e2a32, x, x + 2, y, y + 2.4, z0 - .06, z0 - .02, y < 5); box(0x5a2a1a, 280, 284, 14, 26, 184, 188); box(0x3a3a3a, 279.6, 284.4, 26, 26.6, 183.6, 188.4); cols.push([x0, x1, z0, z1]);
    for (const x of [262, 270]) part(BG.cyl, 0xc8c8cc, K.M(x, 9, 194, 2.2, 18, 2.2)); sign('o_ster', 271, 11, z0 - .2, 26, 5, Math.PI); out.spots.ster = [271, z0 - 2.5] }
  PL('rodester', 'Brouwerij De Rode Ster (brewery tour)', 'Brouwerij De Rode Ster (visita a la cervecería)', 271, 158, Math.PI); PL('cuypmarkt', 'Cuypmarkt (market)', 'Cuypmarkt (mercado)', 200, 192, Math.PI / 2);
  park('o_sarphati', 206, 246, 258, 314, 'o_sarphati', 'sarphatipark', ['Sarphatipark', 'Sarphatipark']);
  /* ---------- 5. Oost: Oosterpark ---------- */
  park('o_ooster', 386, 456, 162, 244, 'o_ooster', 'oosterpark', ['Oosterpark', 'Oosterpark']); park('o_ooster2', 386, 456, 256, 336, null, null, null);
  chunk('o_ooster'); { const bx = 440, bz = 300; part(BG.cyl, 0xe8e4da, K.M(bx, .4, bz, 4, .8, 4)); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; box(0xe8e4da, bx + Math.cos(a) * 3.6 - .1, bx + Math.cos(a) * 3.6 + .1, .8, 4, bz + Math.sin(a) * 3.6 - .1, bz + Math.sin(a) * 3.6 + .1) } part(BG.cone, 0x2a5a3a, K.M(bx, 4.6, bz, 4.6, 1.6, 4.6)); cols.push([bx - 4, bx + 4, bz - 4, bz + 4]); PL('bandstand', 'Oosterpark bandstand', 'Templete del Oosterpark', bx, bz - 6, 0) }
  /* ---------- 6. Oostelijke Docklands: De Walvis, Pythonbrug ---------- */
  chunk('o_walvis');
  { const sh = new THREE.Shape([[0, 0], [40, 0], [40, 22], [20, 28], [0, 18]].map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(sh, { depth: 24, bevelEnabled: false }); g.translate(-20, 0, -12); part(g, 0x9a8a7a, new THREE.Matrix4().makeTranslation(406, 6, -284));
    for (const x of [388, 424]) box(0x4a4a4a, x - 1, x + 1, 0, 6, -294, -274); for (let y = 9; y < 30; y += 3) box(0x1e2a32, 386.5, 425.5, y, y + 1.4, -272.1, -271.9); cols.push([385, 427, -296, -272]); res(380, 430, -300, -268); sign('o_walvis', 432, 3.5, -284, 3.6, .9, Math.PI / 2); PL('walvis', 'De Walvis (docklands)', 'De Walvis (muelles del este)', 434, -284, -Math.PI / 2); PL('pythonbrug', 'Pythonbrug (red snake bridge)', 'Pythonbrug (puente serpiente)', 450, -256, 0) }
  /* ---------- the rows (they fill the remaining street frontage) ---------- */
  /* most visible frontage first: the Amstel quays, Prins Hendrikkade, Amstelstraat, De Pijp, then the rest */ const ORD = [6, 7, 1, 2, 8, 10, 3, 11, 4, 9, 5, 12, 13, 14, 15, 16, 17, 18, 19, 20, 0]; for (const i of ORD) { const r = R[i]; if (!r || (r[0] !== r[2] && r[1] !== r[3])) continue; for (const s of [-1, 1]) rowAlong(r, s) }
  AMS.stats.oHouses = nH;
  /* ---------- helpers that build parks / trees / palms ---------- */
  function tree(x, z, h) { part(BG.cyl, 0x3a2e24, K.M(x, h * .25, z, .3, h * .5, .3)); cols.push([x - .3, x + .3, z - .3, z + .3]); const cr = [0x5a7a34, 0x4a6a2e, 0x6a8a3e]; for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + x; part(BG.ico, cr[k % 3], K.M(x + Math.cos(a) * 2, h * .68 + (k % 2) * 1.2, z + Math.sin(a) * 2, 2.8, 2.2, 2.8)) } part(BG.ico, cr[0], K.M(x, h * .9, z, 2.9, 2.4, 2.9)) }
  function palm(x, z, h) { part(BG.cyl, 0x7a5a3a, K.M(x, h / 2, z, .18, h, .18)); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; part(BG.box, 0x3a8a3a, K.M(x + Math.cos(a) * 1.4, h - .3, z + Math.sin(a) * 1.4, 2.8, .06, .6, 0, -a, -.35)) } }
  function park(ch, x0, x1, z0, z1, sk, id, nm) { chunk(ch); box(0x5a8a3a, x0, x1, 0, .04, z0, z1); box(0xc8b89a, x0 + 2, x1 - 2, .04, .06, (z0 + z1) / 2 - 1.2, (z0 + z1) / 2 + 1.2); box(0xc8b89a, (x0 + x1) / 2 - 1.2, (x0 + x1) / 2 + 1.2, .04, .06, z0 + 2, z1 - 2);
    for (let k = 0; k < Math.round((x1 - x0) * (z1 - z0) / 260); k++) { const x = x0 + 4 + rng() * (x1 - x0 - 8), z = z0 + 4 + rng() * (z1 - z0 - 8); if (Math.abs(x - (x0 + x1) / 2) < 3 || Math.abs(z - (z0 + z1) / 2) < 3 || inW(x, z) || inW(x + 3, z) || inW(x - 3, z) || inW(x, z + 3) || inW(x, z - 3)) continue; tree(x, z, 9 + rng() * 6) }
    for (const [x, z, ry] of [[(x0 + x1) / 2 + 4, (z0 + z1) / 2 + 2.2, 0], [(x0 + x1) / 2 - 4, (z0 + z1) / 2 - 2.2, Math.PI]]) { part(BG.box, 0x5a3a24, K.M(x, .45, z, 1.8, .08, .45, 0, ry, 0)); part(BG.box, 0x5a3a24, K.M(x, .75, z + (ry ? -.22 : .22), 1.8, .4, .06, 0, ry, 0)); ctx.circles.push([x, z, .7]) }
    if (sk) sign(sk, x0 + 1, 2.4, (z0 + z1) / 2 - 3, 2.4, .6, -Math.PI / 2); if (id) PL(id, nm[0], nm[1], (x0 + x1) / 2, (z0 + z1) / 2, 0); out.nav.push([[x0 + 2, (z0 + z1) / 2], [x1 - 2, (z0 + z1) / 2]], [[(x0 + x1) / 2, z0 + 2], [(x0 + x1) / 2, z1 - 2]]) }
  /* lamps along the Amstel quays */
  chunk('o_amstel'); for (let z = -96; z < 368; z += 16) for (const x of [297.5, 328.5]) { if (BRG.some(b => z > b[2] - 3 && z < b[3] + 3)) continue; box(0x1a2a22, x - .07, x + .07, 0, 4.2, z - .07, z + .07); box(0xffe0a0, x - .25, x + .25, 4.1, 4.5, z - .25, z + .25, 1); ctx.circles.push([x, z, .12]) }
  /* moored houseboats on the Amstel */ for (let z = -80; z < 360; z += 26) { if (BRG.some(b => z > b[2] - 8 && z < b[3] + 8)) continue; const x = rng() < .5 ? 302.5 : 323.5, c = [0x3a5a3a, 0x8a3a2a, 0x2a3a5a, 0xd8c8a0][(rng() * 4) | 0]; part(BG.box, 0x2a2a2a, K.M(x, WY + .4, z, 3.6, .8, 14)); part(BG.box, c, K.M(x, WY + 1.7, z, 3.2, 2, 11)); part(BG.box, 0x3a3a3a, K.M(x, WY + 2.8, z, 3.4, .2, 11.4)); for (let k = -4; k <= 4; k += 2) part(BG.box, rng() < .4 ? 0xffd79a : 0x1e2a32, K.M(x + (x < 313 ? 1.62 : -1.62), WY + 1.9, z + k, .05, .8, 1), rng() < .4) }
  PL('magere_brug', 'Magere Brug (skinny bridge)', 'Magere Brug (puente flaco)', 292, 50, -Math.PI / 2); PL('blauwbrug', 'Blauwbrug (Amstel)', 'Blauwbrug (Amstel)', 286, -22, -Math.PI / 2); PL('amstel', 'Amstel quay', 'Muelle del Amstel', 297, 100, -Math.PI / 2); PL('artis', 'Dierentuin De Plantage (zoo gate)', 'Dierentuin De Plantage (entrada del zoo)', 420, 1, Math.PI);
  PL('oostpoort', 'Oostpoort food hall', 'Oostpoort (mercado gastronómico)', 490, 334, 0); PL('knsm', 'Oostelijke Docklands (piers)', 'Oostelijke Docklands (muelles)', 560, -228, -Math.PI / 2); PL('smoketea', 'Smoke & Tea Lounge', 'Smoke & Tea Lounge', 580, -262, -Math.PI / 2); PL('prinshendrik', 'Prins Hendrikkade', 'Prins Hendrikkade', 160, -143, Math.PI / 2);
  PL('pijp', 'De Pijp', 'De Pijp', 176, 250, 0); PL('plantage', 'De Plantage', 'De Plantage', 380, -22, 0);
  /* walking lines: every road gets a pavement line on both sides + the zoo / park paths */
  for (const r of R) { if (r[0] !== r[2] && r[1] !== r[3]) { out.nav.push([[r[0], r[1]], [r[2], r[3]]]); continue } const hx = r[1] === r[3], o = r[4] / 2 + 1.2; for (const s of [-1, 1]) out.nav.push(hx ? [[r[0], r[1] + s * o], [r[2], r[3] + s * o]] : [[r[0] + s * o, r[1]], [r[2] + s * o, r[3]]]) }
  out.nav.push([[420, 0], [420, 128]], [[352, 77], [508, 77]], [[352, 22], [352, 130]], [[506, 22], [506, 130]], [[352, 130], [506, 130]], [[206, -146], [206, -153]]);
  /* ---------- merge ---------- */
  const atlasT = KI.makeAtlas(SIGNS, SG, 2048, 2048); AMS.stats.oAtlasOver = (SG.over || []).length;
  const solidM = K.floraMat(0, { rough: .82 }); solidM.userData.lin = 1; const glowM = new THREE.MeshBasicMaterial({ vertexColors: true }); glowM.userData.lin = 1;
  let parts = 0; for (const n in CH) { const c = CH[n]; parts += c.P.length + c.Gl.length; if (c.P.length) { const m = new THREE.Mesh(K.merge(c.P), solidM); m.castShadow = m.receiveShadow = true; m.name = 'ams_' + n; grp.add(m) } if (c.Gl.length) { const m = new THREE.Mesh(K.merge(c.Gl), glowM); m.name = 'ams_g_' + n; grp.add(m) } }
  const signM = new THREE.MeshStandardMaterial({ map: atlasT, emissiveMap: atlasT, emissive: 0xffffff, emissiveIntensity: .4, roughness: .55, alphaTest: .3 }); signM.userData.lin = 1; const sm = new THREE.Mesh(KI.quadGeo(Q, SG.r), signM); sm.name = 'ams_o_signs'; grp.add(sm);
  ctx.upd.push(() => { const h = (S.time / 60) % 24, n = h > 20 || h < 6 ? 1 : h > 18.5 ? (h - 18.5) / 1.5 : h < 7.5 ? (7.5 - h) / 1.5 : 0; signM.emissiveIntensity = .4 + 1.0 * n; glowM.color.setScalar(.35 + .65 * n) });
  AMS.stats.oParts = parts; AMS.stats.oBlocks = Object.keys(CH).length; AMS.stats.oSigns = Q.length;
  /* ---------- zoo animals (animated, near you only) ---------- */
  try { animals(ctx, out) } catch (e) { console.warn('zoo animals', e); AMS.stats.zooErr = String(e) }
  AMS.EX = out; return out;
};

/* ---------- animals: sculpted from primitives, idle-animated (head bob, ear flap, trunk swing, slow wander inside the pen) ---------- */
function animals(ctx, out) { const K = AV.kit, BG = K.BG, M = K.M, mat = K.floraMat(0, { rough: .8 }); mat.userData.lin = 1; const list = [];
  const mk = (parts, x, z, ry, pen, spd) => { const g = new THREE.Mesh(K.merge(parts), mat); g.position.set(x, 0, z); g.rotation.y = ry; g.castShadow = true; ctx.group.add(g); const a = { g, pen, spd: spd || .6, tx: x, tz: z, t: Math.random() * 9, ph: Math.random() * 6 }; list.push(a); return a };
  const giraffe = () => { const Y = 0xd8a040, S2 = 0x6a3a1a, p = [[BG.sph, Y, M(0, 2.6, 0, .75, .7, 1.25)], [BG.cyl, Y, M(0, 3.9, .9, .2, 2.8, .22, .5, 0, 0)], [BG.sph, Y, M(0, 5.2, 1.6, .26, .25, .48)], [BG.cyl, S2, M(-.12, 5.5, 1.45, .04, .3, .04)], [BG.cyl, S2, M(.12, 5.5, 1.45, .04, .3, .04)]];
    for (const [x, z] of [[-.4, .8], [.4, .8], [-.4, -.8], [.4, -.8]]) p.push([BG.cyl, Y, M(x, 1.1, z, .1, 2.2, .1)], [BG.cyl, 0x2a2a2a, M(x, .05, z, .11, .1, .11)]); for (let k = 0; k < 14; k++) p.push([BG.sph, S2, M((Math.random() - .5) * 1.2, 2.4 + Math.random() * .7, (Math.random() - .5) * 2, .18, .14, .18)]); return p };
  const elephant = () => { const G2 = 0x7a7470, p = [[BG.sph, G2, M(0, 2.1, 0, 1.4, 1.3, 2)], [BG.sph, G2, M(0, 2.6, 2, .9, .9, .85)], [BG.cyl, G2, M(0, 1.6, 2.75, .22, 1.6, .22, .25, 0, 0)], [BG.sph, G2, M(-.85, 2.6, 1.8, .1, .75, .65)], [BG.sph, G2, M(.85, 2.6, 1.8, .1, .75, .65)], [BG.cone, 0xf4f0e0, M(-.35, 2, 2.6, .07, .55, .07, 1.9, 0, 0)], [BG.cone, 0xf4f0e0, M(.35, 2, 2.6, .07, .55, .07, 1.9, 0, 0)]];
    for (const [x, z] of [[-.7, 1.1], [.7, 1.1], [-.7, -1.1], [.7, -1.1]]) p.push([BG.cyl, G2, M(x, .7, z, .38, 1.4, .38)]); return p };
  const flamingo = () => { const P2 = 0xf48aa0; return [[BG.sph, P2, M(0, 1.2, 0, .26, .22, .4)], [BG.cyl, P2, M(0, 1.6, .25, .04, .7, .04, .3, 0, 0)], [BG.sph, P2, M(0, 1.95, .38, .08, .08, .1)], [BG.cone, 0x1a1a1a, M(0, 1.9, .5, .03, .12, .03, 2, 0, 0)], [BG.cyl, 0xd86a80, M(0, .55, 0, .02, 1.1, .02)]] };
  const gorilla = () => { const F = 0x1e1c1c, p = [[BG.sph, F, M(0, 1.1, 0, .75, .7, .6)], [BG.sph, F, M(0, 1.55, .35, .38, .38, .35)], [BG.sph, 0x3a3434, M(0, 1.5, .62, .2, .16, .1)], [BG.sph, F, M(0, 1.6, -.1, .6, .4, .45)]]; for (const s of [-1, 1]) p.push([BG.cyl, F, M(s * .7, .85, .3, .2, 1.3, .2, .4, 0, s * .15)], [BG.sph, F, M(s * .3, .35, -.1, .25, .4, .3)]); return p };
  for (let i = 0; i < 3; i++) mk(giraffe(), 370 + i * 12, 40 + i * 9, Math.random() * TAU, [362, 406, 28, 68], .5);
  for (let i = 0; i < 2; i++) mk(elephant(), 450 + i * 22, 100 + i * 10, Math.random() * TAU, [434, 496, 90, 120], .4);
  for (let i = 0; i < 9; i++) mk(flamingo(), 443 + (i % 5) * 5.5, 43 + Math.floor(i / 5) * 9, Math.random() * TAU, [442, 468, 42, 60], .25);
  for (let i = 0; i < 4; i++) mk(gorilla(), 366 + i * 8, 96 + (i % 2) * 18, Math.random() * TAU, [362, 400, 94, 122], .35);
  ctx.upd.push(dt => { const P = AV.P; if (Math.hypot(P.x - 430, P.z - 75) > 160) return; dt = Math.min(dt || .016, .05); for (const a of list) { a.t -= dt; const g = a.g; if (a.t <= 0) { a.t = 4 + Math.random() * 8; a.tx = a.pen[0] + Math.random() * (a.pen[1] - a.pen[0]); a.tz = a.pen[2] + Math.random() * (a.pen[3] - a.pen[2]) }
    const dx = a.tx - g.position.x, dz = a.tz - g.position.z, d = Math.hypot(dx, dz); if (d > .3) { const yaw = Math.atan2(dx, dz); let dy = yaw - g.rotation.y; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; g.rotation.y += dy * Math.min(1, dt * 1.5); if (Math.abs(dy) < .5) { g.position.x += dx / d * a.spd * dt; g.position.z += dz / d * a.spd * dt } }
    a.ph += dt; g.position.y = Math.abs(Math.sin(a.ph * 2.2)) * (d > .3 ? .04 : .0) + (g.position.x > 440 && g.position.x < 470 && g.position.z > 40 && g.position.z < 62 ? -.35 : 0); g.rotation.z = Math.sin(a.ph * 1.1) * .015 } });
  out.animals = list.length; AMS.stats.animals = list.length }

/* ---------- life + interactions (after the world is entered): walk-in venues, the zoo gate, the market, the brewery, the science deck ---------- */
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); if (!W || W.id !== 'amsterdam' || !AMS.EX) return; const EX = AMS.EX; setTimeout(() => { if (AV.W !== W) return; try { venues(W, EX) } catch (e) { console.warn('ams oost venues', e); AMS.stats.oVenueErr = String(e) } }, 3300) } }
function venues(W, EX) { const IN = AV.LW && AV.LW.interiors, T = W.T, money = n => AV.txn(-n, 'Amsterdam'), give = (id, n) => AV.bag ? AV.bag.add(id, n || 1) : (AV.S.items[id] = (AV.S.items[id] || 0) + (n || 1));
  const B = AMS.oVen = {};
  if (IN) for (const [k, name, kind] of [['wolk', 'Club De Wolk', 'bar'], ['tulp', 'Coffeeshop De Groene Tulp', 'canna'], ['oor', "Rembrandt's Oor (jazz bar)", 'bar'], ['poort', 'Oostpoort Food Hall', 'restaurant'], ['smoke', 'Smoke & Tea Lounge', 'canna'], ['zoocafe', 'Zoo Café De Giraf', 'cafe'], ['pijp', 'Eetcafé De Pijp', 'cafe']]) { const p = EX.lots[k]; if (!p) continue; const b = IN.build(W, { name, kind, x: p[0], z: p[1] }); if (b) B[k] = b }
  AMS.stats.oVenues = Object.keys(B).length;
  /* the zoo gate: a turnstile that opens with a ticket (16 ¢) */
  const gc = EX.spots.gateCol; let gate = null; if (gc) { gate = [gc[0], gc[1], gc[2], gc[3]]; W.cols.push(gate) } const hasPass = () => !!(AV.S.ams && AV.S.ams.zoo === AV.S.day);
  const open = () => { if (gate) { const i = W.cols.indexOf(gate); if (i >= 0) W.cols.splice(i, 1); gate = null } }; if (hasPass()) open();
  T.push({ x: EX.spots.gate[0], z: EX.spots.gate[1], r: 3, label: () => hasPass() ? '🎟 ' + tr('Zoo: your day pass is valid — walk in', 'Zoo: tu entrada es válida — pasa') : '🎟 ' + tr('Buy a zoo day pass (16 ¢)', 'Comprar entrada al zoo (16 ¢)'), fn: () => { if (hasPass()) return open(); if (!AV.txn(-16, 'Dierentuin De Plantage')) return; AV.S.ams = AV.S.ams || {}; AV.S.ams.zoo = AV.S.day; open(); AV.toast('🦒 ' + tr('Welcome to De Plantage! Giraffes left, elephants straight on, gorilla island on the right.', '¡Bienvenido a De Plantage! Jirafas a la izquierda, elefantes al fondo, la isla de los gorilas a la derecha.')); AV.mis && AV.mis.emit('zoo_in') } });
  const fact = (x, z, ic, en, es, ev) => T.push({ x, z, r: 3, label: () => ic + ' ' + tr('Read the sign', 'Leer el cartel'), fn: () => { AV.toast(ic + ' ' + tr(en, es)); AV.mis && AV.mis.emit('zoo_fact', ev) } });
  fact(384, 74, '🦒', 'Giraffes sleep about 30 minutes a day, in naps of a few minutes. Standing up.', 'Las jirafas duermen unos 30 minutos al día, en siestas de pocos minutos. De pie.', 'giraffe');
  fact(465, 82, '🐘', 'An elephant’s trunk has around 40,000 muscles. It can pick up a single peanut.', 'La trompa de un elefante tiene unos 40.000 músculos. Puede coger un solo cacahuete.', 'elephant');
  fact(406, 107, '🦍', 'Gorillas share about 98% of our DNA. This troop prefers reggae on Sundays.', 'Los gorilas comparten un 98% de nuestro ADN. Esta familia prefiere el reggae los domingos.', 'gorilla');
  fact(455, 68, '🦩', 'Flamingos are pink because of the shrimp and algae they eat.', 'Los flamencos son rosas por las gambas y algas que comen.', 'flamingo');
  /* the market */
  const stalls = [['nl_haring', 4, '🐟', 'Haring stall'], ['nl_stroopwafel', 3, '🧇', 'Stroopwafel stall'], ['nl_poffertjes', 4, '🥞', 'Poffertjes stall'], ['nl_kibbeling', 5, '🍤', 'Kibbeling stall']];
  (EX.spots.cuyp || []).forEach((p, i) => { const [id, pr, ic, en] = stalls[i % stalls.length]; if (!AV.ITEMS[id]) return; T.push({ x: p[0], z: p[1], r: 2.6, label: () => ic + ' ' + en + ' — ' + say(AV.ITEMS[id].n) + ' (' + pr + ' ¢)', fn: () => { if (!AV.txn(-pr, 'Cuypmarkt')) return; give(id); AV.toast(ic + ' ' + say(AV.ITEMS[id].say || AV.ITEMS[id].n)); AV.mis && AV.mis.emit('cuyp_buy', id) } }) });
  /* the brewery tour */
  if (EX.spots.ster) T.push({ x: EX.spots.ster[0], z: EX.spots.ster[1], r: 3, label: () => '🍺 ' + tr('Brouwerij De Rode Ster: brewery tour + tasting (18 ¢)', 'Brouwerij De Rode Ster: visita + cata (18 ¢)'), fn: () => { if (!AV.txn(-18, 'De Rode Ster tour')) return; give('nl_rodester', 2); AV.toast('🍺 ' + tr('Copper kettles, a ride through the "bottling line", and two cold ones at the end. Proost!', 'Calderas de cobre, un paseo por la "línea de embotellado" y dos frías al final. ¡Proost!')); AV.mis && AV.mis.emit('brewery') } });
  /* the science ship deck */
  if (EX.spots.schip) T.push({ x: EX.spots.schip[0], z: EX.spots.schip[1], r: 3, label: () => '🔬 ' + tr('Het Wetenschapsschip: exhibitions + rooftop deck (12 ¢)', 'Het Wetenschapsschip: exposiciones + terraza (12 ¢)'), fn: () => { if (!AV.txn(-12, 'Wetenschapsschip')) return; AV.toast('🔬 ' + tr(['You built a chain reaction out of dominoes and tennis balls.', 'You stood inside a giant soap bubble.', 'You watched the IJ from the slanted rooftop: ferries, cranes, gulls.'][Math.random() * 3 | 0], ['Montaste una reacción en cadena con fichas y pelotas.', 'Te metiste dentro de una pompa de jabón gigante.', 'Miraste el IJ desde la azotea inclinada: ferris, grúas, gaviotas.'][Math.random() * 3 | 0])); AV.LW && AV.LW.rep && AV.LW.rep('amsterdam', 1); AV.mis && AV.mis.emit('science') } });
}

/* ---------- three authored missions in the new districts ---------- */
addEventListener('load', () => { const M = AV.mis, LW = AV.LW; if (!M || !LW) return; const giver = { name: L('Amsterdam East', 'Ámsterdam Este') };
  M.def('ams_o_zoo', { w: 'amsterdam', cat: 'explore', giver, title: L('A Day at De Plantage', 'Un día en De Plantage'), blurb: L('The zoo opened its gorilla island again. Get a ticket and read the keepers’ signs at four enclosures.', 'El zoo ha reabierto la isla de los gorilas. Compra la entrada y lee los carteles de los cuidadores en cuatro recintos.'),
    stages: [{ k: 'ev', ev: 'zoo_in', at: [420, 1], obj: L('Buy a zoo day pass at the gate (Plantage)', 'Compra la entrada del zoo (Plantage)') }, { k: 'ev', ev: 'zoo_fact', n: 4, at: [420, 77], obj: L('Read four enclosure signs', 'Lee cuatro carteles de los recintos') }], reward: { money: 90, rep: 2 } });
  M.def('ams_o_cuyp', { w: 'amsterdam', cat: 'side', giver, title: L('Cuypmarkt Crawl', 'Ruta por el Cuypmarkt'), blurb: L('Taste De Pijp: three stalls on the Cuypmarkt, then a tour of the brewery round the corner.', 'Prueba De Pijp: tres puestos del Cuypmarkt y luego la visita a la cervecería de la esquina.'),
    stages: [{ k: 'ev', ev: 'cuyp_buy', n: 3, at: [200, 192], obj: L('Buy from three Cuypmarkt stalls', 'Compra en tres puestos del Cuypmarkt') }, { k: 'ev', ev: 'brewery', at: [271, 158], obj: L('Take the De Rode Ster brewery tour', 'Haz la visita de De Rode Ster') }], reward: { money: 110, rep: 2 } });
  M.def('ams_o_bridges', { w: 'amsterdam', cat: 'photo', giver, title: L('Bridges of the Amstel', 'Puentes del Amstel'), blurb: L('A local zine wants your take on the Amstel: cross the Blauwbrug, the Magere Brug and the red Pythonbrug in the docklands.', 'Un fanzine quiere tu visión del Amstel: cruza el Blauwbrug, el Magere Brug y el Pythonbrug rojo de los muelles.'),
    stages: [{ k: 'go', x: 313, z: -22, r: 6, obj: L('Cross the Blauwbrug', 'Cruza el Blauwbrug') }, { k: 'go', x: 313, z: 50, r: 5, obj: L('Stand on the Magere Brug', 'Ponte en el Magere Brug') }, { k: 'go', x: 450, z: -256, r: 6, obj: L('Walk the Pythonbrug (docklands)', 'Recorre el Pythonbrug (muelles)') }], reward: { money: 120, rep: 2 } }) });
})(window.AV);
