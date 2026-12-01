/* 4.1 world-building probe: boots Chiang Mai (engine three), draws a top-down occupancy map (colliders red, circles orange,
   interaction points blue, walkable surface grey) as a full-screen overlay for the screenshot, and returns collider stats. */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const draw = (X0, X1, Z0, Z1, S) => { let cv = $('w41probe'); if (!cv) { cv = document.createElement('canvas'); cv.id = 'w41probe'; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#fff'; document.body.appendChild(cv) }
    const W = AV.W; cv.width = (X1 - X0) * S; cv.height = (Z1 - Z0) * S; const g = cv.getContext('2d'), P = (x, z) => [(x - X0) * S, (z - Z0) * S];
    g.fillStyle = '#222'; g.fillRect(0, 0, cv.width, cv.height);
    for (let x = X0; x < X1; x += 1) for (let z = Z0; z < Z1; z += 1) { const s = W.surface(x + .5, z + .5); if (s !== null) { g.fillStyle = s > .3 ? '#8a8a70' : '#5a5a5a'; const p = P(x, z); g.fillRect(p[0], p[1], S, S) } }
    g.fillStyle = 'rgba(230,40,40,.8)'; for (const c of W.cols) { const a = P(c[0], c[2]); g.fillRect(a[0], a[1], (c[1] - c[0]) * S, (c[3] - c[2]) * S) }
    g.fillStyle = 'rgba(255,150,0,.8)'; for (const c of W.circles) { const a = P(c[0], c[1]); g.beginPath(); g.arc(a[0], a[1], c[2] * S, 0, 7); g.fill() }
    g.fillStyle = '#4ad'; for (const t of W.T) { const a = P(t.x, t.z); g.fillRect(a[0] - 2, a[1] - 2, 4, 4) }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.fillStyle = '#fff'; g.font = '11px monospace'; for (let x = Math.ceil(X0 / 10) * 10; x < X1; x += 10) { const p = P(x, Z0); g.beginPath(); g.moveTo(p[0], 0); g.lineTo(p[0], cv.height); g.stroke(); if (x % 20 === 0) g.fillText(x, p[0] + 2, 10) }
    for (let z = Math.ceil(Z0 / 10) * 10; z < Z1; z += 10) { const p = P(X0, z); g.beginPath(); g.moveTo(0, p[1]); g.lineTo(cv.width, p[1]); g.stroke(); if (z % 20 === 0) g.fillText(z, 2, p[1] - 2) } };
  step('setup: Chiang Mai', async c => { c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = 'apeverse_w41_probe';
    const f = AV.fresh(); f.world = 'chiang_mai'; f.time = 12 * 60; AV.boot.begin(f);
    c('in CM', await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0', 240000)); await sleep(2000);
    c('extent', true, JSON.stringify({ cols: AV.W.cols.length, circles: AV.W.circles.length, T: AV.W.T.length })) });
  step('map: east (Tha Phae Rd, bazaar)', async c => { draw(90, 260, -100, 110, 4.6); c('drawn', true) }, 'map_east');
  step('map: old city', async c => { draw(-110, 110, -110, 110, 3.8); c('drawn', true) }, 'map_oldcity');
  step('map: whole', async c => { draw(-230, 330, -175, 175, 1.7); c('drawn', true); $('w41probe').remove() }, 'map_whole');
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, p, d) => checks.push({ n: s.name + ': ' + n, pass: !!p, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e) }) } return { checks, shot: s.shot } } };
})();
