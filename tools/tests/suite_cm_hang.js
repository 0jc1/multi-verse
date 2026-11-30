/* APEVERSE 3.1 - freeze hunt: boot the tour, then jump the clock through the evening plan changes (19:00 band, 19:30 Nuni / guests, 23:30 home)
   in short steps, checking after each that frames are still being drawn. A step that times out = the game froze there. */
window.APE_T = (() => {
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  let beat = 0; const frames = async ms => { const b0 = beat; await sleep(ms); return beat - b0 };
  const steps = [['boot', async c => { c('page', await until(() => window.AV && AV.cmTour && $('bTour'), 120000)); (function b() { beat++; requestAnimationFrame(b) })(); $('bTour').click();
      c('in Chiang Mai', await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0' && AV.cm && AV.cm.crew, 180000)); await sleep(4000); c('frames/2s', true, await frames(2000)) }]];
  for (const [h, m] of [[19, 5], [19, 35], [20, 30], [23, 40], [19, 31], [12, 0], [19, 32]]) steps.push(['jump to ' + h + ':' + m, async c => { AV.S.time = h * 60 + m; const n = await frames(3000); const g = (AV.cm.guests || []).map(id => { const p = AV.cm.crew[id].g.position; return p.x.toFixed(0) + ',' + p.z.toFixed(0) });
    c('still drawing', n > 5, n + ' frames in 3 s, fps ' + Math.round(AV.fps) + ' guests ' + g.join(' ')) }]);
  steps.push(['errors', async c => c('no JS errors', !(window.__APE_ERRS || []).length, (window.__APE_ERRS || []).slice(-3).join(' | '))]);
  return { names() { return steps.map(s => s[0]) }, async exec(i) { const s = steps[i], checks = [], c = (n, p, d) => checks.push({ n: s[0] + ': ' + n, pass: !!p, d: d == null ? '' : String(d) }); try { await s[1](c) } catch (e) { checks.push({ n: s[0] + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 300) }) } return { checks, shot: null } } };
})();
