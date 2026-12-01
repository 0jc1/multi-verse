/* APEVERSE 5.0 (world expansion) - Ape Town probe: measures the NAVIGABLE AREA (walkable ground not blocked by colliders, 2 m grid)
   and the outer bound, lists what stands between the outdoor cinema screen and its audience, counts businesses, and captures fixed
   viewpoints + the city map.  The same probe runs before and after the expansion so the 5x requirement can be verified.
   node tools/tests/bg_run.mjs --owner world-building -- --suite tools/tests/probe_x50_apetown.js --gpu --w 1280 --h 720 --port 8141 --step-timeout 900 --out <dir> */
window.APE_T = (() => {
  const steps = [], step = (name, fn, shot) => steps.push({ name, fn, shot });
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(150) } return false };
  const look = (x, z, tx, tz, p) => { const P = AV.P; P.x = x; P.z = z; P.y = AV.W.surface(x, z) || 0; P.vx = P.vz = 0; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = p || 0 };
  const frames = async n => { const f0 = AV.R.info.render.frame; await until(() => AV.R.info.render.frame - f0 >= n, 60000) };
  const fps = async n => { const f = []; for (let i = 0; i < n; i++) { await sleep(1000); f.push(Math.round(AV.fps || 0)) } f.sort((a, b) => a - b); return f[f.length >> 1] };
  const errs = () => (window.__APE_ERRS || []).filter(e => !/api\/mp\//.test(e));
  const VIEWS = window.__X50_VIEWS || [['arrival_finca', [0, 97], [0, 20], .02], ['plaza_centre', [0, 24], [0, -10], .04], ['plaza_to_cinema', [0, 12], [0, -80], .03], ['cinema_seats', [0, -60], [0, -80], .05],
    ['district_old', [0, -300], [0, -360], .03], ['district_music', [150, -260], [180, -320], .03], ['district_canal', [-260, 160], [-300, 200], .03], ['edge_south', [0, 470], [0, 520], .02]];
  step('setup: Ape Town', async c => { c('page', await until(() => window.AV && AV.boot && AV.fresh, 120000)); AV.saveKey = 'apeverse_x50_probe';
    const f = AV.fresh(); f.world = 'ape_town'; f.time = 15 * 60; f.set = Object.assign({}, f.set || {}, { gq: 'Medium' }); if ($('gq')) $('gq').value = 'Medium'; AV.boot.begin(f);
    c('in Ape Town', await until(() => AV.W && AV.W.id === 'ape_town' && AV.running && $('fade').style.opacity === '0', 300000)); if (AV.life) AV.life.off = true; await sleep(6000);
    c('renderer', true, (AV.bab && AV.bab.on ? 'Babylon' : 'Three r' + THREE.REVISION) + ' · x50: ' + (AV.x50 ? JSON.stringify(AV.x50.stats) : 'absent')) });
  step('navigable area (2 m grid)', async c => { const W = AV.W, B = window.__X50_BOUND || 560, st = 2, G = 16, cell = new Map(), key = (i, j) => i * 100003 + j;
    const add = (x0, x1, z0, z1, o) => { for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) { const k = key(i, j); let a = cell.get(k); if (!a) cell.set(k, a = []); a.push(o) } };
    for (const k of W.cols) add(k[0] - .3, k[1] + .3, k[2] - .3, k[3] + .3, k); for (const k of W.circles) add(k[0] - k[2] - .3, k[0] + k[2] + .3, k[1] - k[2] - .3, k[1] + k[2] + .3, k);
    const blocked = (x, z) => { const a = cell.get(key(Math.floor(x / G), Math.floor(z / G))); if (!a) return false; for (const k of a) { if (k.length === 4 ? (x > k[0] - .3 && x < k[1] + .3 && z > k[2] - .3 && z < k[3] + .3) : Math.hypot(x - k[0], z - k[1]) < k[2] + .3) return true } return false };
    let walk = 0, ground = 0, minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9, t0 = performance.now();
    for (let x = -B; x <= B; x += st) { for (let z = -B; z <= B; z += st) { const s = W.surface(x, z); if (s === null || s === undefined) continue; ground++; if (!blocked(x, z)) { walk++; if (x < minx) minx = x; if (x > maxx) maxx = x; if (z < minz) minz = z; if (z > maxz) maxz = z } } if ((x | 0) % 64 === 0) await sleep(0) }
    const R = { navigable_m2: walk * st * st, ground_m2: ground * st * st, bbox: [minx, maxx, minz, maxz], bound: B, ms: Math.round(performance.now() - t0), cols: W.cols.length, circles: W.circles.length, T: W.T.length, places: (W.places || []).length, roads: (W.mapRoads || []).length };
    window.__X50_AREA = R; c('area', walk > 0, JSON.stringify(R)) });
  step('what stands between the cinema screen and the plaza', async c => { const W = AV.W, inBox = (x, z) => x > -16 && x < 16 && z > -79 && z < -8;
    const cols = W.cols.filter(k => k[1] > -16 && k[0] < 16 && k[3] > -79 && k[2] < -8).map(k => k.map(v => +v.toFixed(1))), circ = W.circles.filter(k => inBox(k[0], k[1]) && k[2] > .8).map(k => k.map(v => +v.toFixed(1)));
    const lbl = t => { try { return typeof t.label === 'function' ? t.label() : String(t.label || '') } catch (e) { return '' } }, T = W.T.filter(t => inBox(t.x, t.z)).map(t => (t.npc ? 'NPC ' + t.npc.id : lbl(t)).slice(0, 40) + ' @' + t.x.toFixed(1) + ',' + t.z.toFixed(1));
    const IN = AV.LW && AV.LW.interiors ? AV.LW.interiors.list.filter(b => b.W === W && inBox(b.x, b.z)).map(b => (b.name || b.kind) + ' @' + b.x.toFixed(1) + ',' + b.z.toFixed(1)) : [], SF = ((AV.storefront && AV.storefront.list) || []).filter(r => r.x != null && inBox(r.x, r.z)).map(r => r.id + ' @' + r.x + ',' + r.z);
    const ST = ((AV.LW && AV.LW.stores && AV.LW.stores.list) || []).filter(r => r.front && inBox(r.front[0], r.front[1])).map(r => JSON.stringify(r.o && r.o.name) + ' @' + r.front.map(v => v.toFixed(1)));
    c('colliders', true, JSON.stringify(cols)); c('big circles', true, JSON.stringify(circ)); c('interactions', true, JSON.stringify(T)); c('interiors / storefronts / stores', true, JSON.stringify({ IN, SF, ST })) });
  step('business coverage', async c => { await sleep(2500); const b = AV.LW && AV.LW.bizCoverage && AV.LW.bizCoverage(); c('coverage', !!b, b && JSON.stringify({ total: b.total, interactive: b.interactive, pct: b.pct, enter: b.pctEnter })) });
  for (const [lab, from, to, pitch] of VIEWS) step('view ' + lab, async c => { look(from[0], from[1], to[0], to[1], pitch); await frames(6); await sleep(1500); look(from[0], from[1], to[0], to[1], pitch); await frames(3); const ri = AV.R.info.render; c('rendered', true, JSON.stringify({ fps: await fps(3), calls: ri.calls, tris: ri.triangles })) }, 'x50_' + lab);
  step('city map (T)', async c => { look(0, 24, 0, -10, 0); await frames(2); const k = d => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: 'KeyT', key: 't', bubbles: true })); k(1); await sleep(80); k(0); await sleep(2500); c('map open', true) }, 'x50_city_map');
  step('done', async c => { if (AV.closeTop) AV.closeTop(); await sleep(300); c('no JS errors', !errs().length, errs().slice(-4).join(' | ')); try { localStorage.removeItem('apeverse_x50_probe') } catch (e) { } });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, p, d) => checks.push({ n: s.name + ': ' + n, pass: !!p, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e) }) } return { checks, shot: s.shot } } };
})();
