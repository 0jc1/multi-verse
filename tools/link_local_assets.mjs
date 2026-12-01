#!/usr/bin/env node
/* APEVERSE 5.0 - bring the owner's local-only media into THIS checkout WITHOUT copying anything.
   Every file becomes an NTFS/ext HARD LINK (same bytes on disk, zero extra space). Deleting a link never touches the original.
   Never overwrites: a path that already exists is left alone. Never copies: on a cross-drive error it stops and says so.

     node tools/link_local_assets.mjs --from "<another checkout>"     hard-link its git-ignored files under assets/ that are missing here
     node tools/link_local_assets.mjs --library ["<media root>"]      hard-link the owner's media library into assets/library/
                                                                       (default: APEVERSE_MEDIA env var, else <Desktop>/apeverse, OneDrive Desktop too)
     add --dry to only report.                                                                                                                */
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), argv = process.argv.slice(2);
const opt = k => { const i = argv.indexOf('--' + k); return i < 0 ? undefined : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true) };
const DRY = !!opt('dry'), MEDIA_EXT = /\.(mp4|m4v|webm|mov|mkv|mp3|wav|flac|ogg|m4a|aac|png|jpe?g|webp|gif|glb|gltf|bin|hdr|exr|ktx2|json|txt|srt|vtt)$/i;
let made = 0, kept = 0, failed = 0;
function link(src, dst) {
  if (fs.existsSync(dst)) { kept++; return }
  if (DRY) { made++; console.log('would link ' + path.relative(ROOT, dst)); return }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  try { fs.linkSync(src, dst); made++ } catch (e) { failed++; console.error('Could not hard-link (' + e.code + ') ' + src + ' - nothing copied.') }
}
function walk(dir, fn) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p, fn); else if (e.isFile()) fn(p) } }
function desktopCandidates() {
  const c = [], h = os.homedir(); if (process.env.APEVERSE_MEDIA) c.push(process.env.APEVERSE_MEDIA);
  if (process.platform === 'win32') try { c.push(path.join(execFileSync('powershell', ['-NoProfile', '-Command', "[Environment]::GetFolderPath('Desktop')"]).toString().trim(), 'apeverse')) } catch (e) { }
  c.push(path.join(h, 'Desktop', 'apeverse'), path.join(h, 'OneDrive', 'Desktop', 'apeverse')); return c
}
const from = opt('from');
if (typeof from === 'string') {
  const src = path.resolve(from); if (!fs.existsSync(path.join(src, 'assets'))) { console.error('No assets/ in ' + src); process.exit(1) }
  /* only git-IGNORED files: tracked files are already here through git */
  const ign = execFileSync('git', ['-C', src, 'ls-files', '--others', '--ignored', '--exclude-standard', '--', 'assets']).toString().split('\n').filter(Boolean);
  for (const rel of ign) { if (!MEDIA_EXT.test(rel)) continue; link(path.join(src, rel), path.join(ROOT, rel)) }
  console.log(`from ${src}: ${made} linked, ${kept} already present, ${failed} failed`);
}
const lib = opt('library');
if (lib) {
  const src = typeof lib === 'string' ? path.resolve(lib) : desktopCandidates().find(p => fs.existsSync(p));
  if (!src || !fs.existsSync(src)) { console.error('Media library not found. Pass --library "<path>" or set APEVERSE_MEDIA. The game still runs without it.'); process.exit(1) }
  const dst = path.join(ROOT, 'assets', 'library'); made = kept = failed = 0;
  walk(src, f => { if (MEDIA_EXT.test(f)) link(f, path.join(dst, path.relative(src, f))) });
  console.log(`library ${src} -> assets/library: ${made} linked, ${kept} already present, ${failed} failed`);
}
if (!from && !lib) console.log('Nothing to do: pass --from "<checkout>" and/or --library ["<path>"]');
process.exit(failed ? 1 : 0);
