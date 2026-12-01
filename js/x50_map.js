/* APEVERSE 5.0 (Milestone 1) - x50_map.js : the functional city map (owner: "maps that resemble actual overhead floor plans").
   Builds on minimap.js (T / J full map) without replacing it:
   - every PUBLIC place is on the map from the start (the old map only showed a place after you had been within 30 m, which is why
     Pineapple Express was hard to find); hidden venues (AV.w41 kind 'hidden') still appear only once discovered
   - a floor-plan layer drawn from the real world data each frame, crisp at any zoom: building footprints (W.mapShapes, plus every
     collision box), water (W.mapWater), parks (W.mapParks), elevated routes with their height (W.mapDecks), neighbourhood
     boundaries (W.mapRings), and labels for neighbourhoods, streets and every place, by category
   - SEARCH: type a name (place, business, neighbourhood); pick it to centre the map and set the GPS route
   - a zoom-dependent label policy: neighbourhoods when zoomed out, places at mid zoom, every business up close (no overlapping clutter)
   A world only has to fill those arrays (Ape Town does it in x50_live.js); everything else falls back to what the world already has. */
'use strict';
(function (AV) {
const tr = AV.tr, TAU = Math.PI * 2, X = AV.x50 = AV.x50 || {};
const say = a => Array.isArray(a) ? tr(a[0], a[1]) : String(a || '');
const XM = X.map = { stats: { revealed: 0, searches: 0 } };
const CAT = [[/portal|gate|🌀/i, '🌀', '#c88aff'], [/tram|boat|pier|station|bus|metro|ferry|taxi|cable|🚋|⛵/i, '🚋', '#7ff0ff'], [/cinema|screen|theat|amphi/i, '🎬', '#ffb84a'], [/club|bar|pub|lounge|dub|hip-hop|stone ape|music|stage|records|cypher/i, '🎵', '#ff6ad5'],
  [/café|cafe|kitchen|bakery|food|market|bazaar|tacos|ramen|tea|cacao|juice/i, '🍽️', '#ffd84a'], [/park|garden|lagoon|orchard|springs|baths|falls|lookout|observatory|ridge|canyon|rim|hills|temple/i, '🌿', '#7aff9a'], [/hostel|hotel|home|house/i, '🛏️', '#9ad8ff'], [/shop|store|boutique|gallery|academy/i, '🛍️', '#ffe08a']];
const catOf = n => { for (const c of CAT) if (c[0].test(n)) return c; return [null, '◆', '#ffd84a'] };

/* ---------- reveal public places (hidden venues stay secret until found) ---------- */
function reveal() { const W = AV.W; if (!W || !W.places) return; const S = AV.S; S.mmSeen = S.mmSeen || {}; const sn = S.mmSeen[W.id] = S.mmSeen[W.id] || {}; let n = 0;
  for (const p of W.places) { const id = p.id || (Array.isArray(p) ? p[0] : null); if (!id || sn[id]) continue; const v = AV.w41 && AV.w41.venues && AV.w41.venues[id]; if (v && v.kind === 'hidden' && !(AV.w41.isFound && AV.w41.isFound(id))) continue; sn[id] = 1; n++ } XM.stats.revealed += n }
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); setTimeout(() => { if (AV.W === W) reveal() }, 3800) } }
{ let acc = 0; AV.frameFns.push(dt => { if ((acc += dt || .016) < 5) return; acc = 0; reveal() }) }

/* ---------- the floor-plan layer (drawn over minimap.js's atlas each frame it is open) ---------- */
const big = () => document.getElementById('mmAtlas');
function draw() { const MM = AV.minimap, W = AV.W, cv = big(); if (!MM || !MM.atlasOpen || !MM.atlasOpen() || !W || !cv) return; const V = MM._view; if (!V) return; const c = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
  const sx = x => w / 2 + (x - V.cx) * V.sc, sy = z => h / 2 + (z - V.cz) * V.sc, inV = (x, z, m) => { const a = sx(x), b = sy(z); return a > -m && b > -m && a < w + m && b < h + m };
  c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  /* land + water (worlds surrounded by water give W.mapLand polygons; everything outside them is painted as water) */
  if (W.mapLand) { c.fillStyle = 'rgba(46,96,140,.96)'; c.beginPath(); c.rect(0, 0, w, h); for (const P of W.mapLand) { P.forEach((p, i) => i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1]))); c.closePath() } c.fill('evenodd'); for (const P of W.mapHoles || []) { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1]))); c.closePath(); c.fill() } }
  /* parks + water + neighbourhood rings */
  for (const p of W.mapParks || []) { if (p.poly) { c.fillStyle = 'rgba(90,170,80,.55)'; c.beginPath(); p.poly.forEach((q, i) => i ? c.lineTo(sx(q[0]), sy(q[1])) : c.moveTo(sx(q[0]), sy(q[1]))); c.closePath(); c.fill(); continue } if (!inV(p[0], p[1], p[2] * V.sc + 20)) continue; c.fillStyle = 'rgba(90,170,80,.35)'; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), Math.max(2, p[2] * V.sc), 0, TAU); c.fill() }
  const WT = W.mapWater || {}; c.strokeStyle = 'rgba(60,140,210,.9)'; c.lineCap = 'round'; c.lineJoin = 'round'; for (const s of WT.strips || []) { c.lineWidth = Math.max(2, s.w * V.sc); c.beginPath(); s.pts.forEach((p, i) => i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1]))); c.stroke() }
  c.fillStyle = 'rgba(60,140,210,.9)'; for (const p of WT.circles || []) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), Math.max(1.5, p[2] * V.sc), 0, TAU); c.fill() }
  c.setLineDash([6, 6]); c.strokeStyle = 'rgba(255,233,168,.35)'; c.lineWidth = 1.5; for (const r of W.mapRings || []) { c.beginPath(); if (r.r) c.arc(sx(r.x || 0), sy(r.z || 0), r.r * V.sc, 0, TAU); else r.pts.forEach((p, i) => i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1]))); c.stroke() } c.setLineDash([]);
  /* building footprints: shaped buildings + collision boxes (only when zoomed in enough to read them) */
  if (V.sc > .35) { const FILL = { gaudi: 'rgba(244,190,170,.92)', eco: 'rgba(190,235,200,.92)', resid: 'rgba(240,226,196,.92)', tropical: 'rgba(214,186,130,.92)', alien: 'rgba(214,170,240,.92)', mush: 'rgba(250,200,220,.92)', temple: 'rgba(230,150,140,.92)', music: 'rgba(200,170,220,.92)', market: 'rgba(240,210,150,.92)', tenement: 'rgba(200,140,120,.92)', brown: 'rgba(170,120,100,.92)', loft: 'rgba(220,212,196,.92)', glass: 'rgba(140,180,200,.92)', deco: 'rgba(226,210,180,.92)', project: 'rgba(190,110,90,.92)', warehouse: 'rgba(200,150,120,.92)', house: 'rgba(236,228,210,.92)', tower: 'rgba(150,170,190,.92)' };
    c.lineWidth = 1; c.strokeStyle = 'rgba(50,30,40,.85)'; for (const s of W.mapShapes || []) { const p = s.pts; if (!inV(p[0][0], p[0][1], 40)) continue; c.fillStyle = FILL[s.k] || 'rgba(230,200,180,.9)'; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(sx(q[0]), sy(q[1])) : c.moveTo(sx(q[0]), sy(q[1]))); c.closePath(); c.fill(); c.stroke() }
    if (V.sc > .9) { c.fillStyle = 'rgba(214,170,140,.55)'; c.strokeStyle = 'rgba(60,34,24,.6)'; for (const k of W.cols) { if (!inV(k[0], k[2], 60)) continue; const ww = (k[1] - k[0]) * V.sc, hh = (k[3] - k[2]) * V.sc; if (ww * hh < 4 || ww > 4000) continue; c.fillRect(sx(k[0]), sy(k[2]), ww, hh); c.strokeRect(sx(k[0]), sy(k[2]), ww, hh) } } }
  /* elevated routes with their height */
  for (const d of W.mapDecks || []) { c.strokeStyle = d.col || '#ff6ad5'; c.lineWidth = Math.max(2, (d.w || 3) * V.sc); c.setLineDash([8, 5]); c.beginPath(); d.pts.forEach((p, i) => i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1]))); c.stroke(); c.setLineDash([]);
    if (V.sc > .5 && d.name) { const m = d.pts[d.pts.length >> 1]; c.font = 'bold 11px Georgia,serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.8)'; const t = d.name + (d.y ? ' · ' + d.y + ' m' : ''); c.strokeText(t, sx(m[0]), sy(m[1]) - 10); c.fillStyle = '#ffb8ec'; c.fillText(t, sx(m[0]), sy(m[1]) - 10) } }
  /* labels: neighbourhoods (zoomed out), streets + places (mid), businesses (close) - placed only where they do not overlap */
  const used = [], fits = (x, y, ww, hh) => { for (const u of used) if (Math.abs(u[0] - x) < (u[2] + ww) / 2 && Math.abs(u[1] - y) < (u[3] + hh) / 2) return false; used.push([x, y, ww, hh]); return true };
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const lab = (t, x, y, font, col, icon) => { c.font = font; const ww = c.measureText(t).width + (icon ? 18 : 6), hh = parseInt(font.match(/(\d+)px/)[1]) + 4; if (!fits(x, y, ww, hh)) return false; c.lineWidth = 3.5; c.strokeStyle = 'rgba(10,6,20,.85)'; const tx = icon ? x + 8 : x; c.strokeText(t, tx, y); c.fillStyle = col; c.fillText(t, tx, y); if (icon) { c.font = '13px sans-serif'; c.fillText(icon, x - ww / 2 + 9, y) } return true };
  { const [px, py] = [sx(AV.P.x), sy(AV.P.y != null ? AV.P.z : 0)]; used.push([px, py, 26, 26]) }
  for (const d of W.mapDistricts || []) { if (!inV(d.x, d.z, 120)) continue; const z = V.sc; if (d.hood && z < .5) continue; if (d.inner && z < .3) continue; lab(d.name, sx(d.x), sy(d.z), (d.hood ? 'italic ' : 'bold ') + Math.round(Math.max(11, Math.min(20, (d.hood ? 7 : 9) + z * 6))) + 'px Georgia,serif', d.hood ? '#d8f0c0' : '#ffe9a8') }
  if (V.sc > .55) for (const st of W.mapStreets || []) { if (!inV(st.x, st.z, 80)) continue; let an = st.a || 0; if (an > Math.PI / 2) an -= Math.PI; if (an < -Math.PI / 2) an += Math.PI; const x = sx(st.x), y = sy(st.z); c.font = 'italic 12px Georgia,serif'; const ww = c.measureText(st.name).width; if (!fits(x, y, ww, 16)) continue; c.save(); c.translate(x, y); c.rotate(an); c.lineWidth = 3; c.strokeStyle = 'rgba(10,6,20,.8)'; c.strokeText(st.name, 0, 0); c.fillStyle = '#d8e8ff'; c.fillText(st.name, 0, 0); c.restore() }
  if (V.sc > (W.mapOwnLabels ? .22 : .3)) for (const p of W.places || []) { const n = say(p.name); if (!n || !isFinite(p.x) || !inV(p.x, p.z, 30)) continue; const [, ic, col] = catOf(n + ' ' + (p.id || '')); const x = sx(p.x), y = sy(p.z); c.fillStyle = col; c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.fill(); c.strokeStyle = '#1a1020'; c.lineWidth = 1.5; c.stroke(); lab(n, x, y - 13, '12px Georgia,serif', '#ffffff', ic) }
  if (V.sc > 1.4 && X.biz && W.id === 'ape_town') for (const b of X.biz) { if (!inV(b.x, b.z, 20)) continue; const [, ic, col] = catOf(b.name + ' ' + b.kind); const x = sx(b.x), y = sy(b.z); c.fillStyle = col; c.fillRect(x - 2.5, y - 2.5, 5, 5); lab(b.name, x, y - 10, '11px Georgia,serif', '#fff3d0', ic) }
  /* the player + the GPS destination stay on top */
  const P = AV.P; { const x = sx(P.x), y = sy(P.z); c.translate(x, y); c.rotate(-P.yaw); c.fillStyle = '#fff'; c.strokeStyle = '#ff4ad2'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 9); c.lineTo(0, 4); c.lineTo(-8, 9); c.closePath(); c.fill(); c.stroke(); c.setTransform(dpr, 0, 0, dpr, 0, 0) }
  if (MM.dest) { const x = sx(MM.dest.x), y = sy(MM.dest.z); c.fillStyle = '#ff4ad2'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 8, 0, TAU); c.fill(); c.stroke() }
  /* scale bar */ { const m = [10, 25, 50, 100, 250, 500][[10, 25, 50, 100, 250, 500].findIndex(v => v * V.sc > 70)] || 500, px = m * V.sc; c.fillStyle = 'rgba(10,6,20,.8)'; c.fillRect(12, h - 64, px + 20, 26); c.fillStyle = '#fff'; c.fillRect(22, h - 48, px, 4); c.font = '11px Georgia,serif'; c.textAlign = 'left'; c.fillText(m + ' m', 24, h - 56) }
  c.restore(); XM.stats.frames = (XM.stats.frames || 0) + 1 }
AV.frameFns.push(() => { try { draw() } catch (e) { if (!XM.err) { XM.err = String(e); console.warn('x50 map', e) } } });

/* ---------- search ---------- */
function entries() { const W = AV.W; if (!W) return []; const out = [], seen = new Set(), add = (n, x, z, kind) => { if (!n || !isFinite(x) || seen.has(n)) return; seen.add(n); out.push({ n, x, z, kind }) };
  for (const d of W.mapDistricts || []) add(d.name, d.x, d.z, '🏙');
  for (const p of W.places || []) { const id = p.id; const v = AV.w41 && AV.w41.venues && AV.w41.venues[id]; if (v && v.kind === 'hidden' && !AV.w41.isFound(id)) continue; const n = say(p.name); add(n, p.x, p.z, catOf(n + ' ' + id)[1]) }
  if (W.id === 'ape_town') for (const b of X.biz || []) add(b.name, b.x, b.z, catOf(b.name + ' ' + b.kind)[1]);
  for (const t of W.T || []) { if (t.npc || !t.label) continue; let l = ''; try { l = typeof t.label === 'function' ? t.label() : t.label } catch (e) { } const m = String(l).replace(/^[^A-Za-z0-9À-ÿ]+/, '').match(/^([^:(·]{3,42}?)\s*[:(·]/); if (m && /café|cafe|bar|shop|market|bazaar|club|records|gallery|tram|boat|cinema|hostel|kitchen|bakery|store/i.test(m[1])) add(m[1].trim(), t.x, t.z, catOf(m[1])[1]) }
  return out }
XM.search = q => { q = String(q || '').toLowerCase().trim(); if (!q) return []; const P = AV.P; return entries().filter(e => e.n.toLowerCase().includes(q)).sort((a, b) => (a.n.toLowerCase().indexOf(q) - b.n.toLowerCase().indexOf(q)) || (Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))).slice(0, 12) };
XM.go = e => { const MM = AV.minimap, V = MM && MM._view; if (!V || !e) return false; V.cx = e.x; V.cz = e.z; V.sc = Math.max(V.sc, 1.2); MM.setDest && MM.setDest(e.x, e.z, e.n); XM.stats.searches++; return true };
/* T opens / closes the city map exactly once per press.  Before 5.0 the core handler opened the map and lw_map.js's "T closes it" listener,
   running later on the same key press, shut it again at once: T looked dead (found by suite_x50_m1, same in the unchanged master). */
addEventListener('keydown', e => { if (e.code !== 'KeyT' || e.shiftKey || e.repeat || !AV.running) return; const tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return; const MM = AV.minimap; if (!MM || !MM.atlas) return;
  if (MM.atlasOpen()) { e.preventDefault(); e.stopImmediatePropagation(); MM.closeAtlas(); return } if (AV.blocking()) return; e.preventDefault(); e.stopImmediatePropagation(); try { MM.atlas() } catch (err) { XM.stats.tErr = String(err && err.stack || err).slice(0, 400); console.error('map open', err) } XM.stats.tOpen = (XM.stats.tOpen || 0) + 1 }, true);
addEventListener('load', () => { const MM = AV.minimap; if (!MM || !MM.atlas) return; const css = document.createElement('style');
  css.textContent = '#x50Search{position:absolute;left:50%;transform:translateX(-50%);top:10px;z-index:4;width:min(420px,60vw)}#x50Search input{width:100%;box-sizing:border-box;font:15px Georgia,serif;padding:8px 12px;border-radius:10px;border:2px solid #ffd84a;background:rgba(20,8,32,.95);color:#fff}#x50Search .res{background:rgba(20,8,32,.96);border:1px solid #6a5a8a;border-radius:8px;margin-top:4px;max-height:50vh;overflow:auto}#x50Search .res div{padding:6px 10px;cursor:pointer;font:13px Georgia,serif;color:#fff;border-bottom:1px solid rgba(255,255,255,.08)}#x50Search .res div:hover{background:rgba(255,106,213,.25)}#x50Search small{color:#c8b8e8}';
  document.head.appendChild(css);
  const a0 = MM.atlas; MM.atlas = function () { const r = a0.apply(this, arguments); const ov = document.getElementById('mmFull'); if (!ov || !MM.atlasOpen()) return r; let box = ov.querySelector('#x50Search');
    if (!box) { box = document.createElement('div'); box.id = 'x50Search'; box.innerHTML = '<input type="text" placeholder="🔎 ' + tr('Search the city: Pineapple Express, tram, cinema, Hip-Hop Hollow…', 'Busca en la ciudad: Pineapple Express, tranvía, cine, Hondonada Hip-Hop…') + '"><div class="res" style="display:none"></div>'; ov.appendChild(box);
      const inp = box.querySelector('input'), res = box.querySelector('.res'); inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const f = XM.search(inp.value)[0]; if (f) { XM.go(f); res.style.display = 'none' } } if (e.key === 'Escape') { inp.value = ''; res.style.display = 'none'; inp.blur() } });
      inp.addEventListener('keyup', e => e.stopPropagation()); inp.addEventListener('input', () => { const L2 = XM.search(inp.value), P = AV.P; res.style.display = L2.length ? 'block' : 'none'; res.innerHTML = L2.map((e, i) => '<div data-i="' + i + '">' + e.kind + ' ' + e.n.replace(/</g, '&lt;') + ' <small>' + Math.round(Math.hypot(e.x - P.x, e.z - P.z)) + ' m</small></div>').join(''); res.querySelectorAll('[data-i]').forEach(d => d.onclick = () => { XM.go(L2[+d.dataset.i]); res.style.display = 'none' }) }) }
    reveal(); return r } });
})(window.AV);
