#!/usr/bin/env node
/* Apeverse Desktop: shared-content exporter (browser game -> apeverse-shared/1 JSON).
 *
 * Loads the browser game's own scripts (index.html order) into a Node sandbox with the real
 * Three.js r128 and stubbed DOM/audio, then reads the game's data straight from the live `AV`
 * object and builds each world headlessly. No browser, no GPU, no network, no source edits.
 *
 *   node tools/desktop/export_shared.mjs [--root <browser build>] [--out shared/export]
 *                                        [--worlds chiang_mai,ape_town | all] [--no-blockout]
 *
 * Output (see shared/schema/ and shared/README.md):
 *   manifest.json            format, source commit, counts, sha256 of every file
 *   catalog/worlds.json      world catalogue (31 entries; 22 playable)
 *   catalog/npcs.json        NPC definitions + sampled bilingual lines
 *   catalog/missions.json    every mission (stages, rewards, givers)
 *   catalog/items.json       consumables / pickups
 *   catalog/wardrobe.json    hair, beards, tops, bottoms, shoes, hats, accessories, presets
 *   catalog/economy.json     homes, businesses, careers, vehicle kinds, merch prices
 *   catalog/media.json       music playlists, films, placements (metadata only, never media files)
 *   worlds/<id>.json         apeverse-world/1 superset: places, arrivals, colliders, roads,
 *                            interactables, NPC spawns, missions, businesses, homes, blockout
 *
 * Coordinates are the browser's: metres, right-handed, +Y up, yaw 0 faces -Z,
 * forward = (-sin yaw, 0, -cos yaw). shared/README.md gives the Unreal conversion.
 */
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const ROOT = path.resolve(arg('--root', path.join(HERE, '..', '..')));
const OUT = path.resolve(arg('--out', path.join(ROOT, 'shared', 'export')));
const WORLDS_ARG = arg('--worlds', 'all');
const BLOCKOUT = !argv.includes('--no-blockout');
const FORMAT = 'apeverse-shared/1';
const log = (...a) => process.stdout.write(a.join(' ') + '\n');

/* ---------- deterministic sandbox ---------- */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const stub = () => { const f = function () {}; return new Proxy(f, {
  get: (t, k) => { if (k === Symbol.toPrimitive) return () => 0; if (k === Symbol.iterator) return function* () {}; if (k === 'length') return 0; if (k === 'then') return undefined;
    if (!(k in t)) t[k] = stub(); return t[k]; },
  set: (t, k, v) => { t[k] = v; return true; }, apply: () => stub(), construct: () => stub() }); };

function makeSandbox() {
  const store = {}, win = {}, errors = [];
  const ctx = vm.createContext(win);
  const SMath = Object.create(Math); SMath.random = mulberry32(0xA9E5);
  Object.assign(win, {
    window: win, self: win, globalThis: win, Math: SMath, document: stub(),
    navigator: { userAgent: 'apeverse-exporter', hardwareConcurrency: 4, language: 'en' },
    location: { search: '', hash: '', href: 'http://localhost/', protocol: 'http:', host: 'localhost' },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    addEventListener() {}, removeEventListener() {}, setTimeout() { return 0; }, clearTimeout() {}, setInterval() { return 0; }, clearInterval() {},
    requestAnimationFrame() { return 0; }, cancelAnimationFrame() {}, performance: { now: () => 0 }, fetch: () => new Promise(() => {}),
    Image: function () { return stub(); }, Audio: function () { return stub(); }, AudioContext: function () { return stub(); }, webkitAudioContext: undefined,
    Worker: function () { return stub(); }, indexedDB: stub(), matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    innerWidth: 1536, innerHeight: 864, devicePixelRatio: 1, screen: { width: 1536, height: 864 },
    console: { log() {}, info() {}, warn() {}, error: (...a) => errors.push(String(a[0] && a[0].message || a[0]).slice(0, 200)) },
    URLSearchParams, URL, TextEncoder, TextDecoder, speechSynthesis: stub(), CustomEvent: function () {}, Event: function () {}, HTMLElement: function () {}, ImageData: function (d, w, h) { this.data = d instanceof Uint8ClampedArray ? d : new Uint8ClampedArray((d | 0) * (w | 0) * 4); this.width = typeof d === 'number' ? d : w; this.height = typeof d === 'number' ? w : h; },
    getComputedStyle: () => stub(), crypto: { getRandomValues: a => a, randomUUID: () => '00000000-0000-4000-8000-000000000000' }, Blob: function () { return stub(); },
  });
  return { win, ctx, errors };
}

/* In-memory hooks: expose module-private tables without editing the browser sources. */
const PATCHES = {
  'js/lw_style.js': [['ST.catalogue = () =>', 'ST.__tables = () => ({ HAIR, BEARD, TOPS: allTops(), BOTS, FEET, HATS, EYEW, NECK, EARS, BACK, BUILDS, PRESETS }); ST.catalogue = () =>']],
};

function loadGame() {
  const { win, ctx, errors } = makeSandbox();
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'lib/three.min.js'), 'utf8'), ctx, { filename: 'lib/three.min.js' });
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map(m => m[1]).filter(s => !s.startsWith('lib/') && !/^https?:/.test(s));
  const report = { loaded: 0, missing: [], failed: [], patched: [] };
  for (const s of scripts) {
    const p = path.join(ROOT, s.split('?')[0]);
    if (!fs.existsSync(p)) { report.missing.push(s); continue; }
    let src = fs.readFileSync(p, 'utf8');
    for (const [from, to] of PATCHES[s] || []) { if (src.includes(from)) { src = src.replace(from, to); report.patched.push(s); } }
    try { vm.runInContext(src, ctx, { filename: s, timeout: 10000 }); report.loaded++; }
    catch (e) { report.failed.push(`${s}: ${String(e && e.message).slice(0, 120)}`); }
  }
  report.total = scripts.length;
  const AV = win.AV;
  if (AV) {
    /* Renderer-only hooks that the headless build never initialises. */
    /* gfx.js returns early without a WebGL renderer, so its functions (reg, glb, ...) are missing: answer with no-ops
       (a never-settling promise for loaders such as glb, so optional art simply never arrives). */
    if (AV.gfx && typeof AV.gfx.reg !== 'function') { const g = AV.gfx; AV.gfx = new Proxy(g, { get: (t, k) => k in t ? t[k] : (typeof k === 'string' ? () => new Promise(() => {}) : undefined) }); }
    AV.__THREE = win.THREE; AV.fail = m => errors.push(String(m)); AV.toast = () => {};
  }
  return { win, AV, report, errors };
}

/* ---------- normalisation helpers ---------- */
const isPair = v => Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && typeof v[1] === 'string';
const TEXT_KEYS = new Set(['name', 'n', 'title', 'blurb', 'desc', 'dist', 'where', 'unit', 'obj', 'say', 'label', 'sign_text', 'hint']);
const r2 = v => Math.round(v * 100) / 100;
/* JSON-safe deep copy: drops functions / stubs / Three objects; [en, es] pairs under text keys -> {en, es}. */
function clean(v, key, depth = 0, seen = new Set()) {
  if (depth > 12 || v == null) return v ?? null;
  if (typeof v === 'number') return Number.isFinite(v) ? (Number.isInteger(v) ? v : Math.round(v * 1e4) / 1e4) : null;
  if (typeof v === 'string' || typeof v === 'boolean') return v;
  if (typeof v === 'function') return undefined;
  if (typeof v !== 'object' || seen.has(v)) return undefined;
  if (v.isObject3D || v.isMaterial || v.isBufferGeometry || v.isTexture) return undefined;
  seen.add(v);
  try {
    if (TEXT_KEYS.has(key) && isPair(v)) return { en: v[0], es: v[1] };
    if (Array.isArray(v)) return v.map(x => clean(x, null, depth + 1, seen)).filter(x => x !== undefined);
    const o = {};
    for (const k of Object.keys(v)) { const c = clean(v[k], k, depth + 1, seen); if (c !== undefined) o[k] = c; }
    return o;
  } finally { seen.delete(v); }
}
const hex = c => typeof c === 'number' ? '#' + (c >>> 0).toString(16).padStart(6, '0').slice(-6) : c ?? null;

/* Sample what an NPC says: call its line functions with a neutral conversation context. */
function convoCtx(lang) {
  return new Proxy({ t: (en, es) => ({ en, es }), n: 'Traveller', part: 'afternoon', met: 1, money: 100, job: null, rent: null, world: null, aff: 0, lang,
    did: () => 0, topic: () => 0, q: () => null, has: () => false, recent: () => null, ask() {}, L: (en, es) => ({ en, es }) },
  { get: (t, k) => k in t ? t[k] : (() => 0) });
}
function sampleLines(fn) {
  if (typeof fn !== 'function') return isPair(fn) ? [{ en: fn[0], es: fn[1] }] : [];
  try { let r = fn(convoCtx('en')); if (!Array.isArray(r)) r = [r];
    return r.flat().map(x => typeof x === 'string' ? { en: x.replace(/%n/g, '{player}'), es: null } : x && x.en ? { en: String(x.en).replace(/%n/g, '{player}'), es: x.es ? String(x.es).replace(/%n/g, '{player}') : null } : null).filter(Boolean).slice(0, 8);
  } catch (e) { return []; }
}

/* ---------- catalogue exports ---------- */
function exportWorldsCatalog(AV) {
  return (AV.WORLDS_DATA || []).map(w => ({ id: w.id, name: w.name, roadmapNo: w.roadmap_no ?? null, identity: w.core_identity || '', music: w.music_identity || '',
    status: w.status, playable: !!(AV.worldDefs && AV.worldDefs[w.id]), landmarks: w.landmarks || [], artRefs: w.art_refs || [], hasThumb: !!w.thumb }))
    .concat(Object.keys(AV.worldDefs || {}).filter(id => !(AV.WORLDS_DATA || []).some(w => w.id === id)).map(id => ({ id, name: id, roadmapNo: null, identity: '', music: '', status: 'playable', playable: true, landmarks: [], artRefs: [], hasThumb: false })));
}
function exportNpcs(AV) {
  const out = {};
  for (const [id, n] of Object.entries(AV.NPCS || {})) {
    if (!n || typeof n !== 'object') continue;
    out[id] = { id, name: n.name || id, title: isPair(n.title) ? { en: n.title[0], es: n.title[1] } : (n.title || null), color: n.col || null,
      persona: typeof n.persona === 'string' ? n.persona : null,
      look: n.look ? Object.fromEntries(Object.entries(n.look).map(([k, v]) => [k, typeof v === 'number' ? hex(v) : clean(v)])) : null,
      greet: sampleLines(n.greet), barks: sampleLines(n.barks), fallback: sampleLines(n.fallback),
      topics: (Array.isArray(n.topics) ? n.topics : []).map(t => ({ id: t.id, keywords: t.kw || [], lines: sampleLines(t.say) })) };
  }
  return { common: clean(AV.NPC_COMMON) || [], npcs: out };
}
function exportMissions(AV) {
  const defs = (AV.mis && AV.mis.defs) || {};
  return Object.values(defs).map(d => ({ id: d.id, world: d.w, cat: d.cat, giver: typeof d.giver === 'string' ? d.giver : 'board', repeat: !!d.repeat, after: d.after || [],
    title: isPair(d.title) ? { en: d.title[0], es: d.title[1] } : d.title, blurb: isPair(d.blurb) ? { en: d.blurb[0], es: d.blurb[1] } : d.blurb ?? null,
    offer: d.offer && isPair(d.offer.say) ? { en: d.offer.say[0], es: d.offer.say[1] } : null,
    stages: (d.stages || []).map(s => clean({ kind: s.k, npc: s.npc, place: s.p, x: s.x, z: s.z, event: s.ev, item: s.item, obj: s.obj, n: s.n })),
    reward: { money: typeof (d.reward || {}).money === 'number' ? d.reward.money : 'dynamic', rep: (d.reward || {}).rep ?? null, items: clean((d.reward || {}).items) ?? null } }))
    .sort((a, b) => (a.world + a.id).localeCompare(b.world + b.id));
}
function exportItems(AV) {
  const items = {};
  for (const [id, it] of Object.entries(AV.ITEMS || {})) { const c = clean(it); c.col = hex(it.col); items[id] = c; }
  return { items, pickups: clean(AV.PICKUPS) || {} };
}
function exportWardrobe(AV) {
  const T = AV.LW && AV.LW.style && AV.LW.style.__tables ? AV.LW.style.__tables() : null;
  if (!T) return { available: false };
  const nm = v => isPair(v) ? { en: v[0], es: v[1] } : v;
  const spec = o => { const c = clean(o) || {}; for (const k of ['col', 'shoe', 'hatCol', 'topCol']) if (typeof (o || {})[k] === 'number') c[k] = hex(o[k]); return c; };
  return { available: true,
    hair: T.HAIR.map(([id, n]) => ({ id, name: nm(n) })), beards: T.BEARD.map(([id, n]) => ({ id, name: nm(n) })),
    tops: T.TOPS.map(([id, n, s, price, tag]) => ({ id, name: nm(n), spec: spec(s), price: price ?? 0, tag: tag || null })),
    bottoms: T.BOTS.map(([id, n, s, price]) => ({ id, name: nm(n), spec: spec(s), price: price ?? 0 })),
    shoes: T.FEET.map(([id, n, s, price]) => ({ id, name: nm(n), spec: spec(s), price: price ?? 0 })),
    hats: T.HATS.map(([id, n, price]) => ({ id, name: nm(n), price: price ?? 0 })), eyewear: T.EYEW.map(([id, n, price]) => ({ id, name: nm(n), price: price ?? 0 })),
    neck: T.NECK.map(([id, n, price]) => ({ id, name: nm(n), price: price ?? 0 })), ears: T.EARS.map(([id, n, price]) => ({ id, name: nm(n), price: price ?? 0 })),
    back: T.BACK.map(([id, n, price]) => ({ id, name: nm(n), price: price ?? 0 })), builds: T.BUILDS.map(([id, n, scale]) => ({ id, name: nm(n), scale })),
    presets: T.PRESETS.map(([id, n, look]) => ({ id, name: nm(n), look: spec(look) })) };
}
function exportEconomy(AV) {
  const homes = Object.entries((AV.home && AV.home.PROPS) || {}).map(([id, p]) => ({ id, world: p.w, cat: p.cat, name: isPair(p.name) ? { en: p.name[0], es: p.name[1] } : p.name,
    rent: p.rent ?? null, rentDays: p.days ?? null, price: p.price ?? null, area: p.area ?? null, starter: !!(AV.LW && (AV.LW.STARTER_HOMES || []).includes(id)),
    anchors: (p.anchor || []).filter(a => typeof a === 'string'), near: p.near || null, desc: isPair(p.desc) ? { en: p.desc[0], es: p.desc[1] } : null, room: clean(p.room) }));
  const businesses = Object.entries((AV.biz && AV.biz.LIST) || {}).map(([id, b]) => ({ id, world: b.w, name: isPair(b.name) ? { en: b.name[0], es: b.name[1] } : b.name,
    rent: b.rent ?? null, rentDays: b.days ?? null, price: b.price ?? null, footfall: b.footfall ?? null }));
  const careers = Object.entries((AV.careers && AV.careers.JOBS) || {}).map(([id, j]) => ({ id, name: isPair(j.n) ? { en: j.n[0], es: j.n[1] } : j.n,
    where: isPair(j.where) ? { en: j.where[0], es: j.where[1] } : null, rankSteps: j.steps || [], unit: isPair(j.unit) ? { en: j.unit[0], es: j.unit[1] } : null, world: j.w || null }));
  const vehicles = Object.entries((AV.veh && AV.veh.KINDS) || {}).map(([id, k]) => ({ id, name: isPair(k.n) ? { en: k.n[0], es: k.n[1] } : k.n, icon: k.icon || null,
    topSpeed: k.top ?? null, boostSpeed: k.boost ?? null, accel: k.acc ?? null, brake: k.brake ?? null, turn: k.turn ?? null, eyeHeight: k.eye ?? null,
    engine: k.engine || 'none', horn: k.horn || null, helmet: !!k.helmet, seats: k.seats ?? null }));
  return { currency: 'credits', homes, businesses, businessUpgrades: clean(AV.biz && AV.biz.UPG, 'upg') || {}, businessCosts: clean(AV.biz && AV.biz.COST) || {},
    careers, vehicles, merch: { prices: clean(AV.MERCH && AV.MERCH.prices) || {}, brands: clean(AV.MERCH && AV.MERCH.brands) || [], designs: ((AV.MERCH && AV.MERCH.designs) || []).length } };
}
function exportMedia(AV) {
  const music = Object.fromEntries(Object.entries(AV.MUSIC || {}).map(([id, m]) => [id, { name: m.name, bpm: m.bpm ?? null, shuffle: !!m.shuffle,
    tracks: (m.tracks || []).map(t => ({ title: t.title, file: t.file, laptopOnly: true })) }]));
  const films = (AV.FILMS || []).map(f => ({ id: f.id, title: f.title, file: f.file, tags: f.tags || [], aspect: f.w && f.h ? [f.w, f.h] : null, laptopOnly: true }));
  return { note: 'Metadata only. Music and films are the owner\'s laptop-only files; never copy them into the repo without the owner\'s decision.',
    music, films, placements: clean(AV.MEDIA_DATA && AV.MEDIA_DATA.placements) || [] };
}

/* ---------- per-world export ---------- */
/* 2.5-D block-out: every collider box (walls / building footprints) gets a roof height and a
   colour by casting rays straight down into the real world geometry (the browser merges static
   meshes, so per-mesh bounds are useless). Unreal spawns these as placeholder blocks until
   final art replaces them. */
/* Street-network worlds (gw_kit: Sevilla, Cádiz, Oaxaca, Chefchaouen, Rio) have almost no colliders:
   buildings are solid wherever W.surface() returns null. Rasterise that mask (2 m cells) around the
   roads/places and merge solid cells into rectangles (row runs, then identical runs stacked). */
function maskRects(W) {
  if ((W.cols || []).length >= 20 || typeof W.surface !== 'function') return [];
  const pts = (W.places || []).map(p => [p.x, p.z]);
  for (const r of W.mapRoads || []) pts.push([r[0], r[1]], [r[2], r[3]]);
  if (!pts.length) return [];
  const C = 2, pad = 30;
  const x0 = Math.floor((Math.min(...pts.map(p => p[0])) - pad) / C) * C, x1 = Math.ceil((Math.max(...pts.map(p => p[0])) + pad) / C) * C;
  const z0 = Math.floor((Math.min(...pts.map(p => p[1])) - pad) / C) * C, z1 = Math.ceil((Math.max(...pts.map(p => p[1])) + pad) / C) * C;
  const nx = Math.min(800, (x1 - x0) / C), nz = Math.min(800, (z1 - z0) / C);
  let solidCount = 0; const runsByRow = [];
  for (let j = 0; j < nz; j++) {
    const z = z0 + (j + 0.5) * C, runs = []; let start = -1;
    for (let i = 0; i <= nx; i++) {
      let solid = false; if (i < nx) { try { solid = W.surface(x0 + (i + 0.5) * C, z) == null; } catch (e) { solid = false; } }
      if (solid) solidCount++;
      if (solid && start < 0) start = i; else if (!solid && start >= 0) { runs.push([start, i]); start = -1; }
    }
    runsByRow.push(runs);
  }
  if (solidCount > nx * nz * 0.9) return [];               /* mask means "outside the map", not buildings */
  const out = [], open = new Map();                         /* key "a,b" -> first row */
  for (let j = 0; j <= nz; j++) {
    const row = j < nz ? runsByRow[j] : [], keys = new Set(row.map(r => r[0] + ',' + r[1]));
    for (const [k, j0] of open) if (!keys.has(k)) { const [a, b] = k.split(',').map(Number); out.push([x0 + a * C, x0 + b * C, z0 + j0 * C, z0 + j * C]); open.delete(k); }
    for (const k of keys) if (!open.has(k)) open.set(k, j);
  }
  return out.slice(0, 8000);
}
function blockout(AV, W) {
  const THREE = AV.__THREE, out = [];
  if (!W.group) return out;
  W.group.updateMatrixWorld(true);
  const meshes = []; W.group.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.visible && o.geometry) meshes.push(o); });
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3(), col = new THREE.Color();
  const sample = (x, z, ground) => {
    from.set(x, 120, z); ray.set(from, down); ray.far = 140;
    const hits = ray.intersectObjects(meshes, false);
    for (const h of hits) {
      if (h.point.y <= ground + 0.25) break;
      const m = Array.isArray(h.object.material) ? h.object.material[h.face && h.face.materialIndex || 0] : h.object.material;
      if (m && (m.transparent && m.opacity < 0.5)) continue;
      let c = m && m.color ? col.copy(m.color) : col.set(0xcccccc);
      const ca = h.object.geometry.attributes.color;
      if (ca && h.face && m && m.vertexColors) c = col.setRGB(ca.getX(h.face.a), ca.getY(h.face.a), ca.getZ(h.face.a));
      const map = m && m.map, src = map && map.image && typeof map.image.src === 'string' && !map.image.src.startsWith('data:') ? map.image.src.split('/').pop() : null;
      return { y: h.point.y, color: '#' + c.getHexString(), texture: map ? (map.name || src || map.userData && map.userData.key || 'texture') : null };
    }
    return null;
  };
  const rects = (W.cols || []).concat(maskRects(W));
  for (const b of rects) {
    const [x0, x1, z0, z1] = b, w = x1 - x0, d = z1 - z0;
    if (!(w > 0 && d > 0) || w * d < 0.6 || w > 400 || d > 400) continue;
    let g = 0; try { g = W.surface((x0 + x1) / 2, (z0 + z1) / 2) || 0; } catch (e) {}
    const inset = Math.min(0.3, w / 4, d / 4), pts = [[(x0 + x1) / 2, (z0 + z1) / 2], [x0 + inset, z0 + inset], [x1 - inset, z1 - inset], [x0 + inset, z1 - inset], [x1 - inset, z0 + inset]];
    let top = null, color = null, texture = null;
    for (const [x, z] of pts) { const s = sample(x, z, g); if (s && (top == null || s.y > top)) { top = s.y; color = color || s.color; } if (s && s.texture && !texture) texture = s.texture; }
    const blk = { min: [r2(x0), r2(g), r2(z0)], max: [r2(x1), r2(top != null ? Math.max(top, g + 0.5) : g + 3), r2(z1)], color, measured: top != null };
    if (texture) blk.texture = String(texture).slice(0, 80);   /* textured in the browser: colour is the texture's tint only (e.g. the Giant Hostel's pink front) */
    out.push(blk);
  }
  return out;
}
function exportWorld(AV, id, errors) {
  const before = errors.length; AV.W = null;
  try { AV.enterWorld(id, null, { instant: true }); } catch (e) { return { error: String(e.message) }; }
  const W = AV.W; if (!W || W.id !== id) return { error: 'build failed: ' + (errors.slice(before).join(' | ') || 'unknown') };
  const lbl = t => { try { const v = typeof t.label === 'function' ? t.label() : t.label; return isPair(v) ? v[0] : String(v || ''); } catch (e) { return ''; } };
  const npcPos = t => { try { return [r2(t.npc.g.position.x), r2(t.npc.g.position.z)]; } catch (e) { return [r2(t.x), r2(t.z)]; } };
  let surfaceGrid = null;
  if (typeof W.surface === 'function') {               /* coarse ground heights around the places (8 m grid) */
    const xs = (W.places || []).map(p => p.x), zs = (W.places || []).map(p => p.z);
    if (xs.length) { const x0 = Math.floor(Math.min(...xs) - 60), x1 = Math.ceil(Math.max(...xs) + 60), z0 = Math.floor(Math.min(...zs) - 60), z1 = Math.ceil(Math.max(...zs) + 60), step = 8, rows = [];
      for (let z = z0; z <= z1; z += step) { const row = []; for (let x = x0; x <= x1; x += step) { let h = 0; try { h = W.surface(x, z) || 0; } catch (e) {} row.push(r2(h)); } rows.push(row); }
      surfaceGrid = { origin: [x0, z0], step, rows }; }
  }
  const missions = AV.mis ? Object.values(AV.mis.defs).filter(d => d.w === id).map(d => d.id) : [];
  let businesses = [];
  try { businesses = AV.LW && AV.LW.bizCoverage ? AV.LW.bizCoverage().list.map(b => ({ name: isPair(b.name) ? b.name[0] : b.name, kind: b.kind, x: r2(b.x), z: r2(b.z), interactive: !!b.ok, enterable: !!b.enter })) : []; } catch (e) {}
  return {
    format: 'apeverse-world/1', shared: FORMAT, world: id, name: (AV.worldMeta(id) || {}).name || id,
    frame: { units: 'm', handedness: 'right', up: '+Y', yawZero: '-Z', forward: '(-sin yaw, 0, -cos yaw)' },
    fog: W.fog || null, defaultArrival: W.defaultArrival || null,
    arrivals: clean(W.arrivals) || {}, places: (W.places || []).map(p => ({ id: p.id, name: isPair(p.name) ? { en: p.name[0], es: p.name[1] } : p.name, x: r2(p.x), z: r2(p.z), yaw: p.yaw != null ? r2(p.yaw) : 0 })),
    colliders: { boxes: (W.cols || []).map(c => [Math.min(c[0], c[1]), Math.max(c[0], c[1]), Math.min(c[2], c[3]), Math.max(c[2], c[3])].map(r2)), boxFormat: '[minX, maxX, minZ, maxZ]', circles: (W.circles || []).map(c => Array.isArray(c) ? c.map(r2) : clean(c)), circleFormat: '[x, z, r]' },
    roads: (W.mapRoads || []).map(r => r.map(r2)), roadFormat: '[x0, z0, x1, z1, width]', nav: clean(W.mapNav) || null,
    interactables: (W.T || []).map(t => ({ x: r2(t.x), z: r2(t.z), r: t.r ?? null, label: lbl(t), npc: t.npc ? t.npc.id : null, venue: t.lwVenue || null, inside: !!t.lwInside })),
    npcSpawns: (W.T || []).filter(t => t.npc).map(t => { const [x, z] = npcPos(t); return { id: t.npc.id, x, z }; }),
    missions, businesses, homes: AV.LW && AV.LW.props ? AV.LW.props(id).map(x => x.id) : [],
    surface: surfaceGrid, blockout: BLOCKOUT ? blockout(AV, W) : [],
    buildWarnings: [...new Set(errors.slice(before))].slice(0, 20),
  };
}

/* ---------- main ---------- */
function writeJson(rel, data, files) {
  const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true });
  const txt = JSON.stringify(data, null, 1) + '\n'; fs.writeFileSync(p, txt);
  files[rel.replace(/\\/g, '/')] = { bytes: Buffer.byteLength(txt), sha256: crypto.createHash('sha256').update(txt).digest('hex') };
}
function main() {
  const t0 = Date.now();
  log(`[export] root ${ROOT}`);
  const { win, AV, report, errors } = loadGame();
  if (!AV) { log('[export] FAILED: the game did not define window.AV'); process.exit(2); }
  log(`[export] scripts loaded ${report.loaded}/${report.total}; missing ${report.missing.length}; failed ${report.failed.length}`);
  report.failed.forEach(f => log('   failed: ' + f));
  const files = {};
  const worldsCat = exportWorldsCatalog(AV), npcs = exportNpcs(AV), missions = exportMissions(AV), items = exportItems(AV);
  const wardrobe = exportWardrobe(AV), economy = exportEconomy(AV), media = exportMedia(AV);
  writeJson('catalog/worlds.json', { format: FORMAT, worlds: worldsCat }, files);
  writeJson('catalog/npcs.json', { format: FORMAT, ...npcs }, files);
  writeJson('catalog/missions.json', { format: FORMAT, missions }, files);
  writeJson('catalog/items.json', { format: FORMAT, ...items }, files);
  writeJson('catalog/wardrobe.json', { format: FORMAT, ...wardrobe }, files);
  writeJson('catalog/economy.json', { format: FORMAT, ...economy }, files);
  writeJson('catalog/media.json', { format: FORMAT, ...media }, files);
  const want = WORLDS_ARG === 'all' ? Object.keys(AV.worldDefs || {}) : WORLDS_ARG.split(',').map(s => s.trim()).filter(Boolean);
  const worldResults = {};
  for (const id of want) {
    /* A fresh sandbox per world, so a world's export never depends on which worlds ran before it. */
    const t = Date.now(), fresh = want.length > 1 ? loadGame() : { AV, errors }, w = exportWorld(fresh.AV, id, fresh.errors);
    if (w.error) { worldResults[id] = { ok: false, error: w.error }; log(`[export] world ${id}: FAILED ${w.error}`); continue; }
    writeJson(`worlds/${id}.json`, w, files);
    worldResults[id] = { ok: true, places: w.places.length, colliders: w.colliders.boxes.length, roads: w.roads.length, interactables: w.interactables.length, npcSpawns: w.npcSpawns.length, blockout: w.blockout.length, warnings: w.buildWarnings.length };
    log(`[export] world ${id}: ${w.places.length} places, ${w.colliders.boxes.length} boxes, ${w.roads.length} roads, ${w.npcSpawns.length} NPC spawns, ${w.blockout.length} blockout meshes (${Date.now() - t} ms)`);
  }
  let commit = null; try { commit = execSync('git rev-parse HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) {}
  const manifest = { format: FORMAT, generator: 'tools/desktop/export_shared.mjs', sourceCommit: commit, generatedAt: new Date().toISOString(),
    scripts: { loaded: report.loaded, total: report.total, missing: report.missing, failed: report.failed },
    counts: { worlds: worldsCat.length, playableWorlds: worldsCat.filter(w => w.playable).length, npcs: Object.keys(npcs.npcs).length, missions: missions.length,
      items: Object.keys(items.items).length, wardrobeTops: wardrobe.tops ? wardrobe.tops.length : 0, homes: economy.homes.length, careers: economy.careers.length, vehicleKinds: economy.vehicles.length },
    worlds: worldResults, files };
  const mp = path.join(OUT, 'manifest.json'); fs.writeFileSync(mp, JSON.stringify(manifest, null, 1) + '\n');
  const okWorlds = Object.values(worldResults).filter(w => w.ok).length;
  log(`[export] done in ${((Date.now() - t0) / 1000).toFixed(1)} s -> ${OUT} (${Object.keys(files).length + 1} files; worlds ok ${okWorlds}/${want.length})`);
  process.exit(okWorlds === want.length ? 0 : 1);
}
main();
