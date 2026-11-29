#!/usr/bin/env node
/* APEVERSE - cross-platform static server (no npm packages).  node tools/serve.mjs [--port 8103] [--root .]
   Linux / macOS / cloud equivalent of tools/serve.ps1 (range requests for audio / video, correct MIME types, no caching). */
import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { serve } from './tests/run_tests.mjs';
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1] };
const root = path.resolve(arg('root', path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'))), port = +arg('port', 8103);
serve(port, root); console.log(`Apeverse serving ${root} on http://localhost:${port}/`);
