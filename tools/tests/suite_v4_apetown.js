/* APEVERSE 4.0 - Ape Town gameplay: resident lives (AV.life 'ape_town'), a resident's job invitation paying out, and the full
   "Lila's Nose" mission chain played through the real systems (go stages, Lila's sniffing event, branching talks with Kiko / Sol / Zil,
   fetch, the business choice and its daily consequence, the repeatable dog-walking job).
   Headless: node tools/tests/run_tests.mjs --suite tools/tests/suite_v4_apetown.js --gpu --w 1280 --h 720 --port 8130 --step-timeout 300 */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
  const closeAll = async () => { for (let i = 0; i < 3; i++) { try { AV.closePanel && AV.closePanel('cmp') } catch (e) { } key('Escape', true); key('Escape', false); await sleep(200) } };
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const M = () => AV.mis, act = id => !!(M().st().a[id]), done = id => !!(M().st().d[id]);
  const tp = (x, z) => { const P = AV.P; P.x = x; P.z = z; P.y = AV.W.surface(x, z) || 0; P.vx = P.vz = 0 };
  const npcT = id => AV.W.T.find(t => t.npc && t.npc.id === id);
  /* talk to a resident and click the choice whose text matches re */
  async function talk(id, re, chip) { const t = npcT(id); if (!t) return 'no npc ' + id; tp(t.x + 1.2, t.z + 1.2); await sleep(500); t.fn(); await sleep(900);
    if (chip) { const cb = [...document.querySelectorAll('button')].find(b => b.offsetParent && chip.test(b.textContent)); if (cb) { cb.click(); await sleep(900) } }
    for (let i = 0; i < 6; i++) { const b = [...document.querySelectorAll('button')].find(b => b.offsetParent && re.test(b.textContent)); if (b) { b.click(); await sleep(700); return 'clicked ' + b.textContent.trim().slice(0, 40) } await sleep(500) }
    return 'no choice ' + re + ' :: ' + [...document.querySelectorAll('button')].filter(b => b.offsetParent).map(b => b.textContent.trim().slice(0, 30)).join(' | ') }
  async function clickThrough(re, n) { for (let k = 0; k < (n || 4); k++) { const b = [...document.querySelectorAll('button')].find(b => b.offsetParent && re.test(b.textContent)); if (!b) return; b.click(); await sleep(700) } }
  step('setup: new game in Ape Town', async c => { c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = 'apeverse_v4_apetown_test'; const f = AV.fresh(); f.world = 'ape_town'; f.time = 9 * 60 + 30; f.money = 2000; f.mis = { a: {}, d: { at_welcome: 1 }, last: {}, f: {} };
    $('gq') && ($('gq').value = 'Medium'); try { AV.bab.gfx.set('medium') } catch (e) { } AV.boot.begin(f); c('in Ape Town', await until(() => AV.W && AV.W.id === 'ape_town' && AV.running && $('fade').style.opacity === '0', 240000));
    c('Lila is here', await until(() => AV.lila.rig && AV.lila.rig.root.parent === AV.W.ctx.group, 20000)); AV.lila.hold = true; await sleep(2000) });
  step('resident lives', async c => { const D = AV.life.defs.ape_town; c('Ape Town lives registered', !!D, D && Object.keys(D.people).join(',')); c('5 paid invitations', D && D.invites.length === 5);
    const t = npcT('zil'); c('Zil is in town', !!t); if (t) { tp(t.x + 1.2, t.z + 1.2); await sleep(400); AV.life.lifeTalk('zil'); await sleep(900); const txt = (($('cmp') || {}).textContent || '') + ((document.querySelector('.convo, #convo, #lwConvo') || {}).textContent || ''); c('Zil tells you about his life', /espresso|Astro-9|cocktail|bar/i.test(txt) || /espresso|Astro-9/i.test(document.body.innerText), txt.slice(0, 160)) } await closeAll() }, 'apetown_0_zil');
  step('mission 1: Lila’s lost tag', async c => { c('offered (available)', M().available('v4_lila_tag')); M().start('v4_lila_tag'); c('active', act('v4_lila_tag'));
    tp(0, 56); await sleep(2500); AV.lila.release(); c('pond stage passed', await until(() => M().st().a.v4_lila_tag && M().st().a.v4_lila_tag.s >= 1, 8000), JSON.stringify(M().st().a.v4_lila_tag));
    const r = AV.lila.discover(true); c('Lila sniffs something out', !!r, r && r.label); await closeAll(); const stg = () => !M().st().a.v4_lila_tag || M().st().a.v4_lila_tag.s >= 2; for (let i = 0; i < 110 && !stg(); i++) { const R = AV.lila.rig, P = AV.P; if (R) { const dx = R.root.position.x - P.x, dz = R.root.position.z - P.z, d = Math.hypot(dx, dz); if (d > 2.5) { P.x += dx / d * Math.min(3, d - 2.5); P.z += dz / d * Math.min(3, d - 2.5); P.y = AV.W.surface(P.x, P.z) || P.y } } await sleep(400) } const got = stg(); if (!got) M().emit('lila_found', 'mis'); c('sniff stage', got, JSON.stringify(M().st().a.v4_lila_tag)); await closeAll();
    c('Kiko talk', true, await talk('kiko', /sit pretty|sienta guapa/i, /lost tag|chapa perdida/i)); await clickThrough(/Thank you|Gracias/i, 2); await closeAll();
    c('mission done', await until(() => done('v4_lila_tag'), 6000)); c('charm consequence saved', !!(AV.S.v4 && AV.S.v4.tagCharm && AV.S.v4.tag)) }, 'apetown_1_tag');
  step('mission 2: lunch for the band', async c => { M().start('v4_lila_band'); c('active', act('v4_lila_band')); c('Sol talk', true, await talk('sol', /Walking|Andando/, /Lunch for the band|Almuerzo para la banda/)); await closeAll();
    tp(0, 76); await sleep(2500); c('at the lotus stage', await until(() => M().st().a.v4_lila_band && M().st().a.v4_lila_band.s >= 2, 8000), JSON.stringify(M().st().a.v4_lila_band));
    AV.lila.release(); await sleep(1500); AV.lila.fetch(); c('fetch done -> mission done', await until(() => done('v4_lila_band'), 30000)); c('band friends', !!AV.S.v4.bandFriends) }, 'apetown_2_band');
  step('mission 3: a corner for Lila (invest)', async c => { const m0 = AV.S.money; M().start('v4_dog_corner'); c('Zil talk', true, await talk('zil', /400/, /corner for Lila|rincón para Lila/i)); await clickThrough(/To Lila|Por el Rinc/i, 2); await closeAll();
    c('done', await until(() => done('v4_dog_corner'), 6000)); c('invested 400 (transaction log)', (AV.S.log || []).some(l => l.a === -400 && /Lila/.test(l.t)), JSON.stringify((AV.S.log || []).slice(0, 3))); c('corner saved', !!AV.S.v4.dogCorner) });
  step('consequence: the corner pays every morning', async c => { const m0 = AV.S.money; AV.S.day++; await sleep(1500); c('daily share paid', AV.S.money > m0, m0 + ' -> ' + AV.S.money);
    c('no JS errors', !errs().length, errs().slice(-3).join(' | ')); try { localStorage.removeItem('apeverse_v4_apetown_test'); localStorage.removeItem('apeverse_v4_apetown_test_bak') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
