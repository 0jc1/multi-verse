/* APEVERSE 3.2 probe: road network facts per world (for the street-life traffic). Data only, no pass/fail.
   gpu_queue.ps1 -Owner streets -Run "-Suite tools/tests/probe_roads.js -Gpu -W 1280 -H 720 -Port 8105 -StepTimeout 900 -Out C:/tmp/probe_roads" */
window.APE_T = (() => {
  const steps = [], step = (name, fn, o) => steps.push(Object.assign({ name, fn }, o || {}));
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const settled = () => AV.W && $('fade').style.opacity === '0';
  const facts = W => { const R = W.mapRoads || [], ws = {}; let axis = 0, len = 0, minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9, onGround = 0, n = 0;
    for (const r of R) { const [x0, z0, x1, z1, w] = r, L = Math.hypot(x1 - x0, z1 - z0); len += L; const k = Math.round(w || 0); ws[k] = (ws[k] || 0) + 1; if (Math.abs(x1 - x0) < .5 || Math.abs(z1 - z0) < .5) axis++;
      minx = Math.min(minx, x0, x1); maxx = Math.max(maxx, x0, x1); minz = Math.min(minz, z0, z1); maxz = Math.max(maxz, z0, z1);
      for (let u = .1; u < 1; u += .2) { n++; const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; if (W.surface(x, z) !== null && AV.isFree(W, x, z, .9)) onGround++ } }
    return { id: W.id, roads: R.length, axis, km: Math.round(len) / 1000, widths: ws, box: [Math.round(minx), Math.round(maxx), Math.round(minz), Math.round(maxz)], freePct: n ? Math.round(onGround / n * 100) : 0, places: (W.places || []).length, traffic: !!(AV.traffic && AV.traffic.net), sample: R.slice(0, 6) } };
  step('boot', async c => { c('page loaded', await until(() => window.AV && AV.boot && $('bNew') && $('bNew').onclick, 120000)); AV.saveKey = 'apeverse_test_probe_roads'; $('gq').value = 'Low'; AV.wormhole && AV.wormhole.setMode('instant'); $('bNew').click();
    c('running', await until(() => AV.W && AV.running, 90000)); await sleep(3000); c('worlds', true, Object.keys(AV.worldDefs).join(',')); c('facts', true, JSON.stringify(facts(AV.W))) });
  const LIST = ['ape_town', 'amsterdam', 'chiang_mai', 'madrid', 'pai', 'koh_tao', 'tokyo', 'paris', 'barcelona', 'vienna', 'sevilla', 'cadiz', 'oaxaca', 'rio', 'chefchaouen', 'astro9', 'nimbus'];
  for (const w of LIST) step('world ' + w, async c => { if (!AV.worldDefs[w]) return c('missing', true, w); AV.travel(w); const ok = await until(() => AV.W && AV.W.id === w && settled(), 240000); c('arrives', ok); await sleep(2500); c('facts', true, JSON.stringify(facts(AV.W))) });
  step('cleanup', async c => { try { localStorage.removeItem('apeverse_test_probe_roads'); localStorage.removeItem('apeverse_test_probe_roads_bak') } catch (e) { } c('done', true) });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
