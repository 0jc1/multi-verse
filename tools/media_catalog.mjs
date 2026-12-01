#!/usr/bin/env node
/* APEVERSE 5.0 - tools/media_catalog.mjs : a reusable catalogue of the owner's audiovisual library.
   Reads (never writes) every media file under assets/library/ (hard links to Desktop\apeverse, see tools/link_local_assets.mjs)
   plus the media the game already uses (assets/media, assets/music), and writes:
     data/media_catalog.js        AV.CATALOG  - metadata only (no media bytes): id, title, relative file, kind, duration, size,
                                                video size + codec, streaming layout, genre, placements, rights flags, duplicates
     docs/MEDIA_CATALOG_5.0.md    the same, for people
   Metadata comes from the container headers (MP4 moov/mvhd/tkhd/stsd, RIFF fmt/data, MP3 Xing/frame header); no ffmpeg needed.
   Duplicates: identical size + SHA-1 of the first and last 1 MB (hard links of one file count as one file, not a duplicate).
   usage: node tools/media_catalog.mjs */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCAN = ['assets/library', 'assets/media', 'assets/music'], EXT = /\.(mp4|m4v|mov|webm|mp3|wav|m4a)$/i;

/* ---------- container readers ---------- */
function rd(fd, pos, n) { const b = Buffer.alloc(n); const r = fs.readSync(fd, b, 0, n, pos); return b.subarray(0, r) }
function mp4(fd, size) {
  const o = { codec: [], moovFirst: null }; let pos = 0, sawMdat = false;
  while (pos + 8 <= size) {
    const h = rd(fd, pos, 16); let len = h.readUInt32BE(0); const ty = h.toString('latin1', 4, 8); let hl = 8;
    if (len === 1) { len = Number(h.readBigUInt64BE(8)); hl = 16 } else if (len === 0) len = size - pos;
    if (len < 8) break;
    if (ty === 'mdat') sawMdat = true;
    if (ty === 'moov') { o.moovFirst = !sawMdat; parseMoov(rd(fd, pos + hl, Math.min(len - hl, 64e6)), o); break }
    pos += len;
  }
  return o;
}
function boxes(b, fn) { let p = 0; while (p + 8 <= b.length) { let l = b.readUInt32BE(p); const t = b.toString('latin1', p + 4, p + 8); let hl = 8; if (l === 1) { l = Number(b.readBigUInt64BE(p + 8)); hl = 16 } if (l === 0) l = b.length - p; if (l < 8) break; fn(t, b.subarray(p + hl, p + l)); p += l } }
function parseMoov(b, o) {
  boxes(b, (t, d) => {
    if (t === 'mvhd') { const v = d[0]; const ts = v ? d.readUInt32BE(20) : d.readUInt32BE(12), du = v ? Number(d.readBigUInt64BE(24)) : d.readUInt32BE(16); o.dur = ts ? du / ts : null }
    if (t === 'trak') { const tr = {}; boxes(d, (t2, d2) => {
      if (t2 === 'tkhd') { const v = d2[0], off = v ? 88 : 76; tr.w = d2.readUInt32BE(off) / 65536; tr.h = d2.readUInt32BE(off + 4) / 65536 }
      if (t2 === 'mdia') boxes(d2, (t3, d3) => {
        if (t3 === 'hdlr') tr.type = d3.toString('latin1', 8, 12);
        if (t3 === 'minf') boxes(d3, (t4, d4) => { if (t4 === 'stbl') boxes(d4, (t5, d5) => { if (t5 === 'stsd' && d5.length > 16) tr.fourcc = d5.toString('latin1', 12, 16) }) });
      }) });
      if (tr.type === 'vide') { o.w = Math.round(tr.w); o.h = Math.round(tr.h); o.vcodec = tr.fourcc } if (tr.type === 'soun') o.acodec = tr.fourcc }
  });
}
function wav(fd, size) {
  const h = rd(fd, 0, 12); if (h.toString('latin1', 0, 4) !== 'RIFF' && h.toString('latin1', 0, 4) !== 'RF64') return {};
  let pos = 12, br = 0, ch = 0, sr = 0, bits = 0, data = 0;
  while (pos + 8 <= size) { const c = rd(fd, pos, 8), id = c.toString('latin1', 0, 4), len = c.readUInt32LE(4);
    if (id === 'fmt ') { const f = rd(fd, pos + 8, 16); ch = f.readUInt16LE(2); sr = f.readUInt32LE(4); br = f.readUInt32LE(8); bits = f.readUInt16LE(14) }
    if (id === 'data') { data = (len === 0xffffffff || pos + 8 + len > size) ? size - pos - 8 : len; break }
    pos += 8 + len + (len & 1) }
  return { dur: br ? data / br : null, sr, ch, bits, acodec: 'pcm' };
}
function mp3(fd, size) {
  let p = 0; const id3 = rd(fd, 0, 10); if (id3.toString('latin1', 0, 3) === 'ID3') p = 10 + ((id3[6] & 127) << 21 | (id3[7] & 127) << 14 | (id3[8] & 127) << 7 | (id3[9] & 127));
  const b = rd(fd, p, 8192); for (let i = 0; i + 4 < b.length; i++) { if (b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) continue;
    const ver = (b[i + 1] >> 3) & 3, lay = (b[i + 1] >> 1) & 3, bi = b[i + 2] >> 4, si = (b[i + 2] >> 2) & 3; if (ver !== 3 || lay !== 1 || bi === 0 || bi === 15 || si === 3) continue;
    const kbps = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320][bi], sr = [44100, 48000, 32000][si], mono = (b[i + 3] >> 6) === 3;
    const x = i + 4 + (mono ? 17 : 32), tag = b.toString('latin1', x, x + 4); if ((tag === 'Xing' || tag === 'Info') && (b.readUInt32BE(x + 4) & 1)) return { dur: b.readUInt32BE(x + 8) * 1152 / sr, sr, acodec: 'mp3' };
    return { dur: (size - p - i) * 8 / (kbps * 1000), sr, acodec: 'mp3', approx: true } }
  return {};
}
function probe(f) { const fd = fs.openSync(f, 'r'), size = fs.fstatSync(fd).size; try { const e = path.extname(f).toLowerCase(); return e === '.wav' ? wav(fd, size) : e === '.mp3' ? mp3(fd, size) : e === '.m4a' || e === '.mp4' || e === '.m4v' || e === '.mov' ? mp4(fd, size) : {} } catch (err) { return { err: String(err.message || err) } } finally { fs.closeSync(fd) } }
function fingerprint(f, size) { const fd = fs.openSync(f, 'r'), h = crypto.createHash('sha1'); h.update(rd(fd, 0, 1 << 20)); if (size > 2 << 20) h.update(rd(fd, size - (1 << 20), 1 << 20)); fs.closeSync(fd); return size + ':' + h.digest('hex').slice(0, 16) }

/* ---------- classification (folder + name rules; the owner can override in data/media_overrides.json) ---------- */
const RULES = [
  [/^assets\/library\/cinema\//i, { kind: 'film', genre: 'film', place: ['cinema'] }],
  [/^assets\/library\/star bros\//i, { kind: 'episode', series: 'Star Bros', genre: 'animated series', place: ['cinema', 'home_tv', 'festival_screen'] }],
  [/^assets\/library\/adverts\/WEED FLAVOURZ\//i, { kind: 'advert', genre: 'parody advert (Weed Flavourz)', place: ['billboard', 'shop_screen', 'bus_stop', 'cafe'] }],
  [/^assets\/library\/adverts\/short song promos\//i, { kind: 'promo', genre: 'song promo', place: ['billboard', 'record_shop', 'metro_screen', 'club_screen'] }],
  [/^assets\/library\/adverts\/promos\//i, { kind: 'promo', genre: 'promo / animated card', place: ['billboard', 'shop_screen', 'bus_stop'] }],
  [/^assets\/library\/adverts\//i, { kind: 'advert', genre: 'advert', place: ['billboard', 'metro_screen', 'tv'] }],
  [/^assets\/library\/apeverse music\/ztonedape\/ztonedape new music\//i, { kind: 'music_video', artist: 'ZtonedApe', genre: 'hip-hop', place: ['bar', 'club_screen', 'record_shop', 'dj_booth', 'lounge'] }],
  [/^assets\/library\/apeverse music\/ztonedape\/short music art\//i, { kind: 'music_art', artist: 'ZtonedApe', genre: 'short music art', place: ['gallery', 'installation', 'club_screen', 'bar'] }],
  [/^assets\/library\/apeverse music\/music videos\//i, { kind: 'music_video', genre: 'music video', place: ['bar', 'club_screen', 'lounge'] }],
  [/^assets\/library\/apeverse music\/hip hop mix\//i, { kind: 'dj_set', genre: 'hip-hop / turntablism', place: ['club', 'radio', 'block_party'] }],
  [/^assets\/library\/apeverse music\/house music sets\//i, { kind: 'dj_set', genre: 'house', place: ['club', 'radio', 'beach_party', 'festival'] }],
  [/^assets\/library\/apeverse music\/reggue dub set\//i, { kind: 'dj_set', genre: 'reggae / dub', place: ['sound_system', 'radio', 'beach_party'] }],
  [/^assets\/library\/apeverse music\/expirimental\//i, { kind: 'dj_set', genre: 'experimental', place: ['gallery', 'chill_out', 'radio'] }],
  [/^assets\/media\/films\/lcb_/i, { kind: 'film_chapter', series: 'The Last Classic Bangers', genre: 'film', place: ['cinema'] }],
  [/^assets\/media\/films\/mv_/i, { kind: 'music_video', artist: 'ZtonedApe', genre: 'hip-hop', place: ['bar', 'club_screen'] }],
  [/^assets\/media\/films\/orig_/i, { kind: 'music_video', genre: 'Apeverse original', place: ['club_screen', 'cinema'] }],
  [/^assets\/media\/paintings\//i, { kind: 'music_art', genre: 'living painting', place: ['gallery'] }],
  [/^assets\/music\//i, { kind: 'track', genre: 'music', place: ['world_music', 'radio'] }]
];
const GENRE_HINT = [[/jazz/i, 'jazz-hop'], [/dub|reggae|reggue/i, 'dub / reggae'], [/house|mega ?mix|hype ting/i, 'house'], [/harp|sax|chant/i, 'jazz / chant'], [/alpine|japan|egypt|gondola|songkran|pai_|travel/i, 'travel beats'], [/xmas|christmas|navidad/i, 'christmas'], [/boom ?bap|hip_hop|hip hop/i, 'hip-hop'], [/trippy|hazy|wonderland|cosmic|dimensional|alien|abduction|underwater/i, 'psychedelic']];
/* rights: what needs a decision before ANY public release (all fine for the owner's private build) */
const RIGHTS = [
  [/Serato|mega ?mix|hype ting|reggase dub mix|wake n bake seet/i, 'DJ mix of third-party records: needs licences before public release'],
  [/what_a_wonderful_world/i, 'cover of a third-party song: needs a licence'],
  [/power_ranger/i, 'uses a third-party franchise (Power Rangers)'],
  [/parody/i, 'parody of real brands: legal check before release'],
  [/RED_BAR|thc_rooftop|PATONG|GANJA|ybarra_Cutz|moms_gazpacho|Okatavia|MAD_CATS|route51|triple_a|pirate radio/i, 'promo for a real business or person: needs their permission'],
  [/cumple|xmas_card|XMAS_CARD|navidad_cc|legend_card|bastis|rochi|tio_/i, 'personal greeting for a named person: owner decides if it is shown at all'],
  [/weed|ganja|thc|cannabis|mary_jane|baked|wake_and_bake|chronic|zing_za/i, 'cannabis theme: age rating / store policy check']
];
const pretty = f => path.basename(f, path.extname(f)).replace(/[_]+/g, ' ').replace(/\s*\(\d+\)\s*/g, ' ').replace(/\b(V\d+|HD|lq|mp4)\b/gi, '').replace(/\s+/g, ' ').trim().replace(/^./, c => c.toUpperCase());

const items = [], seenIno = new Map();
function walk(dir) { if (!fs.existsSync(dir)) return; for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else if (EXT.test(e.name)) add(p) } }
function add(abs) {
  const rel = path.relative(ROOT, abs).split(path.sep).join('/'), st = fs.statSync(abs, { bigint: true }), ino = st.dev + ':' + st.ino, size = Number(st.size);
  const rule = (RULES.find(r => r[0].test(rel)) || [0, { kind: 'other', genre: '', place: [] }])[1], m = probe(abs);
  const it = Object.assign({ id: '', title: pretty(rel), file: rel, size, ext: path.extname(rel).slice(1).toLowerCase() }, JSON.parse(JSON.stringify(rule)));
  for (const [re, g] of GENRE_HINT) if (re.test(rel) && /music|promo|art|set/.test(it.kind + it.genre)) { it.genre = it.kind === 'dj_set' ? it.genre : g; break }
  Object.assign(it, { dur: m.dur ? +m.dur.toFixed(1) : null, w: m.w || undefined, h: m.h || undefined, vcodec: m.vcodec, acodec: m.acodec, faststart: m.moovFirst, approx: m.approx || undefined, err: m.err });
  it.rights = RIGHTS.filter(r => r[0].test(rel)).map(r => r[1]);
  /* playback status in Chrome/Edge: H.264/AAC MP4, MP3 and PCM WAV play natively; HEVC needs hardware support; moov at the end still plays over HTTP range requests (slower start) */
  it.play = m.err ? 'unreadable' : /hvc1|hev1/.test(m.vcodec || '') ? 'hevc: plays only with hardware HEVC (Edge/Chrome on most Windows laptops)' : /avc1|avc3/.test(m.vcodec || '') || /mp3|pcm|mp4a/.test(m.acodec || '') ? 'plays' : m.vcodec ? 'unknown codec ' + m.vcodec : 'plays (audio)';
  if (seenIno.has(ino)) { const o = items[seenIno.get(ino)]; (o.alsoAt = o.alsoAt || []).push(rel); return }
  seenIno.set(ino, items.length); items.push(it);
}
for (const d of SCAN) walk(path.join(ROOT, d));
/* stable ids */
const used = new Set(); for (const it of items) { let b = (it.kind + '_' + it.title).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 48), id = b, n = 2; while (used.has(id)) id = b + '_' + n++; used.add(id); it.id = id }
/* duplicates by content (different files with the same bytes) */
const byFp = new Map(); for (const it of items) { const fp = fingerprint(path.join(ROOT, it.file), it.size); if (!byFp.has(fp)) byFp.set(fp, []); byFp.get(fp).push(it) }
for (const g of byFp.values()) if (g.length > 1) for (const it of g) it.dupOf = g.filter(o => o !== it).map(o => o.id);
/* near-duplicates: same normalized title, different bytes (e.g. an HD and an LQ render) */
const byT = new Map(); for (const it of items) { const k = it.title.toLowerCase().replace(/[^a-z]/g, ''); if (!byT.has(k)) byT.set(k, []); byT.get(k).push(it) }
for (const g of byT.values()) if (g.length > 1) for (const it of g) if (!it.dupOf) it.versionOf = g.filter(o => o !== it).map(o => o.id);
/* owner overrides */
const ovf = path.join(ROOT, 'data', 'media_overrides.json'); if (fs.existsSync(ovf)) { const ov = JSON.parse(fs.readFileSync(ovf, 'utf8')); for (const it of items) if (ov[it.id]) Object.assign(it, ov[it.id]) }

const strip = it => Object.fromEntries(Object.entries(it).filter(([k, v]) => v !== undefined && v !== null && !(Array.isArray(v) && !v.length)));
const cat = items.map(strip), now = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(ROOT, 'data', 'media_catalog.js'), '/* generated by tools/media_catalog.mjs on ' + now + ' - METADATA ONLY, the media files stay local (assets/library is gitignored) */\nwindow.AV = window.AV || {};\nAV.CATALOG = ' + JSON.stringify(cat) + ';\n');
const fmt = s => s == null ? '?' : s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(Math.round(s) % 60).padStart(2, '0') : Math.floor(s / 60) + ':' + String(Math.round(s) % 60).padStart(2, '0');
const groups = {}; for (const it of cat) (groups[it.kind] = groups[it.kind] || []).push(it);
let md = '# Apeverse media catalogue (5.0)\n\nGenerated by `node tools/media_catalog.mjs` on ' + now + '. Metadata only: the media files stay on this laptop (`assets/library/` = hard links to `Desktop\\apeverse`; `assets/media`, `assets/music` = the existing library). Nothing here is uploaded anywhere.\n\n';
md += '| Kind | Files | Total time | Size |\n|---|---|---|---|\n'; for (const [k, g] of Object.entries(groups)) md += `| ${k} | ${g.length} | ${fmt(g.reduce((a, b) => a + (b.dur || 0), 0))} | ${(g.reduce((a, b) => a + b.size, 0) / 1e9).toFixed(2)} GB |\n`;
for (const [k, g] of Object.entries(groups)) { md += `\n## ${k} (${g.length})\n\n| Title | File | Length | Format | Genre | Placements | Playback | Notes |\n|---|---|---|---|---|---|---|---|\n`;
  for (const it of g) md += `| ${it.title} | \`${it.file.replace(/^assets\//, '')}\` | ${fmt(it.dur)} | ${it.ext}${it.w ? ' ' + it.w + 'x' + it.h : ''}${it.vcodec ? ' ' + it.vcodec : ''}${it.faststart === false ? ' (moov at end)' : ''} | ${it.genre || ''} | ${(it.place || []).join(', ')} | ${it.play} | ${[(it.dupOf ? 'DUPLICATE of ' + it.dupOf.join(', ') : ''), (it.versionOf ? 'other version: ' + it.versionOf.join(', ') : ''), (it.alsoAt ? 'also linked at ' + it.alsoAt.length + ' path(s)' : ''), ...(it.rights || [])].filter(Boolean).join('; ')} |\n` }
fs.writeFileSync(path.join(ROOT, 'docs', 'MEDIA_CATALOG_5.0.md'), md);
console.log(Object.entries(groups).map(([k, g]) => k + ':' + g.length).join('  ') + '  | dup groups: ' + [...byFp.values()].filter(g => g.length > 1).length + ' | unreadable: ' + cat.filter(i => i.err).length + ' | hevc: ' + cat.filter(i => /hvc|hev/.test(i.vcodec || '')).length + ' | moov-at-end: ' + cat.filter(i => i.faststart === false).length);
