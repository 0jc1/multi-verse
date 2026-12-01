/* APEVERSE 5.0 G5 - SIGNAGE suite: in each world, every ctx.sign / AV.kit.sign call is recorded (works on old and new builds), then the
   camera stands in front of the 3 most prominent signs (brands first, then the widest) and takes a picture. Same viewpoints every run:
   run once with --query g5=0 (old signs) and once without (G5 designed signs).
     node tools/tests/bg_run.mjs --owner graphics5 -- --suite tools/tests/suite_g5_signs.js --gpu --w 1536 --h 864 --port 8123 --step-timeout 600 --out docs/shots_g5/signs_after */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const KEY = 'apeverse_g5_signs_test', WORLDS = window.__G5_WORLDS || ['chiang_mai', 'ape_town', 'vienna', 'astro9', 'jungle_dub', 'koh_tao'], PER = 3, CALLS = [];
  const HERO = /pineapple|groove dealers|swag|ztoned|apeverse|comet ramen|tech market|graviton|big blues|giant hostel/i;
  const wrap = () => { const K = AV.kit; if (!K || K.sign.__rec) return; const s0 = K.sign; K.sign = function (ctx, txt, x, y, z, ry, w, col, opt) { const g = s0.apply(this, arguments); try { if (txt && !(opt && opt.style === 'street')) CALLS.push({ w: (ctx && ctx.id) || '', txt: String(txt), x, y, z, ry: ry || 0, wd: w, neon: !!(opt && opt.neon) }) } catch (e) { } return g }; K.sign.__rec = 1 };
  const stand = s => { const nx = Math.sin(s.ry), nz = Math.cos(s.ry), d = Math.max(3.2, s.wd * 1.35), cx = s.x + nx * d, cz = s.z + nz * d, P = AV.P; P.x = cx; P.z = cz; P.y = (AV.W.surface && AV.W.surface(cx, cz)) || 0; P.vx = P.vz = 0;
    P.yaw = Math.atan2(-(s.x - cx), -(s.z - cz)); P.pitch = Math.max(-.5, Math.min(.6, Math.atan2(s.y - (P.y + 1.6), d))) };
  step('setup (' + (/g5=0/.test(location.search) ? 'OLD signs' : 'G5 signs') + ')', async c => { c('page', await until(() => window.AV && AV.boot && AV.fresh && AV.kit, 120000)); AV.saveKey = KEY; wrap();
    const f = AV.fresh(); f.world = WORLDS[0]; f.time = 12 * 60; f.set = Object.assign({}, f.set || {}, { gq: 'Medium' }); if ($('gq')) $('gq').value = 'Medium'; AV.boot.begin(f);
    c('in ' + WORLDS[0], await until(() => AV.W && AV.W.id === WORLDS[0] && AV.running && $('fade').style.opacity === '0', 240000)); AV.save = () => { };
    if (AV.wormhole && AV.wormhole.setMode) AV.wormhole.setMode('instant'); if (AV.gta) AV.gta.cfg.traffic = false;
    const st = document.createElement('style'); st.textContent = 'body > *:not(canvas):not(#bcv):not(:has(canvas)) { visibility: hidden !important }'; document.head.appendChild(st) });
  WORLDS.forEach((id, wi) => { const picks = [];
    step(id + ': arrive + signs', async c => { if (wi > 0) { AV.S.time = 12 * 60; AV.enterWorld(id); c('arrived', await until(() => AV.W && AV.W.id === id && AV.running && $('fade').style.opacity === '0', 300000)) }
      if (AV.g4 && AV.g4.ready) await until(() => AV.g4.ready(), 90000); await sleep(2500);
      const mine = CALLS.filter(s => s.w === id || (!s.w && wi === 0)), seen = new Set(), uniq = mine.filter(s => { const k = s.txt + '|' + Math.round(s.x) + '|' + Math.round(s.z); if (seen.has(k)) return false; seen.add(k); return true });
      uniq.sort((a, b) => (HERO.test(b.txt) - HERO.test(a.txt)) || (b.wd - a.wd) || a.txt.localeCompare(b.txt)); const chosen = []; for (const s of uniq) { if (chosen.some(q => Math.hypot(q.x - s.x, q.z - s.z) < 6)) continue; chosen.push(s); if (chosen.length >= PER) break } picks.push(...chosen);
      const g5 = AV.g5 && AV.g5.sign; c('sign calls in this world', mine.length > 0, mine.length + ' calls · picked: ' + chosen.map(s => s.txt).join(' | ') + (g5 ? ' · G5 families ' + JSON.stringify(g5.by) : ' · G5 off')) });
    for (let k = 0; k < PER; k++) step(id + ': sign ' + (k + 1), async c => { const s = picks[k]; if (!s) return c('no sign', true, 'fewer than ' + PER + ' signs');
      AV.S.time = 12 * 60; stand(s); await sleep(2200); AV.S.time = 12 * 60; stand(s); await sleep(500); c('looking at', true, s.txt + ' @ ' + [s.x, s.y, s.z].map(v => (+v).toFixed(1)).join(',') + ' w ' + s.wd) }, 'sign_' + id + '_' + (k + 1));
  });
  step('night: first world sign glow', async c => { c('skipped (single-world night check is in suite_g5_cm)', true) });
  step('no JS errors', async c => { const e = errs(); c('no errors', e.length === 0, e.slice(0, 5).join(' | ')); try { localStorage.removeItem(KEY) } catch (x) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
