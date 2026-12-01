/* APEVERSE 5.0 G5 - new CHARACTERS: the CC0 base characters + UAL clips. A lineup of 6 people doing different clips (same camera every run),
   close-ups, the street pedestrians using them (AV.people), FPS. --query g5=0 shows the old pedestrians at the same spots.
     node tools/tests/bg_run.mjs --owner graphics5 -- --suite tools/tests/suite_g5_people.js --gpu --w 1536 --h 864 --port 8150 --step-timeout 600 --out docs/shots_g5/people_after */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot }), sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const cam = (x, y, z, tx, ty, tz) => { const P = AV.P; P.x = x; P.z = z; P.y = y - 1.6; P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z)) };
  const fps = async n => { const f = []; for (let i = 0; i < n; i++) { await sleep(1000); f.push(Math.round(AV.fps || 0)) } f.sort((a, b) => a - b); return f[f.length >> 1] };
  const KEY = 'apeverse_g5_people_test', ON = !!(AV && 1) && !/g5=0/.test(location.search), CL = ['walk', 'idle', 'talk', 'phone', 'consume', 'dance'], X0 = 48, Z0 = 1.5; let line = [];
  step('setup: Chiang Mai (' + (ON ? 'G5 people' : 'old people') + ')', async c => { c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = KEY;
    const f = AV.fresh(); f.world = 'chiang_mai'; f.time = 11 * 60; f.set = Object.assign({}, f.set || {}, { gq: 'Medium' }); if ($('gq')) $('gq').value = 'Medium'; AV.boot.begin(f);
    c('in Chiang Mai', await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0', 240000)); AV.save = () => { }; if (AV.gta) AV.gta.cfg.traffic = false;
    if (AV.g4 && AV.g4.ready) await until(() => AV.g4.ready(), 120000);
    const st = document.createElement('style'); st.textContent = 'body > *:not(canvas):not(#bcv):not(:has(canvas)) { visibility: hidden !important }'; document.head.appendChild(st);
    c('pedestrians spawned', await until(() => AV.people && AV.people.list.length > 0, 90000), JSON.stringify(AV.people && AV.people.stats) + ' · G5 ' + JSON.stringify(AV.g5 && AV.g5.people ? AV.g5.people.stats : null)) });
  step('lineup: walk / idle / talk / phone / eat-drink / dance', async c => { const PE = AV.g5 && AV.g5.people; if (!PE) return c('G5 people off', true, 'old build: no lineup');
    for (let i = 0; i < 6; i++) { const a = await PE.make(i % 2, 0xffffff, 100 + i * 7), k = CL[i], x = X0 + (i - 2.5) * 1.15; a.root.position.set(x, AV.W.surface(x, Z0) || 0, Z0); a.root.rotation.y = .25; AV.W.ctx.group.add(a.root);
      if (a.clips[k] && k !== 'walk') { a.clips.walk.stop(); a.clips[k].play() } line.push(a) }
    AV.frameFns.push(dt => { for (const a of line) a.mixer.update(Math.min(dt || .016, .05)) });
    AV.S.time = 11 * 60; cam(X0 + 1.2, 1.55, Z0 + 6.2, X0, 1.0, Z0); await sleep(3500); AV.S.time = 11 * 60; cam(X0 + 1.2, 1.55, Z0 + 6.2, X0, 1.0, Z0); await sleep(500); c('6 people', line.length === 6, line.map((a, i) => CL[i] + ':' + (a.clips[CL[i]] ? 'ok' : 'missing')).join(' ')) }, 'g5ppl_lineup');
  step('close-up: face, hair, hands', async c => { if (!line.length) return c('skipped', true); const a = line[2], p = a.root.position; cam(p.x + .35, 1.62, p.z + 1.25, p.x, 1.5, p.z); await sleep(1500); c('ok', true) }, 'g5ppl_closeup');
  step('street pedestrians (AV.people)', async c => { const L = AV.people.list.filter(p => p.W === AV.W && p.root.visible); const p = L[0]; if (!p) return c('none visible', false); const yaw = p.root.rotation.y, x = p.x + Math.sin(yaw) * 4, z = p.z + Math.cos(yaw) * 4;
    cam(x, 1.6, z, p.x, 1.1, p.z); await sleep(300); cam(x, 1.6, z, p.x, 1.1, p.z); const ri = AV.R.info.render; c('pedestrian', true, L.length + ' visible · calls ' + ri.calls + ' tris ' + ri.triangles) }, 'g5ppl_street');
  step('hostel street FPS (Medium, traffic on)', async c => { if (AV.gta) AV.gta.cfg.traffic = true; AV.S.time = 15.5 * 60; cam(44, 1.6, 42, 4, 1.7, 46); await sleep(4000); const F = await fps(8), ri = AV.R.info.render; c('median FPS', F > 0, F + ' (Iris Xe laptop, headless) · calls ' + ri.calls + ' tris ' + ri.triangles + ' · heap ' + (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : '?') + ' MB') }, 'g5ppl_hostel');
  step('no JS errors', async c => { const e = errs(); c('no errors', e.length === 0, e.slice(0, 5).join(' | ')); try { localStorage.removeItem(KEY) } catch (x) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
