/* APEVERSE master 4.0 - music integration suite: overlapping audio + sync across the merged music systems.
   World track (audio.js; also drives Canal Square's stage and the 4.1 venue sets), OG Turntablists (own element, ducks the world track),
   TURNTABLISM FM car radio. At each hotspot it lists every playing media element and checks that at most ONE music source is audible
   un-ducked. Also re-measures the linked recording (duration + tempo) because the module assumes 89 BPM.
   node tools/tests/bg_run.mjs --owner master -- --suite tools/tests/suite_master_music.js --gpu --w 1280 --h 720 --port 8125 --step-timeout 600 --out <dir> */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const at = (x, z, yaw) => { const P = AV.P; P.x = x; P.z = z; P.y = (AV.W.surface && AV.W.surface(x, z)) || 0; P.vx = P.vz = 0; if (yaw != null) P.yaw = yaw; P.pitch = 0 };
  const KEY = 'apeverse_master_music', errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  /* every media element that ever plays */
  const ELS = new Set(); { const p0 = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { ELS.add(this); return p0.apply(this, arguments) } }
  document.querySelectorAll('audio,video').forEach(e => ELS.add(e));
  let duck = 0; const hookDuck = () => { const A = AV.audio; if (!A || A.__mm) return; const d0 = A.setDuck; A.setDuck = function (v) { duck = v; return d0.apply(this, arguments) }; A.__mm = 1 };
  const name = e => decodeURIComponent((e.currentSrc || e.src || '').split('/').pop() || '(no src)').slice(0, 48);
  const playing = () => [...ELS].filter(e => !e.paused && !e.ended && e.currentTime > 0 && !e.muted && e.volume > .02 && e.tagName === 'AUDIO');
  const videos = () => [...ELS].filter(e => !e.paused && e.tagName === 'VIDEO' && !e.muted && e.volume > .02);
  /* which elements are music, and which of them is ducked: the world track goes through audio.js's duck gain; OGT's element is OGT */
  const report = async (c, label, expect) => { await sleep(4000); const T = AV.audio.track, og = AV.ogt, P = playing(), ogEl = og && og.playing() ? P.find(e => /og_turntablists/.test(e.currentSrc || e.src)) : null;
    const worldEl = T && T.el && P.includes(T.el) ? T.el : null, others = P.filter(e => e !== worldEl && e !== ogEl);
    const audible = []; if (ogEl) audible.push('OGT:' + (og.src.cur && og.src.cur.key)); if (worldEl && duck < .6) audible.push('world:' + (T.key || name(worldEl))); for (const e of others) audible.push('other:' + name(e));
    const info = { audible, playing: P.map(name), video: videos().map(name), worldKey: T && T.key, worldActive: T && T.active, duck: +duck.toFixed(2), ogt: og && og.src.cur ? og.src.cur.key : null, ogtDuck: og ? +og.duck.toFixed(2) : null, w41: AV.w41 && AV.w41.stats && AV.w41.stats.music, canal: AV.canals && AV.canals.stats && AV.canals.stats.music };
    c(label + ': at most one music source audible', audible.length <= 1, JSON.stringify(info));
    if (expect) c(label + ': expected source', expect(info), JSON.stringify(audible)); return info };
  step('boot: Ape Town at night', async c => {
    c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = KEY;
    const f = AV.fresh(); f.world = 'ape_town'; f.time = 21 * 60 + 30; f.set = Object.assign({}, f.set || {}, { gq: 'Medium' }); AV.boot.begin(f);
    c('in Ape Town', await until(() => AV.W && AV.W.id === 'ape_town' && AV.running && $('fade').style.opacity === '0', 240000)); hookDuck(); AV.save = () => { };
    c('audio running', await until(() => AV.audio.ok && AV.audio.ctx.state === 'running', 10000), AV.audio.ctx && AV.audio.ctx.state);
    c('OGT recording present', AV.ogt && !AV.ogt.missing, AV.ogt && AV.ogt.FILE) });
  step('recording (V2): duration and tempo', async c => {
    const ab = await (await fetch(AV.ogt.FILE)).arrayBuffer(), b = await new OfflineAudioContext(1, 22050, 22050).decodeAudioData(ab), x = b.getChannelData(0), hop = 512, n = Math.floor(x.length / hop), env = new Float32Array(n);
    let prev = 0; for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < hop; k++) { const v = x[i * hop + k]; s += v * v } const e = Math.sqrt(s / hop); env[i] = Math.max(0, e - prev); prev = e }
    const fps = b.sampleRate / hop, sc = []; for (let bpm = 70; bpm <= 140; bpm += .5) { const lag = fps * 60 / bpm, l0 = Math.floor(lag), fr = lag - l0; let s = 0; for (let i = 0; i + l0 + 1 < n; i++) s += env[i] * (env[i + l0] * (1 - fr) + env[i + l0 + 1] * fr); sc.push([bpm, s]) }
    sc.sort((a, q) => q[1] - a[1]); c('decoded whole file', b.duration > 60, JSON.stringify({ bytes: ab.byteLength, dur: +b.duration.toFixed(1), bpmTop: sc.slice(0, 4).map(q => q[0]), moduleBpm: AV.ogt.BPM })) });
  step('Canal Square stage (night)', async c => { AV.S.time = 21.5 * 60; at(228, 0, -Math.PI / 2); await report(c, 'Canal Square', i => /jungle_dub|stone_ape/.test(String(i.worldKey) + JSON.stringify(i.canal)) || i.audible.some(a => /world/.test(a))) }, 'mm_canal');
  step('The Crate Cellar (OGT live)', async c => { await until(() => AV.ogt.built().some(b => b.v.id === 'crate_cellar'), 60000); const b = AV.ogt.built().find(b => b.v.id === 'crate_cellar'); if (!b) return c('venue built', false);
    AV.S.time = 22 * 60; AV.ogt.force.crate_cellar = true; const [x, z] = b.toW(0, 7), [sx, sz] = b.toW(0, 0); at(x, z, Math.atan2(-(sx - x), -(sz - z))); c('venue', true, JSON.stringify({ x: Math.round(b.x), z: Math.round(b.z), canalDist: Math.round(Math.hypot(b.x - 240, b.z)) }));
    await until(() => AV.ogt.playing(), 30000); await report(c, 'Crate Cellar', i => i.audible.length === 1 && /OGT/.test(i.audible[0])) }, 'mm_cellar');
  step('walk out of the cellar: music hands back to the world', async c => { const b = AV.ogt.built().find(b => b.v.id === 'crate_cellar'); if (!b) return; const [x, z] = b.toW(0, 70); at(x, z); await sleep(5000); await report(c, 'cellar +70 m', i => i.audible.length === 1) });
  step('car ride near Canal Square: TURNTABLISM FM radio', async c => { AV.S.time = 21.5 * 60; at(226, 6); await sleep(1500); const ACT = AV.act; let real = false;
    try { real = !!ACT.start('ride', { rec: { kind: 'car', x: AV.P.x, z: AV.P.z, yaw: 0, w: AV.W.id, until: 1e9, id: 'mm_test' } }) } catch (e) { } if (!real || !AV.ogt.radio.inVehicle()) { ACT.cur = { id: 'taxiride' }; c('ride', true, 'simulated taxi ride') } else c('ride', true, 'real car ride');
    AV.S.ogt.radio = { on: true, st: 'ogt' }; await until(() => AV.ogt.src.cur && AV.ogt.src.cur.key === 'radio:ogt' && AV.ogt.playing(), 30000); await report(c, 'car radio at Canal Square', i => i.audible.length === 1 && /radio/.test(i.audible[0]));
    AV.keymap.KeyN({}); await sleep(3000); await report(c, 'radio next station (N)', i => i.audible.length === 1) }, 'mm_radio');
  step('leave the car', async c => { const ACT = AV.act; if (ACT.cur && ACT.cur.id === 'taxiride') ACT.cur = null; else try { ACT.end('leave') } catch (e) { } AV.S.ogt.radio = { on: true, st: 'ogt' }; await sleep(2500); await report(c, 'on foot again at Canal Square', i => i.audible.length === 1) });
  step('Chiang Mai: Pineapple Express night set', async c => { AV.travel('chiang_mai'); const ok = await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0', 240000);
    if (!ok) { const f = AV.fresh(); f.world = 'chiang_mai'; f.time = 21.5 * 60; AV.boot.begin(f); await until(() => AV.W && AV.W.id === 'chiang_mai' && AV.running && $('fade').style.opacity === '0', 240000) }
    c('in Chiang Mai', AV.W.id === 'chiang_mai'); hookDuck(); AV.S.time = 21.5 * 60; at(214.2, 2.5, 0); await sleep(3000); await report(c, 'Pineapple Express', i => i.audible.length === 1) }, 'mm_pineapple');
  step('summary', async c => { c('no JS errors', !errs().length, errs().slice(-3).join(' | ')); try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '_bak') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e) }) } return { checks, shot: s.shot || null } } };
})();
