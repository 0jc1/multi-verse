/* APEVERSE 5.0 G5 - perf A/B probe: Chiang Mai hostel street + Moon Muang traffic, Medium, FPS / calls / tris. Run with --query g5=0 | g5veh=0 | g5sign=0. */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot }), sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const look = (x, z, tx, tz, p) => { const P = AV.P; P.x = x; P.z = z; P.y = (AV.W.surface && AV.W.surface(x, z)) || 0; P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = p || 0 };
  const fps = async n => { const f = []; for (let i = 0; i < n; i++) { await sleep(1000); f.push(Math.round(AV.fps || 0)) } f.sort((a, b) => a - b); return f[f.length >> 1] };
  const shut = () => { AV.closeChat && AV.closeChat(); for (let k = 0; k < 6 && AV.modals && AV.modals.length; k++) AV.closeTop(); AV.focus = null };
  step('perf ' + (location.search.match(/g5[a-z]*=0/) || ['G5 on'])[0], async c => { await until(() => window.AV && AV.boot && AV.fresh, 120000); AV.saveKey = 'apeverse_g5_perf'; const f = AV.fresh(); f.world = 'chiang_mai'; f.time = 15.5 * 60; f.set = Object.assign({}, f.set || {}, { gq: 'Medium' }); if ($('gq')) $('gq').value = 'Medium'; AV.boot.begin(f);
    await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0', 240000); AV.save = () => { }; if (AV.g4 && AV.g4.ready) await until(() => AV.g4.ready(), 120000); await sleep(4000);
    for (const [lab, v] of [['hostel', [44, 42, 4, 46, .03]], ['traffic', [44, 30, 44, 60, .02]]]) { shut(); AV.S.time = 15.5 * 60; look(...v); await sleep(3000); shut(); look(...v); const F = await fps(8), ri = AV.R.info.render; c(lab, true, 'FPS ' + F + ' calls ' + ri.calls + ' tris ' + ri.triangles) }
    try { localStorage.removeItem('apeverse_g5_perf') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
