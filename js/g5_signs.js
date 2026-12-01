/* APEVERSE 5.0 G5 - g5_signs.js : DESIGNED SIGNAGE for the whole universe (owner: "no basic generic text signs, identical neon
   letters or floating placeholder text pretending to be storefront designs").
   Every world builds its shop signs through AV.kit.sign (ctx.sign). G5 replaces that one entry point with a pipeline:
     1. FAMILY    the world's graphic identity (Ape Town psychedelic, Astro-9 holographic, Jungle Dub carved wood, Chiang Mai Thai
                  lightboxes and painted boards, Vienna gilded lacquer, Amsterdam canal boards, Sevilla / Cadiz azulejo tiles,
                  Barcelona trencadis, Paris Belle Epoque, Tokyo kanban, Koh Tao / tropical painted driftwood, Jungle Rave banners,
                  and NYC 1920s Art Deco / 1979 hand-painted / 1990s hip-hop block colour, ready for the coming timelines).
     2. CATEGORY  the business type read from its name (coffee, bar, records, ramen, bakery, barber, hostel, dive shop ...): an
                  illustrated icon and, in Thai worlds, a Thai sub-line (ร้านกาแฟ, บาร์ ...).
     3. ARTWORK   drawn on canvas in the family's style: background, ornament, icon, lettering with the family's typography and
                  effects (gilding, carving, glow, wobble), weathering. Deterministic per name (the same sign on every visit).
     4. STRUCTURE a real 3D sign: shaped, bevelled board / lacquered frame / aluminium lightbox (lit at night) / carved plank on
                  ropes / holographic emitter / neon tube on a backing / cloth banner on poles; wall brackets or posts.
     5. BRANDS    S5.brand(match, spec): hand-designed identities for named businesses (Pineapple Express, Groove Dealers, Swag,
                  ZtonedApe, Comet Ramen, Tech Market, Club Graviton, Big Blues, Giant Hostel ...). Spelling: APEVERSE, ZtonedApe.
   Public: AV.g5.sign.make(ctx, { text, sub, x, y, z, ry, w, h, family, struct, icon, neon, posts, hero })  -> THREE.Group.
   Street-name plates (style 'street') keep the municipal plate. ?g5=0 (or ?g5sign=0) keeps the old signs. */
'use strict';
(function (AV) {
const K = AV.kit; if (!K || !K.sign || !window.THREE) return;
const G5 = AV.g5 = AV.g5 || {}, Q = location.search + location.hash, TAU = Math.PI * 2, PI2 = Math.PI / 2;
const S5 = G5.sign = { on: !/[?&#]g5(sign)?=0/.test(Q), made: 0, by: {}, brands: [], log: [] };
if (!S5.on) return;
const SIGN0 = S5.orig = K.sign;
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 };
const rngOf = s => { let a = hash(s) || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967296 } };
/* ---------------- families ---------------- */
const FAM = { ape_town: 'ape', astro9: 'astro', verdalux: 'astro', nimbus: 'astro', jungle_dub: 'jdub', koh_samui_jurassic: 'tropic', koh_tao: 'tropic', da_nang: 'tropic', chiang_mai: 'thai', pai: 'thai',
  tokyo: 'japan', vienna: 'vienna', amsterdam: 'dutch', paris: 'paris', madrid: 'iberia', cadiz: 'iberia', sevilla: 'iberia', barcelona: 'barna', chefchaouen: 'maghreb', jerusalem: 'levant', judean_desert: 'levant', oaxaca: 'mex', rio: 'mex' };
const famOf = id => FAM[id] || (/rave/.test(id) ? 'rave' : /ny.*(19)?2\d|prohib|1920/.test(id) ? 'ny20' : /ny.*(19)?[78]\d|birth|hiphop_?origin/.test(id) ? 'ny79' : /ny|new_?york|brooklyn|bronx|harlem/.test(id) ? 'ny90' : 'modern');
const F = {   /* fonts: Windows / Office fonts first, safe fallbacks after */
  psy: '"Jokerman","Showcard Gothic","Segoe Print","Comic Sans MS",cursive', disp: '"Showcard Gothic","Berlin Sans FB Demi","Arial Black",Impact,sans-serif',
  tech: '"Bahnschrift","Agency FB","OCR A Extended","Segoe UI",sans-serif', hand: '"Segoe Print","Ink Free","Comic Sans MS",cursive', carve: '"Papyrus","Segoe Print","Ink Free",Georgia,serif',
  thai: '"Leelawadee UI","Leelawadee","Tahoma","Noto Sans Thai",sans-serif', sans: '"Segoe UI Black","Arial Black","Segoe UI",Arial,sans-serif', didot: '"Bodoni MT","Didot","Times New Roman",Georgia,serif',
  serif: '"Rockwell","Georgia","Times New Roman",serif', deco: '"Broadway","Bauhaus 93","Poster Bodoni","Arial Black",sans-serif', script: '"Segoe Script","Brush Script MT","Lucida Handwriting",cursive', block: 'Impact,"Arial Black",sans-serif',
  jp: '"Yu Gothic UI","Meiryo","MS Gothic",sans-serif' };
/* palettes: [background, ink, accent, accent2] */
const ST = {
  ape: { struct: 'organic', font: F.psy, pal: [['#2b0f3a', '#ffe14a', '#ff4ad2', '#4affc8'], ['#0f2a3a', '#ff8ad8', '#ffe14a', '#7a5cff'], ['#3a1a08', '#7affd8', '#ff6a2a', '#ffe14a'], ['#14301a', '#ffb0f0', '#ffe14a', '#4ad8ff']], frame: 0x6a3a8a, mount: 'curly' },
  astro: { struct: 'holo', font: F.tech, pal: [['#04121c', '#7af6ff', '#ff5ad8', '#b8ff5a'], ['#0c0620', '#ff9af0', '#5ae8ff', '#ffe65a'], ['#061a10', '#a8ff7a', '#5ad8ff', '#ff7ad0']], frame: 0x1a2430, mount: 'float' },
  jdub: { struct: 'carved', font: F.carve, pal: [['#7a4a22', '#2a160a', '#e8a030', '#2a8a3a'], ['#8a5a2a', '#24140a', '#d8302a', '#f0c030'], ['#6a3e1c', '#1e1008', '#3a9a4a', '#f0c030']], frame: 0x4a2a14, mount: 'rope' },
  tropic: { struct: 'plank', font: F.hand, pal: [['#2ab8b0', '#ffffff', '#ffd24a', '#ff6a5a'], ['#ff8a5a', '#fffaf0', '#2a6aa8', '#ffe14a'], ['#f4e6c4', '#1a5a8a', '#ff6a3a', '#2aa87a'], ['#ffd84a', '#1a3a5a', '#ff4a6a', '#2ab8b0']], frame: 0x8a6a4a, mount: 'rope' },
  thai: { struct: 'thai', font: F.sans, pal: [['#ffffff', '#c81a1a', '#1a4a9a', '#f0b020'], ['#c81a24', '#ffffff', '#ffd23a', '#1a1a1a'], ['#1a5a3a', '#fff6e0', '#f0c030', '#c83a2a'], ['#ffd23a', '#1a1a2a', '#c81a1a', '#1a6a3a'], ['#1a3a8a', '#ffffff', '#ffd23a', '#e8303a'], ['#f4ece0', '#2a2a2a', '#b8862a', '#7a1a1a']], frame: 0xc8ccd0, mount: 'bracket' },
  japan: { struct: 'lightbox', font: F.jp, pal: [['#f4f0e6', '#1a1a1a', '#c81a1a', '#1a3a6a'], ['#1a1a1a', '#ffffff', '#ffd23a', '#c81a1a'], ['#c81a1a', '#ffffff', '#1a1a1a', '#ffd23a']], frame: 0x2a2a2a, mount: 'bracket' },
  vienna: { struct: 'gilded', font: F.didot, pal: [['#0e0e10', '#e0bc62', '#a8842a', '#f6e2a0'], ['#13291f', '#e2c070', '#a8842a', '#f6e2a0'], ['#3a0f14', '#e8cc80', '#a8842a', '#f6e2a0'], ['#101a2e', '#e0c070', '#a8842a', '#f6e2a0']], frame: 0xc8a050, mount: 'scroll' },
  paris: { struct: 'gilded', font: F.didot, pal: [['#14213a', '#e6c46a', '#a8842a', '#fff0c0'], ['#3a1414', '#ecd08a', '#a8842a', '#fff0c0'], ['#0e2a24', '#e6c46a', '#a8842a', '#fff0c0']], frame: 0xc8a050, mount: 'scroll' },
  dutch: { struct: 'board', font: F.serif, pal: [['#1d3a2a', '#f2e6c8', '#c8a050', '#8a2a1a'], ['#5a1a1a', '#f2e6c8', '#d8b060', '#1d3a2a'], ['#1a2a3e', '#f2e6c8', '#d8b060', '#c8402a'], ['#2a2a2a', '#f4d88a', '#c8402a', '#f2e6c8']], frame: 0x2a1a10, mount: 'bracket' },
  iberia: { struct: 'tile', font: F.serif, pal: [['#f6f0e0', '#1a3a8a', '#e0a020', '#1a3a8a'], ['#f6f0e0', '#1a4a9a', '#3a8a4a', '#d8a020']], frame: 0x8a5a3a, mount: 'bracket' },
  barna: { struct: 'tile', font: F.didot, pal: [['#f4ecd8', '#1a2a5a', '#e0602a', '#2a8a7a'], ['#f4ecd8', '#5a1a2a', '#2a6aa8', '#e8b030']], frame: 0x3a2a1a, mount: 'scroll', mosaic: true },
  maghreb: { struct: 'board', font: F.serif, pal: [['#2a6ab8', '#ffffff', '#f0c030', '#1a3a7a'], ['#e8f0ff', '#1a4a9a', '#d8603a', '#2a6ab8']], frame: 0x1a4a9a, mount: 'bracket', arch: true },
  levant: { struct: 'board', font: F.serif, pal: [['#e8dcc0', '#3a2a1a', '#1a5a7a', '#8a3a1a'], ['#1a3a5a', '#f2e6c8', '#d8b060', '#8a3a1a']], frame: 0xb8a888, mount: 'bracket', arch: true },
  mex: { struct: 'board', font: F.disp, pal: [['#e8305a', '#ffffff', '#ffd23a', '#2ab88a'], ['#2ab88a', '#ffffff', '#ff6a2a', '#ffd23a'], ['#ffd23a', '#2a1a5a', '#e8305a', '#2a8ab8']], frame: 0x6a3a1a, mount: 'bracket' },
  ny20: { struct: 'gilded', font: F.deco, pal: [['#101014', '#e8c870', '#b08a3a', '#f8e6b0'], ['#0e2a2a', '#e8c870', '#b08a3a', '#f8e6b0'], ['#2a0e1a', '#e8c870', '#b08a3a', '#f8e6b0']], frame: 0xb89448, mount: 'scroll', deco: true },
  ny79: { struct: 'board', font: F.script, pal: [['#f4ead8', '#c81a1a', '#1a1a1a', '#ffb81a'], ['#c81a1a', '#fff6e0', '#1a1a1a', '#ffd23a'], ['#1a3a6a', '#ffd23a', '#ffffff', '#e8302a']], frame: 0x3a2a1a, mount: 'bracket' },
  ny90: { struct: 'lightbox', font: F.block, pal: [['#ffd23a', '#1a1a1a', '#e8302a', '#2a6ad8'], ['#1a1a1a', '#ffd23a', '#e8302a', '#ffffff'], ['#e8302a', '#ffffff', '#1a1a1a', '#ffd23a'], ['#2a6ad8', '#ffffff', '#ffd23a', '#1a1a1a']], frame: 0x2a2a2a, mount: 'bracket' },
  rave: { struct: 'banner', font: F.psy, pal: [['#1a0a2a', '#ff5ad8', '#5affd8', '#ffe65a'], ['#0a1a2a', '#ffe65a', '#ff5a8a', '#5ad8ff']], frame: 0xb8a070, mount: 'poles' },
  modern: { struct: 'board', font: F.sans, pal: [['#1a1a1e', '#ffffff', '#e8a030', '#4ab8e8'], ['#f4f2ec', '#1a1a1e', '#c8402a', '#2a6aa8'], ['#2a4a3a', '#f4f0e0', '#e8c060', '#ffffff']], frame: 0x2a2a2a, mount: 'bracket' } };
/* ---------------- categories: icon + Thai sub-line ---------------- */
const CAT = [
  [/coffee|caf[eé]|espresso|roast|kaffee|koffie|kissa/i, 'cup', 'COFFEE', 'ร้านกาแฟ'], [/ramen|noodle|pho\b|soba|udon|khao ?soi/i, 'bowl', 'NOODLES', 'ก๋วยเตี๋ยว'],
  [/records?\b|vinyl|music|sound|beats?|groove|dub\b|reggae|dj\b|disco|turntabl|crate/i, 'record', 'RECORDS', 'แผ่นเสียง'], [/karaoke|sing\b/i, 'mic', 'KARAOKE', 'คาราโอเกะ'],
  [/pizza/i, 'pizza', 'PIZZA', 'พิซซ่า'], [/bak(e|ery)|bread|croissant|patisser|boulang|pastel|b[aä]ckerei|bakkerij|donut/i, 'bread', 'BAKERY', 'เบเกอรี่'],
  [/barber|hair|salon|friseur|kapper/i, 'scissors', 'BARBER', 'ร้านตัดผม'], [/tattoo|ink\b/i, 'star', 'TATTOO', 'สัก'], [/book|libr|buch|boek/i, 'book', 'BOOKS', 'ร้านหนังสือ'],
  [/pharm|apothe|chemist|clinic|farmac/i, 'cross', 'PHARMACY', 'ร้านขายยา'], [/hostel|hotel|inn\b|guest|sleep|lodge|pension|backpack/i, 'bed', 'HOSTEL', 'ที่พัก'],
  [/dive|scuba|snorkel/i, 'diver', 'DIVE CENTRE', 'ดำน้ำ'], [/surf/i, 'surf', 'SURF', 'โต้คลื่น'], [/massage|spa\b|yoga|lotus|temple|wat\b|meditat/i, 'lotus', 'MASSAGE', 'นวดแผนไทย'],
  [/tea\b|matcha|chai|herb|leaf|ganja|weed|cannabis|420|kush|bud\b|dispens/i, 'leaf', 'HERBS', 'สมุนไพร'], [/fish|sea ?food|sushi|oyster|marisc/i, 'fish', 'SEAFOOD', 'อาหารทะเล'],
  [/ice ?cream|gelat|helad|eis\b/i, 'icecream', 'ICE CREAM', 'ไอศกรีม'], [/guitar|instrument|piano|drum/i, 'guitar', 'INSTRUMENTS', 'เครื่องดนตรี'], [/cinema|film|movie|theat|kino/i, 'film', 'CINEMA', 'โรงหนัง'],
  [/fashion|boutique|swag|wear|cloth|vintage|thrift|tailor|mode\b|shoe|sneaker/i, 'hanger', 'BOUTIQUE', 'ร้านเสื้อผ้า'], [/juice|smoothie|shake|pineapple|mango|coconut|fruit/i, 'pineapple', 'JUICE BAR', 'น้ำผลไม้'],
  [/bar\b|pub\b|beer|brew|tavern|saloon|lounge|cocktail|club|kneipe|beisl|tiki|rum\b|wine|vino|heuriger/i, 'cocktail', 'BAR', 'บาร์'],
  [/mushroom|psy|shroom|trip/i, 'mushroom', 'PSYCHEDELIC', 'เห็ด'], [/space|astro|comet|planet|galax|orbit|moon|star\b|nebula|quasar|graviton/i, 'planet', '', 'อวกาศ'],
  [/\bape|apeverse|ztoned|monkey|gorilla|chimp/i, 'ape', '', ''], [/market|bazaar|souk|mart\b|shop|store|tienda|laden|winkel|tech/i, 'bag', 'SHOP', 'ร้านค้า'],
  [/taco|burrito|food|kitchen|grill|bbq|eat|diner|deli|restaurant|bistro|tapas|curry|wurst|schnitzel|tasca|cantina|street food/i, 'bowl', 'KITCHEN', 'ร้านอาหาร'], [/\bart\b|gallery|studio|paint/i, 'brush', 'GALLERY', 'แกลเลอรี'] ];
const catOf = t => { for (const c of CAT) if (c[0].test(t)) return { icon: c[1], en: c[2], th: c[3] }; return { icon: 'sun', en: '', th: '' } };
/* ---------------- icon painters (centred on x, y; size s) ---------------- */
function icon(c, k, x, y, s, ink, acc, acc2) { c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.lineJoin = c.lineCap = 'round'; c.fillStyle = ink; c.strokeStyle = ink; c.lineWidth = 7;
  const P = (pts, close, fill) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (close) c.closePath(); fill ? c.fill() : c.stroke() }, O = (x0, y0, rx, ry, fill) => { c.beginPath(); c.ellipse(x0, y0, rx, ry, 0, 0, TAU); fill ? c.fill() : c.stroke() };
  switch (k) {
    case 'cup': c.fillStyle = acc; P([[-34, -10], [30, -10], [24, 40], [-28, 40]], 1, 1); c.stroke(); O(36, 12, 13, 15); c.strokeStyle = acc2; c.lineWidth = 5; for (const dx of [-14, 0, 14]) { c.beginPath(); c.moveTo(dx, -20); c.bezierCurveTo(dx - 8, -32, dx + 8, -40, dx, -52); c.stroke() } c.strokeStyle = ink; O(-2, 46, 42, 6); break;
    case 'bowl': c.fillStyle = acc; c.beginPath(); c.arc(0, 0, 44, 0, Math.PI); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 5; for (const dx of [-18, -2, 14]) { c.beginPath(); c.moveTo(dx, -2); c.bezierCurveTo(dx - 10, -20, dx + 10, -26, dx, -44); c.stroke() } c.lineWidth = 6; P([[22, -8], [50, -50]]); P([[30, -6], [58, -44]]); break;
    case 'record': c.fillStyle = '#111'; O(0, 0, 46, 46, 1); c.strokeStyle = '#3a3a3a'; c.lineWidth = 2; for (const r of [38, 32, 26]) O(0, 0, r, r); c.fillStyle = acc; O(0, 0, 15, 15, 1); c.fillStyle = '#111'; O(0, 0, 3, 3, 1); c.strokeStyle = acc2; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 41, -1.1, -.4); c.stroke(); break;
    case 'mic': c.fillStyle = acc; O(0, -24, 16, 22, 1); O(0, -24, 16, 22); P([[0, 0], [0, 40]]); P([[-18, 42], [18, 42]]); c.lineWidth = 5; c.beginPath(); c.arc(0, -16, 26, .2, Math.PI - .2); c.stroke(); break;
    case 'pizza': c.fillStyle = acc; P([[0, 46], [-38, -34], [38, -34]], 1, 1); P([[0, 46], [-38, -34], [38, -34]], 1); c.fillStyle = acc2; for (const [px, py] of [[-12, -16], [10, -10], [0, 14]]) O(px, py, 8, 8, 1); c.lineWidth = 10; c.beginPath(); c.moveTo(-40, -36); c.quadraticCurveTo(0, -48, 40, -36); c.stroke(); break;
    case 'bread': c.fillStyle = acc; c.beginPath(); c.moveTo(-46, 16); c.bezierCurveTo(-40, -30, 40, -30, 46, 16); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 5; for (const dx of [-20, 0, 20]) P([[dx - 6, 6], [dx + 6, -14]]); break;
    case 'scissors': O(-20, 30, 12, 12); O(20, 30, 12, 12); P([[-12, 20], [22, -44]]); P([[12, 20], [-22, -44]]); c.fillStyle = acc; O(0, 2, 4, 4, 1); break;
    case 'book': c.fillStyle = acc; P([[0, -30], [-44, -38], [-44, 30], [0, 38]], 1, 1); c.fillStyle = acc2; P([[0, -30], [44, -38], [44, 30], [0, 38]], 1, 1); P([[0, -30], [0, 38]]); break;
    case 'cross': c.fillStyle = acc; c.fillRect(-14, -44, 28, 88); c.fillRect(-44, -14, 88, 28); break;
    case 'bed': c.fillStyle = acc; c.fillRect(-46, 0, 92, 22); P([[-46, -30], [-46, 40]]); P([[46, 10], [46, 40]]); c.fillStyle = acc2; O(-28, -6, 14, 9, 1); c.fillStyle = ink; c.font = 'bold 26px sans-serif'; c.fillText('z', 16, -24); c.fillText('z', 30, -40); break;
    case 'diver': c.fillStyle = '#c81a1a'; c.fillRect(-44, -32, 88, 64); c.strokeStyle = '#ffffff'; c.lineWidth = 14; P([[-44, -32], [44, 32]]); break;
    case 'surf': c.fillStyle = acc; c.save(); c.rotate(-.5); O(0, 0, 16, 50, 1); c.strokeStyle = acc2; c.lineWidth = 4; P([[0, -46], [0, 46]]); c.restore(); c.strokeStyle = acc2; c.lineWidth = 6; c.beginPath(); c.moveTo(-48, 40); c.bezierCurveTo(-30, 24, -14, 54, 6, 38); c.stroke(); break;
    case 'lotus': c.fillStyle = acc; for (const a of [-1.1, -.55, 0, .55, 1.1]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 24); c.quadraticCurveTo(-18, -8, 0, -40); c.quadraticCurveTo(18, -8, 0, 24); c.fill(); c.stroke(); c.restore() } c.lineWidth = 5; c.beginPath(); c.moveTo(-40, 34); c.quadraticCurveTo(0, 22, 40, 34); c.stroke(); break;
    case 'leaf': c.fillStyle = acc; for (let i = -3; i <= 3; i++) { c.save(); c.translate(0, 30); c.rotate(i * .38); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-9, -32 + Math.abs(i) * 6, 0, -64 + Math.abs(i) * 14); c.quadraticCurveTo(9, -32 + Math.abs(i) * 6, 0, 0); c.fill(); c.restore() } c.lineWidth = 5; P([[0, 30], [0, 48]]); break;
    case 'fish': c.fillStyle = acc; c.beginPath(); c.moveTo(-40, 0); c.quadraticCurveTo(0, -36, 34, 0); c.quadraticCurveTo(0, 36, -40, 0); c.fill(); c.stroke(); P([[34, 0], [50, -18], [50, 18]], 1, 1); c.fillStyle = ink; O(-20, -6, 4, 4, 1); break;
    case 'icecream': c.fillStyle = '#d8a050'; P([[-22, -2], [22, -2], [0, 48]], 1, 1); c.fillStyle = acc; O(-10, -16, 18, 18, 1); c.fillStyle = acc2; O(10, -22, 18, 18, 1); c.fillStyle = '#c81a1a'; O(2, -42, 6, 6, 1); break;
    case 'guitar': c.fillStyle = acc; O(-6, 18, 24, 26, 1); O(10, -6, 18, 18, 1); c.fillStyle = ink; O(2, 8, 7, 7, 1); c.lineWidth = 8; P([[10, -6], [44, -46]]); break;
    case 'film': c.fillStyle = ink; c.fillRect(-46, -28, 92, 56); c.fillStyle = acc; for (let i = 0; i < 6; i++) { c.fillRect(-42 + i * 15, -24, 8, 8); c.fillRect(-42 + i * 15, 16, 8, 8) } c.fillStyle = acc2; c.fillRect(-30, -10, 60, 20); break;
    case 'hanger': c.lineWidth = 6; c.beginPath(); c.arc(0, -30, 10, Math.PI, TAU * .9); c.stroke(); P([[0, -20], [-46, 20], [46, 20], [0, -20]]); c.fillStyle = acc; P([[-30, 24], [30, 24], [24, 50], [-24, 50]], 1, 1); break;
    case 'pineapple': c.fillStyle = acc; O(0, 14, 26, 34, 1); c.lineWidth = 3; for (let k = -3; k <= 3; k++) { P([[k * 10 - 22, -14], [k * 10 + 22, 44]]); P([[k * 10 + 22, -14], [k * 10 - 22, 44]]) } c.fillStyle = acc2; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(0, -18); c.quadraticCurveTo(k * 10, -40, k * 16, -54); c.quadraticCurveTo(k * 4, -36, 0, -18); c.fill() } break;
    case 'cocktail': c.fillStyle = acc; P([[-38, -36], [38, -36], [0, 6]], 1, 1); P([[-38, -36], [38, -36], [0, 6]], 1); P([[0, 6], [0, 42]]); P([[-20, 44], [20, 44]]); c.fillStyle = acc2; O(18, -42, 10, 10, 1); c.lineWidth = 4; P([[-10, -26], [30, -58]]); break;
    case 'mushroom': c.fillStyle = acc; c.beginPath(); c.arc(0, 0, 44, Math.PI, TAU); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff6e0'; for (const [px, py, r] of [[-20, -18, 7], [8, -28, 6], [24, -10, 5]]) O(px, py, r, r, 1); c.fillStyle = acc2; P([[-14, 0], [14, 0], [10, 44], [-10, 44]], 1, 1); break;
    case 'planet': c.fillStyle = acc; O(0, 0, 30, 30, 1); c.strokeStyle = acc2; c.lineWidth = 6; c.beginPath(); c.ellipse(0, 0, 52, 14, -.35, 0, TAU); c.stroke(); c.fillStyle = ink; for (const [px, py] of [[-40, -36], [42, -30], [34, 40]]) O(px, py, 3, 3, 1); break;
    case 'ape': c.fillStyle = '#3a2416'; O(0, 0, 44, 42, 1); O(-44, -2, 12, 14, 1); O(44, -2, 12, 14, 1); c.fillStyle = '#d8a878'; O(0, 10, 30, 26, 1); O(-14, -10, 12, 12, 1); O(14, -10, 12, 12, 1); c.fillStyle = '#111'; O(-14, -10, 5, 6, 1); O(14, -10, 5, 6, 1); c.lineWidth = 4; c.strokeStyle = '#3a2416'; c.beginPath(); c.arc(0, 18, 12, .3, Math.PI - .3); c.stroke(); c.fillStyle = acc; c.fillRect(-26, -16, 22, 9); c.fillRect(4, -16, 22, 9); break;
    case 'bag': c.fillStyle = acc; c.fillRect(-34, -14, 68, 58); c.strokeRect(-34, -14, 68, 58); c.beginPath(); c.arc(0, -14, 16, Math.PI, TAU); c.stroke(); break;
    case 'brush': c.fillStyle = acc; c.save(); c.rotate(.7); c.fillRect(-6, -50, 12, 60); c.fillStyle = acc2; c.beginPath(); c.moveTo(-10, 10); c.quadraticCurveTo(0, 50, 10, 10); c.fill(); c.restore(); c.fillStyle = ink; O(-26, 30, 10, 6, 1); break;
    case 'star': c.fillStyle = acc; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - PI2, r = i % 2 ? 20 : 46; c.lineTo(Math.cos(a) * r, Math.sin(a) * r) } c.closePath(); c.fill(); c.stroke(); break;
    default: c.fillStyle = acc; O(0, 0, 22, 22, 1); c.strokeStyle = acc; c.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P([[Math.cos(a) * 30, Math.sin(a) * 30], [Math.cos(a) * 46, Math.sin(a) * 46]]) } }
  c.restore() }
/* ---------------- text helpers ---------------- */
function fitLines(c, txt, font, maxW, maxH, fs0, lh) { const words = String(txt).split(/\s+/); let fs = fs0, lines; lh = lh || 1.08;
  for (; fs > 14; fs -= 2) { c.font = font(fs); lines = []; let l = ''; for (const w of words) { const t = l ? l + ' ' + w : w; if (c.measureText(t).width > maxW && l) { lines.push(l); l = w } else l = t } lines.push(l);
    if (lines.length * fs * lh <= maxH && lines.every(s => c.measureText(s).width <= maxW)) break } return { fs, lines, lh } }
function drawLines(c, L, cx, cy, fx) { const y0 = cy - (L.lines.length - 1) * L.fs * L.lh / 2; L.lines.forEach((s, i) => fx(s, cx, y0 + i * L.fs * L.lh)) }
/* wobbly psychedelic lettering: per-glyph bounce and tilt */
function wobble(c, s, cx, y, fs, fill, stroke, r) { const w = c.measureText(s).width; let x = cx - w / 2; c.textAlign = 'center'; for (const ch of s) { const cw = c.measureText(ch).width, dy = Math.sin(x * .03 + r * 6) * fs * .08, a = Math.sin(x * .05 + r * 3) * .08;
  c.save(); c.translate(x + cw / 2, y + dy); c.rotate(a); c.lineWidth = fs * .16; c.strokeStyle = stroke; c.strokeText(ch, 0, 0); c.fillStyle = fill; c.fillText(ch, 0, 0); c.restore(); x += cw } }
function grain(c, W, H, r, a, col) { c.globalAlpha = a; for (let i = 0; i < 120; i++) { c.fillStyle = col || (i % 2 ? '#000' : '#fff'); c.fillRect(r() * W, r() * H, 1 + r() * W * .08, 1 + r() * 2) } c.globalAlpha = 1 }
/* ---------------- ARTWORK ---------------- */
function paint(c, W, H, d) { const { fam, pal, text, sub, neon } = d, r = d.rng || rngOf(fam + '|' + text), ic = d.icon, [bg, ink, acc, acc2] = pal, st = ST[fam] || ST.modern, hasIcon = ic && ic !== 'none';
  const tx = hasIcon ? W * .58 + H * .02 : W / 2, tw = hasIcon ? W - H * 1.05 - W * .06 : W * .86, ix = H * .52, iy = H * .5, is = H * .62;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (neon) {   /* night sign: dark backing, glowing tube lettering in the family's typography */
    c.fillStyle = bg && /^#0|^#1/.test(bg) ? bg : '#0a0a12'; c.fillRect(0, 0, W, H); const g = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * .6); g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const tube = acc, L = fitLines(c, text, s => 'bold ' + s + 'px ' + st.font, tw, H * (sub ? .52 : .7), Math.round(H * .44));
    drawLines(c, L, tx, H * (sub ? .4 : .5), (s, x, y) => { c.shadowColor = tube; c.shadowBlur = H * .08; c.lineWidth = H * .025; c.strokeStyle = tube; c.strokeText(s, x, y); c.shadowBlur = H * .03; c.fillStyle = '#ffffff'; c.fillText(s, x, y); c.shadowBlur = 0 });
    if (sub) { c.font = Math.round(H * .11) + 'px ' + (/[฀-๿]/.test(sub) ? F.thai : st.font); let fs = Math.round(H * .11); while (c.measureText(sub).width > tw && fs > 10) { fs -= 2; c.font = c.font.replace(/\d+px/, fs + 'px') } c.shadowColor = acc2; c.shadowBlur = 14; c.fillStyle = acc2; c.fillText(sub, tx, H * .8); c.shadowBlur = 0 }
    if (hasIcon) { c.shadowColor = acc2; c.shadowBlur = 18; icon(c, ic, ix, iy, is, acc2, 'rgba(0,0,0,0)', acc2); c.shadowBlur = 0 } return }
  /* ---- backgrounds ---- */
  if (fam === 'ape' || fam === 'rave') { c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W * (.3 + r() * .4), H * .5); for (let i = 18; i > 0; i--) { c.fillStyle = i % 2 ? bg : [acc, acc2, ink][i % 3]; c.globalAlpha = .55; c.beginPath(); for (let a = 0; a <= TAU + .01; a += .2) { const rr = i * W * .045 * (1 + .12 * Math.sin(a * 5 + i)); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * .7) } c.fill() } c.restore(); c.globalAlpha = 1;
    c.fillStyle = 'rgba(0,0,0,.38)'; c.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { c.fillStyle = [acc, acc2, ink][i % 3]; c.beginPath(); c.arc(r() * W, r() < .5 ? H * (.06 + r() * .1) : H * (.84 + r() * .1), 3 + r() * 6, 0, TAU); c.fill() } }
  else if (fam === 'astro') { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = ink; c.globalAlpha = .12; c.lineWidth = 1; for (let x = 0; x < W; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke() } for (let y = 0; y < H; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke() }
    c.globalAlpha = .2; for (let y = 0; y < H; y += 4) { c.fillStyle = '#000'; c.fillRect(0, y, W, 1.5) } c.globalAlpha = 1; c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.moveTo(18, 30); c.lineTo(30, 14); c.lineTo(W - 30, 14); c.lineTo(W - 14, 30); c.lineTo(W - 14, H - 30); c.lineTo(W - 30, H - 14); c.lineTo(30, H - 14); c.lineTo(14, H - 30); c.closePath(); c.stroke();
    c.strokeStyle = acc; c.lineWidth = 2; c.globalAlpha = .75; for (let i = 0; i < 26; i++) { const gx = 44 + i * (W - 88) / 26, gy = H - 26; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + 6 * Math.cos(i * 7), gy - 6 - (i * 13) % 8); c.lineTo(gx + 10, gy - (i * 5) % 9); c.stroke() } c.globalAlpha = 1 }
  else if (fam === 'jdub' || fam === 'tropic') { c.fillStyle = bg; c.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { c.strokeStyle = i % 3 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.08)'; c.lineWidth = 1 + r() * 3; c.beginPath(); const y = r() * H; c.moveTo(0, y); for (let x = 0; x <= W; x += W / 8) c.lineTo(x, y + Math.sin(x * .01 + i) * 4 + (r() - .5) * 3); c.stroke() }
    if (fam === 'jdub') { const bh = H * .055; ['#d8302a', '#f0c030', '#2a8a3a'].forEach((h, i) => { c.fillStyle = h; c.globalAlpha = .85; c.fillRect(W * .08, H - bh * (3.8 - i), W * .84, bh) }); c.globalAlpha = 1;
      c.fillStyle = '#2a6a2a'; for (const [lx, ly, a] of [[W * .03, H * .1, .6], [W * .97, H * .1, 2.5], [W * .03, H * .9, -.6], [W * .97, H * .9, -2.5]]) { c.save(); c.translate(lx, ly); c.rotate(a); for (let k = 0; k < 3; k++) { c.rotate(.45); c.beginPath(); c.ellipse(H * .1, 0, H * .1, H * .03, 0, 0, TAU); c.fill() } c.restore() } }
    else { c.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 8; i++) c.fillRect(0, r() * H, W, 2 + r() * 6); c.strokeStyle = acc; c.lineWidth = H * .03; c.beginPath(); for (let x = 0; x <= W; x += 8) c.lineTo(x, H * .9 + Math.sin(x * .04) * H * .03); c.stroke(); c.fillStyle = acc2; c.beginPath(); c.arc(W * .93, H * .18, H * .08, 0, TAU); c.fill() } }
  else if (fam === 'iberia' || fam === 'barna') { c.fillStyle = bg; c.fillRect(0, 0, W, H); const ts = H / 6;
    for (let x = 0; x < W; x += ts) for (const y of [0, H - ts]) { c.fillStyle = Math.round(x / ts) % 2 ? acc2 : '#f6f0e0'; c.fillRect(x + 1, y + 1, ts - 2, ts - 2); c.fillStyle = ink; c.beginPath(); c.arc(x + ts / 2, y + ts / 2, ts * .28, 0, TAU); c.fill(); c.fillStyle = acc; c.beginPath(); c.arc(x + ts / 2, y + ts / 2, ts * .14, 0, TAU); c.fill() }
    if (st.mosaic) { for (let i = 0; i < 90; i++) { c.fillStyle = [acc, acc2, ink, '#e8e0c8'][i % 4]; c.globalAlpha = .25; const x = r() * W, y = ts + r() * (H - 2 * ts); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10 + r() * 14, y + r() * 8); c.lineTo(x + r() * 10, y + 10 + r() * 10); c.fill() } c.globalAlpha = 1 } }
  else if (fam === 'thai') { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = acc; c.fillRect(0, H * .88, W, H * .06); c.fillStyle = acc2; c.fillRect(0, H * .94, W, H * .06);
    c.strokeStyle = acc2; c.lineWidth = 3; for (const [kx, ky, sx] of [[12, 12, 1], [W - 12, 12, -1]]) { c.save(); c.translate(kx, ky); c.scale(sx, 1); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(H * .2, 0, H * .12, H * .12); c.quadraticCurveTo(H * .05, H * .2, 0, H * .3); c.stroke(); c.beginPath(); c.arc(H * .08, H * .08, H * .03, 0, TAU); c.stroke(); c.restore() } }
  else { c.fillStyle = bg; c.fillRect(0, 0, W, H);
    if (st.struct === 'gilded') { c.strokeStyle = acc; c.lineWidth = 4; c.strokeRect(16, 16, W - 32, H - 32); c.lineWidth = 1.5; c.strokeRect(26, 26, W - 52, H - 52);
      if (st.deco) { c.save(); c.translate(W / 2, H); c.strokeStyle = acc; c.globalAlpha = .3; c.lineWidth = 2; for (let i = 0; i < 17; i++) { const a = Math.PI + i / 16 * Math.PI; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * W, Math.sin(a) * W); c.stroke() } c.restore(); c.globalAlpha = 1 }
      else for (const [fx, fy] of [[40, 40], [W - 40, 40], [40, H - 40], [W - 40, H - 40]]) { c.fillStyle = acc; c.beginPath(); c.arc(fx, fy, 5, 0, TAU); c.fill() } }
    else if (fam === 'ny90') { c.fillStyle = acc; c.fillRect(0, 0, W, H * .08); c.fillRect(0, H * .92, W, H * .08); c.globalAlpha = .25; c.strokeStyle = acc2; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); const x = r() * W, y = r() * H; c.moveTo(x, y); c.bezierCurveTo(x + 30, y - 20, x + 50, y + 20, x + 80, y - 5); c.stroke() } c.globalAlpha = 1 }
    else if (fam === 'ny79') { c.strokeStyle = acc; c.lineWidth = 6; c.strokeRect(14, 14, W - 28, H - 28) }
    else { c.strokeStyle = acc; c.lineWidth = 3; c.strokeRect(14, 14, W - 28, H - 28) } }
  /* ---- icon ---- */
  if (hasIcon) { if (fam === 'jdub') icon(c, ic, ix + 3, iy + 3, is, 'rgba(0,0,0,.45)', 'rgba(0,0,0,.35)', 'rgba(0,0,0,.35)'); icon(c, ic, ix, iy, is, fam === 'jdub' ? '#2a160a' : ink, acc, acc2) }
  /* ---- lettering ---- */
  const it = fam === 'vienna' || fam === 'paris', mainH = H * (sub ? .5 : .66), cy = H * (sub ? .4 : .48), font = s => (it ? 'italic bold ' : 'bold ') + s + 'px ' + st.font, L = fitLines(c, text, font, tw, mainH, Math.round(H * .4));
  c.font = font(L.fs);
  if (fam === 'ape' || fam === 'rave') drawLines(c, L, tx, cy, (s, x, y) => { const g = c.createLinearGradient(0, y - L.fs / 2, 0, y + L.fs / 2); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, ink); g.addColorStop(1, acc); wobble(c, s, x, y, L.fs, g, '#1a0626', r()) });
  else if (fam === 'astro') drawLines(c, L, tx, cy, (s, x, y) => { c.shadowColor = ink; c.shadowBlur = L.fs * .35; c.fillStyle = ink; c.fillText(s, x, y); c.shadowBlur = 0; c.globalAlpha = .4; c.fillStyle = acc; c.fillText(s, x + 2, y + 1); c.globalAlpha = 1 });
  else if (fam === 'jdub') drawLines(c, L, tx, cy, (s, x, y) => { c.fillStyle = 'rgba(255,230,180,.35)'; c.fillText(s, x + 2, y + 2); c.fillStyle = '#1e1008'; c.fillText(s, x, y); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillText(s, x - 1, y - 1) });
  else if (st.struct === 'gilded') drawLines(c, L, tx, cy, (s, x, y) => { const g = c.createLinearGradient(0, y - L.fs / 2, 0, y + L.fs / 2); g.addColorStop(0, pal[3]); g.addColorStop(.5, ink); g.addColorStop(.55, acc); g.addColorStop(1, pal[3]); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillText(s, x + 2, y + 3); c.fillStyle = g; c.fillText(s, x, y) });
  else if (fam === 'ny79' || fam === 'mex' || fam === 'tropic') drawLines(c, L, tx, cy, (s, x, y) => { c.fillStyle = acc; c.fillText(s, x + L.fs * .06, y + L.fs * .06); c.lineWidth = L.fs * .06; c.strokeStyle = 'rgba(0,0,0,.55)'; c.strokeText(s, x, y); c.fillStyle = ink; c.fillText(s, x, y) });
  else if (fam === 'ny90') drawLines(c, L, tx, cy, (s, x, y) => { c.fillStyle = acc; c.fillText(s, x + L.fs * .07, y + L.fs * .07); c.fillStyle = ink; c.fillText(s, x, y) });
  else drawLines(c, L, tx, cy, (s, x, y) => { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillText(s, x + 2, y + 2); c.fillStyle = ink; c.fillText(s, x, y) });
  if (sub) { const thai = /[฀-๿]/.test(sub); let fs = Math.round(H * (thai ? .12 : .1)); const sf = () => (st.struct === 'gilded' ? '' : 'bold ') + fs + 'px ' + (thai ? F.thai : st.struct === 'gilded' ? F.didot : st.font);
    c.font = sf(); while (c.measureText(sub).width > tw && fs > 10) { fs -= 2; c.font = sf() } c.fillStyle = fam === 'thai' ? acc : st.struct === 'gilded' ? acc : fam === 'jdub' ? '#2a160a' : ink; c.fillText(sub, tx, H * (fam === 'thai' ? .73 : .76)) }
  if (fam !== 'astro' && fam !== 'ape' && fam !== 'rave') grain(c, W, H, r, fam === 'jdub' || fam === 'tropic' ? .1 : .04) }
/* ---------------- brands (hand-designed identities) ---------------- */
S5.brand = (re, spec) => S5.brands.push([re, spec]);
const brandOf = t => { for (const [re, sp] of S5.brands) if (re.test(t)) return sp; return null };
S5.brand(/^pineapple express/i, { fam: 'thai', struct: 'lightbox', pal: ['#ffffff', '#1d4a22', '#f2b81e', '#2f8a2a'], icon: 'pineapple', sub: 'GARDEN BAR · LIVE DJs · สับปะรด เอ็กซ์เพรส', hero: true });
S5.brand(/groove dealers/i, { pal: ['#141018', '#ffd23a', '#ff4ad2', '#4ad8ff'], icon: 'record', sub: 'VINYL · DECKS · DIGGING', hero: true });
S5.brand(/^swag\b/i, { pal: ['#ff4ad2', '#ffffff', '#ffe14a', '#1a1a1a'], icon: 'hanger', sub: 'APEVERSE STREETWEAR', hero: true });
S5.brand(/ztoned ?ape/i, { text: 'ZtonedApe', pal: ['#14301a', '#ffe14a', '#ff4ad2', '#4affc8'], icon: 'ape', sub: 'MUSIC · ART · MERCH', hero: true });
S5.brand(/^apeverse\b/i, { text: 'APEVERSE', icon: 'ape', hero: true });
S5.brand(/comet ramen/i, { fam: 'astro', icon: 'bowl', sub: 'NOODLES AT ESCAPE VELOCITY', hero: true });
S5.brand(/tech market/i, { fam: 'astro', icon: 'planet', sub: 'PARTS · GADGETS · ALIEN TECH', hero: true });
S5.brand(/club graviton/i, { fam: 'astro', icon: 'planet', sub: 'ZERO-G DANCEFLOOR', hero: true });
S5.brand(/big blues/i, { fam: 'thai', pal: ['#0c0d14', '#ffffff', '#3a8aff', '#ff4ad2'], icon: 'guitar', sub: 'LIVE MUSIC BAR · ดนตรีสดทุกคืน', hero: true, neon: true });
S5.brand(/giant hostel/i, { fam: 'thai', pal: ['#ff8ab8', '#ffffff', '#c81a5a', '#1a1a2a'], icon: 'bed', sub: 'BACKPACKERS · ไจแอนท์ โฮสเทล', hero: true });
/* ---------------- textures / materials ---------------- */
let TEX = {}; const MATS = {}, TORUS = new THREE.TorusGeometry(1, .18, 5, 12, Math.PI * 1.5);
function art(d) { const key = d.key; if (TEX[key]) return TEX[key]; const cv = document.createElement('canvas'), q = (K.q && K.q()) || 1, base = d.hero ? 1024 : q >= 2 ? 768 : 512; cv.width = base; cv.height = Math.max(64, Math.round(base * d.h / d.w)); paint(cv.getContext('2d'), cv.width, cv.height, d);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return TEX[key] = t }
const frameMat = metal => MATS[metal ? 'm' : 'w'] || (MATS[metal ? 'm' : 'w'] = (() => { const m = K.floraMat(0, { rough: metal ? .32 : .78, metal: metal ? .7 : 0 }); m.userData.shared = true; return m })());
/* outline shapes in metres, centred */
function outline(kind, w, h, r) { const s = new THREE.Shape(), x0 = -w / 2, y0 = -h / 2, x1 = w / 2, y1 = h / 2;
  if (kind === 'organic') { const n = 32; for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = 1 + .05 * Math.sin(a * 5 + r * 6) + .025 * Math.sin(a * 9), ca = Math.cos(a), sa = Math.sin(a); const px = Math.sign(ca) * Math.pow(Math.abs(ca), .4) * w / 2 * rr, py = Math.sign(sa) * Math.pow(Math.abs(sa), .4) * h / 2 * rr; i ? s.lineTo(px, py) : s.moveTo(px, py) } s.closePath(); return s }
  if (kind === 'plank') { let q = r; const j = () => (q = (q * 9301 + 49297) % 233280 / 233280 || .37, (q - .5) * h * .08); s.moveTo(x0 + j(), y0 + j()); s.lineTo(0, y0 + j()); s.lineTo(x1 + j(), y0 + j()); s.lineTo(x1 + j() * .5, 0); s.lineTo(x1 + j(), y1 + j()); s.lineTo(0, y1 + j()); s.lineTo(x0 + j(), y1 + j()); s.lineTo(x0 + j() * .5, 0); s.closePath(); return s }
  if (kind === 'arch') { s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1 - h * .25); s.quadraticCurveTo(x1, y1, 0, y1); s.quadraticCurveTo(x0, y1, x0, y1 - h * .25); s.closePath(); return s }
  if (kind === 'chamfer') { const c = Math.min(w, h) * .12; s.moveTo(x0 + c, y0); s.lineTo(x1 - c, y0); s.lineTo(x1, y0 + c); s.lineTo(x1, y1 - c); s.lineTo(x1 - c, y1); s.lineTo(x0 + c, y1); s.lineTo(x0, y1 - c); s.lineTo(x0, y0 + c); s.closePath(); return s }
  const k = kind === 'round' ? Math.min(w, h) * .12 : Math.min(w, h) * .04; s.moveTo(x0 + k, y0); s.lineTo(x1 - k, y0); s.quadraticCurveTo(x1, y0, x1, y0 + k); s.lineTo(x1, y1 - k); s.quadraticCurveTo(x1, y1, x1 - k, y1); s.lineTo(x0 + k, y1); s.quadraticCurveTo(x0, y1, x0, y1 - k); s.lineTo(x0, y0 + k); s.quadraticCurveTo(x0, y0, x0 + k, y0); return s }
function faceGeo(shape, w, h) { const g = new THREE.ShapeGeometry(shape, 6), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); uv.needsUpdate = true; return g }
const M = K.M, BG = K.BG;
/* ---------------- STRUCTURE ---------------- */
function build(ctx, o) {
  const fam = o.fam, st = ST[fam] || ST.modern, struct = o.struct || st.struct, w = o.w, h = o.h, r = o.r, g = new THREE.Group(); g.position.set(o.x, o.y, o.z); g.rotation.y = o.ry || 0; g.name = 'g5sign:' + o.text; g.userData.g5sign = { fam, struct, text: o.text };
  const shapeK = struct === 'organic' ? 'organic' : struct === 'carved' || struct === 'plank' ? 'plank' : struct === 'holo' ? 'chamfer' : st.arch ? 'arch' : struct === 'lightbox' || struct === 'thai' || struct === 'neonbox' || struct === 'gilded' ? 'rect' : 'round';
  const shape = outline(shapeK, w, h, r), tex = art(o), holo = struct === 'holo', lit = !holo && (struct === 'lightbox' || struct === 'neonbox' || struct === 'thai' || o.neon);
  /* face */
  let fm; if (holo) fm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: .92, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  else if (o.neon) fm = new THREE.MeshBasicMaterial({ map: tex });
  else fm = new THREE.MeshStandardMaterial({ map: tex, roughness: struct === 'gilded' ? .45 : lit ? .35 : .8, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: lit ? .45 : .06 });
  fm.userData.lin = 1; const face = new THREE.Mesh(faceGeo(shape, w, h), fm); face.name = 'g5sign_face';
  const depth = lit ? .2 : struct === 'gilded' ? .1 : holo ? .02 : struct === 'banner' ? .01 : .07; const bt = struct === 'banner' ? 0 : struct === 'gilded' ? .03 : .015; face.position.z = depth / 2 + bt + .008; g.add(face);
  if (lit && !o.neon) face.onBeforeRender = () => { fm.emissiveIntensity = .4 + (AV.nightK || 0) * .9 };
  if (holo) { const t0 = r * 10; face.onBeforeRender = () => { fm.opacity = .86 + Math.sin(AV.now() * 1.3 + t0) * .06 } }
  /* frame / body / mounts (one merged vertex-coloured mesh) */
  const parts = [], metal = struct === 'gilded' || lit || holo;
  if (struct !== 'banner') { const bw = struct === 'gilded' ? .09 : struct === 'organic' ? .08 : .05, sh2 = outline(shapeK, w + bw * 2, h + bw * 2, r),
      eg = new THREE.ExtrudeGeometry(sh2, { depth, bevelEnabled: true, bevelThickness: struct === 'gilded' ? .03 : .015, bevelSize: struct === 'gilded' ? .03 : .012, bevelSegments: struct === 'gilded' ? 3 : 1, curveSegments: 6 }); eg.translate(0, 0, -depth / 2);
    parts.push([eg, holo ? 0x141c24 : o.neon ? 0x15151c : st.frame, null, 0]) }
  const mount = o.posts ? 'posts' : struct === 'banner' ? 'posts' : st.mount;
  if (mount === 'posts') { const pc = fam === 'ape' ? 0x8a4aa8 : fam === 'jdub' || fam === 'tropic' || fam === 'rave' ? 0x8a6a3a : 0x2a2a2a, hgt = o.y + h / 2;
    for (const s of [-1, 1]) { parts.push([BG.cyl, pc, M(s * (w / 2 + .05), h / 2 - hgt / 2, -.02, .055, hgt + .1, .055), 0]); if (fam === 'ape') parts.push([BG.hem, s < 0 ? 0xff4ad2 : 0xffe14a, M(s * (w / 2 + .05), h / 2 + .06, -.02, .16, .12, .16), .4]); else if (fam === 'rave' || fam === 'jdub' || fam === 'tropic') parts.push([BG.cone, 0x6a4a2a, M(s * (w / 2 + .05), h / 2 + .16, -.02, .07, .12, .07), 0]) } }
  else if (mount === 'rope') for (const s of [-1, 1]) parts.push([BG.cyl, 0xc8b080, M(s * w * .33, h / 2 + .2, -.03, .012, .42, .012, 0, 0, s * .2), 0], [BG.cyl, 0x2a2a2a, M(s * w * .33 - s * .04, h / 2 + .4, -.12, .02, .25, .02, PI2, 0, 0), 0]);
  else if (mount === 'scroll') for (const s of [-1, 1]) parts.push([BG.box, 0x1a1a1a, M(s * w * .36, h / 2 + .12, -.16, .04, .04, .34), 0], [TORUS, 0x1a1a1a, M(s * w * .36, h / 2 + .22, -.24, .1, .1, .1, 0, PI2, 0), 0]);
  else if (mount === 'float') { for (const s of [-1, 1]) parts.push([BG.box, 0x2a3440, M(s * w * .38, -h / 2 - .08, -.05, .1, .06, .2), 0], [BG.box, 0x7af6ff, M(s * w * .38, -h / 2 - .045, -.05, .08, .01, .16), 1]); parts.push([BG.box, 0x1a2430, M(0, -h / 2 - .1, -.05, w * .9, .05, .12), 0], [BG.box, 0x7af6ff, M(0, -h / 2 - .07, 0, w * .86, .012, .02), 1]) }
  else if (mount === 'curly') for (const s of [-1, 1]) parts.push([BG.sph, s < 0 ? 0xffe14a : 0x4affc8, M(s * (w / 2 + .02), h / 2 - .02, .02, .1, .1, .1), .5]);
  else for (const s of [-1, 1]) parts.push([BG.box, 0x1a1a1a, M(s * w * .32, h / 2 + .05, -.16, .05, .05, .32), 0]);
  if (lit && !o.neon) parts.push([BG.box, 0xd8dce0, M(0, -h / 2 - .02, depth / 2 - .01, w + .06, .03, .03), 0]);
  if (struct === 'banner') { fm.side = THREE.DoubleSide; face.position.z = 0; parts.push([BG.cyl, 0xb8a070, M(0, h / 2 + .03, 0, .04, w + .3, .04, 0, 0, PI2), 0]) }
  if (o.neon) { const pts = shape.getSpacedPoints(48).map(p => new THREE.Vector3(p.x * .97, p.y * .92, depth / 2 + .05)); const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, .016, 5, true);
    const tm = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.pal[2]).multiplyScalar(1.5) }); tm.userData.lin = 1; const tube = new THREE.Mesh(tg, tm); tube.name = 'g5sign_tube'; g.add(tube) }
  if (parts.length) { const body = new THREE.Mesh(K.merge(parts), frameMat(metal)); body.castShadow = !!o.posts; body.name = 'g5sign_body'; g.add(body) }
  (ctx && ctx.group ? ctx.group : AV.W && AV.W.ctx ? AV.W.ctx.group : AV.scene).add(g); return g }
/* ---------------- entry points ---------------- */
function spec(ctx, txt, x, y, z, ry, w, opt) { opt = opt || {}; const wid = (ctx && ctx.id) || (AV.W && AV.W.id) || '', b = brandOf(String(txt)) || {}, fam = b.fam || opt.family || famOf(wid), st = ST[fam] || ST.modern,
    text = b.text || String(txt), r = rngOf(fam + '|' + text), cat = catOf(text), pal = b.pal || st.pal[Math.floor(r() * st.pal.length)];
  let sub = b.sub != null ? b.sub : opt.sub; const info = /press |\(|\bzone\b|memory|awaiting|→|\bexit\b|entrance|platform|\bgate\b/i.test(text);   /* info / instruction signs: no invented year or category line */
  if (sub == null && info) sub = '';
  if (sub == null) { if (fam === 'thai' && cat.th && !/[฀-๿]/.test(text)) sub = cat.th + (cat.en ? ' · ' + cat.en : '');
    else if (st.struct === 'gilded') { const yr = (fam === 'ny20' ? 1890 : 1820) + Math.floor(r() * 90); sub = (fam === 'vienna' ? 'GEGR. ' : fam === 'paris' ? 'MAISON FONDÉE EN ' : 'EST. ') + yr }
    else if (fam === 'ny79' || fam === 'ny90' || fam === 'mex' || fam === 'tropic' || fam === 'dutch') sub = cat.en; else sub = '' }
  const neon = !!(b.neon || opt.neon), struct = b.struct || opt.struct || (neon && fam !== 'astro' ? 'neonbox' : null);
  const h = opt.h || w * (neon ? .42 : fam === 'astro' ? .38 : st.struct === 'gilded' ? .3 : st.struct === 'thai' ? .36 : .42);
  return { fam, struct, text, sub, pal, icon: opt.icon || b.icon || cat.icon, neon, hero: !!(b.hero || opt.hero), rng: r, r: r(), x, y, z, ry, w, h, posts: !!opt.posts, key: wid + '|' + fam + '|' + text + '|' + (neon ? 1 : 0) + '|' + (sub || '') + '|' + w.toFixed(2) + '|' + h.toFixed(2) } }
const count = (ctx, d) => { S5.made++; S5.by[d.fam] = (S5.by[d.fam] || 0) + 1; if (S5.log.length < 400) S5.log.push(((ctx && ctx.id) || '') + ':' + d.text) };
S5.make = (ctx, o) => { const d = spec(ctx, o.text, o.x, o.y, o.z, o.ry || 0, o.w, o); const g = build(ctx, d); count(ctx, d); return g };
S5.paint = paint; S5.icon = icon; S5.famOf = famOf; S5.ST = ST; S5.cat = catOf;
K.sign = function (ctx, txt, x, y, z, ry, w, col, opt) { opt = opt || {}; const style = opt.style || (!opt.neon && ctx && ctx.signStyle);
  if (style === 'street' || txt == null || !String(txt).trim() || opt.g5 === false) return SIGN0.apply(this, arguments);
  try { const d = spec(ctx, txt, x, y, z, ry, w, opt), g = build(ctx, d); count(ctx, d); return g } catch (e) { console.warn('g5 sign', txt, e); return SIGN0.apply(this, arguments) } };
/* per-world texture cache: forget other worlds' entries on travel (the world's own cleanup disposes its materials) */
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { const id = W && W.id; const keep = {}; for (const k in TEX) if (id && k.indexOf(id + '|') === 0) keep[k] = TEX[k]; TEX = keep; return pe ? pe.apply(this, arguments) : undefined } }
})(window.AV);
