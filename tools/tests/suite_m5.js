/* 5.0 media milestone 1: catalogue + library, volume / mute / priority mixer, continuous video screens, full-film cinema,
   Pineapple Express + Nuni's bar screens and karaoke, Club Graviton wall, Entertainment Guide, portal release, tempo map of the V2 set.
   Headless: run_tests.ps1 -Suite <abs>\tools\tests\suite_m5.js through gpu_queue.ps1 (port 8124). */
window.APE_T = (() => {
  const steps = [], step = (name, fn, o) => steps.push(Object.assign({ name, fn }, o || {}));
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const go = async id => { AV.travel(id); return until(() => AV.W && AV.W.id === id && $('fade').style.opacity === '0', 240000) };
  const at = (x, z, yaw, pitch) => { const P = AV.P; P.x = x; P.z = z; P.y = AV.W.surface(x, z) || 0; P.vx = P.vz = 0; if (yaw != null) P.yaw = yaw; P.pitch = pitch || 0 };
  const look = (x, z, tx, tz, pitch) => at(x, z, Math.atan2(-(tx - x), -(tz - z)), pitch);
  const M5 = () => AV.m5, R = window.__m5R = {};
  const lvl = async ms => { let m = -120; const t0 = Date.now(); while (Date.now() - t0 < ms) { m = Math.max(m, M5().level()); await sleep(100) } return +m.toFixed(1) };
  step('boot', async c => { $('gq').value = 'Medium'; $('bNew').click(); c('game starts', await until(() => AV.W && AV.running, 60000)); await sleep(1500); AV.save = () => { }; AV.S.money = 5000;
    c('modules', !!(M5() && M5().scr && M5().cine && M5().places && M5().guide)); c('catalogue', (AV.CATALOG || []).length > 150, (AV.CATALOG || []).length + ' entries');
    const film = AV.CATALOG.find(x => /LAST CLASSIC BANGERS/.test(x.file)), r = await fetch(M5().scr.url(film.file), { headers: { Range: 'bytes=0-15' } }); c('library film reachable (range)', r.status === 206, r.status + ' ' + r.headers.get('content-range'));
    c('audio running + output stage', await until(() => AV.audio.ctx.state === 'running' && M5().state().out, 10000), JSON.stringify(M5().state()));
    c('library playlists registered', await until(() => M5().stats.library === 'ok' && Object.keys(M5().lists).length >= 5, 15000), JSON.stringify(M5().lists)) });
  step('V2 scratch set: tempo map (not a constant 89 BPM?)', async c => {
    const f = AV.ogt.FILE, ab = await (await fetch(f)).arrayBuffer(), b = await new OfflineAudioContext(1, 11025, 11025).decodeAudioData(ab), x = b.getChannelData(0), hop = 256, n = Math.floor(x.length / hop), env = new Float32Array(n);
    let prev = 0; for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < hop; k++) { const v = x[i * hop + k]; s += v * v } const e = Math.sqrt(s / hop); env[i] = Math.max(0, e - prev); prev = e }
    const fps = b.sampleRate / hop, win = Math.round(30 * fps), map = [];
    for (let w0 = 0; w0 + win < n; w0 += Math.round(15 * fps)) { let best = 0, bb = 0; for (let bpm = 70; bpm <= 115; bpm += .25) { const lag = fps * 60 / bpm, l0 = Math.floor(lag), fr = lag - l0; let s = 0; for (let i = w0; i < w0 + win - l0 - 1; i++) s += env[i] * (env[i + l0] * (1 - fr) + env[i + l0 + 1] * fr); if (s > bb) { bb = s; best = bpm } } map.push([+(w0 / fps).toFixed(0), best]) }
    R.tempo = { dur: +b.duration.toFixed(1), map }; const bp = map.map(m => m[1]), mn = Math.min(...bp), mx = Math.max(...bp); c('decoded (V2 = 19:35)', Math.abs(b.duration - 1175) < 3, b.duration.toFixed(1));
    c('tempo map measured', map.length > 50, 'min ' + mn + ' max ' + mx + ' windows ' + map.length) });
  step('volume: level, mute badge, low-music badge, fix', async c => { AV.S.time = 12 * 60; await sleep(3000); R.lvlApeTown = await lvl(3000); c('music audible in Ape Town', R.lvlApeTown > -60, R.lvlApeTown + ' dBFS');
    AV.toggleMute(); await sleep(900); c('mute badge shown', $('m5Badge') && $('m5Badge').style.display === 'block' && $('m5Badge').dataset.why === 'mute', $('m5Badge') && $('m5Badge').textContent); c('mute saved', AV.S.set.mute === true); const lm = await lvl(1200); c('silent when muted', lm < -80, lm);
    $('m5Badge').click(); await sleep(600); c('click restores', !AV.audio.mute && AV.S.set.mute === false);
    AV.S.set.vm = .08; AV.audio.applyVol(); await sleep(900); c('low-music badge (DJ master fader case)', $('m5Badge').dataset.why === 'low', $('m5Badge').textContent); $('m5Badge').click(); await sleep(500); c('restored to 80 %', AV.S.set.vm === .8);
    AV.toggleSettings(); await sleep(300); c('settings: master + video sliders', !!$('m5Vmaster') && !!$('m5Vvid') && !!$('m5Mute')); AV.toggleSettings() });
  step('Ape Town: billboards play from a distance', async c => { await sleep(1500); const PL = M5().places.state(); R.apePlaced = PL; c('billboards placed', PL.placed.length >= 2, JSON.stringify(PL));
    const b = M5().places.made.find(m => m.W === AV.W && m.kind === 'billboard'); if (!b) return; const s = b.scr; look(s.x + s.nx * 32, s.z + s.nz * 32, s.x, s.z, .05);
    c('live at 32 m (not only up close)', await until(() => !!s.e && s.e.ready && s.e.v.currentTime > .5, 30000), JSON.stringify(M5().scr.state().stats)); R.bbFar = M5().scr.state(); await sleep(1500) }, { shot: 'm5_apetown_billboard' });
  step('Ape Town outdoor cinema: box office, ticket, seat, full film', async c => {
    const v = Object.values(M5().cine.venues).find(x => x.kind === 'outdoor'); c('cinema venue', !!v, JSON.stringify(M5().cine.state().venues)); if (!v) return; R.cinemaV = v.id;
    look(v.x + Math.sin(v.rotY) * 40, v.z + Math.cos(v.rotY) * 40, v.x, v.z, .1); c('screen moving before any ticket (trailer loop)', await until(() => !!v.scr.e && v.scr.e.v.currentTime > .3, 30000));
    M5().cine.open(v.id); await sleep(500); const html = $('cmp').innerHTML; c('box office lists the full movie + Star Bros', /Last Classic Bangers \(full movie\)/.test(html) && /Star Bros - Episode 1/.test(html)); c('today\'s screenings shown', /Today/.test(html) || /Sesiones/.test(html));
    const lcb = M5().cine.library().films.find(f => /full movie/.test(f.title)); R.lcb = { id: lcb.id, dur: lcb.dur }; const m0 = AV.S.money; $('cmp').querySelector('[data-buy="' + lcb.id + '"]').click(); await sleep(400);
    c('ticket paid', AV.S.money < m0, (m0 - AV.S.money) + ' ¢'); const seat = $('cmp').querySelector('[data-seat]:not([disabled])'); c('seat map', !!seat); seat.click();
    c('film playing on the big screen', await until(() => M5().cine.now && M5().cine.now.el.currentTime > 2, 40000), JSON.stringify(M5().cine.state().now));
    c('film owns the sound (priority mixer)', await until(() => M5().mix.dom && /^film:/.test(M5().mix.dom.id), 8000), JSON.stringify(M5().state())); R.lvlFilm = await lvl(2000); await sleep(1500) }, { shot: 'm5_cinema_seat' });
  step('cinema: seek into the film, pause, progress saved, resume', async c => { const C = M5().cine; if (!C.now) return c('playing', false); C.now.el.currentTime = 1800; await sleep(400);
    c('plays at 30:00 (full film, not a loop)', await until(() => C.now.el.currentTime > 1801, 30000), C.now.el.currentTime); await sleep(1500);
    C.toggle(); await sleep(300); c('paused', C.now.el.paused); const t = Math.floor(C.now.el.currentTime); C.stop(); c('progress saved', Math.abs((AV.S.m5.cine[R.lcb.id] || 0) - t) <= 2, AV.S.m5.cine[R.lcb.id]);
    const v = C.venues[R.cinemaV]; C.play(v.id, R.lcb.id, { from: AV.S.m5.cine[R.lcb.id] }); c('resumes there', await until(() => C.now && C.now.el.currentTime > t - 3 && C.now.el.currentTime < t + 20 && !C.now.el.paused, 20000), C.now && C.now.el.currentTime);
    C.fullscreen(); await sleep(500); c('fullscreen view created', !!$('m5fs')); try { document.exitFullscreen && document.fullscreenElement && document.exitFullscreen() } catch (e) { } $('m5fs') && $('m5fs').click(); C.stop(); await sleep(400); c('screen back to the loop', !C.now && !v.scr.ov) });
  step('Chiang Mai: Pineapple Express screen behind the DJ booth', async c => { c('loads', await go('chiang_mai')); AV.S.time = 21 * 60; await sleep(2500); const s = M5().scr.list.find(x => x.id === 'px_dj_screen'); c('screen built', !!s); if (!s) return;
    look(224.5, -38.6, 224.5, -49.6, .06); c('playing', await until(() => !!s.e && s.e.ready && s.e.v.currentTime > .5, 30000), JSON.stringify(M5().scr.state().stats)); c('venue music still in charge (screen silent)', !s.src); await sleep(2500) }, { shot: 'm5_pineapple_dj_screen' });
  step("Nuni's bar: white walls, TV with sound, karaoke takes over", async c => { const s = M5().scr.list.find(x => x.id === 'nuni_tv'); c('TV built', !!s); if (!s) return;
    look(49.6, 56.2, 40.9, 55.9, .05); c('TV playing', await until(() => !!s.e && s.e.ready && s.e.v.currentTime > .5, 30000)); c('TV has the sound inside the bar', await until(() => M5().mix.dom && M5().mix.dom.id === 'nuni_tv' && M5().mix.dom.g > .5, 12000), JSON.stringify(M5().state())); await sleep(2000);
    R.nuniShot = true }, { shot: 'm5_nuni_bar_tv' });
  step('karaoke on the TV', async c => { const W41 = AV.w41; W41.karaoke({ venue: 'cm_nuni_bar', title: 'test', pos: { x: 41, y: 2, z: 51.8 } }); await sleep(400); const b = $('cmp').querySelector('[data-ks]'); c('song list', !!b, $('cmp').querySelectorAll('[data-ks]').length + ' songs'); R.karSongs = $('cmp').querySelectorAll('[data-ks]').length; b && b.click();
    c('karaoke mode on the TV', await until(() => M5().karaoke && !!M5().scr.list.find(x => x.id === 'nuni_tv').kar, 6000)); c('OG venues yield to karaoke', !AV.ogt.yieldTo || AV.ogt.yieldTo() === 1); c('TV sound off (karaoke song has priority)', await until(() => !M5().mix.dom || M5().mix.dom.id !== 'nuni_tv', 6000)); await sleep(2500) }, { shot: 'm5_nuni_karaoke' });
  step('karaoke ends: TV back to music videos', async c => { const W41 = AV.w41; W41._karTest && W41._karTest.end(); c('back', await until(() => !M5().karaoke && !M5().scr.list.find(x => x.id === 'nuni_tv').ov, 6000)) });
  step('Astro-9: club wall near Graviton plays music videos, not films', async c => { c('loads', await go('astro9')); await sleep(2000); const v = Object.values(M5().cine.venues).find(x => x.kind === 'club'); c('club wall', !!v, JSON.stringify(M5().cine.state().venues)); if (!v) return;
    c('only music videos / animation', v.scr.items.every(i => i.kind === 'music_video' || i.kind === 'music_art'), v.scr.items.length + ' items'); look(v.x + Math.sin(v.rotY) * 22, v.z + Math.cos(v.rotY) * 22, v.x, v.z, -.05);
    c('playing at 22 m', await until(() => !!v.scr.e && v.scr.e.v.currentTime > .3, 30000)); c('old Astro-9 world videos released on travel', M5().scr.stats.released > 0, JSON.stringify(M5().scr.stats)); await sleep(2000) }, { shot: 'm5_graviton_wall' });
  step('Entertainment Guide: search, filter, travel + route', async c => { M5().guide.open({ style: 'hip-hop' }); await sleep(400); const rows = M5().guide.shown || []; R.guide = rows.slice(0, 8).map(r => r.name + ' @' + r.w); c('hip-hop events listed', rows.length >= 3, JSON.stringify(R.guide));
    const all = M5().guide.rows(); c('cinema screenings in the guide', all.some(r => r.type === 'cinema'), all.length + ' rows'); await sleep(300);
    const blk = rows.find(r => /Wharf Block Party/.test(r.name)); c('Amsterdam block party findable', !!blk); if (!blk) return; AV.ogt.force.wharf_block = true; M5().guide.go(blk);
    c('travelled to Amsterdam', await until(() => AV.W && AV.W.id === 'amsterdam' && $('fade').style.opacity === '0', 240000)); c('GPS route to the block party', await until(() => AV.minimap.dest && /Wharf/.test(AV.minimap.dest.name), 30000), AV.minimap.dest && AV.minimap.dest.name) }, { shot: 'm5_guide_route' });
  step('guide panel shot', async c => { M5().guide.open({ style: '' }); await sleep(800); c('ok', $('cmp').style.display === 'block') }, { shot: 'm5_guide_panel' });
  step('performance snapshot (cloud/SwiftShader numbers are NOT the laptop)', async c => { AV.closePanel('cmp'); const st = M5().scr.state(); R.perf = { decoders: st.stats.decoders, created: st.stats.created, released: st.stats.released, uploads: st.stats.uploads, lowres: st.stats.lowres, fps: AV.fps || null }; c('decoders within cap', st.stats.decoders <= 5, JSON.stringify(R.perf)) });
  step('summary', async c => c('data', true, JSON.stringify(R)));
  step('no JS errors', async c => c('clean', !$('err').textContent, $('err').textContent));
  let active = steps;
  return { names() { active = steps; return steps.map(s => s.name) }, async exec(i) { const s = active[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
