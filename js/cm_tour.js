/* APEVERSE 3.1 - cm_tour.js : one-click "Chiang Mai tour" from the title screen (the owner's 5-minute walk for his mum).
   Starts a SEPARATE demo save (key apeverse_demo_cm on this address; the normal save is never touched) in Chiang Mai, at Giant Hostel's
   door facing Big Blues, at 18:15 on a slower demo clock (30 game-min per real minute) so evening (band at 19:00, Nuni's game ends 19:30, guests heading over) arrives during the walk, on the Medium preset.
   A small route card lists the stops: hostel -> Big Blues -> Tha Phae Gate -> Loi Kroh / Chang Khlan -> Night Bazaar.  The soundcheck
   mission is offered by Nuni and can be ignored.  AV.cmTour = { start(), stops } */
'use strict';
(function (AV) {
const tr = AV.tr, KEY = 'apeverse_demo_cm';
const T = AV.cmTour = { stops: [['Giant Hostel (pink front)', 'Giant Hostel (fachada rosa)'], ['Big Blues, straight across the street', 'Big Blues, justo enfrente'], ['Right, to the end of the street; left along the moat', 'Derecha hasta el final de la calle; izquierda junto al foso'],
  ['Right through Tha Phae Gate (the brick gate)', 'Derecha por la Puerta Tha Phae (la de ladrillo)'], ['Along Tha Phae Road to Chang Khlan Rd', 'Por Tha Phae Road hasta Chang Khlan Rd'], ['Right, down Chang Khlan: Loi Kroh bars on the right', 'Derecha por Chang Khlan: bares de Loi Kroh a la derecha'], ['The Night Bazaar on your left', 'El Night Bazaar a tu izquierda']] };
T.start = function () { AV.saveKey = KEY; try { const old = localStorage.getItem(KEY); if (old) localStorage.setItem(KEY + '_prev', old) } catch (e) { }
  const f = AV.fresh(); f.name = 'Visitor'; f.world = 'chiang_mai'; f.time = 18 * 60 + 15; f.clock = .5; f.set = f.set || {}; f.set.gq = 'Medium'; f.tourDemo = 1;
  try { if (AV.bab && AV.bab.gfx) AV.bab.gfx.set('medium') } catch (e) { } const gq = document.getElementById('gq'); if (gq) gq.value = 'Medium';
  AV.boot.begin(f); const t0 = Date.now(), face = () => { if (AV.W && AV.W.id === 'chiang_mai' && AV.running) { const p = AV.P; p.x = 15.5; p.z = 47.4; p.yaw = 0; p.pitch = .03; card() } else if (Date.now() - t0 < 60000) setTimeout(face, 300) }; setTimeout(face, 600) };   /* just outside the door, Big Blues straight ahead */
function card() { if (document.getElementById('cmTourCard')) return; const d = document.createElement('div'); d.id = 'cmTourCard';
  d.style.cssText = 'position:fixed;left:14px;top:120px;z-index:60;max-width:300px;background:rgba(26,16,48,.88);color:#fff;border:1px solid #ff8ad8;border-radius:12px;padding:10px 12px;font:13px Georgia,serif;line-height:1.35';
  d.innerHTML = '<b style="color:#ffd23a">🌆 ' + tr('Chiang Mai walk', 'Paseo por Chiang Mai') + '</b> <button id="cmTourX" style="float:right;background:none;border:0;color:#fff;cursor:pointer">✕</button><ol style="margin:6px 0 4px 18px;padding:0">' + T.stops.map(s => '<li>' + tr(s[0], s[1]) + '</li>').join('') + '</ol><small style="opacity:.8">' + tr('Nuni is at the pool table inside: walk up to her and press E for the optional soundcheck mission. T = map, C = third person.', 'Nuni está en el billar: acércate y pulsa E para la misión opcional. T = mapa, C = tercera persona.') + '</small>';
  document.body.appendChild(d); d.querySelector('#cmTourX').onclick = () => d.remove() }
/* if the laptop's GPU drops the graphics context mid-tour, the game saves and reloads: come straight back into the tour save, not the title */
document.addEventListener('webglcontextlost', () => { if (AV.saveKey === KEY) try { sessionStorage.setItem('cmTourResume', '1') } catch (e) { } }, true);
T.resume = function () { let s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null') } catch (e) { } if (!s || s.world == null) return false; AV.saveKey = KEY;
  const gq = document.getElementById('gq'); if (gq) gq.value = 'Medium'; AV.boot.begin(s); const t0 = Date.now(), c = () => { if (AV.running) { card(); AV.toast && AV.toast(tr('Back in the tour (the graphics restarted).', 'De vuelta en el tour (los gráficos se reiniciaron).')) } else if (Date.now() - t0 < 60000) setTimeout(c, 400) }; setTimeout(c, 800); return true };
addEventListener('load', () => { let rs = null; try { rs = sessionStorage.getItem('cmTourResume'); sessionStorage.removeItem('cmTourResume') } catch (e) { } if (rs) setTimeout(() => { if (!AV.running) T.resume() }, 1200) });
addEventListener('load', () => { const bN = document.getElementById('bNew'); if (!bN || document.getElementById('bTour') || !AV.SHOW_OLD_DEMOS) return;   /* 4.0: replaced by the Lucy gameplay demo (v4_lucy.js) */ const b = document.createElement('button'); b.id = 'bTour'; b.textContent = '🌆 ' + tr('Chiang Mai tour (demo)', 'Tour por Chiang Mai (demo)'); b.className = bN.className; b.style.cssText = 'background:#ff4ad2;color:#fff;border-color:#fff';
  bN.parentNode.insertBefore(b, bN); b.onclick = () => T.start() });
})(window.AV);
