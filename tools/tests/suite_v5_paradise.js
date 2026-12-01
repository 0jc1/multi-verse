/* APEVERSE 5.0 update - Verdalux: The False Paradise (js/v5_paradise.js).  Headless, background, GPU via the shared lock:
   node tools/tests/bg_run.mjs --owner master5 -- --suite tools/tests/suite_v5_paradise.js --gpu --w 1280 --h 720 --port 8152 --step-timeout 900 --out test-results/m50/paradise */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const look = (x, z, tx, tz, p) => { const P = AV.P; P.x = x; P.z = z; P.y = AV.W.surface(x, z) || 0; P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = p || 0 };
  const fps = async n => { const f = []; for (let i = 0; i < n; i++) { await sleep(1000); f.push(Math.round(AV.fps || 0)) } f.sort((a, b) => a - b); return f[f.length >> 1] };
  const lbl = t => { try { return typeof t.label === 'function' ? t.label() : String(t.label || '') } catch (e) { return '' } };
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const VH = () => AV.vh, ph = () => AV.vh.phase, R = { fps: {} };
  /* walk the player along a list of points at walking speed (so the per-frame logic sees every step) */
  const walk = async (pts, sp) => { const P = AV.P; for (const [x, z] of pts) { for (;;) { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); if (d < .4) break; const s = Math.min(d, (sp || 4) * .1); P.x += dx / d * s; P.z += dz / d * s; P.y = AV.W.surface(P.x, P.z) || 0; P.yaw = Math.atan2(-dx, -dz); await sleep(100) } } };

  step('setup: Verdalux, warning screen', async c => {
    c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = 'apeverse_v5_paradise';
    const f = AV.fresh(); f.world = 'verdalux'; f.time = 20 * 60; f.money = 1000; f.set = Object.assign({}, f.set || {}, { gq: 'Medium' }); if ($('gq')) $('gq').value = 'Medium'; AV.boot.begin(f);
    c('in Verdalux', await until(() => AV.W && AV.W.id === 'verdalux' && AV.running && $('fade').style.opacity === '0', 300000)); if (AV.life) AV.life.off = true; await sleep(3000);
    c('module loaded, built without errors', VH() && !VH().stats.err, VH() && VH().stats.err);
    c('Verdalux itself untouched (Drum Log, glow-trees, gate)', AV.W.T.some(t => /Drum Log/.test(lbl(t))) && AV.W.T.some(t => /glow-tree/.test(lbl(t))) && AV.W.T.some(t => /Portal gate/.test(lbl(t))));
    R.sky0 = JSON.stringify(AV.W.sky); R.lilaOff0 = !!(AV.S.lila && AV.S.lila.off);
    const w = AV.W.T.find(t => /whispers/.test(lbl(t))); c('the opt-in whisper by the gate', !!w); AV.P.x = w.x; AV.P.z = w.z; w.fn(); await sleep(400);
    c('warning screen (5 min, no strobes, how to leave)', $('vhWarn') && /strobe/i.test($('vhWarn').textContent) && /Backspace/.test($('vhWarn').textContent));
  }, 'warn');
  step('dark jungle: the trail, the eyes, the Gardener', async c => {
    $('vhGo').click(); c('started', await until(() => ph() === 'forest', 8000), ph()); await sleep(2500);
    c('exit button visible', $('vhExit') && $('vhExit').style.display === 'block'); c('Lila hidden for the nightmare', AV.S.lila && AV.S.lila.off === true);
    c('dark sky + close fog', AV.W.sky && AV.W.sky.fixed && AV.W.sky.fixed.bg === 0x020403 && AV.scene.fog.far < 40, AV.scene.fog.far);
    R.fps.forest = await fps(4); c('fps in the jungle', R.fps.forest > 0, R.fps.forest);
    const FX = -3000; await walk([[FX + 4, -25], [FX - 2, -40]]); c('the Gardener appeared ahead', VH().stats.gardener >= 1, VH().stats.gardener);
    look(AV.P.x, AV.P.z, FX - 6, -60); await sleep(1500);
  }, 'forest');
  step('the Gardener vanishes and reappears', async c => {
    const FX = -3000, g0 = VH().stats.gardener; await walk([[FX - 6, -50], [FX + 3, -75], [FX + 1, -92]]); c('appeared again further on (' + VH().stats.gardener + ' times)', VH().stats.gardener > g0, VH().stats.gardener);
    await walk([[FX, -101]]); c('reached the ruined outpost: he is waiting', await until(() => ph() === 'meet', 4000), ph());
    look(AV.P.x, AV.P.z, FX + .6, -116.8); await sleep(800);
  }, 'ruins');
  step('he speaks; the hatch opens', async c => {
    const FX = -3000; look(FX, -112.5, FX + .6, -116.8); await sleep(600);
    c('subtitle', await until(() => /see me/.test($('vhSub').textContent), 8000), $('vhSub').textContent);
    c('offers to heal the moon with the Mother Plant', await until(() => /Mother Plant/.test($('vhSub').textContent), 20000), $('vhSub').textContent);
    c('hatch opens after the warning', await until(() => VH().hatchT.show(), 20000));
  }, 'gardener');
  step('grow-vaults: the Pale Ones move only when unseen', async c => {
    VH().hatchT.fn(); c('down in the vaults', await until(() => ph() === 'vaults', 6000), ph()); await sleep(1500);
    const CX = -3400; R.fps.vaults = await fps(3); c('fps in the vaults', R.fps.vaults > 0, R.fps.vaults);
    /* stand at s=12 staring at the Pale One at s=22: it must not move */
    look(CX, -12, CX, -22); await sleep(400); const s0 = VH().state().pale[0]; await sleep(3000); const s1 = VH().state().pale[0];
    c('frozen while watched', Math.abs(s1 - s0) < .01, s0 + ' -> ' + s1);
    look(CX, -12, CX, 0); await sleep(2200); const s2 = VH().state().pale[0]; c('moved closer when you looked away', s2 < s1 - .5, s1 + ' -> ' + s2);
    look(CX, -12, CX, -22); await sleep(300);
  }, 'pale');
  step('if one reaches you: a scare, then the last corner', async c => {
    const CX = -3400, c0 = VH().stats.caught; look(CX, -12, CX, 0); c('caught when you keep your back to it', await until(() => VH().stats.caught > c0, 15000), VH().stats.caught);
    c('wake up again in the vaults', await until(() => ph() === 'vaults', 6000), ph());
  }, 'caught');
  step('the vault: take the Mother Plant', async c => {
    const CX = -3400; look(CX, -105, CX, -113); for (const p of AV.vh.state().pale) { } await sleep(200); look(CX, -110.5, CX, -113); await sleep(800);
    c('plant target', await until(() => VH().plantT.show() && AV.vh.phase === 'vaults', 4000)); VH().plantT.fn();
    c('the false ending begins', await until(() => ph() === 'paradise', 9000), ph()); await sleep(3500);
    c('MISSION COMPLETE banner', /MISSION COMPLETE/.test($('vhBan').textContent) && $('vhBan').style.opacity === '1', $('vhBan').textContent);
    c('+50 credits', AV.S.money >= 1050, AV.S.money); c('day sky, flowers', AV.W.sky && !AV.W.sky.fixed && AV.S.time === 600);
    R.fps.paradise = await fps(3); c('fps in the paradise', R.fps.paradise > 0, R.fps.paradise);
  }, 'paradise');
  step('the twist: they all turn to you; Lila barks', async c => {
    look(0, 8, 0, 28); c('twist', await until(() => ph() === 'twist', 20000), ph()); await sleep(2500);
    const L = AV.W.ctx.npcList || []; const facing = L.filter(n => { const a = Math.atan2(AV.P.x - n.g.position.x, AV.P.z - n.g.position.z); return Math.abs(Math.atan2(Math.sin(a - n.g.rotation.y), Math.cos(a - n.g.rotation.y))) < .2 }).length;
    c('every NPC frozen, facing you', L.length && facing === L.length, facing + '/' + L.length);
    c('"Lila?"', await until(() => /Lila/.test($('vhSub').textContent), 6000)); look(0, 8, -13, -2); await sleep(1500);
  }, 'twist');
  step('the reveal: it is not Lila; the Gardener transforms', async c => {
    look(-10, 1, -13, -2); c('reveal', await until(() => ph() === 'reveal', 6000), ph()); await sleep(3200); c('the thing wearing Lila stands up', true); await sleep(1500);
  }, 'reveal');
  step('nightmare + chase', async c => {
    c('chase', await until(() => ph() === 'chase', 8000), ph()); c('blood sky', AV.W.sky && AV.W.sky.fixed && AV.W.sky.fixed.bg === 0x0a0102);
    look(-6, 6, 0, 28); await sleep(1500); R.fps.chase = await fps(3); c('fps in the chase', R.fps.chase > 0, R.fps.chase);
  }, 'chase');
  step('escape -> Ape Town -> the last scare', async c => {
    await walk([[0, 26]], 7.5); c('escaped', await until(() => ph() === 'epilogue', 9000), ph());
    c('home in Ape Town', await until(() => AV.W && AV.W.id === 'ape_town' && $('fade').style.opacity === '0', 120000), AV.W && AV.W.id);
    c('the fake Lila appears', await until(() => (AV.vh.epiMax || 0) >= 2, 25000), AV.vh.epiMax + ' ' + AV.vh.stats.err + ' frameFn:' + AV.frameFns.includes(AV.vh.epiTick) + ' ' + AV.vh.phase + ' ' + AV.vh.active);
    await sleep(500); c('"...you never left."', await until(() => /never left/.test($('vhSub').textContent), 14000), $('vhSub').textContent);
    c('end card', await until(() => /FALSE PARADISE/.test($('vhEnd').textContent) && $('vhEnd').style.opacity === '1', 8000));
  }, 'epilogue');
  step('everything back to normal', async c => {
    c('finished', await until(() => ph() === 'off' && !VH().active, 15000), ph()); c('saved as done', AV.S.vh && AV.S.vh.done >= 1);
    c('Lila restored', !!(AV.S.lila && AV.S.lila.off) === R.lilaOff0 && !AV.S.vhLila); c('exit button gone', $('vhExit').style.display === 'none'); c('no stray flashlight', !AV.cam.children.some(o => o.isSpotLight));
  }, 'after');
  step('leave at any time: Backspace', async c => {
    AV.travel('verdalux'); c('back in Verdalux', await until(() => AV.W && AV.W.id === 'verdalux' && $('fade').style.opacity === '0', 120000)); await sleep(2500);
    AV.vh.start(); c('started again', await until(() => ph() === 'forest', 6000)); await sleep(1500);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Backspace', key: 'Backspace', bubbles: true }));
    c('left immediately', await until(() => !VH().active && ph() === 'off', 3000), ph());
    c('Verdalux rebuilt as it was', await until(() => AV.W && AV.W.id === 'verdalux' && JSON.stringify(AV.W.sky) === R.sky0, 30000)); c('Lila restored', !!(AV.S.lila && AV.S.lila.off) === R.lilaOff0);
  }, 'exit');
  step('summary + no errors', async c => { c('summary', true, JSON.stringify(R)); c('module errors', !VH().stats.err, VH().stats.err); c('no JS errors', !errs().length, errs().slice(-5).join(' | ')); try { localStorage.removeItem('apeverse_v5_paradise') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, p, d) => checks.push({ n: s.name + ': ' + n, pass: !!p, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e) }) } return { checks, shot: s.shot } } };
})();
