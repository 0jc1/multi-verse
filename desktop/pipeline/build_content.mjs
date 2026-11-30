#!/usr/bin/env node
/* APEVERSE DESKTOP - step 2 of the content pipeline: browser exports -> Godot content folder.
   Input : desktop/exports/{shared.json, <world>.world.json, <world>.static.glb}   (from run_export.ps1 / suite_export.js)
           fallback: the 3.0 Babylon branch's earlier exports (apeverse-babylon-wt/exports/ape_town.*) when a world has no fresh export.
   Output: desktop/godot/content/
             manifest.json                        worlds, sources, sizes, git commit of the browser build
             shared.json                          items, music playlists, NPC personas/looks, vehicles, worlds, save schema
             worlds/<id>/world.json               places, colliders, interactables, NPCs, missions, dialogue, businesses, homes, height field
             worlds/<id>/static.glb               baked static world (hard link, not in git)
             music/<file>.mp3                     tracks of every playlist a world uses (hard links, not in git)
   Never writes anything outside desktop/. Re-runnable: unchanged files are skipped. */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { execSync } from 'node:child_process';
import vm from 'node:vm';
import { extractInstances } from './glb_instances.mjs';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const exp = path.join(root, 'desktop', 'exports');
const out = path.join(root, 'desktop', 'godot', 'content');
const fallback = path.resolve(root, '..', 'apeverse-babylon-wt', 'exports');
fs.mkdirSync(path.join(out, 'worlds'), { recursive: true });
fs.mkdirSync(path.join(out, 'music'), { recursive: true });

const log = [];
const link = (src, dst) => {           /* hard link (same drive, zero copy); copy when linking fails */
  if (fs.existsSync(dst)) { const a = fs.statSync(src), b = fs.statSync(dst); if (a.size === b.size && (a.ino === b.ino || a.mtimeMs <= b.mtimeMs)) return 'same'; fs.rmSync(dst) }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  try { fs.linkSync(src, dst); return 'link' } catch (e) { fs.copyFileSync(src, dst); return 'copy' }
};

/* ---------- shared catalogues: fresh export, else evaluate the browser's pure data files directly ---------- */
let shared;
if (fs.existsSync(path.join(exp, 'shared.json'))) { shared = JSON.parse(fs.readFileSync(path.join(exp, 'shared.json'), 'utf8')); log.push('shared: browser export') }
else {
  const sb = { window: {}, console }; sb.window.AV = {}; sb.AV = sb.window.AV; vm.createContext(sb);
  for (const f of ['data/items.js', 'data/music.js', 'data/npcs.js', 'data/worlds.js']) { try { vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sb, { filename: f }) } catch (e) { log.push('data eval failed ' + f + ': ' + e.message) } }
  const AV = sb.AV, strip = o => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'function' ? undefined : (k === 'thumb' ? undefined : v)));
  shared = { format: 'apeverse-shared/1', source: 'data/*.js (node evaluation)', items: strip(AV.ITEMS || {}), music: strip(AV.MUSIC || {}),
    npcs: Object.fromEntries(Object.entries(AV.NPCS || {}).map(([id, n]) => [id, { name: n.name, title: Array.isArray(n.title) ? { en: n.title[0], es: n.title[1] } : n.title, look: n.look || null, persona: typeof n.persona === 'string' ? n.persona.slice(0, 600) : null }])),
    worlds: (AV.WORLDS_DATA || []).map(w => ({ id: w.id, name: w.name, core_identity: w.core_identity, music_identity: w.music_identity, status: w.status, landmarks: w.landmarks })) };
  log.push('shared: evaluated data/*.js');
}
fs.writeFileSync(path.join(out, 'shared.json'), JSON.stringify(shared));

/* ---------- worlds ---------- */
const worlds = [];
const ids = new Set(['ape_town', 'chiang_mai']);
for (const f of fs.existsSync(exp) ? fs.readdirSync(exp) : []) { const m = f.match(/^(.+)\.world\.json$/); if (m) ids.add(m[1]) }
for (const id of ids) {
  const cand = [[path.join(exp, id + '.world.json'), path.join(exp, id + '.static.glb'), 'desktop export'], [path.join(fallback, id + '.world.json'), path.join(fallback, id + '.glb'), '3.0 Babylon export (2026-11-28)']];
  const src = cand.find(([j, g]) => fs.existsSync(j) && fs.existsSync(g));
  if (!src) { log.push(id + ': no export yet'); continue }
  const [j, g, from] = src, dir = path.join(out, 'worlds', id); fs.mkdirSync(dir, { recursive: true });
  const w = JSON.parse(fs.readFileSync(j, 'utf8'));
  /* music: the playlist the world uses (+ everything when the world has none) */
  const pl = (w.music && w.music.playlist) || (id === 'ape_town' ? 'ape_town' : id);
  w.desktop = { playlist: pl, from, glbBytes: fs.statSync(g).size };
  fs.writeFileSync(path.join(dir, 'world.json'), JSON.stringify(w));
  const how = link(g, path.join(dir, 'static.glb'));
  /* media surfaces: positions from <id>.media.json, images hard-linked into worlds/<id>/media */
  const mj = path.join(path.dirname(j), id + '.media.json');
  if (fs.existsSync(mj)) { const media = JSON.parse(fs.readFileSync(mj, 'utf8')); let imgs = 0;
    for (const f of [...media.frames.map(x => x.image), ...media.screens.flatMap(x => x.images.map(i => i.file)), ...(media.signImages || [])]) { if (!f) continue; const src = path.join(path.dirname(j), f); if (fs.existsSync(src)) { link(src, path.join(dir, 'media', f)); imgs++ } }
    fs.writeFileSync(path.join(dir, 'media.json'), JSON.stringify(media)); w.desktop.media = { frames: media.frames.length, screens: media.screens.length, signs: (media.signs || []).length, images: imgs } }
  const inst = extractInstances(g); fs.writeFileSync(path.join(dir, 'instances.json'), JSON.stringify(inst));
  w.desktop.instancedNodes = inst.length; w.desktop.instances = inst.reduce((a, x) => a + x.n, 0);
  worlds.push({ id, name: w.name, from, playlist: pl, places: (w.places || []).length, npcs: (w.npcs || []).length, missions: (w.missions || []).length, interactables: (w.interactables || []).length, heightfield: !!w.heightfield, instancedNodes: w.desktop.instancedNodes, media: w.desktop.media, instances: w.desktop.instances, glbMB: +(fs.statSync(g).size / 1048576).toFixed(1), glb: how });
}

/* ---------- music: hard-link every track listed in the playlists ---------- */
let tracks = 0, missing = 0;
for (const [key, p] of Object.entries(shared.music || {})) for (const t of (p.tracks || [])) {
  const file = typeof t === 'string' ? t : (t.file || t.src); if (!file) continue;
  const src = path.join(root, file.replace(/^\.?\//, '')); if (!fs.existsSync(src)) { missing++; continue }
  link(src, path.join(out, 'music', key, path.basename(src))); tracks++;
}

let commit = ''; try { commit = execSync('git rev-parse --short HEAD', { cwd: root }).toString().trim() } catch (e) { }
const manifest = { format: 'apeverse-desktop-content/1', builtAt: new Date().toISOString(), browserCommit: commit, worlds, music: { tracks, missing }, log };
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 1));
console.log(JSON.stringify(manifest, null, 1));
