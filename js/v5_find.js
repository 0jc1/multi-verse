/* APEVERSE 5.0 - v5_find.js : 🔍 FIND (owner: "I repeatedly struggled to locate particular businesses, music venues and activities").
   One searchable list of everything in the world you are in, each row with distance and a GPS route (the existing minimap route
   + arrival, js/minimap.js / pathfind.js):
     - businesses, shops, food & drink, services, activities and venues (every interaction point in the world)
     - named places, marked "not visited yet" until you have been near them (discoverable vs undiscovered)
     - people (residents with names) and missions (who offers work, your tracked objective)
     - Lila's saved sniffs (🐾: "Take me there" lets her lead you) and offers you saved for later (📋)
   Open with /  (slash), the 🔍 button on the full map (T), or the ApePhone app.  Type to filter; Enter = route to the first hit.
   Also: Lila's saved sniffs, saved offers and the active street job get their own markers on the minimap / map (MM.extra, chained). */
'use strict';
(function (AV) {
const tr = AV.tr, $ = AV.$, say = l => typeof l === 'string' ? l : tr(l[0], l[1]);
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const F = AV.find = { stats: { opened: 0, routes: 0 } };
const CATS = [['all', '✨', ['All', 'Todo']], ['mis', '❗', ['Missions', 'Misiones']], ['shop', '🛍️', ['Shops & food', 'Tiendas y comida']], ['act', '🎯', ['Things to do', 'Qué hacer']], ['place', '🟡', ['Places', 'Lugares']], ['people', '🙂', ['People', 'Gente']], ['saved', '🔖', ['Saved', 'Guardado']]];
const kindOf = lab => /shop|store|buy|menu|café|cafe|bar\b|market|bakery|records|order|eat|drink|restaurant|food|kitchen|tienda|comprar|carta|mercado|pedir|comer|beber|hairdress|barber|salon|tailor|fashion|clothes|ropa|peluquer/i.test(lab) ? 'shop' : 'act';
const clean = l => String(l || '').replace(/^E\s*[—:-]\s*/, '').replace(/\s+/g, ' ').trim();
function collect() { const W = AV.W, P = AV.P, out = [], seenLab = new Set(); if (!W) return out; const d = (x, z) => Math.hypot(x - P.x, z - P.z);
  const add = r => { if (!isFinite(r.x) || !isFinite(r.z)) return; const k = r.cat + ':' + r.name.toLowerCase() + ':' + Math.round(r.x / 8) + ',' + Math.round(r.z / 8); if (seenLab.has(k)) return; seenLab.add(k); r.d = d(r.x, r.z); out.push(r) };
  /* named places (visited or not) */
  const sn = (AV.S.mmSeen && AV.S.mmSeen[W.id]) || {}; for (const p of (AV.minimap && AV.minimap.places ? AV.minimap.places() : [])) { const vis = !!sn[p.id] || d(p.x, p.z) < 30; add({ cat: 'place', ic: vis ? '🟡' : '❔', name: say(p.name), x: p.x, z: p.z, note: vis ? '' : tr('not visited yet', 'sin visitar') }) }
  /* interaction points: businesses, services, activities, residents */
  for (const t of W.T) { if (!isFinite(t.x) || t.lila || t.lwCrime || t.being) continue; if (t.show) { try { if (!t.show()) continue } catch (e) { continue } } let l = ''; try { l = typeof t.label === 'function' ? t.label() : t.label } catch (e) { } l = clean(l); if (!l || l.length < 3 || /Steal|Robar|^Leave|^Salir/i.test(l)) continue;
    if (t.npc) { const n = (AV.NPCS && AV.NPCS[t.npc.id] && AV.NPCS[t.npc.id].name) || t.npc.name || t.npc.id; add({ cat: 'people', ic: '🙂', name: String(n), x: t.x, z: t.z, note: l.slice(0, 50), t }); continue }
    if (/portal|Portal|pipe gate/i.test(l)) { add({ cat: 'place', ic: '🌀', name: l.slice(0, 60), x: t.x, z: t.z, t }); continue }
    const k = kindOf(l); add({ cat: k, ic: k === 'shop' ? '🛍️' : '🎯', name: l.slice(0, 64), x: t.x, z: t.z, t }) }
  /* activity venues */
  for (const v of (AV.act && AV.act.venues) || []) { if (v.W !== W) continue; const x = v.x != null ? v.x : v.p && v.p.x, z = v.z != null ? v.z : v.p && v.p.z; const n = v.p && v.p.name ? say(v.p.name) : v.name ? say(v.name) : v.type; add({ cat: 'act', ic: '🎯', name: String(n), x, z }) }
  /* missions: givers with work + tracked markers */
  const M = AV.mis; if (M && M.defs) for (const id of Object.keys(M.defs)) { const df = M.defs[id]; if (df.w && df.w !== W.id) continue; let ok = false; try { ok = M.available(id) } catch (e) { } if (!ok || typeof df.giver !== 'string') continue; const t = W.T.find(t => t.npc && t.npc.id === df.giver); if (!t) continue;
    add({ cat: 'mis', ic: '❗', name: (Array.isArray(df.title) ? say(df.title) : String(df.title || id)), x: t.x, z: t.z, note: tr('offered by ', 'lo ofrece ') + ((AV.NPCS && AV.NPCS[df.giver] && AV.NPCS[df.giver].name) || df.giver) }) }
  try { for (const m of (M && M.mapMarks ? M.mapMarks() : [])) if (m.icon === '◆') add({ cat: 'mis', ic: '◆', name: String(m.name || tr('Your objective', 'Tu objetivo')), x: m.x, z: m.z, note: tr('tracked objective', 'objetivo activo') }) } catch (e) { }
  /* saved: Lila's sniffs + offers + the active street job */
  const LS = (AV.S.lila && AV.S.lila.later) || []; LS.forEach((c, i) => { if (c.w === W.id) add({ cat: 'saved', ic: '🐾', name: c.label, x: c.x, z: c.z, note: tr('Lila’s saved sniff', 'olfateo guardado de Lila'), lila: c }) });
  for (const j of (AV.offers && AV.offers.list ? AV.offers.list() : [])) if (j.w === W.id && j.steps && j.steps[0] && isFinite(j.steps[0].x)) add({ cat: 'saved', ic: '📋', name: say(j.title), x: j.steps[0].x, z: j.steps[0].z, note: tr('saved offer from ', 'oferta guardada de ') + j.who });
  out.sort((a, b) => a.d - b.d); return out }
F.collect = collect;
let cat = 'all', q = '', rows = [];
const fmt = m => m > 999 ? (m / 1000).toFixed(1) + ' km' : Math.round(m) + ' m';
F.route = function (r) { F.stats.routes++; AV.closePanel('cmp'); if (r.lila && AV.lila && AV.lila.lead) return AV.lila.lead(r.lila); if (AV.minimap && AV.minimap.setDest) AV.minimap.setDest(r.x, r.z, r.ic + ' ' + r.name) };
function render() { const box = $('v5FindList'); if (!box) return; const ql = q.toLowerCase().trim(), all = collect();
  rows = all.filter(r => (cat === 'all' || r.cat === cat) && (!ql || (r.name + ' ' + (r.note || '')).toLowerCase().includes(ql))).slice(0, 60);
  box.innerHTML = rows.length ? rows.map((r, i) => '<div class="v5r"><span>' + r.ic + ' <b>' + esc(r.name) + '</b>' + (r.note ? ' <i>' + esc(r.note) + '</i>' : '') + '</span><span class="v5d">' + fmt(r.d) + '</span><button data-i="' + i + '">' + (r.lila ? '🐾 ' + tr('Lila', 'Lila') : '📍 ' + tr('Route', 'Ruta')) + '</button></div>').join('') : '<p>' + tr('Nothing found here. Try another word, or the 🌀 travel map for other worlds.', 'No hay resultados. Prueba otra palabra, o el mapa de viaje 🌀 para otros mundos.') + '</p>';
  box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => F.route(rows[+b.dataset.i]));
  const c = $('v5FindCount'); if (c) c.textContent = all.length + tr(' things in this world', ' cosas en este mundo') }
F.open = function (query, category) { if (!AV.W) return; F.stats.opened++; if (AV.minimap && AV.minimap.atlasOpen && AV.minimap.atlasOpen()) AV.minimap.closeAtlas(); q = query || ''; cat = category || 'all';
  if (!$('v5FindCss')) { const s = document.createElement('style'); s.id = 'v5FindCss'; s.textContent = '#v5Find input{width:100%;box-sizing:border-box;font:15px system-ui,sans-serif;padding:7px 9px;border-radius:8px;border:1px solid #888;margin:4px 0 6px}#v5Find .v5c{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}#v5Find .v5c button.on{outline:2px solid #ffd84a}#v5FindList{max-height:52vh;overflow:auto}#v5Find .v5r{display:flex;align-items:center;gap:8px;padding:4px 2px;border-bottom:1px solid rgba(255,255,255,.12)}#v5Find .v5r span:first-child{flex:1;min-width:0}#v5Find .v5r i{opacity:.7;font-size:12px}#v5Find .v5d{opacity:.8;font-size:12px;white-space:nowrap}'; document.head.appendChild(s) }
  const p = AV.panel('cmp', '<div id="v5Find"><h3>🔍 ' + tr('Find', 'Buscar') + ' <span id="v5FindCount" style="font-size:12px;opacity:.7"></span></h3><input id="v5FindQ" placeholder="' + tr('Search: ramen, records, karaoke, Pip, dive…', 'Buscar: ramen, discos, karaoke, Pip, buceo…') + '" value="' + esc(q) + '"><div class="v5c">' + CATS.map(([k, ic, n]) => '<button data-c="' + k + '" class="' + (k === cat ? 'on' : '') + '">' + ic + ' ' + say(n) + '</button>').join('') + '</div><div id="v5FindList"></div><div class="lwBtns"><button data-close>' + tr('Close', 'Cerrar') + '</button></div></div>');
  const inp = $('v5FindQ'); inp.oninput = () => { q = inp.value; render() }; inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && rows[0]) F.route(rows[0]); if (e.key === 'Escape') AV.closePanel('cmp') };
  p.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { cat = b.dataset.c; p.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === b)); render() });
  render(); setTimeout(() => { try { inp.focus() } catch (e) { } }, 30) };

addEventListener('load', () => setTimeout(() => {
  AV.keymap = AV.keymap || {}; const k0 = AV.keymap.Slash; AV.keymap.Slash = e => { if (k0) k0(e); if (!(AV.blocking && AV.blocking())) F.open() };
  /* 🔍 on the full map (T) */
  const MM = AV.minimap; if (MM && MM.atlas) { const a0 = MM.atlas; MM.atlas = function () { const r = a0.apply(this, arguments); const bar = document.querySelector('#mmFull #lwMapBar'); if (bar && !bar.querySelector('[data-x="v5find"]')) { const b = document.createElement('button'); b.dataset.x = 'v5find'; b.textContent = '🔍 ' + tr('Find a place / business / mission', 'Buscar lugar / negocio / misión'); b.onclick = () => F.open(); bar.insertBefore(b, bar.firstChild) } return r } }
  /* markers: Lila's sniffs, saved offers, active street job (chained after lw_missions' MM.extra) */
  if (MM) { const ex0 = MM.extra; MM.extra = () => { let out = []; try { out = ex0 ? ex0() || [] : [] } catch (e) { } const W = AV.W; if (!W) return out;
    for (const c of (AV.S.lila && AV.S.lila.later) || []) if (c.w === W.id) out.push({ x: c.x, z: c.z, kind: 'venue', icon: '🐾', name: c.label });
    const g = AV.S.gig, s = g && g.steps[g.si]; if (g && g.w === W.id && s && isFinite(s.x)) out.push({ x: s.x, z: s.z, kind: 'venue', icon: g.ic, name: say(s.obj) });
    return out } }
  const PH = AV.phone; if (PH && PH.APPS && !PH.APPS.find(a => a.id === 'find')) PH.APPS.splice(1, 0, { id: 'find', ic: '🔍', n: ['Find', 'Buscar'], go: () => { AV.closePanel('cmp'); F.open() }, out: true });
}, 90));
})(window.AV);
