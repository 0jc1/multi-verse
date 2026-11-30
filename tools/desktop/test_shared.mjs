#!/usr/bin/env node
/* Checks for the shared data + the Unreal coordinate conversion (mirrors FApeCoords in
   unreal/.../ApeverseWorldData/Public/ApeCoords.h; keep the two in step).
     node tools/desktop/test_shared.mjs      -> exit 0 when every check passes */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(HERE, '..', '..', 'shared', 'export');
let pass = 0, fail = 0;
const check = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); };
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;

/* FApeCoords */
const toUE = (x, y, z) => [-z * 100, x * 100, y * 100];
const yawToUE = r => -r * 180 / Math.PI;
const ueFwd = deg => [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)];

/* 1. handedness: browser basis (x, y, z) -> UE; det must be -1 (RH -> LH) so nothing is mirrored */
const M = [toUE(1, 0, 0), toUE(0, 1, 0), toUE(0, 0, 1)].map(v => v.map(c => c / 100));
const det = M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
check('axis swap is a right->left-handed flip (det = -1)', near(det, -1), `det ${det}`);
/* 2. up stays up; north (-z) -> UE +X; east (+x) -> UE +Y (map orientation kept in the editor top view) */
check('browser +Y up -> UE +Z up', near(toUE(0, 1, 0)[2], 100));
check('browser north (-z) -> UE +X', near(toUE(0, 0, -1)[0], 100));
check('browser east (+x) -> UE +Y', near(toUE(1, 0, 0)[1], 100));
/* 3. yaw: browser forward (-sin y, -cos y) converted must equal UE forward at yawToUE(y) */
let yawOk = true;
for (const y of [0, 0.5, Math.PI / 2, 2, Math.PI, -1.2]) {
  const f = toUE(-Math.sin(y), 0, -Math.cos(y)).map(c => c / 100), u = ueFwd(yawToUE(y));
  if (!near(f[0], u[0], 1e-9) || !near(f[1], u[1], 1e-9)) yawOk = false;
}
check('browser yaw -> UE yaw keeps facing direction (6 angles)', yawOk);
/* 4. left turn stays left: browser yaw increases to the left; UE yaw decreases to the left */
check('positive browser turn = negative UE yaw (left)', yawToUE(0.3) < 0);

/* 5. Chiang Mai slice facts the brief relies on */
const cm = JSON.parse(fs.readFileSync(path.join(DIR, 'worlds', 'chiang_mai.json'), 'utf8'));
const P = id => cm.places.find(p => p.id === id);
for (const id of ['hostel', 'blues', 'gate', 'bazaar']) check(`chiang_mai has place "${id}"`, !!P(id));
const h = P('hostel'), b = P('blues');
if (h && b) {
  check('Giant Hostel and Big Blues face each other (yaws ~180 deg apart)', near(Math.abs(((h.yaw - b.yaw) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)), Math.PI, 0.35), `hostel ${h.yaw}, blues ${b.yaw}`);
  check('Big Blues is across the road (within 40 m)', Math.hypot(h.x - b.x, h.z - b.z) < 40, `${Math.hypot(h.x - b.x, h.z - b.z).toFixed(1)} m`);
}
const g = P('gate'), bz = P('bazaar');
if (h && g && bz) check('route order hostel -> Tha Phae Gate -> Night Bazaar runs eastward', h.x < g.x && g.x < bz.x, `x ${h.x} < ${g.x} < ${bz.x}`);
/* The brief's "pink front" is NOT in the browser data at this commit: world_chiang_mai.js builds the hostel walls
   off-white (0xf2efe8) and AV.TEX_GH (the photo textures) is not loaded by index.html. So check the building exists and
   report its colours; the pink facade is an art-pass item from assets/reference/giant_hostel (B6). */
const hostelBlocks = h ? cm.blockout.filter(k => Math.hypot((k.min[0] + k.max[0]) / 2 - h.x, (k.min[2] + k.max[2]) / 2 - h.z) < 25 && k.max[1] - k.min[1] >= 2.5) : [];
check('Giant Hostel building is in the block-out (walls >= 2.5 m within 25 m)', hostelBlocks.length > 0, `${hostelBlocks.length} blocks`);
console.log('INFO  hostel block colours: ' + [...new Set(hostelBlocks.map(k => k.color))].join(', ') + (hostelBlocks.some(k => k.texture) ? '  (textured)' : '') + '  -> pink front comes from the B6 art pass');
check('district has streets for traffic', cm.roads.length >= 10, `${cm.roads.length} segments`);
check('named NPCs spawn in the district', cm.npcSpawns.length >= 8, `${cm.npcSpawns.length}`);

/* 6. every exported world parses and has an arrival */
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
const ok = Object.entries(man.worlds).filter(([, r]) => r.ok).length;
check('all playable worlds exported', ok === Object.keys(man.worlds).length && ok >= 22, `${ok}/${Object.keys(man.worlds).length}`);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
