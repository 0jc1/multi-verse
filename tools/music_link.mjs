#!/usr/bin/env node
/* APEVERSE 4.0 music - link the owner's OG Turntablists set into this checkout WITHOUT copying it.
   Makes assets/music/og_turntablists/serato_recording_22.mp3 a HARD LINK to the owner's original recording (same bytes on disk,
   no second copy; deleting the link never touches the original). Gitignored: the recording is never committed.
     node tools/music_link.mjs [--src "C:/Users/<you>/Downloads/Serato_Recording_22_V1 (1).mp3"]
   Default source: OGT_SET env var, else the owner's Downloads file. Idempotent: an existing link to the same file is kept.
   A hard link needs the same drive; on another drive it stops and says so (it never falls back to copying). */
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), argv = process.argv.slice(2), i = argv.indexOf('--src');
const src = path.resolve(i >= 0 ? argv[i + 1] : process.env.OGT_SET || path.join(os.homedir(), 'Downloads', 'Serato_Recording_22_V1 (1).mp3'));
const dst = path.join(ROOT, 'assets', 'music', 'og_turntablists', 'serato_recording_22.mp3');
if (!fs.existsSync(src)) { console.error('Recording not found: ' + src + '\nThe game still runs; the OG Turntablists venues stay silent.'); process.exit(1) }
fs.mkdirSync(path.dirname(dst), { recursive: true });
if (fs.existsSync(dst)) { const a = fs.statSync(src, { bigint: true }), b = fs.statSync(dst, { bigint: true }); if (a.ino === b.ino && a.dev === b.dev) { console.log('Already linked (same file, ' + a.nlink + ' names): ' + dst); process.exit(0) } console.error('A different file is already at ' + dst + ' - left untouched.'); process.exit(1) }
try { fs.linkSync(src, dst); console.log('Hard-linked (no copy): ' + dst + ' -> ' + src) } catch (e) { console.error('Could not hard-link (' + e.code + '). Same drive needed. Nothing was copied.'); process.exit(1) }
