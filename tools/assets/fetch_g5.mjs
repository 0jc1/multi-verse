#!/usr/bin/env node
/* APEVERSE 5.0 G5 - fetch_g5.mjs : re-download the FREE CC0 packs used by G5 into assets/models/g5/ (git-ignored).
   Owner approved downloading free packs on 2026-12-01 ("download any free pack that will help you", nothing purchased).
     - Kenney Car Kit 3.1 (CC0)                          kenney.nl free download link (no donation)
     - Quaternius Universal Animation Library, Standard  (CC0)  opengameart.org mirror
     - Quaternius Universal Animation Library 2, Standard (CC0) opengameart.org mirror
     - Quaternius Universal Base Characters, Standard    (CC0)  itch.io free ("no thanks, just take me to the downloads")
   Only the free Standard files are fetched; the paid Pro / Source tiers are never requested.
   Needs Node >= 22 and a `tar` that reads zip (Windows 10+ bsdtar, macOS, most Linux). Archives are extracted in a temp folder and only
   the files G5 uses are copied. Usage: node tools/assets/fetch_g5.mjs */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(ROOT, 'assets/models/g5'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'g5fetch-'));
const UA = { 'User-Agent': 'Mozilla/5.0 (Apeverse asset fetch)' }, jar = {};
const cookies = h => { for (const c of h.getSetCookie ? h.getSetCookie() : []) { const [kv] = c.split(';'); const i = kv.indexOf('='); jar[kv.slice(0, i)] = kv.slice(i + 1) } };
const hdr = extra => Object.assign({}, UA, { Cookie: Object.entries(jar).map(([k, v]) => k + '=' + v).join('; ') }, extra || {});
async function get(u, extra, opt) { const r = await fetch(u, Object.assign({ headers: hdr(extra), redirect: 'follow' }, opt || {})); cookies(r.headers); if (!r.ok) throw new Error(u + ' -> ' + r.status); return r }
async function save(u, file, extra) { const r = await get(u, extra); const b = Buffer.from(await r.arrayBuffer()); fs.writeFileSync(file, b); console.log('  saved', path.basename(file), (b.length / 1e6).toFixed(1), 'MB'); return file }
const unzip = (zip, dir) => { fs.mkdirSync(dir, { recursive: true }); execFileSync('tar', ['-xf', zip, '-C', dir]); return dir };
const find = (dir, re) => { const out = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (re.test(p.replace(/\\/g, '/'))) out.push(p) } })(dir); return out };
const copy = (files, to, rename) => { fs.mkdirSync(to, { recursive: true }); for (const f of files) fs.copyFileSync(f, path.join(to, rename ? rename(path.basename(f)) : path.basename(f))) };
const csrf = html => (html.match(/name="csrf_token" value="([^"]+)"/) || [])[1];
async function itchFree(slug, file) {   /* the same calls itch.io's own page makes for a $0 download */
  const P = 'https://quaternius.itch.io/' + slug, h1 = await (await get(P)).text();
  const d = await (await get(P + '/download_url', { Referer: P, 'X-Requested-With': 'XMLHttpRequest', 'Content-Type': 'application/x-www-form-urlencoded' }, { method: 'POST', body: 'csrf_token=' + encodeURIComponent(csrf(h1)) })).json();
  const h2 = await (await get(d.url, { Referer: P })).text(), up = (h2.match(/data-upload_id="(\d+)"/) || [])[1]; if (!up) throw new Error(slug + ': no free upload');
  const f = await (await get(P + '/file/' + up + '?source=game_download&after_download_lightbox=1&as_props=1', { Referer: d.url, 'X-Requested-With': 'XMLHttpRequest', 'Content-Type': 'application/x-www-form-urlencoded' }, { method: 'POST', body: 'csrf_token=' + encodeURIComponent(csrf(h2)) })).json();
  if (!f.url) throw new Error(slug + ': ' + JSON.stringify(f.errors || f)); return save(f.url, file) }
console.log('G5 free packs ->', OUT);
/* Kenney Car Kit */
{ console.log('Kenney Car Kit'); await get('https://kenney.nl/assets/car-kit'); const j = await (await get('https://kenney.nl/download-link/6173736574732f6361722d6b6974', { Referer: 'https://kenney.nl/assets/car-kit' })).json(); const z = await save(j.url, path.join(TMP, 'carkit.zip')), x = unzip(z, path.join(TMP, 'carkit'));
  copy(find(x, /GLB format\/[^/]+\.glb$/), path.join(OUT, 'kenney_car_kit')); copy(find(x, /License\.txt$/), path.join(OUT, 'kenney_car_kit')) }
/* UAL 1 + 2 (OpenGameArt mirrors of the free Standard tier) */
{ console.log('Universal Animation Library'); const x = unzip(await save('https://opengameart.org/sites/default/files/universal_animation_librarystandard.zip', path.join(TMP, 'ual1.zip')), path.join(TMP, 'ual1'));
  copy(find(x, /Godot\/AnimationLibrary_Godot_Standard\.glb$/), path.join(OUT, 'quaternius_ual'), () => 'UAL1_Standard.glb'); copy(find(x, /License\.txt$/).slice(0, 1), path.join(OUT, 'quaternius_ual')) }
{ console.log('Universal Animation Library 2'); const x = unzip(await save('https://opengameart.org/sites/default/files/universal_animation_library_2standard.zip', path.join(TMP, 'ual2.zip')), path.join(TMP, 'ual2'));
  copy(find(x, /Unreal-Godot\/(UAL2_Standard|Mannequin_F)\.glb$/), path.join(OUT, 'quaternius_ual2')); copy(find(x, /License\.txt$/).slice(0, 1), path.join(OUT, 'quaternius_ual2')) }
/* Universal Base Characters (itch.io, free Standard file only) */
{ console.log('Universal Base Characters'); const x = unzip(await itchFree('universal-base-characters', path.join(TMP, 'ubc.zip')), path.join(TMP, 'ubc')), B = path.join(OUT, 'quaternius_base_chars');
  copy(find(x, /Base Characters\/Godot - UE\/[^/]+$/), B); copy(find(x, /Base Characters\/Textures\/[^/]+\.png$/), B); copy(find(x, /Rigged to Head Bone\/glTF[^/]*\/[^/]+$/), path.join(B, 'hair')); copy(find(x, /Hairstyles\/Textures\/[^/]+\.png$/), path.join(B, 'hair'));
  copy(find(x, /License_Standard\.txt$/), B, () => 'License.txt');
  /* the body glTFs reference two "_png" copies of normal maps that the pack ships under other names */
  fs.copyFileSync(path.join(B, 'T_Eye_Normal.png'), path.join(B, 'T_Eye_Normal_png.png')); fs.copyFileSync(path.join(B, 'hair', 'T_Hair_1_Normal.png'), path.join(B, 'T_Hair_1_Normal_png.png')) }
fs.rmSync(TMP, { recursive: true, force: true }); console.log('done');
