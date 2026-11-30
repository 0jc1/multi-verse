#!/usr/bin/env node
/* APEVERSE - cross-platform test runner (Linux / macOS / Windows, cloud or laptop). No npm packages: Node >= 22 (built-in WebSocket).
   Same suites as run_tests.ps1 (window.APE_T = { names(), exec(i) }), same results.md / results.json / screenshots.
   It starts its own static server, launches Chrome / Chromium headless with a throwaway profile, drives it over the DevTools protocol.
     node tools/tests/run_tests.mjs --suite tools/tests/suite_style.js [--out /tmp/r] [--gpu] [--headed] [--w 1536 --h 864]
                                     [--only regex] [--mobile] [--step-timeout 600] [--port 8731] [--chrome /path/to/chrome]
   Chrome: $CHROME_PATH, --chrome, or the usual install paths (google-chrome, chromium, chromium-browser).
   Without --gpu it renders with SwiftShader (software): fine for correctness + screenshots, NOT for FPS numbers.
   FPS measured in a cloud container are cloud numbers, never the owner's Intel Iris Xe laptop numbers - say so in reports. */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn, execSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true) };
const OUT = path.resolve(arg('out', path.join(os.tmpdir(), 'apeverse_tests'))), SUITE = path.resolve(ROOT, arg('suite', 'tools/tests/suite_cdp.js')), W = +arg('w', 1280), H = +arg('h', 720), STEP = +arg('step-timeout', 180) * 1000;
const ONLY = arg('only', ''), MOBILE = !!arg('mobile', false), GPU = !!arg('gpu', false), HEADED = !!arg('headed', false), PORT = +arg('port', 8731);
fs.mkdirSync(OUT, { recursive: true });
/* ---------- static server (same MIME types the game needs) ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.txt': 'text/plain' };
export function serve(port, root) { return http.createServer((req, res) => { try { let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('not found'); return }
    const st = fs.statSync(f), ty = MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', range = req.headers.range;
    if (range) { const [a, b] = range.replace('bytes=', '').split('-'), s = +a, e = b ? +b : st.size - 1; res.writeHead(206, { 'Content-Type': ty, 'Content-Range': `bytes ${s}-${e}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': e - s + 1, 'Cache-Control': 'no-cache' }); fs.createReadStream(f, { start: s, end: e }).pipe(res) }
    else { res.writeHead(200, { 'Content-Type': ty, 'Content-Length': st.size, 'Cache-Control': 'no-cache' }); fs.createReadStream(f).pipe(res) } } catch (e) { res.writeHead(500); res.end(String(e)) } }).listen(port, '127.0.0.1') }
/* ---------- browser ---------- */
function findChrome() { const c = [arg('chrome', ''), process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].filter(Boolean);
  for (const p of c) if (typeof p === 'string' && fs.existsSync(p)) return p; for (const n of ['google-chrome', 'chromium', 'chromium-browser']) { try { const p = execSync('command -v ' + n, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); if (p) return p } catch (e) { } } return null }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function main() { if (typeof WebSocket === 'undefined') throw new Error('Node >= 22 needed (built-in WebSocket)'); const chrome = findChrome(); if (!chrome) throw new Error('Chrome/Chromium not found: set CHROME_PATH or install chromium');
  const srv = serve(PORT, ROOT), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'apeverse_prof_')), dbg = 9333 + Math.floor(Math.random() * 2000);
  const flags = [`--remote-debugging-port=${dbg}`, `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', `--window-size=${W},${H}`, '--mute-audio', '--no-sandbox', '--disable-dev-shm-usage', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader']
    .concat(GPU ? ['--enable-gpu-rasterization'] : ['--use-angle=swiftshader']).concat(HEADED ? [] : ['--headless=new']).concat(['about:blank']);
  const br = spawn(chrome, flags, { stdio: 'ignore' }); const results = []; let ws = null;
  try { let tgt = null; for (let i = 0; i < 60 && !tgt; i++) { await sleep(300); try { tgt = (await (await fetch(`http://127.0.0.1:${dbg}/json`)).json()).find(t => t.type === 'page') } catch (e) { } } if (!tgt) throw new Error('DevTools endpoint not reachable');
    ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no }); let id = 0; const pend = new Map();
    ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.no(new Error(m.error.message)) : p.ok(m.result) } };
    const cdp = (method, params, t) => new Promise((ok, no) => { const i = ++id; pend.set(i, { ok, no }); ws.send(JSON.stringify({ id: i, method, params: params || {} })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); no(new Error('CDP timeout on ' + method)) } }, t || 120000) });
    const ev = async (expr, t) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, t); if (r.exceptionDetails) throw new Error('JS exception: ' + r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description)); return r.result.value };
    const shot = async name => { const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(r.data, 'base64')) };
    await cdp('Page.enable'); await cdp('Runtime.enable');
    if (MOBILE) { await cdp('Emulation.setDeviceMetricsOverride', { width: 915, height: 412, deviceScaleFactor: 2, mobile: true }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' }) }
    else await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "window.__APE_ERRS=[];addEventListener('error',e=>{if(e.message)__APE_ERRS.push(e.message+' @'+(e.filename||'').split('/').pop()+':'+e.lineno)});addEventListener('unhandledrejection',e=>__APE_ERRS.push('rejection: '+(e.reason&&e.reason.message||e.reason)));const ce=console.error.bind(console);console.error=function(){try{const m=[].map.call(arguments,a=>String(a&&a.message||a)).join(' ');if(!/Failed to load resource/.test(m))__APE_ERRS.push('console.error: '+m.slice(0,300))}catch(x){}return ce.apply(null,arguments)};" });
    await cdp('Page.navigate', { url: `http://localhost:${PORT}/index.html#autotest` }); await sleep(3000);
    await ev(fs.readFileSync(SUITE, 'utf8') + '\n;true'); const names = JSON.parse(await ev(`JSON.stringify(APE_T.names(${MOBILE}))`));
    for (let i = 0; i < names.length; i++) { if (ONLY && !new RegExp(ONLY).test(names[i]) && !/^(boot|setup)/.test(names[i])) continue; console.log('== ' + names[i]); let r;
      try { r = JSON.parse(await ev(`APE_T.exec(${i}).then(r=>JSON.stringify(r))`, STEP)) } catch (e) { r = { checks: [{ n: names[i] + ': step crashed', pass: false, d: String(e.message || e) }], shot: null } }
      for (const c of r.checks) { results.push(c); console.log('  ' + (c.pass ? 'PASS' : 'FAIL') + ' ' + c.n + (c.d ? ' :: ' + c.d : '')) } if (r.shot) try { await shot(r.shot) } catch (e) { } }
    let errs = []; try { errs = JSON.parse(await ev('JSON.stringify(window.__APE_ERRS||[])')) } catch (e) { } results.push({ n: 'no uncaught JS errors during the run', pass: !errs.length, d: errs.join(' | ') });
  } finally { try { ws && ws.close() } catch (e) { } try { br.kill('SIGKILL') } catch (e) { } srv.close(); await sleep(400); try { fs.rmSync(prof, { recursive: true, force: true }) } catch (e) { } }
  const pass = results.filter(c => c.pass).length; fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 1));
  const md = ['# Apeverse test run ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' (' + os.platform() + (GPU ? ', GPU' : ', SwiftShader') + ')', '', `**${pass} / ${results.length} passed** ${MOBILE ? '(emulated phone)' : '(desktop)'}`, '', '| Check | Result | Detail |', '|---|---|---|']
    .concat(results.map(c => `| ${c.n} | ${c.pass ? 'PASS' : '**FAIL**'} | ${String(c.d || '').replace(/\|/g, '/').replace(/\n/g, ' ')} |`));
  fs.writeFileSync(path.join(OUT, 'results.md'), md.join('\n')); console.log(`\n${pass} / ${results.length} passed. Report: ${path.join(OUT, 'results.md')}`); process.exitCode = pass === results.length ? 0 : 1 }
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e); process.exitCode = 2 }).finally(() => setTimeout(() => process.exit(process.exitCode || 0), 1500));   /* 3.1: never hang after the report (a lingering socket kept node alive and the GPU lock held) */
