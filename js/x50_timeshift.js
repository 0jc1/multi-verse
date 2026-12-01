/* APEVERSE 5.0 - x50_timeshift.js : the TIME SHIFT (owner: "distinctive cinematic time-travel transitions rather than ordinary planet
   portals").  AV.x50.timeShift({ to, arrival, from, toYear, title, sub }) plays a full-screen sequence (VHS static, the year counter
   rolling from one year to the other, a colour wash in the destination's grade, a whoosh), travels while the screen is covered,
   and fades out once the other era has loaded.  It also keeps a cross-era memorabilia collection (AV.x50.mem) and gives every era its
   own atmosphere layer (W.era: 1979 = warm film grain + vignette; 1925 = sepia, flicker + vignette). */
'use strict';
(function (AV) {
const X = AV.x50 = AV.x50 || {}, tr = AV.tr;
const css = document.createElement('style'); css.textContent = '#tsFx{position:fixed;inset:0;z-index:9999;display:none;background:#000;color:#fff;font-family:Georgia,serif;overflow:hidden}#tsFx canvas{position:absolute;inset:0;width:100%;height:100%;opacity:.55}#tsFx .yr{position:absolute;left:0;right:0;top:36%;text-align:center;font:bold 18vh "Courier New",monospace;letter-spacing:.06em;text-shadow:0 0 30px #fff}#tsFx .tt{position:absolute;left:0;right:0;top:62%;text-align:center;font:italic 4vh Georgia,serif}#tsFx .sb{position:absolute;left:0;right:0;top:69%;text-align:center;font:2.4vh "Courier New",monospace;opacity:.8}#tsFx .wash{position:absolute;inset:0;mix-blend-mode:screen;opacity:0;transition:opacity .9s}' +
  '#eraFx{position:fixed;inset:0;pointer-events:none;z-index:5;display:none}#eraFx canvas{position:absolute;inset:0;width:100%;height:100%;opacity:.07}#eraFx .vg{position:absolute;inset:0}';
document.head.appendChild(css);
const fx = document.createElement('div'); fx.id = 'tsFx'; fx.innerHTML = '<canvas width="320" height="180"></canvas><div class="wash"></div><div class="yr"></div><div class="tt"></div><div class="sb"></div>'; document.body.appendChild(fx);
const GRADE = { 1925: '#c8a060', 1979: '#e88a3a', 1990: '#4ad8ff', 1993: '#4ad8ff' };
let running = false;
X.timeShift = function (o) { if (running || !AV.worldDefs[o.to]) return false; running = true; const S = AV.S; S.timeline = S.timeline || { visits: {} }; S.timeline.visits[o.to] = (S.timeline.visits[o.to] || 0) + 1;
  const cv = fx.querySelector('canvas'), g = cv.getContext('2d'), yr = fx.querySelector('.yr'), wash = fx.querySelector('.wash'), t0 = performance.now(), A0 = +o.from, A1 = +o.toYear; fx.style.display = 'block'; fx.style.opacity = '1'; fx.style.transition = '';
  fx.querySelector('.tt').textContent = o.title || ''; fx.querySelector('.sb').textContent = o.sub || ''; wash.style.background = 'radial-gradient(circle,' + (GRADE[A1] || '#fff') + ' 0%,transparent 70%)';
  try { if (AV.audio && AV.audio.ctx && AV.audio.ok) { const C = AV.audio.ctx, n = C.sampleRate * 2.6 | 0, b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.min(1, i / (n * .3)) * Math.min(1, (n - i) / (n * .3)); const s = C.createBufferSource(), f = C.createBiquadFilter(), v = C.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(200, C.currentTime); f.frequency.exponentialRampToValueAtTime(4000, C.currentTime + 1.3); f.frequency.exponentialRampToValueAtTime(150, C.currentTime + 2.6); v.gain.value = .22 * ((AV.S.set && AV.S.set.vs) || 1); s.connect(f); f.connect(v); v.connect(C.destination); s.start() } } catch (e) { }
  let travelled = false, done = false;
  const frame = () => { if (done) return; const t = (performance.now() - t0) / 1000, img = g.createImageData(320, 180), D = img.data; for (let i = 0; i < D.length; i += 4) { const v = Math.random() * 255; D[i] = D[i + 1] = D[i + 2] = v; D[i + 3] = 255 } g.putImageData(img, 0, 0); g.fillStyle = 'rgba(0,0,0,.4)'; for (let y = (t * 120) % 6; y < 180; y += 6) g.fillRect(0, y, 320, 2);
    const k = Math.min(1, t / 2.2), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; yr.textContent = Math.round(A0 + (A1 - A0) * e); yr.style.transform = 'scale(' + (1 + Math.sin(t * 9) * .03) + ') skewX(' + (Math.random() < .1 ? (Math.random() - .5) * 20 : 0) + 'deg)'; if (t > 1.2) wash.style.opacity = '.75';
    if (t > 1.5 && !travelled) { travelled = true; try { AV.enterWorld(o.to, o.arrival, { instant: true }) } catch (err) { console.error('time shift', err) } }
    if (travelled && t > 3.1 && AV.W && AV.W.id === o.to) { done = true; fx.style.transition = 'opacity 1.2s'; fx.style.opacity = '0'; setTimeout(() => { fx.style.display = 'none'; running = false; X.stats = X.stats || {}; X.stats.shifts = (X.stats.shifts || 0) + 1; AV.toast('🌀 ' + (o.arrive ? o.arrive : tr('You are in ', 'Estás en ') + A1)) }, 1250); return }
    if (t > 25) { done = true; fx.style.display = 'none'; running = false; return } requestAnimationFrame(frame) };
  requestAnimationFrame(frame); return true };
X.shifting = () => running;
/* ---------- cross-era memorabilia ---------- */
X.mem = { add(id, name, era) { const S = AV.S; S.x50mem = S.x50mem || {}; if (S.x50mem[id]) return false; S.x50mem[id] = { name, era, day: S.day || 1 }; AV.toast('🏆 ' + tr('Memorabilia: ', 'Recuerdo: ') + name + ' (' + era + ')'); AV.save && AV.save(); return true }, has(id) { return !!(AV.S && AV.S.x50mem && AV.S.x50mem[id]) }, list() { return Object.entries((AV.S && AV.S.x50mem) || {}).map(([id, m]) => Object.assign({ id }, m)) } };
/* ---------- era atmosphere ---------- */
const efx = document.createElement('div'); efx.id = 'eraFx'; efx.innerHTML = '<canvas width="200" height="120"></canvas><div class="vg"></div>'; document.body.appendChild(efx);
let eraNow = null, acc = 0; const ec = efx.querySelector('canvas').getContext('2d');
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); eraNow = W && W.era && W.era < 1990 ? W.era : null; efx.style.display = eraNow ? 'block' : 'none';
    if (eraNow) efx.querySelector('.vg').style.background = eraNow === 1925 ? 'radial-gradient(ellipse at center,rgba(255,220,160,.08) 40%,rgba(40,24,8,.55) 100%)' : 'radial-gradient(ellipse at center,rgba(255,190,120,.06) 45%,rgba(60,30,10,.42) 100%)';
    document.body.classList.toggle('era79', eraNow === 1979); document.body.classList.toggle('era25', eraNow === 1925) } }
AV.frameFns.push(dt => { if (!eraNow) return; if ((acc += dt || .016) < .08) return; acc = 0; const img = ec.createImageData(200, 120), D = img.data; for (let i = 0; i < D.length; i += 4) { const v = Math.random() * 255; D[i] = D[i + 1] = D[i + 2] = v; D[i + 3] = 255 } ec.putImageData(img, 0, 0); if (eraNow === 1925) efx.style.opacity = String(.92 + Math.random() * .08) });
})(window.AV);
