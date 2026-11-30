/* APEVERSE 3.1 - FPS at Giant Hostel's door, same preset (Medium), same viewpoint, same time (17:30). Works on the OLD Babylon build
   (8103 copy) and the new demo (8105 copy), so the two numbers compare like for like. Throwaway profile + throwaway save key.
   run_tests.ps1 -Suite tools/tests/suite_cm_fps.js -Gpu -Headed -W 1536 -H 864 -GameRoot <build folder> -Port N */
window.APE_T = (() => {
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const steps = [['boot Chiang Mai at the hostel door (Medium, 17:30)', async c => { c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = 'apeverse_fpsprobe';
      const f = AV.fresh(); f.world = 'chiang_mai'; f.time = 17 * 60 + 30; f.set = f.set || {}; f.set.gq = 'Medium'; $('gq').value = 'Medium'; try { AV.bab && AV.bab.gfx && AV.bab.gfx.set('medium') } catch (e) { } AV.boot.begin(f);
      c('in Chiang Mai', await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0', 180000)); c('Babylon on', await until(() => AV.bab && AV.bab.on, 30000));
      const P = AV.P; P.x = 15.5; P.z = 47.4; P.yaw = 0; P.pitch = .03; await sleep(10000) }],
    ['FPS at the hostel door', async c => { const f = []; for (let i = 0; i < 12; i++) { await sleep(1000); AV.P.x = 15.5; AV.P.z = 47.4; AV.P.yaw = 0; f.push(Math.round(AV.fps || 0)) } f.sort((a, b) => a - b);
      c('median FPS (this laptop, headed Chrome, Medium)', f[6] > 0, f[6] + ' FPS (min ' + f[0] + ', max ' + f[11] + ') build ' + (document.title || '') + ' gq ' + ((AV.S.set || {}).gq || '?') + ' / babylon ' + (AV.bab && AV.bab.gfx ? AV.bab.gfx.preset + (AV.bab.gfx.auto ? ' (auto)' : '') : 'off'));
      try { localStorage.removeItem('apeverse_fpsprobe') } catch (e) { } }, 'fps_hostel_door']];
  return { names() { return steps.map(s => s[0]) }, async exec(i) { const s = steps[i], checks = [], c = (n, p, d) => checks.push({ n: s[0] + ': ' + n, pass: !!p, d: d == null ? '' : String(d) }); try { await s[1](c) } catch (e) { checks.push({ n: s[0] + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 300) }) } return { checks, shot: s[2] || null } } };
})();
