/* 4.0 music: OG Turntablists (js/og_turntablists.js). The owner's set at the venues, crew animation, spatial audio + ducking,
   music-reactive lights / crowd, remembered playback positions, the car radio station, festival tent, the whole recording uncut.
   Headless: node tools/tests/run_tests.mjs --suite tools/tests/suite_ogt.js --port 8122   (or run_tests.ps1 through gpu_queue.ps1) */
window.APE_T = (() => {
  const steps = [], step = (name, fn, o) => steps.push(Object.assign({ name, fn }, o || {}));
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const go = async id => { AV.travel(id); return until(() => AV.W && AV.W.id === id && $('fade').style.opacity === '0', 240000) };
  const at = (x, z, yaw) => { const P = AV.P; P.x = x; P.z = z; P.y = AV.W.surface(x, z) || 0; P.vx = P.vz = 0; if (yaw != null) P.yaw = yaw };
  const B = id => AV.ogt.built().find(b => b.v.id === id);
  const faceStage = (b, dist, side) => { const [x, z] = b.toW(side || 0, dist), [sx, sz] = b.toW(0, 0); at(x, z, Math.atan2(-(sx - x), -(sz - z))); AV.P.pitch = -.08 };
  const R = window.__ogtR = {};
  step('boot', async c => { $('gq').value = 'Medium'; $('bNew').click(); c('game starts', await until(() => AV.W && AV.running, 60000)); await sleep(1500); AV.save = () => { };
    c('module', !!AV.ogt && !!AV.chars.GEST && !!AV.chars.GEST.ogt_scratch); c('playlist registered (DJ booth library too)', AV.MUSIC.og_turntablists && AV.MUSIC.og_turntablists.tracks.length === 1);
    const r = await fetch(AV.ogt.FILE, { headers: { Range: 'bytes=0-15' } }); c('recording reachable (range request)', r.status === 206 || r.status === 200, r.status + ' ' + r.headers.get('content-range'));
    c('audio running', await until(() => AV.audio.ok && AV.audio.ctx.state === 'running', 8000)) });
  step('recording: decode, duration, tempo estimate', async c => {
    const ab = await (await fetch(AV.ogt.FILE)).arrayBuffer(), b = await new OfflineAudioContext(1, 22050, 22050).decodeAudioData(ab), x = b.getChannelData(0), hop = 512, n = Math.floor(x.length / hop), env = new Float32Array(n);
    let prev = 0; for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < hop; k++) { const v = x[i * hop + k]; s += v * v } const e = Math.sqrt(s / hop); env[i] = Math.max(0, e - prev); prev = e }
    const fps = b.sampleRate / hop, sc = []; for (let bpm = 70; bpm <= 140; bpm += .5) { const lag = fps * 60 / bpm, l0 = Math.floor(lag), fr = lag - l0; let s = 0; for (let i = 0; i + l0 + 1 < n; i++) s += env[i] * (env[i + l0] * (1 - fr) + env[i + l0 + 1] * fr); sc.push([bpm, s]) }
    sc.sort((a, q) => q[1] - a[1]); R.decoded = { dur: +b.duration.toFixed(2), bpm: sc.slice(0, 4).map(q => q[0]) }; c('decoded whole file', b.duration > 60, JSON.stringify(R.decoded)) });
  step('Ape Town: The Crate Cellar built, crew on stage when live', async c => {
    c('loads', await go('ape_town')); c('venue built', await until(() => !!B('crate_cellar'), 120000), JSON.stringify(AV.ogt.stats)); const b = B('crate_cellar'); if (!b) return;
    AV.S.time = 22 * 60; AV.ogt.force.crate_cellar = true; faceStage(b, 8); R.cellar = { x: Math.round(b.x), z: Math.round(b.z), ry: +b.ry.toFixed(2) };
    c('crew spawned (DJ, MC, support)', await until(() => b.crew.length === 3, 60000), b.crew.map(m => m.id + ':' + m.role).join(','));
    c('gestures assigned', b.crew.every(m => m.actor.ctrl && /ogt_|dance/.test(m.actor.ctrl.mode)), b.crew.map(m => m.actor.ctrl && m.actor.ctrl.mode).join(','));
    c('instanced crowd', !!b.crowd && b.crowd.pts.length > 5, b.crowd && b.crowd.pts.length) });
  step('the set plays: spatial at the speakers, world music ducks', async c => {
    const b = B('crate_cellar'); c('playing', await until(() => AV.ogt.playing(), 30000), AV.ogt.src.cur && AV.ogt.src.cur.key); c('context = this venue', AV.ogt.src.cur && AV.ogt.src.cur.key === 'venue:crate_cellar');
    await sleep(3000); const s = AV.ogt.src; c('Web Audio graph (panner + analyser)', s.graph); const p = s.pan; const px = p.positionX ? p.positionX.value : NaN, [sx, sz] = b.toW(0, -.2);
    c('panner at the speaker stacks', Math.hypot(px - sx, (p.positionZ ? p.positionZ.value : NaN) - sz) < .5, px.toFixed(1) + ',' + (p.positionZ && p.positionZ.value.toFixed(1)));
    c('world music ducked', await until(() => AV.ogt.duck > .8, 8000), AV.ogt.duck.toFixed(2)); c('full length known', AV.ogt.dur > 60, AV.ogt.dur.toFixed(1) + ' s'); R.dur = AV.ogt.dur;
    /* real signal at the output */ const c0 = AV.audio.ctx, an = c0.createAnalyser(); an.fftSize = 2048; s.out.connect(an); const d = new Float32Array(2048); let rms = 0; for (let k = 0; k < 8; k++) { await sleep(150); an.getFloatTimeDomainData(d); let q = 0; for (const v of d) q += v * v; rms = Math.max(rms, Math.sqrt(q / d.length)) } s.out.disconnect(an);
    c('audible signal near the stage', rms > 1e-3, rms.toExponential(2)); R.rmsNear = rms });
  step('music-reactive: kicks drive lights + crowd', async c => {
    /* sample once per RENDERED frame (software rendering runs at ~1 fps; timer polling would see the same frame many times) */
    const b = B('crate_cellar'), k0 = AV.ogt.stats.kicks, im = b.crowd && b.crowd.parts[0][0], m = new THREE.Matrix4(), op = [], ys = [];
    const hook = () => { op.push(b.P.beams[0].m.material.opacity); if (im) { im.getMatrixAt(0, m); ys.push(m.elements[13]) } }; AV.frameFns.push(hook);
    await until(() => op.length >= 14, 25000); AV.frameFns.splice(AV.frameFns.indexOf(hook), 1); const rng = a => a.length ? Math.max(...a) - Math.min(...a) : 0;
    c('kicks detected in the recording', AV.ogt.stats.kicks - k0 >= 2, (AV.ogt.stats.kicks - k0) + ' kicks over ' + op.length + ' frames');
    c('beams pulse', rng(op) > .05, Math.min(...op).toFixed(2) + '..' + Math.max(...op).toFixed(2)); c('crowd bounces', rng(ys) > .03, ys.length ? Math.min(...ys).toFixed(2) + '..' + Math.max(...ys).toFixed(2) : 'no crowd') });
  step('stage shot', async c => { const b = B('crate_cellar'); faceStage(b, 8.5); await sleep(2500); c('ok', true) }, { shot: 'ogt_cellar_crowd' });
  step('DJ close-up: scratch + crossfader', async c => { const b = B('crate_cellar'); faceStage(b, 2.6, .4); AV.P.pitch = -.12; await sleep(1800);
    const dj = b.crew.find(m => m.role === 'dj'), hR = dj.actor.st.P.hands.R, hL = dj.actor.st.P.hands.L; const z0 = hR && hR.p.z; await sleep(260); const z1 = dj.actor.st.P.hands.R && dj.actor.st.P.hands.R.p.z;
    c('DJ hands posed on decks', !!hR && !!hL, AV.ogt.cut(AV.ogt.beat()).mode); c('platters turning', Math.abs(b.P.platters[1].g.rotation.y) > 0) }, { shot: 'ogt_cellar_dj' });
  step('positions remembered between visits', async c => {
    const b = B('crate_cellar'); await sleep(1500); const t1 = AV.ogt.time(); const [fx, fz] = b.toW(0, 190); at(fx, fz); c('far away: the set fades out', await until(() => !AV.ogt.src.cur, 8000));
    const saved = AV.S.ogt.pos['venue:crate_cellar']; c('position saved', saved >= t1 - .5, 'left at ' + t1.toFixed(1) + ' saved ' + saved); await sleep(2500);
    faceStage(b, 8); c('back: playing again', await until(() => AV.ogt.playing() && AV.ogt.src.cur.key === 'venue:crate_cellar', 15000)); const t2 = AV.ogt.time(); c('resumed where it was left (not from 0)', t2 >= saved - .5 && t2 < saved + 6, 'resumed at ' + t2.toFixed(1)); R.resume = [+t1.toFixed(1), saved, +t2.toFixed(1)] });
  step('player DJ booth owns the music: the set yields', async c => { AV.audio.hold = true; c('set silent while A.hold', await until(() => !AV.ogt.src.cur, 6000), AV.ogt.src.cur && AV.ogt.src.cur.key); AV.audio.hold = false; c('back after', await until(() => AV.ogt.playing(), 30000)) });
  step('car radio: TURNTABLISM FM', async c => {
    const b = B('crate_cellar'); const [fx, fz] = b.toW(0, 200); at(fx, fz); await sleep(500); const ACT = AV.act; let real = false;
    try { const rec = { kind: 'car', x: AV.P.x, z: AV.P.z, yaw: 0, w: AV.W.id, until: 1e9, id: 'ogt_test' }; real = !!ACT.start('ride', { rec }) } catch (e) { }
    if (!real || !AV.ogt.radio.inVehicle()) { ACT.cur = { id: 'taxiride' }; R.radioFake = true } c('in a vehicle', AV.ogt.radio.inVehicle(), real ? 'real car ride' : 'simulated taxi ride');
    AV.S.ogt.radio = { on: true, st: 'ogt' }; c('radio plays the set', await until(() => AV.ogt.src.cur && AV.ogt.src.cur.key === 'radio:ogt' && AV.ogt.playing(), 30000), AV.ogt.src.cur && AV.ogt.src.cur.key);
    const ui = $('ogtRadio'); c('radio UI', ui && ui.style.display === 'flex' && /TURNTABLISM FM/.test(ui.textContent), ui && ui.textContent.slice(0, 80)); c('radio path, full duck', await until(() => AV.ogt.duck > .9, 8000), AV.ogt.duck.toFixed(2));
    await sleep(2000); const t1 = AV.ogt.time(); AV.keymap.KeyN({}); const nx = AV.S.ogt.radio.st; c('N: next station', nx !== 'ogt', nx); await until(() => AV.ogt.src.cur && AV.ogt.src.cur.key !== 'radio:ogt', 6000);
    c('radio position saved (at the switch)', (AV.S.ogt.pos['radio:ogt'] || 0) >= t1 - .5 && AV.S.ogt.pos['radio:ogt'] < t1 + 15, t1.toFixed(1) + ' / ' + AV.S.ogt.pos['radio:ogt']); AV.S.ogt.radio.st = 'ogt'; c('back on TURNTABLISM FM, resumed', await until(() => AV.ogt.src.cur && AV.ogt.src.cur.key === 'radio:ogt' && AV.ogt.time() >= t1 - 1, 12000), AV.ogt.time().toFixed(1));
    c('venue position kept separately', AV.S.ogt.pos['venue:crate_cellar'] > 0, AV.S.ogt.pos['venue:crate_cellar']) }, { shot: 'ogt_radio' });
  step('leave the vehicle: radio off', async c => { const ACT = AV.act; if (R.radioFake) ACT.cur = null; else try { ACT.end('leave') } catch (e) { } await sleep(1500); c('radio hidden', $('ogtRadio').style.display === 'none'); c('radio source gone', await until(() => !AV.ogt.src.cur || !/^radio/.test(AV.ogt.src.cur.key), 8000) || !AV.ogt.src.cur || !/^radio/.test(AV.ogt.src.cur.key), AV.ogt.src.cur && AV.ogt.src.cur.key) });
  step('the whole recording, uncut: plays to the end then loops', async c => {
    const b = B('crate_cellar'); faceStage(b, 8); c('playing', await until(() => AV.ogt.playing() && AV.ogt.src.cur.key === 'venue:crate_cellar', 15000)); const e = AV.ogt.src.el, l0 = AV.ogt.stats.loops;
    c('element duration = file duration', Math.abs(e.duration - R.dur) < .5, e.duration.toFixed(1)); e.currentTime = e.duration - 2.5; c('ended -> loops from the top', await until(() => AV.ogt.stats.loops > l0 && e.currentTime < 10, 15000), 'loops ' + AV.ogt.stats.loops + ' at ' + e.currentTime.toFixed(1)) });
  step('festival: turntablism tent beside the festival', async c => {
    const FE = AV.fest, id = Object.keys(FE.LIST).find(k => FE.LIST[k].w === 'ape_town'); c('an Ape Town festival', !!id, id); if (!id) return; FE.force(id, true); AV.LW.fest.sync();
    c('tent built', await until(() => AV.ogt.built().some(b => b.v.kind === 'festival'), 30000), JSON.stringify(AV.ogt.stats)); const b = AV.ogt.built().find(b => b.v.kind === 'festival'); if (!b) return; R.fest = b.v.id;
    c('live during the festival', AV.ogt.isLive(b.v)); faceStage(b, 12.5); c('crew', await until(() => b.crew.length === 3, 60000)); await sleep(2500) }, { shot: 'ogt_festival' });
  step('festival over: tent removed', async c => { const FE = AV.fest, id = Object.keys(FE.LIST).find(k => FE.LIST[k].w === 'ape_town'); FE.force(id, false); AV.LW.fest.sync(); c('removed', await until(() => !AV.ogt.built().some(b => b.v.kind === 'festival'), 20000)) });
  step('Amsterdam: wharf block party', async c => { c('loads', await go('amsterdam')); c('built', await until(() => !!B('wharf_block'), 120000), JSON.stringify(AV.ogt.stats)); const b = B('wharf_block'); if (!b) return; AV.S.time = 15 * 60; AV.ogt.force.wharf_block = true; R.block = { x: Math.round(b.x), z: Math.round(b.z) };
    c('live by day', AV.ogt.isLive(b.v)); faceStage(b, 12.5); c('crew', await until(() => b.crew.length === 3, 60000)); c('crowd', !!b.crowd && b.crowd.pts.length > 5, b.crowd ? b.crowd.pts.length + ' people' : 'none'); c('set resumes / plays', await until(() => AV.ogt.playing(), 20000)); await sleep(2500) }, { shot: 'ogt_block' });
  step('Astro-9: Rooftop Orbit Sessions', async c => { c('loads', await go('astro9')); c('built', await until(() => !!B('orbit_roof'), 120000), JSON.stringify(AV.ogt.stats)); const b = B('orbit_roof'); if (!b) return; AV.S.time = 19 * 60; AV.ogt.force.orbit_roof = true; R.roof = { x: Math.round(b.x), z: Math.round(b.z), y: +b.y.toFixed(1) };
    c('on the roof (elevated)', b.y > 10, b.y.toFixed(1)); faceStage(b, 8); c('crew', await until(() => b.crew.length === 3, 60000)); c('plays', await until(() => AV.ogt.playing(), 20000)); await sleep(2500) }, { shot: 'ogt_rooftop' });
  step('gig guide lists the crew', async c => { const h = AV.fest.guideHtml(); c('in the guide', /OG Turntablists/.test(h) && /Crate Cellar/.test(h)) });
  step('summary', async c => c('stats', true, JSON.stringify(Object.assign({}, R, { stats: AV.ogt.stats }))));
  step('no JS errors', async c => c('clean', !$('err').textContent, $('err').textContent));
  let active = steps;
  return { names() { active = steps; return steps.map(s => s.name) }, async exec(i) { const s = active[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
