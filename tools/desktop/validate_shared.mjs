#!/usr/bin/env node
/* Validates an apeverse-shared/1 export (no dependencies).
 *   node tools/desktop/validate_shared.mjs [shared/export]
 * Checks: manifest hashes, required fields and types, cross-references (mission giver -> NPC,
 * mission/home -> world, world places/arrivals present, collider/road tuple shapes).
 * Exit 0 = valid (warnings allowed), 1 = errors. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.resolve(process.argv[2] || path.join(HERE, '..', '..', 'shared', 'export'));
const errors = [], warnings = [];
const err = m => errors.push(m), warn = m => warnings.push(m);
const read = rel => { const p = path.join(DIR, rel); if (!fs.existsSync(p)) { err(`missing ${rel}`); return null; } try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { err(`${rel}: bad JSON ${e.message}`); return null; } };
const isText = v => typeof v === 'string' || (v && typeof v.en === 'string');
const num = v => typeof v === 'number' && Number.isFinite(v);

const man = read('manifest.json');
if (!man) { console.log('FAIL: no manifest'); process.exit(1); }
if (man.format !== 'apeverse-shared/1') err(`manifest.format is ${man.format}`);
for (const [rel, f] of Object.entries(man.files || {})) {
  const p = path.join(DIR, rel); if (!fs.existsSync(p)) { err(`manifest lists missing file ${rel}`); continue; }
  const h = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); if (h !== f.sha256) err(`${rel}: sha256 mismatch (edited by hand?)`);
}
const worlds = read('catalog/worlds.json'), npcs = read('catalog/npcs.json'), mis = read('catalog/missions.json'), eco = read('catalog/economy.json');
read('catalog/items.json'); read('catalog/wardrobe.json'); read('catalog/media.json');
const worldIds = new Set((worlds?.worlds || []).map(w => w.id)), npcIds = new Set(Object.keys(npcs?.npcs || {}));
for (const w of worlds?.worlds || []) { if (!w.id || !isText(w.name)) err(`world entry without id/name: ${JSON.stringify(w).slice(0, 80)}`); }
for (const [id, n] of Object.entries(npcs?.npcs || {})) { if (!n.name) err(`npc ${id}: no name`); if (!n.greet.length && !n.barks.length) warn(`npc ${id}: no sampled lines`); }
for (const m of mis?.missions || []) {
  if (!m.id || !isText(m.title)) err(`mission without id/title: ${m.id}`);
  if (!worldIds.has(m.world)) err(`mission ${m.id}: unknown world ${m.world}`);
  if (m.giver !== 'board' && !npcIds.has(m.giver)) warn(`mission ${m.id}: giver ${m.giver} not in npcs.json`);
  if (!Array.isArray(m.stages) || !m.stages.length) err(`mission ${m.id}: no stages`);
}
for (const h of eco?.homes || []) { if (!worldIds.has(h.world)) warn(`home ${h.id}: world ${h.world} is not in this build`); if (!num(h.price) && !num(h.rent)) warn(`home ${h.id}: no price or rent`); }
for (const v of eco?.vehicles || []) if (!num(v.topSpeed)) err(`vehicle ${v.id}: no topSpeed`);
for (const [id, r] of Object.entries(man.worlds || {})) {
  if (!r.ok) { err(`world ${id}: export failed (${r.error})`); continue; }
  const w = read(`worlds/${id}.json`); if (!w) continue;
  if (w.format !== 'apeverse-world/1' || w.world !== id) err(`worlds/${id}.json: wrong format/id`);
  if (!w.places.length) warn(`world ${id}: no places`);
  if (!Object.keys(w.arrivals || {}).length) err(`world ${id}: no arrivals`);
  for (const p of w.places) if (!p.id || !num(p.x) || !num(p.z)) err(`world ${id}: bad place ${JSON.stringify(p).slice(0, 60)}`);
  for (const b of w.colliders.boxes) if (b.length !== 4 || !b.every(num) || b[0] > b[1] || b[2] > b[3]) { err(`world ${id}: bad collider ${JSON.stringify(b)}`); break; }
  for (const rd of w.roads) if (rd.length < 5 || !rd.every(num)) { err(`world ${id}: bad road ${JSON.stringify(rd)}`); break; }
  for (const s of w.npcSpawns) if (!npcIds.has(s.id)) warn(`world ${id}: spawn of unknown npc ${s.id}`);
  for (const b of w.blockout) if (!(b.max[0] >= b.min[0] && b.max[1] >= b.min[1] && b.max[2] >= b.min[2])) { err(`world ${id}: inverted blockout box`); break; }
}
const c = man.counts || {};
console.log(`apeverse-shared/1 @ ${DIR}`);
console.log(`  source ${man.sourceCommit || '?'}  generated ${man.generatedAt}`);
console.log(`  ${c.worlds} worlds (${c.playableWorlds} playable, ${Object.values(man.worlds || {}).filter(w => w.ok).length} exported), ${c.npcs} NPCs, ${c.missions} missions, ${c.items} items, ${c.wardrobeTops} tops, ${c.homes} homes, ${c.vehicleKinds} vehicle kinds`);
warnings.slice(0, 25).forEach(w => console.log('  warn: ' + w)); if (warnings.length > 25) console.log(`  … ${warnings.length - 25} more warnings`);
errors.forEach(e => console.log('  ERROR: ' + e));
console.log(errors.length ? `FAIL (${errors.length} errors, ${warnings.length} warnings)` : `OK (${warnings.length} warnings)`);
process.exit(errors.length ? 1 : 0);
