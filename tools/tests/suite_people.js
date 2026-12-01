/* APEVERSE 3.2 - realistic pedestrians: load, walk, flee, FPS with / without (same viewpoint, interleaved). Iris Xe laptop numbers.
   gpu_queue.ps1 -Owner streets -Run "-Suite tools/tests/suite_people.js -Gpu -W 1536 -H 864 -Port 8107 -StepTimeout 900 -Out C:/tmp/people" */
window.APE_T = (() => {
  const steps = [], step = (name, fn, o) => steps.push(Object.assign({ name, fn }, o || {}));
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const fps = async ms => { const t0 = performance.now(); let n = 0; const tick = () => { n++; if (performance.now() - t0 < ms) requestAnimationFrame(tick) }; requestAnimationFrame(tick); await sleep(ms + 50); return Math.round(n / (ms / 1000)) };
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  step('boot + amsterdam', async c => { c('page', await until(() => window.AV && AV.boot && $('bNew') && $('bNew').onclick, 120000)); AV.saveKey = 'apeverse_test_people'; $('gq').value = 'Medium'; AV.wormhole && AV.wormhole.setMode('instant'); $('bNew').click(); await until(() => AV.W && AV.running, 120000);
    AV.travel('amsterdam'); c('arrives', await until(() => AV.W && AV.W.id === 'amsterdam' && $('fade').style.opacity === '0', 300000)); c('people spawned', await until(() => AV.people.list.length >= 8, 90000), JSON.stringify(AV.people.stats)); await sleep(25000) });
  step('they walk', async c => { const p0 = AV.people.list.map(p => [p.x, p.z]); await sleep(4000); const moved = AV.people.list.filter((p, i) => Math.hypot(p.x - p0[i][0], p.z - p0[i][1]) > 1.5).length; c('walking', moved >= 4, moved + ' moved'); c('on the ground', AV.people.list.every(p => AV.W.surface(p.x, p.z) !== null));
    const p = AV.people.list[0], P = AV.P; P.x = p.x + 3; P.z = p.z + 3; P.y = AV.W.surface(P.x, P.z) || 0; P.yaw = Math.atan2(P.x - p.x, P.z - p.z); P.pitch = -.15; AV.S.time = 12.5 * 60; await sleep(2500) }, { shot: 'people_close' });
  step('fps with / without', async c => { const a = await fps(4000); AV.people.list.forEach(p => p.root.visible = false); const save = AV.people.list.slice(); AV.people.list.length = 0; await sleep(500); const b = await fps(4000); AV.people.list.push(...save); await sleep(500); const a2 = await fps(4000); c('fps', a > 0, 'with ' + a + ' / without ' + b + ' / with ' + a2 + ' (Iris Xe laptop, headless GPU, Medium, ' + save.length + ' people)') });
  step('flee', async c => { const p = AV.people.list[0]; AV.gta.panic(p.x, p.z, 20); await sleep(1200); c('runs', p.cur === 'run', p.cur) });
  step('wrap', async c => { c('no JS errors', !errs().length, errs().slice(-3).join(' | ')); try { localStorage.removeItem('apeverse_test_people'); localStorage.removeItem('apeverse_test_people_bak') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
