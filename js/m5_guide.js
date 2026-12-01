/* APEVERSE 5.0 media - m5_guide.js : the Entertainment Guide (F2, or the 🎶 button).
   One searchable list of what's on: live music at the 4.1 venues (AV.w41.venues: tonight's night + genre + opening hours), the OG
   Turntablists' club / block party / rooftop sets (AV.ogt.VEN), cinema screenings (AV.m5.cine schedules) and the music-video screens
   placed in the current world. Search by text, filter by style (hip-hop, dub & reggae, house & electronic, jazz, lo-fi, psychedelic,
   Thai, funk, cinema) or by type. "Go" sets a GPS route on the minimap here, or travels to the world first and routes on arrival.
   Hidden venues stay hidden until found (AV.w41.isFound). Nothing is invented: only registered venues and real files are listed.
   API: AV.m5.guide.open(filter) · .rows() (tests) · .go(row) */
'use strict';
(function (AV) {
const M5 = AV.m5; if (!M5) return;
const tr = AV.tr, $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const say = a => Array.isArray(a) ? (AV.ui === 'es' ? a[1] : a[0]) : String(a || '');
const G = M5.guide = { stats: { opens: 0, gos: 0 }, pending: null };
const hourNow = () => ((AV.S.time || 0) / 60) % 24, hh = h => String(Math.floor(h + 24) % 24).padStart(2, '0') + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0');
const wname = id => { const m = AV.worldMeta && AV.worldMeta(id); return (m && m.name) || id };
const STYLE = { hiphop: 'hip-hop', dub: 'dub & reggae', reggae: 'dub & reggae', electronic: 'house & electronic', house: 'house & electronic', jazz: 'jazz', lofi: 'lo-fi', psychedelic: 'psychedelic', thai: 'thai', funk: 'funk & soul' };
const STYLES = ['hip-hop', 'dub & reggae', 'house & electronic', 'jazz', 'lo-fi', 'psychedelic', 'thai', 'funk & soul', 'cinema', 'music videos'];
/* known cinemas in every world (so screenings show up before you travel there) */
const CINEMAS = [{ w: 'ape_town', n: 'Ape Town Outdoor Cinema', x: 0, z: -66, kind: 'outdoor' }, { w: 'astro9', n: 'Cinema 9 · Art Avenue', x: 0, z: 151, kind: 'alien', near: /art avenue/i }, { w: 'jungle_dub', n: 'Jungle Cinema', kind: 'arthouse', near: /cinema/i }, { w: 'madrid', n: 'Cine Gran Vía', x: -102, z: 0, kind: 'traditional', near: /gran v/i }, { w: 'vienna', n: 'Karlsplatz Summer Cinema', x: -10, z: 92, kind: 'outdoor' }];

G.rows = function () {
  const rows = [], h = hourNow(), day = AV.S.day || 1, here = AV.W && AV.W.id;
  /* 4.1 venues (any world that registered some) */
  const W41 = AV.w41; if (W41 && W41.venues) for (const v of Object.values(W41.venues)) { if (v.kind === 'hidden' && !W41.isFound(v.id)) continue; let ev = null; try { ev = W41.tonight(v) } catch (e) { } if (!ev) continue; const open = v.open();
    rows.push({ type: v.kind === 'hidden' ? 'secret venue' : 'live music', name: say(v.name), w: v.world, x: v.pos.x, z: v.pos.z, style: STYLE[ev.genre] || ev.genre, what: say(ev.title) || W41.genreName(ev.genre), now: open, when: open ? tr('now', 'ahora') : tr('later', 'más tarde'), sort: open ? 0 : 1 }) }
  /* OG Turntablists */
  const OG = AV.ogt; if (OG && OG.VEN) for (const v of OG.VEN) { const live = OG.isLive(v), B = (OG.built() || []).find(b => b.v === v && b.W === AV.W); let x = null, z = null; if (B) [x, z] = B.toW(0, 2);
    rows.push({ type: v.kind === 'block' ? 'block party' : v.kind === 'rooftop' ? 'rooftop DJ' : 'club', name: say(v.n), w: v.w, x, z, style: 'hip-hop', what: 'OG Turntablists · ' + say(v.tag), now: live, when: v.h ? hh(v.h[0]) + '–' + hh(v.h[1]) : '', sort: live ? 0 : 1, ogt: v.id }) }
  /* cinemas */
  const C = M5.cine; if (C) { const built = Object.values(C.venues);
    for (const c of CINEMAS) { const b = built.find(v => v.kind !== 'club' && (c.w === here) && (c.near ? c.near.test(v.name) : v.kind === c.kind)); const v = b || { kind: c.kind, seed: c.n.length % 11, tags: null };
      for (const s of C.schedule(v, day)) { const end = s.h + (s.film.dur || 3600) / 3600, now = h >= s.h && h < end; if (h > end) continue;
        rows.push({ type: 'cinema', name: c.n, w: c.w, x: b ? b.x + Math.sin(b.rotY) * 12 : c.x, z: b ? b.z + Math.cos(b.rotY) * 12 : c.z, style: 'cinema', what: s.film.title + (s.premiere ? ' · ⭐ premiere' : ''), now, when: hh(s.h), sort: now ? 0 : 1 + s.h / 100, cine: b && b.id }) } } }
  /* music-video screens placed here */
  if (M5.places) for (const m of M5.places.made) if (m.W === AV.W && (m.kind === 'mv' || m.kind === 'art')) rows.push({ type: 'screen', name: m.kind === 'mv' ? tr('Music-video screen', 'Pantalla de videoclips') : tr('Animated art screen', 'Pantalla de arte animado'), w: here, x: m.x, z: m.z, style: 'music videos', what: m.scr.items.length + tr(' videos on loop', ' vídeos en bucle'), now: true, when: tr('always', 'siempre'), sort: .5 });
  for (const r of rows) { r.here = r.w === here; if (r.here && r.x != null) r.dist = Math.hypot(AV.P.x - r.x, AV.P.z - r.z) }
  return rows.sort((a, b) => (b.here - a.here) || (a.sort - b.sort) || ((a.dist || 1e9) - (b.dist || 1e9)));
};
G.go = function (r) { G.stats.gos++; AV.closePanel && $('cmp') && $('cmp').style.display === 'block' && AV.closePanel('cmp');
  if (r.w === (AV.W && AV.W.id)) { if (r.x == null && r.ogt) { const OG = AV.ogt, B = (OG.built() || []).find(b => b.v.id === r.ogt && b.W === AV.W); if (B) [r.x, r.z] = B.toW(0, 2) }
    if (r.x == null) { AV.toast('📍 ' + r.name + tr(': not placed in this world right now.', ': ahora no está en este mundo.')); return } AV.minimap && AV.minimap.setDest && AV.minimap.setDest(r.x, r.z, r.name); AV.toast('📍 ' + tr('Route set: ', 'Ruta: ') + r.name); return }
  G.pending = r; AV.toast('🌀 ' + tr('Travelling to ', 'Viajando a ') + wname(r.w) + ' · ' + r.name); AV.travel(r.w) };
/* after a guide trip: route to the event once the world is built (OG venues are placed a moment later) */
const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); const r = G.pending; if (!r || !W || W.id !== r.w) return; G.pending = null; let n = 0; const t = setInterval(() => { if (++n > 20 || AV.W !== W) return clearInterval(t); const fresh = G.rows().find(x => x.name === r.name && x.w === r.w && x.x != null); if (fresh) { clearInterval(t); G.go(fresh) } }, 500) };

let filt = { q: '', style: '', type: '' };
G.open = function (f) { if (f) filt = Object.assign({ q: '', style: '', type: '' }, f); G.stats.opens++; render() };
function render() {
  const all = G.rows(), q = filt.q.toLowerCase(), rows = all.filter(r => (!filt.style || r.style === filt.style) && (!filt.type || r.type === filt.type) && (!q || (r.name + ' ' + r.what + ' ' + r.style + ' ' + r.type + ' ' + wname(r.w)).toLowerCase().includes(q)));
  const types = [...new Set(all.map(r => r.type))];
  const chip = (k, v, lab) => '<button data-' + k + '="' + esc(v) + '" style="margin:2px;padding:2px 8px;border-radius:10px;' + (filt[k] === v ? 'background:#ffd84a;color:#120a30' : '') + '">' + esc(lab || v || tr('all', 'todo')) + '</button>';
  let html = '<h3 style="margin:0 0 4px">🎶 ' + tr('Entertainment Guide', 'Guía de ocio') + '</h3><p style="margin:0 0 4px"><small>' + tr('Day ', 'Día ') + (AV.S.day || 1) + ' · ' + hh(hourNow()) + ' · ' + tr('you are in ', 'estás en ') + esc(wname(AV.W && AV.W.id)) + '</small></p>' +
    '<input id="m5gq" placeholder="' + tr('Search: artist, venue, genre, film…', 'Buscar: artista, local, género, película…') + '" value="' + esc(filt.q) + '" style="width:100%;margin:2px 0 4px">' +
    '<div>' + chip('style', '') + STYLES.map(s => chip('style', s)).join('') + '</div><div>' + chip('type', '') + types.map(t => chip('type', t)).join('') + '</div><div style="max-height:52vh;overflow:auto">';
  if (!rows.length) html += '<p>' + tr('Nothing matches.', 'Nada coincide.') + '</p>';
  rows.slice(0, 60).forEach((r, i) => html += '<div class="lwMis">' + (r.now ? '🔴 ' : '🕒 ') + '<b>' + esc(r.name) + '</b> <small>' + esc(r.type) + ' · ' + esc(r.style) + '</small><br><small>' + esc(r.what) + ' · ' + esc(r.when) + ' · ' + (r.here ? (r.dist != null ? Math.round(r.dist) + ' m' : tr('here', 'aquí')) : '🌀 ' + esc(wname(r.w))) + '</small><div class="lwBtns"><button data-go="' + i + '">' + (r.here ? '📍 ' + tr('Go', 'Ir') : '🌀 ' + tr('Travel', 'Viajar')) + '</button>' + (r.type === 'cinema' && r.cine && r.here ? '<button data-cine="' + r.cine + '">🎟</button>' : '') + '</div></div>');
  html += '</div><div class="lwBtns"><button data-close>' + tr('Close', 'Cerrar') + '</button></div>';
  const p = AV.panel('cmp', html); G.shown = rows;
  p.querySelectorAll('[data-style]').forEach(b => b.onclick = () => { filt.style = b.dataset.style; render() }); p.querySelectorAll('[data-type]').forEach(b => b.onclick = () => { filt.type = b.dataset.type; render() });
  p.querySelectorAll('[data-go]').forEach(b => b.onclick = () => G.go(rows[+b.dataset.go])); p.querySelectorAll('[data-cine]').forEach(b => b.onclick = () => { AV.closePanel('cmp'); M5.cine.open(b.dataset.cine) });
  const qi = $('m5gq'); qi.oninput = () => { filt.q = qi.value; const pos = qi.selectionStart; render(); const n = $('m5gq'); n.focus(); n.setSelectionRange(pos, pos) }; qi.onkeydown = e => e.stopPropagation();
}
/* F2 + a small HUD button */
addEventListener('keydown', e => { if (e.code === 'F2' && AV.running) { e.preventDefault(); if ($('cmp') && $('cmp').style.display === 'block' && G.shown) AV.closePanel('cmp'); else G.open() } });
let btn = null; AV.frameFns.push(() => { if (btn || !AV.running) return; btn = document.createElement('button'); btn.id = 'm5gBtn'; btn.textContent = '🎶'; btn.title = tr('Entertainment Guide (F2)', 'Guía de ocio (F2)'); btn.style.cssText = 'position:fixed;right:12px;top:46%;z-index:55;width:40px;height:40px;border-radius:20px;border:1px solid #ffd84a;background:rgba(20,8,36,.85);font-size:20px;cursor:pointer'; btn.onclick = () => G.open(); document.body.appendChild(btn) });
})(window.AV);
