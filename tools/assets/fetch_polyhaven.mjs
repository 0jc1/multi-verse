#!/usr/bin/env node
/* APEVERSE 4.0 - fetch_polyhaven.mjs : download the curated CC0 Poly Haven models used by js/v4_dress.js (street props, café furniture,
   planters, plants) as 1k glTF (+ .bin + 1k jpg textures) into assets/models/polyhaven/<id>/, and write manifest.json + LICENSES.md.
   Poly Haven assets are CC0 (public domain): no attribution required, credited anyway.  Re-runnable: existing files with the right size
   are skipped.  node tools/assets/fetch_polyhaven.mjs [--res 1k]  (Node >= 18, no npm packages) */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(ROOT, 'assets/models/polyhaven');
const RES = (process.argv.includes('--res') ? process.argv[process.argv.indexOf('--res') + 1] : '1k');
/* id -> role used by the dresser (kept small: every prop is instanced, near-player only) */
export const LIST = {
  street_lamp_02: 'lamp', metal_trash_can: 'bin', utility_box_01: 'utility', utility_box_02: 'utility', exterior_aircon_unit: 'aircon',
  water_manhole_cover: 'manhole', painted_wooden_bench: 'bench', modular_street_seating: 'bench', wooden_picnic_table: 'picnic',
  outdoor_table_chair_set_01: 'cafe', bar_chair_round_01: 'barstool', plastic_monobloc_chair_01: 'chair', folding_wooden_stool: 'stool',
  planter_box_01: 'planter', planter_box_02: 'planter', potted_plant_04: 'pot', standing_chalkboard_01: 'chalkboard', WetFloorSign_01: 'sign',
  rollershutter_door: 'shutter', security_light: 'walllight', wooden_crate_01: 'crate', plastic_crate_01: 'crate', trashbag: 'trash', old_tyre: 'tyre',
  barrel_03: 'barrel', Barrel_01: 'barrel', shrub_03: 'shrub', shrub_sorrel_01: 'shrub', calathea_orbifolia_01: 'plant', anthurium_botany_01: 'plant', fern_02: 'plant',
  CoffeeCart_01: 'cart', boombox: 'music', Ukulele_01: 'instrument' };
const get = async (u, tries = 3) => { for (let i = 0; i < tries; i++) { try { const r = await fetch(u, { headers: { 'User-Agent': 'apeverse-asset-fetch/1.0' } }); if (!r.ok) throw new Error(r.status + ' ' + u); return r } catch (e) { if (i === tries - 1) throw e; await new Promise(r => setTimeout(r, 1500)) } } };
async function save(url, file, size) { if (fs.existsSync(file) && (!size || fs.statSync(file).size === size)) return 0; fs.mkdirSync(path.dirname(file), { recursive: true }); const b = Buffer.from(await (await get(url)).arrayBuffer()); fs.writeFileSync(file, b); return b.length }
const man = { source: 'https://polyhaven.com', license: 'CC0 1.0 (public domain)', res: RES, fetched: new Date().toISOString(), models: {} }; let bytes = 0;
for (const [id, role] of Object.entries(LIST)) {
  try { const info = await (await get('https://api.polyhaven.com/info/' + id)).json(), files = await (await get('https://api.polyhaven.com/files/' + id)).json();
    const g = files.gltf && (files.gltf[RES] || files.gltf['1k']); if (!g) throw new Error('no gltf'); const dir = path.join(OUT, id);
    bytes += await save(g.gltf.url, path.join(dir, id + '.gltf'), g.gltf.size); for (const [rel, f] of Object.entries(g.gltf.include || {})) bytes += await save(f.url, path.join(dir, rel), f.size);
    man.models[id] = { role, name: info.name, authors: Object.keys(info.authors || {}), polycount: info.polycount, dims_mm: info.dimensions, file: 'assets/models/polyhaven/' + id + '/' + id + '.gltf', page: 'https://polyhaven.com/a/' + id };
    console.log('ok', id, info.polycount + ' tris') } catch (e) { console.warn('FAILED', id, e.message) } }
/* surface detail textures for the Babylon world-space material pass (babylon_gfx.js "surface detail"): albedo + OpenGL normal, 1k */
export const TEX = { road: 'asphalt_02', pave: 'pavement_02', wall: 'plastered_wall_02', grass: 'sparse_grass', roof: 'clay_roof_tiles_02', stone: 'cobblestone_floor_08' };
man.textures = {};
for (const [role, id] of Object.entries(TEX)) {
  try { const info = await (await get('https://api.polyhaven.com/info/' + id)).json(), files = await (await get('https://api.polyhaven.com/files/' + id)).json(); const o = { role, name: info.name, authors: Object.keys(info.authors || {}), page: 'https://polyhaven.com/a/' + id };
    for (const [k, key] of [['diff', 'Diffuse'], ['nor', 'nor_gl']]) { const f = files[key] && files[key]['1k'] && files[key]['1k'].jpg; if (!f) continue; const rel = 'textures/' + id + '_' + k + '_1k.jpg'; bytes += await save(f.url, path.join(OUT, rel), f.size); o[k] = 'assets/models/polyhaven/' + rel }
    man.textures[role] = o; console.log('ok texture', role, id) } catch (e) { console.warn('FAILED texture', id, e.message) } }
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(man, null, 1));
fs.writeFileSync(path.join(OUT, 'LICENSES.md'), '# Poly Haven models (CC0)\n\nAll files in this folder come from https://polyhaven.com and are released under **CC0 1.0** (public domain). Attribution is not required; credited here anyway.\nFetched ' + man.fetched + ' at ' + RES + ' by `tools/assets/fetch_polyhaven.mjs`.\n\n| Model | Authors | Triangles | Page |\n|---|---|---|---|\n' +
  Object.entries(man.models).map(([id, m]) => `| ${m.name} (\`${id}\`) | ${m.authors.join(', ')} | ${m.polycount} | ${m.page} |`).join('\n') +
  '\n\n## Textures (CC0)\n\n| Role | Texture | Authors | Page |\n|---|---|---|---|\n' + Object.entries(man.textures).map(([r, t]) => `| ${r} | ${t.name} | ${t.authors.join(', ')} | ${t.page} |`).join('\n') + '\n');
console.log('done:', Object.keys(man.models).length, 'models,', (bytes / 1048576).toFixed(1), 'MB downloaded');
