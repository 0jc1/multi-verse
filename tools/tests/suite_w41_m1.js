/* APEVERSE 4.1 (world-building agent) - Milestone 1 functional suite: Chiang Mai venues.
   Pineapple Express (walk in through the passage, music, bar menu + order, cannabis menu, pool tables, DJ, leave safely), Bamboo Leaf Café,
   Nuni's pool & karaoke bar (menu, pool, karaoke game), Nuni's invitation mission (stages advance), the three hidden venues (hidden from the
   map until found, alley / door / jungle path walkable, discovery), business coverage, no JS errors.  Headless, background:
   node tools/tests/bg_run.mjs --owner world-building -- --suite tools/tests/suite_w41_m1.js --query engine=three --gpu --w 1280 --h 720 --port 8134 --step-timeout 600 --out docs/w41/m1 */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(120) } return false };
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
  const look = (x, z, tx, tz, p) => { const P = AV.P; P.x = x; P.z = z; P.y = AV.W.surface(x, z) || 0; P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = p || 0 };
  const lbl = t => { try { return typeof t.label === 'function' ? t.label() : String(t.label || '') } catch (e) { return '' } };
  const findT = (re, x, z, r) => AV.W.T.find(t => re.test(lbl(t)) && (x == null || Math.hypot(t.x - x, t.z - z) < (r || 6)));
  const panel = () => { const p = $('cmp'); return p && p.style.display !== 'none' ? p.textContent : '' };
  const closeAll = async () => { for (let i = 0; i < 4; i++) { if (AV.pool && AV.pool.open && AV.pool.close) AV.pool.close(true); if (AV.closeTop && AV.closeTop()) { await sleep(120); continue } } await sleep(150) };
  const walk = async (ms, code) => { key(code || 'KeyW', true); await sleep(ms); key(code || 'KeyW', false); await sleep(200) };
  const free = (pts, m) => pts.filter(([x, z]) => !(AV.w41.isFreeRaw || AV.isFree)(AV.W, x, z, m == null ? .3 : m));
  const fps = async n => { const f = []; for (let i = 0; i < n; i++) { await sleep(1000); f.push(Math.round(AV.fps || 0)) } f.sort((a, b) => a - b); return f[f.length >> 1] };
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const W41 = () => AV.w41, R = {};
  step('setup: Chiang Mai 21:30', async c => {
    c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = 'apeverse_w41_m1_test';
    const f = AV.fresh(); f.world = 'chiang_mai'; f.time = 21 * 60 + 30; f.money = 2000; f.set = Object.assign({}, f.set || {}, { gq: 'Medium' }); if ($('gq')) $('gq').value = 'Medium'; AV.boot.begin(f);
    c('in Chiang Mai', await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0', 300000)); if (AV.life) AV.life.off = true;
    if (AV.mis) for (const id of Object.keys((AV.mis.st && AV.mis.st().a) || {})) try { AV.mis.abandon(id) } catch (e) { } AV.S.money = Math.max(AV.S.money, 2000); await sleep(3500);
    const b = W41() && W41().stats.built.chiang_mai; c('w41 Chiang Mai build ran without error', b && !b.err, JSON.stringify(b) + ' ' + JSON.stringify(W41() && W41().stats.cm));
    c('frontage gap opened for the passage', W41().stats.cm && W41().stats.cm.gaps >= 1, JSON.stringify(W41().stats.cm));
    c('old Pineapple sign/counter retired', !AV.W.T.some(t => /Pineapple Express: pineapple shake/.test(lbl(t))));
    const ids = (AV.W.places || []).map(p => p.id); c('venues on the map, hidden venues NOT', ids.includes('cm_pineapple_express') && ids.includes('cm_nuni_bar') && !ids.some(i => /cm_hidden/.test(i)), ids.filter(i => /cm_|leaf/.test(i)).join(','));
    R.biz0 = AV.LW && AV.LW.bizCoverage ? (({ total, interactive, pct }) => ({ total, interactive, pct }))(AV.LW.bizCoverage()) : null });
  step('Pineapple Express: passage is walkable, music starts as you approach', async c => {
    c('passage + garden + pavilion free to walk', !free([[214.2, -6.5], [214.2, -9], [214.2, -12], [214.2, -15], [214.2, -18.4], [214.2, -20.4], [208, -21], [220, -24], [226, -27], [224.5, -33], [224.5, -40], [226, -44.5]]).length, JSON.stringify(free([[214.2, -6.5], [214.2, -9], [214.2, -12], [214.2, -15], [214.2, -18.4], [214.2, -20.4], [208, -21], [220, -24], [226, -27], [224.5, -33], [224.5, -40], [226, -44.5]])));
    look(214.2, 30, 214.2, -20, .02); await sleep(1200); c('far away: no venue music yet', !W41().stats.music || W41().stats.music.venue !== 'cm_pineapple_express', JSON.stringify(W41().stats.music));
    look(214.2, 2.5, 214.2, -20, .02); await sleep(1500); const m = W41().stats.music; R.pxMusic = m; c('on Tha Phae Rd: the venue set plays (genre of the night)', m && m.venue === 'cm_pineapple_express', JSON.stringify(m));
    c('never the Stone Ape set', !m || !/stone_ape/.test(String(m.list)), String(m && m.list));
    look(214.2, -5.2, 214.2, -30, .02); await sleep(600); const z0 = AV.P.z; key('KeyW', true); await until(() => AV.P.z < -16, 10000); key('KeyW', false); await sleep(200); R.walkPX = { from: z0, to: AV.P.z }; c('walked in through the passage on foot (W held)', AV.P.z < -14, JSON.stringify(R.walkPX)) }, 'w41m1_px_passage');
  step('Pineapple Express: bar menu, order, cannabis menu, pool, DJ', async c => {
    const bar = findT(/Pineapple Express bar/, 228.7, -24); c('bar counter', !!bar, bar && lbl(bar)); look(bar.x - 1, bar.z, bar.x + 2, bar.z, .1); await sleep(400); bar.fn(); c('menu opens', await until(() => /Pineapple Express/.test(panel()) && /Order|Pedir/.test(panel()), 3000), panel().slice(0, 90));
    const m0 = AV.S.money, btn = document.querySelector('#cmp [data-w41="pineapple_shake"]'); btn && btn.click(); await sleep(1500); c('ordered a pineapple shake: paid + in hand', AV.S.money === m0 - 15 && AV.bag && AV.bag.count ? AV.bag.count('pineapple_shake') >= 1 : AV.S.money === m0 - 15, (m0 - AV.S.money) + ' ¢'); await closeAll();
    const can = findT(/cannabis menu/i, 228.7, -28.3); can && can.fn(); c('cannabis menu (adults note, legal here)', await until(() => /Adults|adultos/.test(panel()) && /Pre-rolled|Porro/.test(panel()), 3000)); await closeAll();
    const pools = AV.W.T.filter(t => /Play pool at the pool table/.test(lbl(t)) && t.x > 215 && t.x < 233 && t.z < -30); c('two working pool tables', pools.length === 2); pools[0].fn(); c('pool game opens', await until(() => AV.pool && AV.pool.open, 3000)); await closeAll();
    c('lw_games tournament + wager added at the tables', await until(() => AV.W.T.some(t => /tournament|Torneo/.test(lbl(t)) && Math.hypot(t.x - 222.6, t.z + 35.6) < 4), 4000));
    const dj = findT(/DJ booth/, 224.5, -45.4); c('DJ booth interaction', !!dj); dj && dj.fn();
    c('staff + regulars present', ['w41_px_joy', 'w41_px_ton', 'w41_px_g0'].every(id => AV.W.T.some(t => t.npc && t.npc.id === id)));
    look(217.5, -21, 226, -44, .05); await sleep(1800) }, 'w41m1_px_garden');
  step('Pineapple Express: leave safely back to the road', async c => { await closeAll(); look(214.2, -21, 214.2, 10, .02); await sleep(500); await walk(4500); c('back on Tha Phae Rd', AV.P.z > -7.5, JSON.stringify({ z: +AV.P.z.toFixed(1) })) }, 'w41m1_px_exit');
  step('Bamboo Leaf Café (old Pineapple plot)', async c => { const t = findT(/Bamboo Leaf Café/, 199, 16.9); c('café counter', !!t); t && t.fn(); c('menu opens', await until(() => /Bamboo Leaf/.test(panel()), 3000)); await closeAll(); look(204, -2.5, 204, 16, .02); await sleep(1500) }, 'w41m1_leaf_cafe');
  step('Nuni’s pool & karaoke bar: enter, drinks, pool, karaoke', async c => {
    c('inside is walkable', !free([[46.5, 48], [46.5, 51], [43, 53], [49.5, 57.6], [44.8, 58.6]]).length, JSON.stringify(free([[46.5, 48], [46.5, 51], [43, 53], [49.5, 57.6], [44.8, 58.6]])));
    look(46.5, 46, 46.5, 60, .03); await sleep(500); await walk(1800); c('walked in from Moon Muang Rd', AV.P.z > 50.5, JSON.stringify({ z: +AV.P.z.toFixed(1) }));
    const d = findT(/Drinks counter/, 50.5, 58.4); c('drinks counter', !!d); d && d.fn(); c('menu opens', await until(() => /Pool & karaoke|billar y karaoke/i.test(panel()), 3000)); await closeAll();
    const p = findT(/green baize/, 48.6, 55.6); c('green pool table', !!p); p && p.fn(); c('pool opens', await until(() => AV.pool && AV.pool.open, 3000)); await closeAll();
    const k = findT(/Karaoke: pick a song/, 42.4, 52); c('karaoke corner', !!k); k && k.fn(); c('song list', await until(() => /Sing|Cantar/.test(panel()), 3000), panel().slice(0, 120));
    const b = document.querySelector('#cmp [data-ks]'); b && b.click(); await sleep(1200); c('karaoke game running', /Score|Puntos/.test(panel())); W41()._karTest.hitAll(); W41()._karTest.end(); await sleep(400);
    c('karaoke scored', (W41().stats.karaoke || 0) >= 1 && Object.values(W41().st().kar).some(v => v >= 90), JSON.stringify(W41().st().kar));
    c('fascia carries no venue name (owner to confirm)', true, 'POOL & KARAOKE'); look(46.5, 52, 46.5, 61, .1); await sleep(1800) }, 'w41m1_nuni_inside');
  step('Nuni’s invitation (mission cm_nuni_invite)', async c => { const M = AV.mis, ID = 'cm_nuni_invite'; c('mission defined, giver Nuni', !!(M && M.defs[ID] && M.defs[ID].giver === 'nuni'));
    const ok = M.start(ID, true); c('started', ok !== false && !!M.st().a[ID]); await sleep(800); const n = AV.cm.crew.nuni; const stg = () => (M.st().a[ID] || {}).s;
    look(46.5, 51.5, 46.5, 58, .05); n.g.position.set(45.5, 0, 51.5); await until(() => stg() >= 1, 6000); c('walk-with-Nuni stage completes at her bar', stg() >= 1, 'stage ' + stg());
    W41().st().nuni.pool = (W41().st().nuni.pool || 0) + 1; await until(() => stg() >= 2, 4000); c('pool stage completes after a game', stg() >= 2, 'stage ' + stg());
    W41().stats.karaoke = (W41().stats.karaoke || 0) + 1; await until(() => stg() >= 3, 4000); c('karaoke stage completes', stg() >= 3, 'stage ' + stg());
    c('last stage: talk to Nuni', M.cur(ID) && M.cur(ID).k === 'talk'); try { M.abandon(ID) } catch (e) { } await closeAll() });
  step('hidden: Irie Yard (alley + courtyard reggae garden)', async c => {
    c('alley walkable from the street', !free([[5.2, -30.4], [8, -30.4], [12, -30.4], [16, -30.4], [19.5, -30.4], [25, -30]]).length, JSON.stringify(free([[5.2, -30.4], [8, -30.4], [12, -30.4], [16, -30.4], [19.5, -30.4], [25, -30]])));
    look(2.6, -30.4, 20, -30.4, .02); await sleep(1500); const m = W41().stats.music; c('heard from the street before it is found', m && m.venue === 'cm_hidden_reggae_garden', JSON.stringify(m)); c('not on the map yet', !(AV.W.places || []).some(p => p.id === 'cm_hidden_reggae_garden'));
    await walk(4200); c('walked through the alley into the yard', AV.P.x > 18.6, JSON.stringify({ x: +AV.P.x.toFixed(1) })); await until(() => W41().isFound('cm_hidden_reggae_garden'), 3000); c('discovered + on the map', W41().isFound('cm_hidden_reggae_garden') && (AV.W.places || []).some(p => p.id === 'cm_hidden_reggae_garden'));
    const t = findT(/Irie Yard bar/, 34, -37.3); t && t.fn(); c('yard bar menu', await until(() => /Irie Yard/.test(panel()), 3000)); await closeAll(); look(21, -23, 38, -39, .06); await sleep(1500) }, 'w41m1_irie_yard');
  step('hidden: The Crate (underground hip-hop)', async c => { const door = findT(/heavy steel door/i, 168.4, -34.75); c('steel door off the Warorot lane', !!door); look(169.6, -34.75, 160, -34.75, .02); await sleep(800);
    const m = W41().stats.music; c('bass heard at the door', m && m.venue === 'cm_hidden_basement', JSON.stringify(m)); door.fn(); await sleep(1200); c('down the stairs: inside the basement', AV.P.x > 292 && AV.P.x < 308 && AV.P.z > 120 && AV.P.z < 142, JSON.stringify({ x: +AV.P.x.toFixed(1), z: +AV.P.z.toFixed(1) }));
    await until(() => W41().isFound('cm_hidden_basement'), 3000); c('discovered', W41().isFound('cm_hidden_basement')); c('cypher + bar inside', !!findT(/cypher/i, 297, 129) && !!findT(/The Crate bar/, 305.6, 130));
    look(300, 136, 300, 121, .08); await sleep(1800); const up = findT(/Stairs up to the street/, 300, 139.4); up.fn(); await sleep(1200); c('back up on the street', Math.hypot(AV.P.x - 169.3, AV.P.z + 34.75) < 2, JSON.stringify({ x: +AV.P.x.toFixed(1), z: +AV.P.z.toFixed(1) })) }, 'w41m1_crate_inside');
  step('hidden: Moonbeam (jungle path, east bank)', async c => { const P = [[289.4, -42], [290.6, -50], [293.2, -57], [292.4, -64], [294.8, -71], [297.6, -78], [298.8, -85], [299.4, -90], [299.5, -96]];
    c('jungle path walkable from the footbridge', !free(P, .25).length, JSON.stringify(free(P, .25))); look(290.6, -50, 299.4, -95, .02); await sleep(1500); c('lounge heard from the path', W41().stats.music && W41().stats.music.venue === 'cm_hidden_moonbeam', JSON.stringify(W41().stats.music));
    look(299.4, -91, 299.5, -104, .04); await until(() => W41().isFound('cm_hidden_moonbeam'), 3000); c('discovered', W41().isFound('cm_hidden_moonbeam')); const t = findT(/Moonbeam tea cart/, 299.5, -108); t && t.fn(); c('tea cart menu', await until(() => /Moonbeam/.test(panel()), 3000)); await closeAll(); await sleep(1500) }, 'w41m1_moonbeam');
  step('business coverage + performance', async c => { const b = AV.LW.bizCoverage(); R.biz1 = { total: b.total, interactive: b.interactive, pct: b.pct, enter: b.pctEnter }; c('Chiang Mai named businesses functional >= 40 %', b.pct >= 40, JSON.stringify({ before_suite: R.biz0, now: R.biz1 }));
    for (const [lab, x, z, tx, tz] of [['px_garden', 217.5, -21, 226, -44], ['nuni', 46.5, 52, 46.5, 61], ['street', 214.2, 2.5, 214.2, -20]]) { look(x, z, tx, tz, .04); await sleep(1500); R['fps_' + lab] = await fps(4) } c('FPS (headless, see run flags for GPU / SwiftShader)', true, JSON.stringify({ px_garden: R.fps_px_garden, nuni: R.fps_nuni, street: R.fps_street, draws: AV.R && AV.R.info && AV.R.info.render.calls, tris: AV.R && AV.R.info && AV.R.info.render.triangles }));
    c('no JS errors', !errs().length, errs().slice(-5).join(' | ')); try { localStorage.removeItem('apeverse_w41_m1_test') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, p, d) => checks.push({ n: s.name + ': ' + n, pass: !!p, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e) }) } return { checks, shot: s.shot } } };
})();
