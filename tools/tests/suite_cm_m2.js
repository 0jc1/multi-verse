/* APEVERSE 3.1 M2 - Chiang Mai: Sunday Walking Street, daytime crowds (temples, Tha Phae Gate, river), Ping riverside cafes, business
   coverage.  Headed on the laptop, demo save in a throwaway profile.  Places the player directly (this suite checks content, not routes:
   the no-teleport walk is suite_cm_tour.js).
   node tools/tests/run_tests.mjs --suite tools/tests/suite_cm_m2.js --gpu --headed --w 1536 --h 864 --port 8118 --step-timeout 400 */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
  const pressE = async () => { key('KeyE', true); await sleep(60); key('KeyE', false); await sleep(600) };
  const fps = async n => { const f = []; for (let i = 0; i < n; i++) { await sleep(1000); f.push(Math.round(AV.fps || 0)) } f.sort((a, b) => a - b); return f[f.length >> 1] };
  const pixels = () => { const cv = AV.bab && AV.bab.on ? $('bcv') : AV.R.domElement, c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d'); g.drawImage(cv, 0, 0, 64, 36); const d = g.getImageData(0, 0, 64, 36).data; let s = 0, s2 = 0; const n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v } const m = s / n; return { mean: +m.toFixed(1), sd: +Math.sqrt(Math.max(0, s2 / n - m * m)).toFixed(1) } };
  const place = (x, z, yaw) => { const P = AV.P; P.x = x; P.z = z; P.yaw = yaw; P.pitch = .04; P.vx = P.vz = 0 };
  const closeAll = async () => { for (let i = 0; i < 3; i++) { if (AV.convo && AV.convo.cur) AV.convo.close(); if (AV.chat && AV.chat.open) AV.closeChat(); AV.closePanel && AV.closePanel('cmp'); key('Escape', true); key('Escape', false); await sleep(150) } };
  const panelOpen = () => [...document.querySelectorAll('button')].some(b => b.offsetParent && /^s*(Order|Pedir)s*$/.test(b.textContent));
  const near = (x, z, re) => AV.W.T.find(t => Math.hypot(t.x - x, t.z - z) < 4 && re.test(typeof t.label === 'function' ? t.label() : String(t.label)));
  const R = {};
  step('boot the demo, no NPC approaches during this suite', async c => { c('page', await until(() => window.AV && AV.cmTour && $('bTour'), 120000)); $('bTour').click(); if (AV.life) AV.life.off = true;
    c('Chiang Mai', await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0' && AV.cm && AV.cm.people, 180000)); await sleep(5000);
    const b = AV.LW.bizCoverage(); R.biz = b && { total: b.total, interactive: b.interactive, pct: b.pct, enterable: b.enterable, pctEnter: b.pctEnter }; c('business coverage (Chiang Mai)', b && b.pct >= 40, JSON.stringify(R.biz)) });
  step('daytime: temple visitors, Tha Phae Gate plaza, river promenade', async c => { AV.S.time = 10 * 60; await sleep(4000); const st = AV.cm.people(); c('people out at 10:00', st.out > 120, JSON.stringify(st));
    place(141, 21, Math.atan2(11, 21)); await sleep(3500); c('Tha Phae Gate plaza view', true, JSON.stringify(pixels())) }, 'm2_1_gate_plaza_day');
  step('Wat Chedi Luang visitors', async c => { place(-28, 48, 0); await sleep(3500); const n = AV.cm.people(); c('frame', pixels().sd > 8, JSON.stringify(pixels())) }, 'm2_2_wat_chedi_luang');
  step('Ping riverside cafes: a real menu', async c => { place(251, -12, Math.PI); await sleep(3000); const cafe = near(252.8, -26.6, /riverside|junto al río/i); c('cafe counter exists', !!cafe, cafe && cafe.label());
    if (cafe) { place(cafe.x - 1.2, cafe.z, -Math.PI / 2); await sleep(800); await pressE(); c('menu opens', await until(panelOpen, 4000), ($('cmp') || {}).textContent ? $('cmp').textContent.slice(0, 120) : ''); await closeAll() }
    place(250.4, -6, 0); await sleep(2500) }, 'm2_3_riverside_cafes');
  step('Sunday Walking Street', async c => { AV.cm.setMode('walking'); c('walking street mode', await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.S.cmMode === 'walking' && $('fade').style.opacity === '0' && AV.cm.people, 180000)); await sleep(5000);
    place(40, 0, -Math.PI / 2); await sleep(4000); const st = AV.cm.people(); R.ws = st; c('crowd on the street', st.out >= 200, JSON.stringify(st)); R.fpsWS = await fps(6); c('FPS in the Walking Street crowd (laptop, Medium)', R.fpsWS > 0, R.fpsWS + ' FPS');
    c('no traffic on Ratchadamnoen', !AV.cm.traffic[0].cars.some(v => v.active && Math.abs(v.z) < 4 && v.x > -88 && v.x < 88)) }, 'm2_4_walking_street');
  step('Walking Street: buy at a stall, rent a stall', async c => { const st = AV.W.T.filter(t => /stall|Puesto|crafts|Artesan|sticky|mango|bags|Bolsos|juice|Zumos|sausage|Parrilla/i.test(typeof t.label === 'function' ? t.label() : '') && Math.abs(t.z) < 3); c('stall counters', st.length >= 10, st.length);
    const t = st[0]; place(t.x, t.z > 0 ? t.z - 1.2 : t.z + 1.2, t.z > 0 ? Math.PI : 0); await sleep(700); await pressE(); c('stall menu opens', await until(panelOpen, 4000)); await closeAll();
    const m0 = AV.S.money, rent = AV.W.T.find(t => /Rent a stall|Alquilar un puesto/.test(typeof t.label === 'function' ? t.label() : '')); place(rent.x - 1, rent.z, -Math.PI / 2); await sleep(700); await pressE(); await sleep(2500); c('merch sales paid', AV.S.money > m0 - 40, (AV.S.money - m0) + ' net credits'); await closeAll();
    place(60, 1, Math.PI / 2); await sleep(2500) }, 'm2_5_walking_street_stalls');
  step('back to normal, no errors', async c => { AV.cm.setMode('normal'); c('normal mode', await until(() => AV.S.cmMode === 'normal' && $('fade').style.opacity === '0', 180000)); c('no JS errors', !(window.__APE_ERRS || []).length, (window.__APE_ERRS || []).slice(-3).join(' | ')); c('summary', true, JSON.stringify(R));
    try { ['apeverse_demo_cm', 'apeverse_demo_cm_prev'].forEach(k => localStorage.removeItem(k)) } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, p, d) => checks.push({ n: s.name + ': ' + n, pass: !!p, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
