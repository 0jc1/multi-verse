/* APEVERSE 3.0 - ApeEstate capture: real in-game photos + local facts for every listing.
   For each world with homes: travel there, then for each home photograph the street door (exterior) and the furnished interior,
   and record door position, nearby businesses, missions, activities, landmark distances and the surrounding buildings (map).
   Files are POSTed to the export receiver (tools/babylon/receive.ps1 -Port 8199 -Out assets/estate): <id>_ext.jpg, <id>_int.jpg,
   index.json (rewritten after every world, so partial runs keep their results).  Uses its own test save.
   run_tests.ps1 -Suite tools/tests/suite_estate_capture.js -Gpu -W 1536 -H 864 -Port 8103 -StepTimeout 1500 */
window.APE_T = (() => {
  const steps = [], step = (name, fn, o) => steps.push(Object.assign({ name, fn }, o || {}));
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const settled = () => AV.W && $('fade').style.opacity === '0';
  const say = v => (AV.LW && AV.LW.say ? AV.LW.say(v) : Array.isArray(v) ? v[0] : String(v || ''));
  const post = async (name, body) => { try { const r = await fetch('http://localhost:8199/save?name=' + name, { method: 'POST', body }); return r.ok } catch (e) { return false } };
  const look = (x, z, tx, tz, p) => { const P = AV.P; P.x = x; P.z = z; P.y = AV.W.surface(x, z) || P.y || 0; P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = p || 0 };
  async function snap(name) { const src = AV.bab && AV.bab.on ? $('bcv') : AV.R.domElement; const c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d');
    const sw = src.width, sh = src.height, k = Math.max(640 / sw, 360 / sh), w = sw * k, h = sh * k; g.drawImage(src, (640 - w) / 2, (360 - h) / 2, w, h);
    const d = g.getImageData(0, 0, 640, 360).data; let s = 0, s2 = 0, n = 0; for (let i = 0; i < d.length; i += 400) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v; n++ } const m = s / n, sd = Math.sqrt(Math.max(0, s2 / n - m * m));
    if (sd < 6) return { ok: false, why: 'blank frame', sd }; const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .84)); return { ok: await post(name, blob), kb: Math.round(blob.size / 1024), sd: Math.round(sd) } }
  const IDX = window.__EST = window.__EST || { format: 'apeestate/1', generated: null, homes: {} };
  const ONLY = window.__EST_ONLY || null;   /* re-capture a subset: prepend  window.__EST_ONLY=['id',...];  to a copy of this suite */
  function facts(pid) { const W = AV.W, H = AV.home, dr = H.doors && H.doors[pid]; if (!dr) return null; const ox = dr.ox, oz = dr.oz, dist = (x, z) => Math.round(Math.hypot(x - ox, z - oz));
    let biz = []; try { biz = (AV.LW.bizCoverage().list || []).map(b => ({ name: String(say(b.name)).slice(0, 48), x: Math.round(b.x), z: Math.round(b.z), d: dist(b.x, b.z) })).filter(b => b.d <= 320).sort((a, b) => a.d - b.d).slice(0, 10) } catch (e) { }
    const missions = []; for (const d of Object.values((AV.mis && AV.mis.defs) || {})) { if (d.w !== W.id) continue; let x = null, z = null;
      for (const s of d.stages || []) { if (s.x != null) { x = s.x; z = s.z; break } if (s.p) { const pl = (W.places || []).find(p => p.id === s.p); if (pl) { x = pl.x; z = pl.z; break } } }
      if (x == null && typeof d.giver === 'string') { const t = W.T.find(t => t.npc && t.npc.id === d.giver); if (t) { x = t.x; z = t.z } } if (x == null) continue;
      missions.push({ id: d.id, title: String(say(d.title)).slice(0, 60), cat: d.cat || '', x: Math.round(x), z: Math.round(z), d: dist(x, z) }) }
    missions.sort((a, b) => a.d - b.d); const acts = [], seen = new Set();
    for (const t of W.T) { if (t.npc || t.lwStyle) continue; let l = ''; try { l = typeof t.label === 'function' ? t.label() : String(t.label || '') } catch (e) { } l = l.replace(/^E\s*[—-]\s*/, '').replace(/\s+/g, ' ').trim(); if (!l || /^🏠|Your flat|Rent|door/i.test(l)) continue;
      const short = l.split(/[:·(]/)[0].trim().slice(0, 44), d = dist(t.x, t.z); if (d > 120 || seen.has(short)) continue; seen.add(short); acts.push({ label: short, d }) } acts.sort((a, b) => a.d - b.d);
    const land = (W.places || []).filter(p => p.name).map(p => ({ name: String(say(p.name)).slice(0, 40), d: dist(p.x, p.z) })).filter(p => p.d > 12).sort((a, b) => a.d - b.d).slice(0, 7);
    const cols = (W.cols || []).filter(c => Math.abs((c[0] + c[1]) / 2 - ox) < 115 && Math.abs((c[2] + c[3]) / 2 - oz) < 115 && (c[1] - c[0]) * (c[3] - c[2]) > 6).slice(0, 260).map(c => c.map(v => Math.round(v * 10) / 10));
    return { world: W.id, door: [Math.round(ox * 10) / 10, Math.round(oz * 10) / 10], biz, missions: missions.slice(0, 10), acts: acts.slice(0, 10), land, cols } }
  const WORLDS = () => [...new Set(Object.keys(AV.home.PROPS).filter(id => !ONLY || ONLY.includes(id)).map(id => AV.home.PROPS[id].w))].filter(w => AV.worldDefs[w]);
  step('boot (receiver on 8199, Babylon High for photos)', async c => { c('page loaded', await until(() => window.AV && AV.boot && $('bNew') && $('bNew').onclick && AV.LW && AV.LW.estate, 120000)); AV.saveKey = 'apeverse_test_estate'; $('gq').value = 'High'; AV.wormhole && AV.wormhole.setMode('instant'); $('bNew').click();
    c('game starts', await until(() => AV.W && AV.running && settled(), 120000)); try { const old = await (await fetch('assets/estate/index.json', { cache: 'no-cache' })).json(); if (old && old.homes) Object.assign(IDX.homes, old.homes) } catch (e) { }   /* merge with earlier runs */ c('receiver reachable', await post('ping.txt', 'x')); AV.S.money = 1e7; if (AV.bab && AV.bab.gfx) await until(() => AV.bab.gfx.ready, 30000), AV.bab.gfx.set('high'); c('worlds with homes', WORLDS().length > 10, WORLDS().join(',')) });
  for (let wi = 0; wi < 18; wi++) step('world #' + (wi + 1), async c => { const w = WORLDS()[wi]; if (!w) { c('no more worlds', true); return }
    if (AV.W.id !== w) { AV.travel(w); c('arrives in ' + w, await until(() => AV.W && AV.W.id === w && settled(), 300000)) } await sleep(9000);
    const H = AV.home, ids = Object.keys(H.PROPS).filter(id => H.PROPS[id].w === w && (!ONLY || ONLY.includes(id))); let photos = 0, doors = 0;
    for (const pid of ids) { const f = facts(pid); if (!f) { c(pid + ': door found', false); continue } doors++; IDX.homes[pid] = Object.assign(IDX.homes[pid] || {}, f);
      const dr = H.doors[pid]; let e = { ok: false }; for (const [dd, side] of [[8.5, 2.2], [6, -2.5], [11, 0]]) { look(dr.ox + dr.nx * dd + dr.nz * side, dr.oz + dr.nz * dd - dr.nx * side, dr.x, dr.z, .1); await sleep(3200); e = await snap(pid + '_ext.jpg'); if (e.ok) break }   /* another angle if the first view is blocked */ IDX.homes[pid].ext = !!e.ok; if (e.ok) photos++;
      const S = AV.S; S.homes = S.homes || {}; const had = S.homes[pid]; if (!had) S.homes[pid] = { st: 'own', until: 1e9, wall: 0, floor: 0, items: [], stock: {} }; try { AV.LW.furnish(pid) } catch (x) { }
      let inside = false; try { inside = H.enter(pid) !== false } catch (x) { } await sleep(2500); const R = H.PROPS[pid].room;
      look(R.x + R.w / 2 - .9, R.z + R.d / 2 - .9, R.x - R.w / 2 + 1.2, R.z - R.d / 2 + 1.2, -.12); await sleep(2600); const i = inside ? await snap(pid + '_int.jpg') : { ok: false }; IDX.homes[pid].int = !!i.ok; if (i.ok) photos++;
      try { H.leave(pid) } catch (x) { } await sleep(1600); c(pid, e.ok && i.ok, JSON.stringify({ ext: e, int: i, biz: f.biz.length, missions: f.missions.length, acts: f.acts.length })) }
    IDX.generated = new Date().toISOString(); c('index saved (' + Object.keys(IDX.homes).length + ' homes so far)', await post('index.json', JSON.stringify(IDX))); c(w + ': photos', photos > 0, photos + ' photos, ' + doors + '/' + ids.length + ' doors') }, { shot: 'est_world_' + (wi + 1) });
  step('done', async c => { c('homes indexed', Object.keys(IDX.homes).length, Object.keys(IDX.homes).length); try { localStorage.removeItem('apeverse_test_estate'); localStorage.removeItem('apeverse_test_estate_bak') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
