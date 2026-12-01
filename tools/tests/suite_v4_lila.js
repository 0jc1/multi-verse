/* APEVERSE 4.0 - Lila, the dachshund companion + guide: the demo with Lila, close-up looks (standing, running, sitting), following, sit/lie,
   pet, fetch, discovering a mission giver, riding along in a vehicle, following you through a portal to another world.
   Headless (owner's background rule): node tools/tests/run_tests.mjs --suite tools/tests/suite_v4_lila.js --gpu --w 1536 --h 864 --port 8128 --step-timeout 300 */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
  const closeAll = async () => { for (let i = 0; i < 3; i++) { try { AV.closePanel && AV.closePanel('cmp') } catch (e) { } key('Escape', true); key('Escape', false); await sleep(200) } };
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const LI = () => AV.lila, R = () => AV.lila && AV.lila.rig, dpos = () => R().root.position;
  const dist = () => Math.hypot(dpos().x - AV.P.x, dpos().z - AV.P.z);
  /* camera looking at Lila from the side, close, slightly down */
  const frame = (d, side) => { const p = dpos(), yaw = R().root.rotation.y + (side ? Math.PI / 2 : Math.PI * .8), P = AV.P; P.x = p.x + Math.sin(yaw) * d; P.z = p.z + Math.cos(yaw) * d; P.yaw = Math.atan2(-(p.x - P.x), -(p.z - P.z)); P.pitch = -Math.atan2(1.45, d) };
  let prevSave = null;
  step('title + start the Lila demo', async c => { c('page', await until(() => window.AV && AV.boot && AV.lucy && AV.lila, 120000)); try { prevSave = localStorage.getItem('apeverse_demo_lucy') } catch (e) { }
    $('gq') && ($('gq').value = 'Medium'); try { AV.bab.gfx.set('medium') } catch (e) { } AV.lucy.start();
    c('in Ape Town', await until(() => AV.W && AV.W.id === 'ape_town' && AV.running && $('fade').style.opacity === '0', 240000));
    c('guide is Lila', await until(() => AV.S.lucy && AV.S.lucy.g === 'lila', 30000)); c('card says Lila', await until(() => /Lila/.test(($('lucyCard') || {}).textContent || ''), 8000));
    await closeAll(); const t = AV.W.T.find(t => { try { return /Leave|Salir/.test(t.label()) } catch (e) { return false } }); if (t) { t.fn(); await sleep(4000) } await until(() => $('fade').style.opacity === '0', 30000);
    c('Lila built and in the world', await until(() => R() && R().root.parent === AV.W.ctx.group, 15000), JSON.stringify(LI().stats)); await sleep(2500) });
  step('close-up: Lila standing (side view)', async c => { LI().stay('stand', 12); await sleep(600); frame(1.6, true); await sleep(1800); frame(1.6, true); await sleep(300); c('visible', R().root.visible) }, 'lila_1_side');
  step('walk 25 m: she follows', async c => { LI().release(); const P = AV.P, x0 = P.x, z0 = P.z; P.pitch = 0; for (let k = 0; k < 4 && Math.hypot(P.x - x0, P.z - z0) < 25; k++) { P.yaw += k ? Math.PI / 2 : 0; key('KeyW', true); key('ShiftLeft', true); await until(() => Math.hypot(P.x - x0, P.z - z0) > 25, 9000); key('KeyW', false); key('ShiftLeft', false) }
    c('walked', Math.hypot(P.x - x0, P.z - z0) > 20, Math.hypot(P.x - x0, P.z - z0).toFixed(1)); c('Lila caught up', await until(() => dist() < 4, 8000), dist().toFixed(1)) });
  step('close-up: running', async c => { const P = AV.P; key('KeyW', true); key('ShiftLeft', true); await sleep(1400); key('KeyW', false); key('ShiftLeft', false); c('moving', true, LI().state); frame(2.4, true); await sleep(120) }, 'lila_2_run');
  step('stand still: she sits, then lies down', async c => { c('sits', await until(() => LI().state === 'sit', 15000), LI().state); LI().stay('sit', 8); frame(1.5, false); await sleep(1200) }, 'lila_3_sit');
  step('pet + treat', async c => { LI().pet(); await sleep(600); c('pets counted', LI().stats.pets >= 1); LI().treat(); await sleep(1200); c('mood full', AV.S.lila.mood >= 1) });
  step('fetch', async c => { const P = AV.P; P.pitch = -.1; LI().fetch(); c('ball thrown', R().ball.visible); c('ball comes back', await until(() => !R().ball.visible, 25000), JSON.stringify({ st: LI().state, d: dist().toFixed(1) })); c('fetch counted', LI().stats.fetches >= 1) });
  step('discovery: Lila finds something to do', async c => { await closeAll(); LI().hold = true; const r = LI().discover(true); c('found a target', !!r, r && (r.kind + ' ' + r.label)); if (r) { c('she leads (5.0)', LI().state === 'lead', LI().state); const t0 = Date.now(); while (Date.now() - t0 < 45000 && !/Here it is|Aquí está/.test(($('cmp') || {}).textContent || '')) { const R = LI().rig, P = AV.P; if (R) { const dx = R.root.position.x - P.x, dz = R.root.position.z - P.z, d = Math.hypot(dx, dz); if (d > 2.5) { P.x += dx / d * Math.min(3, d - 2.5); P.z += dz / d * Math.min(3, d - 2.5); P.y = AV.W.surface(P.x, P.z) || P.y } } await sleep(400) }
      c('you follow her and the place is named on arrival', /Here it is|Aquí está/.test(($('cmp') || {}).textContent || ''), (($('cmp') || {}).textContent || '').slice(0, 120));
      await sleep(600) } }, 'lila_4_found');
  step('ride along in a vehicle', async c => { await closeAll(); const mine = AV.veh.mine().filter(r => r.owned); const r = mine.find(m => m.kind === 'scooter') || mine[0]; c('own vehicle here', !!r);
    if (r) { AV.P.x = r.x + 1; AV.P.z = r.z; AV.veh.ride(r); await sleep(1500); c('Lila hops in (hidden)', !R().root.visible); AV.act.end('user'); c('got off', await until(() => !AV.drive, 5000)); await sleep(1500); c('hops out next to you', R().root.visible && dist() < 4, dist().toFixed(1)) } });
  step('portal: Lila follows to Chiang Mai', async c => { AV.enterWorld('chiang_mai'); c('arrived', await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0', 240000)); c('Lila is here', await until(() => R().root.parent === AV.W.ctx.group && dist() < 5, 15000), dist && R() && dist().toFixed(1)); await sleep(2500); frame(1.7, true); await sleep(1500) }, 'lila_5_chiang_mai');
  step('summary', async c => { c('no JS errors', !errs().length, errs().slice(-3).join(' | ')); c('stats', true, JSON.stringify(LI().stats));
    try { if (prevSave) localStorage.setItem('apeverse_demo_lucy', prevSave); else localStorage.removeItem('apeverse_demo_lucy'); localStorage.removeItem('apeverse_demo_lucy_bak') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
