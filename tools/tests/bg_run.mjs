#!/usr/bin/env node
/* APEVERSE G4 - bg_run.mjs : run tools/tests/run_tests.mjs in the BACKGROUND the way the owner's permanent rule asks (2026-12-01):
     - takes the shared GPU lock %TEMP%\apeverse_gpu.lock (same file + JSON format as gpu_queue.ps1: created exclusively; a lock whose
       pid is dead is stale and removed), waits while another agent holds it, releases it only if it is still ours;
     - starts the runner at BELOW-NORMAL priority (Windows children - headless Chrome - inherit that class), headless unless --headed;
     - everything else is passed through:  node tools/tests/bg_run.mjs --owner graphics -- --suite tools/tests/suite_g4_cm.js --gpu --port 8121 --out docs/shots_g4/x
   No npm packages. Node >= 22. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const argv = process.argv.slice(2), sep = argv.indexOf('--'), own = argv.slice(0, sep < 0 ? argv.length : sep), pass = sep < 0 ? [] : argv.slice(sep + 1);
const OWNER = own.includes('--owner') ? own[own.indexOf('--owner') + 1] : 'graphics', MAXW = (own.includes('--max-wait') ? +own[own.indexOf('--max-wait') + 1] : 90) * 60000;
const LOCK = path.join(process.env.TEMP || os.tmpdir(), 'apeverse_gpu.lock'), sleep = ms => new Promise(r => setTimeout(r, ms));
const alive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } };
function holder() { if (!fs.existsSync(LOCK)) return null; let l; try { l = JSON.parse(fs.readFileSync(LOCK, 'utf8').replace(/^﻿/, '')) } catch (e) { return 'unreadable' } if (l.pid === process.pid) return null; if (alive(l.pid)) return l.owner + ' (pid ' + l.pid + ') since ' + l.started; try { fs.unlinkSync(LOCK) } catch (e) { } return null }
function take() { try { const fd = fs.openSync(LOCK, 'wx'); fs.writeSync(fd, JSON.stringify({ owner: OWNER, pid: process.pid, started: new Date().toISOString().slice(0, 19).replace('T', ' ') })); fs.closeSync(fd); return true } catch (e) { return false } }
function release() { try { const l = JSON.parse(fs.readFileSync(LOCK, 'utf8').replace(/^﻿/, '')); if (l.pid === process.pid) fs.unlinkSync(LOCK) } catch (e) { } }
const t0 = Date.now(); let took = false, said = false;
while (!took) { const h = holder(); if (!h) took = take(); if (took) break; if (Date.now() - t0 > MAXW) { console.log('[bg_run] waited too long (' + h + '); running anyway'); break } if (!said) { console.log('[bg_run] GPU busy: ' + h + '. Waiting...'); said = true } await sleep(15000) }
console.log('[bg_run] GPU lock ' + (took ? 'taken' : 'NOT taken') + ' by ' + OWNER + ' after ' + Math.round((Date.now() - t0) / 1000) + ' s');
['exit', 'SIGINT', 'SIGTERM'].forEach(s => process.on(s, () => { release(); if (s !== 'exit') process.exit(1) }));
const runner = path.join(path.dirname(fileURLToPath(import.meta.url)), 'run_tests.mjs');
const ch = spawn(process.execPath, [runner, ...pass], { stdio: 'inherit', windowsHide: true });
try { os.setPriority(ch.pid, os.constants.priority.PRIORITY_BELOW_NORMAL) } catch (e) { console.log('[bg_run] could not lower priority: ' + e.message) }
ch.on('exit', code => { release(); console.log('[bg_run] lock released'); process.exit(code || 0) });
