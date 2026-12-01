#!/usr/bin/env node
/* APEVERSE G4 - fetch_g4.mjs : download the CC0 Poly Haven PBR surface sets used by js/g4_surface.js (albedo + OpenGL normal + roughness,
   1k JPG) into assets/g4/tex/, and write assets/g4/manifest.json + assets/g4/LICENSES.md.
   Poly Haven assets are CC0 1.0 (public domain): no attribution required, credited anyway. Re-runnable: files already present are skipped.
   node tools/assets/fetch_g4.mjs  (Node >= 18, no npm packages) */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(ROOT, 'assets/g4');
/* surface role -> Poly Haven texture id.  Roles are what g4_surface.js asks for; worlds choose roles by material colour / orientation. */
export const SURF = {
  asphalt: 'asphalt_02', pave: 'pavement_02', plaster: 'beige_wall_001', oldplaster: 'damaged_plaster', brick: 'castle_brick_02_red',
  wood: 'brown_planks_05', tile: 'clay_roof_tiles_03', metal: 'corrugated_iron_02', concrete: 'brushed_concrete', grass: 'sparse_grass',
  dirt: 'brown_mud_leaves_01', stone: 'granite_tile', cobble: 'cobblestone_floor_08', shutter: 'painted_metal_shutter' };
const get = async (u, tries = 3) => { for (let i = 0; i < tries; i++) { try { const r = await fetch(u, { headers: { 'User-Agent': 'apeverse-asset-fetch/1.0' } }); if (!r.ok) throw new Error(r.status + ' ' + u); return r } catch (e) { if (i === tries - 1) throw e; await new Promise(r => setTimeout(r, 1500)) } } };
async function save(url, file) { if (fs.existsSync(file) && fs.statSync(file).size > 0) return 0; fs.mkdirSync(path.dirname(file), { recursive: true }); const b = Buffer.from(await (await get(url)).arrayBuffer()); fs.writeFileSync(file, b); return b.length }
const man = { source: 'https://polyhaven.com', license: 'CC0 1.0 (public domain)', res: '1k', fetched: new Date().toISOString(), surfaces: {} }; let bytes = 0;
for (const [role, id] of Object.entries(SURF)) {
  try { const info = await (await get('https://api.polyhaven.com/info/' + id)).json(), files = await (await get('https://api.polyhaven.com/files/' + id)).json(), o = { id, name: info.name, authors: Object.keys(info.authors || {}), page: 'https://polyhaven.com/a/' + id, scale_m: info.dimensions ? +(info.dimensions[0] / 1000).toFixed(2) : null };
    for (const [k, key] of [['diff', 'Diffuse'], ['nor', 'nor_gl'], ['rough', 'Rough']]) { const f = files[key] && files[key]['1k'] && files[key]['1k'].jpg; if (!f) continue; const rel = 'tex/' + id + '_' + k + '_1k.jpg'; bytes += await save(f.url, path.join(OUT, rel)); o[k] = 'assets/g4/' + rel }
    man.surfaces[role] = o; console.log('ok', role, id) } catch (e) { console.warn('FAILED', role, id, e.message) } }
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(man, null, 1));
fs.writeFileSync(path.join(OUT, 'LICENSES.md'), '# G4 surface textures (CC0)\n\nAll textures in `assets/g4/tex/` come from https://polyhaven.com and are released under **CC0 1.0** (public domain). Attribution is not required; credited here anyway.\nFetched ' + man.fetched + ' at 1k by `tools/assets/fetch_g4.mjs` (not stored in git: run the script to restore them).\n\n| Role | Texture | Authors | Page |\n|---|---|---|---|\n' +
  Object.entries(man.surfaces).map(([r, t]) => `| ${r} | ${t.name} (\`${t.id}\`) | ${t.authors.join(', ')} | ${t.page} |`).join('\n') + '\n');
console.log('done:', Object.keys(man.surfaces).length, 'surfaces,', (bytes / 1048576).toFixed(1), 'MB downloaded');
