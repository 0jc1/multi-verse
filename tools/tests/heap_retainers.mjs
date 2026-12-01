#!/usr/bin/env node
/* APEVERSE master 4.0 - who keeps a departed world alive? Headless Chrome + a V8 heap snapshot.
   Boots a small world, travels N times, tags every departed world (W, W.ctx, W.ctx.group) with a marker object of a unique class,
   forces GC, takes a heap snapshot and prints the shortest STRONG retainer chain from a GC root to each tagged object.
   Takes the shared GPU lock like bg_run.mjs. Node >= 22, no npm packages.
     node tools/tests/heap_retainers.mjs [--port 8127] [--worlds pai,koh_tao,vienna] [--query engine=three] */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { serve } from './run_tests.mjs';
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d };
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), PORT = +arg('port', 8127), WORLDS = arg('worlds', 'pai,koh_tao,vienna').split(','), Q = arg('query', '');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOCK = path.join(process.env.TEMP || os.tmpdir(), 'apeverse_gpu.lock'); let locked = false;
const alive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } };
for (let t = 0; t < 600 && !locked; t++) { try { const fd = fs.openSync(LOCK, 'wx'); fs.writeSync(fd, JSON.stringify({ owner: 'master-heap', pid: process.pid, started: new Date().toISOString().slice(0, 19) })); fs.closeSync(fd); locked = true } catch (e) { try { const l = JSON.parse(fs.readFileSync(LOCK, 'utf8').replace(/^\uFEFF/, '')); if (!alive(l.pid)) fs.unlinkSync(LOCK) } catch (e2) { } await sleep(3000) } }
const release = () => { try { const l = JSON.parse(fs.readFileSync(LOCK, 'utf8')); if (l.pid === process.pid) fs.unlinkSync(LOCK) } catch (e) { } }; process.on('exit', release);
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(p => p && fs.existsSync(p));
const srv = serve(PORT, ROOT), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'apeverse_heap_')), dbg = 9333 + Math.floor(Math.random() * 2000);
const br = spawn(chrome, [`--remote-debugging-port=${dbg}`, `--user-data-dir=${prof}`, '--no-first-run', '--js-flags=--expose-gc', '--mute-audio', '--headless=new', '--enable-gpu-rasterization', '--window-size=1280,720', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', 'about:blank'], { stdio: 'ignore', windowsHide: true });
try { os.setPriority(br.pid, os.constants.priority.PRIORITY_BELOW_NORMAL) } catch (e) { }
let ws, id = 0; const pend = new Map(), chunks = [];
const cdp = (method, params, t) => new Promise((ok, no) => { const i = ++id; pend.set(i, { ok, no }); ws.send(JSON.stringify({ id: i, method, params: params || {} })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); no(new Error('timeout ' + method)) } }, t || 600000) });
const ev = async (expr, t) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, t); if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description)); return r.result.value };
try {
  let tgt = null; for (let i = 0; i < 60 && !tgt; i++) { await sleep(300); try { tgt = (await (await fetch(`http://127.0.0.1:${dbg}/json`)).json()).find(t => t.type === 'page') } catch (e) { } }
  ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'HeapProfiler.addHeapSnapshotChunk') chunks.push(m.params.chunk); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.no(new Error(m.error.message)) : p.ok(m.result) } };
  await cdp('Page.enable'); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html${Q ? '?' + Q : ''}` }); await sleep(3000);
  const wait = c => `(async()=>{const t0=Date.now();while(Date.now()-t0<300000){try{if(${c})return true}catch(e){}await new Promise(r=>setTimeout(r,250))}return false})()`;
  console.log('boot', await ev(wait('window.AV&&AV.boot&&AV.fresh')));
  await ev(`(()=>{AV.saveKey='apeverse_heap_probe';const f=AV.fresh();f.world=${JSON.stringify(WORLDS[0])};f.time=660;f.set=Object.assign({},f.set||{},{gq:'Low'});AV.boot.begin(f);AV.save=()=>{};return 1})()`);
  console.log('in', WORLDS[0], await ev(wait(`AV.W&&AV.W.id===${JSON.stringify(WORLDS[0])}&&AV.running&&document.getElementById('fade').style.opacity==='0'`)));
  await sleep(4000);
  for (let k = 1; k < WORLDS.length; k++) {
    await ev(`(()=>{const W=AV.W;class APE_LEAK_W{};class APE_LEAK_CTX{};class APE_LEAK_GROUP{};W.__leakTag=new APE_LEAK_W();W.__leakTag.world=W.id+'#'+${k};if(W.ctx){W.ctx.__leakTag=new APE_LEAK_CTX();if(W.ctx.group)W.ctx.group.userData.__leakTag=new APE_LEAK_GROUP()}AV.enterWorld(${JSON.stringify(WORLDS[k])});return 1})()`);
    console.log('trip', k, WORLDS[k], await ev(wait(`AV.W&&AV.W.id===${JSON.stringify(WORLDS[k])}&&AV.running&&document.getElementById('fade').style.opacity==='0'`))); await sleep(9000) }
  await ev(`(async()=>{for(let i=0;i<4;i++){gc();await new Promise(r=>setTimeout(r,400))}return 1})()`);
  console.log('heap MB', await ev('Math.round(performance.memory.usedJSHeapSize/1048576)'));
  await cdp('HeapProfiler.enable'); await cdp('HeapProfiler.collectGarbage'); await cdp('HeapProfiler.takeHeapSnapshot', { reportProgress: false, captureNumericValue: false }, 900000);
  console.log('snapshot chunks', chunks.length);
} finally { try { br.kill() } catch (e) { } srv.close(); release() }
/* ---------- analyse ---------- */
const snap = JSON.parse(chunks.join('')); chunks.length = 0; const M = snap.snapshot.meta, NF = M.node_fields.length, EF = M.edge_fields.length, N = snap.nodes, E = snap.edges, S = snap.strings;
const nT = M.node_types[0], eT = M.edge_types[0], nName = i => S[N[i * NF + 1]], nType = i => nT[N[i * NF]], count = N.length / NF;
const firstEdge = new Uint32Array(count + 1); for (let i = 0, e = 0; i < count; i++) { firstEdge[i] = e; e += N[i * NF + 4] * EF; firstEdge[i + 1] = e }
const rev = Array.from({ length: count }, () => []);
for (let i = 0; i < count; i++) for (let e = firstEdge[i]; e < firstEdge[i + 1]; e += EF) { const ty = eT[E[e]]; if (ty === 'weak' || ty === 'shortcut') continue; const to = E[e + 2] / NF; const nm = ty === 'element' || ty === 'hidden' ? '[' + E[e + 1] + ']' : S[E[e + 1]]; rev[to].push([i, ty, nm]) }
const isRoot = i => nType(i) === 'synthetic' || /^\(GC roots\)|^\(Global handles\)|^Window \/|^system \/ NativeContext/.test(nName(i));
function chain(start) { const prev = new Map([[start, null]]), q = [start]; while (q.length) { const x = q.shift(); if (isRoot(x) && x !== start) { const out = []; let c = x; while (c !== start) { const [nx, ty, nm] = prev.get(c); out.push(nName(c).slice(0, 60) + ' --' + nm + '-->'); c = nx } out.push(nName(start)); return out.join(' ') }
    for (const [p, ty, nm] of rev[x]) { if (prev.has(p)) continue; if (ty === 'internal' && /^\(|system \/ (Map|DescriptorArray)/.test(nName(p))) continue; prev.set(p, [x, ty, nm]); q.push(p) } } return 'no strong path (collectable)' }
const tags = []; for (let i = 0; i < count; i++) { const n = nName(i); if (/^APE_LEAK_(W|CTX|GROUP)$/.test(n) && nType(i) === 'object') tags.push(i) }
console.log('tagged objects alive:', tags.length);
for (const t of tags) { const owner = rev[t].find(r => r[2] === '__leakTag'); console.log('\n=== ' + nName(t) + ' (owner ' + (owner ? nName(owner[0]) : '?') + ')'); console.log(chain(owner ? owner[0] : t)) }
