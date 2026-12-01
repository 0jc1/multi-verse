/* APEVERSE 4.0 - the Lucy gameplay demo, played step by step through the real game systems (walk, phone, bag, map, own vehicle, a real
   mission, earnings, the law card, Empire, Calendar, sleeping at home, the rules card).  Screenshots of Lucy's card and of her human form.
   node tools/tests/run_tests.mjs --suite tools/tests/suite_v4_lucy.js --gpu --headed --w 1536 --h 864 --port 8126 --step-timeout 400 */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
  const closeAll = async () => { for (let i = 0; i < 3; i++) { try { AV.closePanel && AV.closePanel('cmp') } catch (e) { } key('Escape', true); key('Escape', false); await sleep(200) } };
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const L = () => AV.S && AV.S.lucy, at = id => L() && AV.lucy.STEPS[L().i] && AV.lucy.STEPS[L().i].id === id;
  const next = async (c, id, label) => c(label, await until(() => at(id), 12000), L() && AV.lucy.STEPS[L().i] && AV.lucy.STEPS[L().i].id);
  let prevSave = null;
  step('title: only the Lucy demo button', async c => { c('page', await until(() => window.AV && AV.boot && AV.lucy, 120000)); try { prevSave = localStorage.getItem('apeverse_demo_lucy') } catch (e) { }
    c('Chiang Mai tour button gone', !$('bTour')); c('Family demo button gone', !$('bFam')); c('Lucy module', !!AV.lucy && AV.lucy.STEPS.length === 12, AV.lucy.STEPS.length) });
  step('start the demo: Ape Town, starter homes, Lucy appears', async c => { $('gq') && ($('gq').value = 'Medium'); try { AV.bab.gfx.set('medium') } catch (e) { } AV.lucy.start({ guide: 'lucy' });
    c('in Ape Town', await until(() => AV.W && AV.W.id === 'ape_town' && AV.running && $('fade').style.opacity === '0', 240000), AV.W && AV.W.id);
    c('demo save', AV.saveKey === 'apeverse_demo_lucy'); c('two starter homes', Object.keys(AV.S.homes || {}).length >= 2, Object.keys(AV.S.homes || {}).join(','));
    c('guide attached', await until(() => L() && L().i === 0, 30000)); c('card shown', await until(() => $('lucyCard'), 6000));
    c('Lucy takes human form', await until(() => AV.lucy.form.on && AV.lucy.form.obj && AV.lucy.form.obj.grp.parent, 20000), JSON.stringify(AV.lucy.stats));
    await closeAll(); const t = AV.W.T.find(t => { try { return /Leave|Salir/.test(t.label()) } catch (e) { return false } }); c('leave-the-flat door', !!t); if (t) { t.fn(); await sleep(4000) }
    c('outside', await until(() => AV.running && $('fade').style.opacity === '0', 30000)); await sleep(2500); const P = AV.P, o = AV.lucy.form.obj; P.yaw += Math.PI; P.pitch = .04; if (o) { o.x = P.x - Math.sin(P.yaw) * 3; o.z = P.z - Math.cos(P.yaw) * 3; o.yaw = P.yaw + Math.PI } c('Lucy in front of you', o && o.grp.parent === AV.W.ctx.group, o && [o.x.toFixed(1), o.z.toFixed(1)]); await sleep(2500) }, 'lucy_1_human_form');
  step('walk', async c => { const P = AV.P, x0 = P.x, z0 = P.z; for (let k = 0; k < 4 && Math.hypot(P.x - x0, P.z - z0) < 11; k++) { P.yaw += k ? Math.PI / 2 : 0; key('KeyW', true); await until(() => Math.hypot(P.x - x0, P.z - z0) > 11, 7000); key('KeyW', false) } c('really walked 11 m', Math.hypot(P.x - x0, P.z - z0) >= 11, Math.hypot(P.x - x0, P.z - z0).toFixed(1)); await next(c, 'phone', 'walk step done'); c('Lucy followed', AV.lucy.form.obj && Math.hypot(AV.lucy.form.obj.x - P.x, AV.lucy.form.obj.z - P.z) < 15) }, 'lucy_2_walk');
  step('phone', async c => { AV.phone.home(); await sleep(800); await next(c, 'eat', 'phone step done'); await closeAll() });
  step('eat / drink', async c => { const id = ['water', 'lw_cola', 'crisps'].find(i => (AV.S.items || {})[i] > 0); c('has a starter snack', !!id, id); if (id) AV.bag.use(id); await next(c, 'map', 'eat step done'); await closeAll() });
  step('maps', async c => { AV.phone.app('maps'); await sleep(800); await next(c, 'ride', 'map step done'); await closeAll() });
  step('ride an own vehicle', async c => { await until(() => AV.veh.mine().some(r => r.owned), 8000); const mine = AV.veh.mine().filter(r => r.owned); c('starter vehicles parked', mine.length >= 2, mine.map(r => r.kind).join(','));
    if (mine[0]) { const r = mine.find(m => m.kind === 'scooter') || mine[0]; AV.P.x = r.x + 1; AV.P.z = r.z; AV.veh.ride(r) } await next(c, 'job', 'ride step done'); c('Lucy went back into the phone while driving', !AV.lucy.form.on); await sleep(1500) }, 'lucy_3_ride');
  step('take a job', async c => { if (AV.drive) { key('KeyE', true); await sleep(80); key('KeyE', false); await sleep(1200) } const av = (AV.mis.available ? AV.mis.available() : []) || []; const id = (av[0] && (av[0].id || av[0])) || Object.keys(AV.mis.defs).find(k => !AV.mis.st().d[k]);
    c('a mission is available', !!id, id); try { AV.mis.start(id) } catch (e) { c('start threw', false, e.message) } await next(c, 'earn', 'job step done'); await closeAll() });
  step('earn 100', async c => { AV.txn(60, 'Delivery pay'); await sleep(600); c('progress shown', /60/.test(($('lucyCard') || {}).textContent || ''), (($('lucyCard') || {}).textContent || '').slice(-40)); AV.txn(55, 'Shift tips'); await next(c, 'law', 'earn step done') }, 'lucy_4_earn');
  step('the law card', async c => { const b = document.querySelector('#lucyCard [data-l="ok"]'); c('Got it button', !!b); b && b.click(); await next(c, 'empire', 'law step done') });
  step('empire', async c => { AV.phone.app('empire'); await sleep(900); await next(c, 'events', 'empire step done'); await closeAll() });
  step('calendar', async c => { AV.phone.app('cal'); await sleep(900); await next(c, 'sleep', 'calendar step done'); await closeAll() });
  step('sleep at home', async c => { const pid = Object.keys(AV.S.homes || {})[0]; AV.home.sleep(pid); await next(c, 'rules', 'sleep step done'); await sleep(1500) }, 'lucy_5_rules');
  step('finish', async c => { const b = document.querySelector('#lucyCard [data-l="ok"]'); b && b.click(); c('demo complete', await until(() => L() && L().done, 4000)); c('card gone', !$('lucyCard'));
    c('L calls Lucy back', (AV.keymap.KeyL(), await until(() => AV.lucy.form.on, 15000))); c('no JS errors', !errs().length, errs().slice(-3).join(' | '));
    try { if (prevSave) localStorage.setItem('apeverse_demo_lucy', prevSave); else localStorage.removeItem('apeverse_demo_lucy'); localStorage.removeItem('apeverse_demo_lucy_bak') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
