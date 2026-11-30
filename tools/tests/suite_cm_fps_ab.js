/* APEVERSE 3.1 - what do the new Chiang Mai additions cost? One page, one viewpoint (hostel door, Medium), toggling the new dynamic
   features (Big Blues stage rig + its light, the 4 guests, the side-street traffic) OFF / ON / OFF / ON, 8 s each, so the laptop's
   thermal state and background load affect both sides equally.  Static additions (new shophouses / signs) stay on in both. */
window.APE_T = (() => {
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1] };
  const setNew = on => { const C = AV.cm; if (C.stageRig) { C.stageRig.beams[0].parent.visible = on; C.stageRig.light.intensity = on && C.bandLive() ? 1.4 : 0 } for (const id of C.guests || []) if (C.crew[id]) C.crew[id].g.visible = on;
    if (C.traffic[1]) { const ims = new Set(C.traffic[1].cars.map(c => c.im)); ims.forEach(m => m.visible = on) } };
  const steps = [['boot the tour at the hostel door (Medium)', async c => { c('page', await until(() => window.AV && AV.cmTour && $('bTour'), 120000)); $('bTour').click();
      c('in Chiang Mai', await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0' && AV.cm && AV.cm.crew, 180000)); await until(() => AV.bab && AV.bab.on, 30000);
      AV.S.time = 19 * 60 + 30; await sleep(10000) }],
    ['A/B: new dynamic features off vs on', async c => { const r = { off: [], on: [] }; for (const on of [false, true, false, true, false, true]) { setNew(on); await sleep(2500); const f = []; for (let i = 0; i < 6; i++) { await sleep(1000); AV.P.x = 15.5; AV.P.z = 47.4; AV.P.yaw = 0; f.push(AV.fps) } r[on ? 'on' : 'off'].push(+med(f).toFixed(1)) }
      setNew(true); c('FPS with the new features OFF / ON (this laptop, Medium, band playing)', true, 'off ' + r.off.join(',') + ' | on ' + r.on.join(',') + ' | median off ' + med(r.off) + ' on ' + med(r.on) + ' | gq ' + AV.S.set.gq + ' babylon ' + AV.bab.gfx.preset + ' | ' + JSON.stringify(AV.bab.gfx.stats));
      try { ['apeverse_demo_cm', 'apeverse_demo_cm_prev', 'apeverse_demo_cm_bak'].forEach(k => localStorage.removeItem(k)) } catch (e) { } }, 'fps_ab']];
  return { names() { return steps.map(s => s[0]) }, async exec(i) { const s = steps[i], checks = [], c = (n, p, d) => checks.push({ n: s[0] + ': ' + n, pass: !!p, d: d == null ? '' : String(d) }); try { await s[1](c) } catch (e) { checks.push({ n: s[0] + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 300) }) } return { checks, shot: s[2] || null } } };
})();
