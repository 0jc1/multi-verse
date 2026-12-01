/* APEVERSE 3.2 - gta_people.js : REALISTIC PEDESTRIANS.  Two scanned-style, textured, skinned people (CC0, grab3d.com, AI-assisted
   base meshes; shrunk for the game from ~280k to ~7.9k triangles, 512 px PBR textures; see assets/models/people/LICENSE_grab3d.txt and
   assets/LICENSES.md) walk the pavements of every city with streets, on top of the existing crowds.
   - They follow the street graph (gta_streets.js, or Madrid's traffic.js grid): along the kerb side of each road, turning at junctions.
   - Real walk / run clips (root motion removed, playback speed matched to their pace); clothing tints + height variety.
   - A streaming pool around you (Low 6 / Medium 10 / High 16); cars stop for them; they RUN from carjackings and gunfire (G.panic).
   - If the models cannot load, nothing changes (the classic crowds keep walking).
   AV.people = { list, stats, ready } */
'use strict';
(function (AV) {
const G = AV.gta; if (!G || !THREE.GLTFLoader) return;
const PP = AV.people = { list: [], stats: { loaded: 0, spawned: 0, err: null }, ready: false };
const SRC = ['assets/models/people/ape_man.glb', 'assets/models/people/ape_woman.glb'];
const TINT = [0xffffff, 0xe8dccc, 0xd0dcec, 0xecd4d4, 0xd8e8d0, 0xf0e8c8];
const bufs = [], base = [];   /* ArrayBuffers + first parse (shared materials) */
const net = () => G.net || (AV.traffic && AV.traffic.net) || null;
let loading = null;
function load() { if (loading) return loading; loading = Promise.all(SRC.map((u, i) => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer() }).then(b => { bufs[i] = b; return parse(i) }).then(g => { base[i] = g; PP.stats.loaded++ }))).then(() => { PP.ready = true }).catch(e => { PP.stats.err = String(e); console.warn('people', e) }); return loading }
function parse(i) { return new Promise((res, rej) => new THREE.GLTFLoader().parse(bufs[i].slice(0), '', res, rej)) }
/* walk clips: drop horizontal root motion (the hips' x/z track) so the walker's own movement drives the stride */
function inPlace(clip) { const c = clip.clone(); for (const t of c.tracks) if (/Hips\.position$/.test(t.name)) { const v = t.values; for (let k = 0; k < v.length; k += 3) { v[k] = v[0]; v[k + 2] = v[2] } } return c }
/* the optimiser stores vertex data interleaved; the Babylon mirror copies attribute arrays directly, so give it plain buffers */
function deinterleave(g) { for (const k of Object.keys(g.attributes)) { const a = g.attributes[k]; if (!a.isInterleavedBufferAttribute) continue; const n = a.count, s = a.itemSize, Ctor = a.array.constructor, out = new Ctor(n * s); for (let i = 0; i < n; i++) { out[i * s] = a.getX(i); if (s > 1) out[i * s + 1] = a.getY(i); if (s > 2) out[i * s + 2] = a.getZ(i); if (s > 3) out[i * s + 3] = a.getW(i) } g.setAttribute(k, new THREE.BufferAttribute(out, s, a.normalized)) } }
async function make(i, tint) { const g = await parse(i), b = base[i]; const root = g.scene; let mesh = null; root.traverse(o => { if (o.isSkinnedMesh) mesh = o });
  if (!mesh) return null; deinterleave(mesh.geometry); const m0 = b.scene.getObjectByProperty('isSkinnedMesh', true) || null; let mat = null; b.scene.traverse(o => { if (o.isSkinnedMesh && !mat) mat = o.material });
  const key = 'm' + i + '_' + tint; PP._mats = PP._mats || {}; if (!PP._mats[key]) { const m = mat.clone(); m.color.setHex(tint).convertSRGBToLinear(); m.side = THREE.FrontSide; m.userData.lin = 1; PP._mats[key] = m } mesh.material = PP._mats[key]; void m0;
  mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = false;
  const mixer = new THREE.AnimationMixer(root), clips = {}; for (const c of g.animations) clips[c.name] = mixer.clipAction(inPlace(c)); (clips.walk || Object.values(clips)[0]).play();
  return { root, mixer, clips, cur: 'walk' } }
/* ---------- walking along the street graph ---------- */
const SIDE = .9;   /* metres beyond the kerb */
function sidePt(ln, s, sd) { const o = ln.w / 2 + SIDE + 0.2; return [ln.a.x + ln.dx * s + ln.rx * o * sd, ln.a.z + ln.dz * s + ln.rz * o * sd] }
function okAt(W, x, z) { return W.surface(x, z) !== null && AV.isFree(W, x, z, .25) }
function place(p, W, near) { const N = net(); if (!N || !N.lanes || !N.lanes.length) return false; const P = AV.P;
  for (let k = 0; k < 40; k++) { const ln = N.lanes[(Math.random() * N.lanes.length) | 0], sd = Math.random() < .5 ? 1 : -1, s = 3 + Math.random() * Math.max(1, ln.L - 6), [x, z] = sidePt(ln, s, sd), d = Math.hypot(x - P.x, z - P.z); if (d > 110 || (!near && d < 30) || !okAt(W, x, z)) continue;
    Object.assign(p, { ln, sd, s, x, z, tx: null, tz: null }); p.root.position.set(x, W.surface(x, z) || 0, z); return true } return false }
function nextLeg(p, W) { const ln = p.ln, outs = ln.b.out.filter(o => o.b !== ln.a); const to = outs.length ? outs[(Math.random() * outs.length) | 0] : (ln.b.out[0] || null); if (!to) return false; p.ln = to; p.s = 1.5; return true }
let tk = 0;
AV.frameFns.push(dt => { const W = AV.W; if (!W || !AV.running || !PP.list.length) return; dt = Math.min(dt || .016, .2); const P = AV.P, now = AV.now();
  for (const p of PP.list) { if (p.W !== W) continue; const r = p.root, d = Math.hypot(p.x - P.x, p.z - P.z);
    if (d > 140) { if (!place(p, W, false)) r.visible = false; else r.visible = true; continue }
    let sp = 1.32 * p.pace, run = false;
    if (p.flee && now < p.flee.until) { run = true; sp = 4.2; let nx = p.x + Math.sin(p.flee.dir) * sp * dt, nz = p.z + Math.cos(p.flee.dir) * sp * dt; if (!okAt(W, nx, nz)) { p.flee.dir += 1.1; nx = p.x; nz = p.z } p.x = nx; p.z = nz; r.rotation.y = p.flee.dir }
    else { if (p.flee) { p.flee = null; if (!place(p, W, true)) continue }   /* back to the pavement network after the scare */
      const ln = p.ln; p.s += sp * dt * (p.sd > 0 ? 1 : 1); if (p.s > ln.L - 1.5) { if (!nextLeg(p, W)) { place(p, W, true); continue } }
      const [tx, tz] = sidePt(p.ln, p.s, p.sd); const dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz);
      if (l > 4) { /* corner: walk across to the next leg's start */ const step = Math.min(l, sp * dt * 1.2); p.x += dx / l * step; p.z += dz / l * step } else { p.x = tx; p.z = tz }
      if (!okAt(W, p.x, p.z) && Math.random() < .02) place(p, W, true);
      const yaw = Math.atan2(dx || p.ln.dx, dz || p.ln.dz); let dy = yaw - r.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; r.rotation.y += dy * Math.min(1, dt * 6) }
    r.position.set(p.x, W.surface(p.x, p.z) || 0, p.z); r.visible = d < 120;
    const want = run ? 'run' : 'walk'; if (p.cur !== want && p.clips[want]) { p.clips[p.cur] && p.clips[p.cur].fadeOut(.25); p.clips[want].reset().fadeIn(.25).play(); p.cur = want }
    if (p.clips[p.cur]) p.clips[p.cur].timeScale = run ? 1 : p.pace;
    if (r.visible && (d < 45 || (tk++ + p.i) % 2 === 0)) p.mixer.update(d < 45 ? dt : dt * 2) } });
/* they flee from carjackings and gunfire too */
{ const pan0 = G.panic; G.panic = function (x, z, rad) { const n = pan0 ? pan0.apply(this, arguments) : 0; const now = AV.now(); let m = 0; for (const p of PP.list) { if (p.W !== AV.W) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < (rad || 22)) { p.flee = { until: now + 5 + Math.random() * 3, dir: Math.atan2(p.x - x, p.z - z) + (Math.random() - .5) * .7 }; m++ } } PP.stats.fled = (PP.stats.fled || 0) + m; return n + m } }
/* ---------- per world ---------- */
async function populate(W) { await load(); if (!PP.ready || AV.W !== W || !W.ctx || !net()) return; const q = W.ctx.q || 0, n = [6, 10, 16][q];
  for (let i = 0; i < n; i++) { if (AV.W !== W) return; let a = null; try { a = PP.make5 ? await PP.make5(i % 2, TINT[i % TINT.length], i).catch(() => make(i % 2, TINT[i % TINT.length])) : await make(i % 2, TINT[i % TINT.length]) }   /* 5.0 G5: new characters (js/g5_people.js), old ones as fallback */ catch (e) { PP.stats.err = String(e); break } if (!a) continue;
    const p = Object.assign(a, { W, i, pace: .88 + Math.random() * .25, r: .45 }); const sc = .94 + Math.random() * .12; p.root.scale.setScalar(sc); if (!place(p, W, true)) continue; W.ctx.group.add(p.root); PP.list.push(p); G.blockers.push(p); PP.stats.spawned++ } }
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); for (const p of PP.list) { p.mixer.stopAllAction(); p.root.parent && p.root.parent.remove(p.root) } PP.list.length = 0; if (!W || !W.ctx || AV.people.off) return; setTimeout(() => { if (AV.W === W) populate(W).catch(e => { PP.stats.err = String(e) }) }, 1500) } }
})(window.AV);
