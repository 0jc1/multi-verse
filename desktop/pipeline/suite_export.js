/* APEVERSE DESKTOP - content export suite (runs inside the BROWSER game, read-only).
   Drives the real browser build through the shared 3.0 pipeline (AV.bab.exportWorld / AV.bab.native.exportGLB, format apeverse-world/1)
   and adds what the native edition needs on top: dialogue snapshots, inline mission talks, a walk/height field, NPC looks, vehicle kinds,
   items, music playlists and the save schema. Every file is POSTed to the desktop receiver (default port 8198 -> desktop/exports).
   It uses its own save key and never writes the player's save.
   Run (through the shared GPU lock):
     tools\tests\gpu_queue.ps1 -Owner desktop -Run "-Suite desktop/pipeline/suite_export.js -Gpu -W 1280 -H 720 -Port 8106 -StepTimeout 900 -Out %TEMP%\apeverse_desktop_export"
   Worlds: window.__DESK_WORLDS (default ape_town + chiang_mai). */
window.APE_T = (() => {
  const steps = [], step = (name, fn, o) => steps.push(Object.assign({ name, fn }, o || {}));
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  const until = async (cond, max) => { const t0 = Date.now(); while (Date.now() - t0 < (max || 8000)) { try { if (cond()) return true } catch (e) { } await sleep(200) } return false };
  const RX = 'http://localhost:' + (window.__DESK_RX || 8198) + '/save?name=';
  const post = async (name, body) => { try { const r = await fetch(RX + encodeURIComponent(name), { method: 'POST', body }); return r.ok ? await r.text() : 'HTTP ' + r.status } catch (e) { return 'ERR ' + e } };
  const WORLDS = window.__DESK_WORLDS || ['ape_town', 'chiang_mai'];

  /* ---------- generic snapshot of data that may contain functions ---------- */
  const fnSrc = f => String(f).replace(/\s+/g, ' ').slice(0, 300);
  function pair(v, c) {            /* L(en, es) -> {en, es}; function -> resolved English + source; variants -> list */
    if (v == null) return null;
    if (typeof v === 'function') { let r; try { r = v(c) } catch (e) { return { fn: fnSrc(v) } } const p = pair(r, c); if (p && typeof p === 'object' && !Array.isArray(p)) p.dyn = true; return p }
    if (Array.isArray(v)) { if (v.length <= 2 && v.every(x => typeof x === 'string')) return { en: v[0], es: v[1] == null ? v[0] : v[1] }; return { variants: v.map(x => pair(x, c)) } }
    if (typeof v === 'object') return v;
    return { en: String(v), es: String(v) };
  }
  function ctx(who) {
    const LW = AV.LW, rel = (LW && LW.rel) ? JSON.parse(JSON.stringify(LW.rel(who))) : { f: {}, met: 0 };
    return { who, rel, S: AV.S, t: (en, es) => en, flag: k => rel.f[k], set() { }, aff() { }, met: rel.met, part: 'afternoon', w: AV.W && AV.W.id, mis: AV.mis, name: 'friend', n: 'friend',
      did: () => 0, topic: () => 0, q: () => null, has: () => false, money: AV.S ? AV.S.money : 0 };
  }
  function nodes(ns, c) {
    const out = {};
    for (const [id, n] of Object.entries(ns || {})) {
      let os = n.opts; if (typeof os === 'function') { try { os = os(c) } catch (e) { os = [] } } if (!Array.isArray(os)) os = [];
      out[id] = { say: pair(n.say, c), opts: os.filter(o => o && typeof o === 'object').map(o => {
        const r = { t: pair(o.t, c) }; for (const k of ['go', 'end', 'adv', 'aff', 'pay', 'give', 'money', 'item', 'flag', 'start', 'mis', 'ev']) if (o[k] != null && typeof o[k] !== 'function') r[k] = o[k];
        if (typeof o.if === 'function') r.ifSrc = fnSrc(o.if); if (typeof o.do === 'function') r.doSrc = fnSrc(o.do); if (typeof o.go === 'function') r.goSrc = fnSrc(o.go);
        return r }) };
    }
    return out;
  }
  function dialogue() {
    const CV = AV.convo, out = {}; if (!CV) return out;
    for (const who of Object.keys(CV.trees)) { try { const c = ctx(who), t = CV.treeFor(who); if (!t) continue; out[who] = { name: t.name, title: pair(t.title, c), start: t.start || 'start', nodes: nodes(t.nodes, c) } } catch (e) { out[who] = { error: String(e).slice(0, 200) } } }
    return out;
  }
  function chatNpcs() {          /* data/npcs.js personas: greet / topics / barks resolved to lines */
    const out = {}; for (const [id, n] of Object.entries(AV.NPCS || {})) { const c = ctx(id);
      const lines = f => { try { const r = typeof f === 'function' ? f(c) : f; return Array.isArray(r) ? r.map(x => typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 12) : r == null ? [] : [String(r)] } catch (e) { return [] } };
      out[id] = { name: n.name, title: pair(n.title, c), look: n.look || null, persona: typeof n.persona === 'string' ? n.persona.slice(0, 600) : null, greet: lines(n.greet), barks: lines(n.barks), fallback: lines(n.fallback),
        topics: (n.topics || []).map(tp => ({ id: tp.id, kw: tp.kw, say: lines(tp.say) })) } }
    return out;
  }
  function missions(wid) {
    if (!AV.mis) return []; const c = ctx('board');
    return Object.values(AV.mis.defs).filter(d => d.w === wid).map(d => ({ id: d.id, cat: d.cat, title: pair(d.title, c), blurb: pair(d.blurb, c), giver: typeof d.giver === 'string' ? d.giver : 'board', repeat: !!d.repeat, after: d.after || [],
      stages: d.stages.map(s => { const r = { k: s.k, npc: s.npc, p: s.p, x: s.x, z: s.z, r: s.r, ev: s.ev, item: s.item, n: s.n, w: s.w, at: s.at, obj: pair(s.obj, c) };
        if (s.p && AV.W.places) { const pl = AV.W.places.find(q => q.id === s.p); if (pl) { r.x = pl.x; r.z = pl.z } }
        if (typeof s.xz === 'function') { try { const q = s.xz({}); if (q) { r.x = q[0]; r.z = q[1] } } catch (e) { } r.xzDyn = true }
        if (s.nodes) r.nodes = nodes(s.nodes, c); if (typeof s.fn === 'function') r.testSrc = fnSrc(s.fn); return r }),
      reward: { money: typeof (d.reward || {}).money === 'number' ? d.reward.money : 'dynamic', rep: (d.reward || {}).rep, items: (d.reward || {}).items } }));
  }
  function field(step) {          /* walkable height field: surface(x, z) on a grid, null = not walkable (water, cliffs, outside) */
    const W = AV.W; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const grow = (x, z) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) };
    (W.places || []).forEach(p => grow(p.x, p.z)); (W.cols || []).forEach(c => { grow(c[0], c[2]); grow(c[1], c[3]) }); (W.T || []).forEach(t => grow(t.x, t.z));
    x0 = Math.floor(x0 - 40); z0 = Math.floor(z0 - 40); x1 = Math.ceil(x1 + 40); z1 = Math.ceil(z1 + 40);
    const nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1, h = new Array(nx * nz); let walk = 0;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let y = null; try { y = W.surface(x0 + i * step, z0 + j * step) } catch (e) { } h[j * nx + i] = (y == null || !isFinite(y)) ? null : Math.round(y * 100) / 100; if (h[j * nx + i] != null) walk++ }
    return { x0, z0, step, nx, nz, walk, h };
  }
  function vehicles() { const V = AV.VEH || AV.veh || {}; const k = V.KINDS || V.kinds || V.SPEC || null; return k ? JSON.parse(JSON.stringify(k, (key, v) => typeof v === 'function' ? undefined : v)) : null }

  step('boot (own save key, never the player save)', async c => {
    c('page scripts loaded', await until(() => window.AV && AV.boot && $('bNew') && $('bNew').onclick, 180000));
    AV.saveKey = 'apeverse_desktop_export'; try { localStorage.removeItem('apeverse_desktop_export') } catch (e) { }
    window.__BAB_API = 'webgl'; if ($('gq')) $('gq').value = 'High'; $('bNew').click();
    c('game starts', await until(() => AV.W && AV.running, 90000)); c('receiver reachable', /^ok/.test(await post('ping.txt', String(Date.now()))));
  });
  step('shared catalogues: items, music, NPC personas + looks, vehicles, worlds, save schema', async c => {
    const shared = { format: 'apeverse-shared/1', exportedAt: new Date().toISOString(), items: AV.ITEMS || {}, music: AV.MUSIC || {}, npcs: chatNpcs(), vehicles: vehicles(),
      worlds: (AV.WORLDS_DATA || []).map(w => ({ id: w.id, name: w.name, core_identity: w.core_identity, music_identity: w.music_identity, status: w.status, landmarks: w.landmarks })),
      saveSchema: Object.fromEntries(Object.entries(AV.S || {}).map(([k, v]) => [k, Array.isArray(v) ? 'array' : typeof v])), saveSample: AV.S };
    const txt = JSON.stringify(shared, (k, v) => typeof v === 'function' ? undefined : v);
    c('items + music + npcs', Object.keys(shared.items).length > 20 && Object.keys(shared.music).length > 2 && Object.keys(shared.npcs).length > 5, JSON.stringify({ items: Object.keys(shared.items).length, playlists: Object.keys(shared.music).length, npcs: Object.keys(shared.npcs).length, vehicles: !!shared.vehicles, kb: Math.round(txt.length / 1024) }));
    c('saved', /^ok/.test(await post('shared.json', txt)));
  });
  for (const wid of WORLDS) {
    step('world ' + wid + ': travel + settle', async c => {
      if (AV.W.id !== wid) { AV.travel(wid); c('arrived', await until(() => AV.W && AV.W.id === wid && AV.running, 120000), AV.W && AV.W.id) } else c('already here', true);
      await sleep(8000); const N = AV.bab && AV.bab.native; const nat = !!N && await until(() => N.state === 'baked', wid === 'ape_town' ? 120000 : 15000); c('static world source', true, nat ? 'native bake' : 'mirror (no native bake for this world)'); window.__deskNative = nat;
    }, { shot: 'desk_src_' + wid });
    step('world ' + wid + ': data (apeverse-world/1 + desktop extensions)', async c => {
      const base = AV.bab.exportWorld(); const t0 = performance.now(); const f = field(1); const ms = Math.round(performance.now() - t0);
      const data = Object.assign(base, { format: 'apeverse-world/1+desktop', missions: missions(wid), dialogue: dialogue(), heightfield: f,
        music: AV.W.music || (AV.WORLDS && AV.WORLDS[wid] && AV.WORLDS[wid].music) || null, sky: { fog: AV.W.fog || null }, places: AV.W.places,
        npcLooks: Object.fromEntries((base.npcs || []).map(n => [n.id, (AV.NPCS[n.id] || {}).look || null])) });
      const txt = JSON.stringify(data, (k, v) => typeof v === 'function' ? undefined : v);
      c('data', data.places.length > 3 && data.cols.length > 10, JSON.stringify({ places: data.places.length, T: data.interactables.length, npcs: data.npcs.length, missions: data.missions.length, talks: Object.keys(data.dialogue).length, field: f.nx + 'x' + f.nz + ' walk ' + f.walk + ' (' + ms + ' ms)', kb: Math.round(txt.length / 1024) }));
      c('saved', /^ok/.test(await post(wid + '.world.json', txt)));
    });
    step('world ' + wid + ': media surfaces (cinema screens + living paintings) with captured images', async c => {
      const M = AV.media; if (!M) { c('no media module', true); return }
      const pose = g => { const p = new THREE.Vector3(), q = new THREE.Quaternion(); g.getWorldPosition(p); g.getWorldQuaternion(q); const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); return { x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3), yaw: +e.y.toFixed(4) } };
      const toJpg = (src, w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.fillStyle = '#120820'; g.fillRect(0, 0, w, h);
        const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height, k = Math.min(w / sw, h / sh); g.drawImage(src, (w - sw * k) / 2, (h - sh * k) / 2, sw * k, sh * k);
        return new Promise(r => cv.toBlob(r, 'image/jpeg', 0.86)) };
      const grab = async (file, at) => { const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = file; v.crossOrigin = 'anonymous';
        const ok = await new Promise(r => { v.onloadeddata = () => r(true); v.onerror = () => r(false); setTimeout(() => r(false), 15000) }); if (!ok) return null;
        v.currentTime = Math.max(0.5, (v.duration || 10) * at); const sk = await new Promise(r => { v.onseeked = () => r(true); setTimeout(() => r(false), 8000) }); return sk ? v : null };
      const media = { screens: [], frames: [] }; let n = 0, fails = 0;
      for (const [i, st] of (M.frames || []).entries()) { if (!st.g || !st.g.parent) continue; const f = Object.assign(pose(st.g), { w: st.w, h: st.h, title: st.p && st.p.title, image: null });
        let src = st.mat && st.mat.map && st.mat.map.image; if (!(src && (src.naturalWidth || src.width)) && st.p && st.p.file) src = await grab(st.p.file, 0.3);
        if (src) { const b = await toJpg(src, Math.round(512 * Math.min(1, st.w / st.h)), Math.round(512 * Math.min(1, st.h / st.w))); const name = `media_${wid}_frame${i}.jpg`; if (/^ok/.test(await post(name, b))) { f.image = name; n++ } else fails++ }
        media.frames.push(f) }
      for (const [i, st] of (M.screens || []).entries()) { if (!st.g || !st.g.parent) continue; const s = Object.assign(pose(st.g), { w: st.w, h: st.h, name: st.name, images: [] });
        const list = (st.list || []).slice(0, 4);
        for (const [k, it] of list.entries()) { const v = it.file ? await grab(it.file, 0.35) : null; if (!v) { fails++; continue } const b = await toJpg(v, 640, 360); const name = `media_${wid}_screen${i}_${k}.jpg`; if (/^ok/.test(await post(name, b))) { s.images.push({ file: name, title: it.t }); n++ } }
        if (!s.images.length && st.cv) { const b = await toJpg(st.cv, 640, 360); const name = `media_${wid}_screen${i}_idle.jpg`; if (/^ok/.test(await post(name, b))) s.images.push({ file: name, title: st.name }) }
        media.screens.push(s) }
      /* canvas-textured sign planes (shop names, boards, posters drawn at runtime): the GLB bake drops CanvasTextures, so capture
         each canvas once (PNG keeps alpha) + every plane that shows it (world matrix + local bounds) */
      media.signs = []; const canv = new Map(); let sid = 0; const box = new THREE.Box3();
      AV.W.group && AV.W.group.updateMatrixWorld(true);
      (AV.W.group || AV.scene).traverse(o => { if (!o.isMesh || !o.visible || o.isSkinnedMesh || o.isInstancedMesh) return; const mats = Array.isArray(o.material) ? o.material : [o.material];
        const m = mats.find(x => x && x.map && x.map.image && x.map.image.getContext); if (!m || !o.geometry) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox); const sz = box.getSize(new THREE.Vector3());
        if (sz.z > Math.max(sz.x, sz.y) * 0.05 || sz.x < 0.05 || sz.y < 0.05) return;        /* flat planes only */
        let p = o, hidden = false; while (p) { if (p.visible === false) hidden = true; p = p.parent } if (hidden) return;
        if (!canv.has(m.map.image)) canv.set(m.map.image, { id: sid++, cv: m.map.image, transparent: !!m.transparent || m.alphaTest > 0 });
        const e = canv.get(m.map.image); const off = m.map.offset, rep = m.map.repeat;
        media.signs.push({ img: e.id, m: o.matrixWorld.elements.map(v => +v.toFixed(4)), min: [box.min.x, box.min.y], max: [box.max.x, box.max.y], uv: [off.x, off.y, rep.x, rep.y], transparent: e.transparent, side: m.side }) });
      media.signImages = [];
      for (const e of canv.values()) { if (!e.cv.width || !e.cv.height) continue; const k = Math.min(1, 1024 / Math.max(e.cv.width, e.cv.height)), cv = document.createElement('canvas'); cv.width = Math.round(e.cv.width * k); cv.height = Math.round(e.cv.height * k); cv.getContext('2d').drawImage(e.cv, 0, 0, cv.width, cv.height);
        const b = await new Promise(r => cv.toBlob(r, 'image/png')); const name = `media_${wid}_sign${e.id}.png`; if (b && /^ok/.test(await post(name, b))) { media.signImages[e.id] = name; n++ } else fails++ }
      c('media surfaces', media.frames.length + media.screens.length > 0 || wid !== 'ape_town', JSON.stringify({ frames: media.frames.length, screens: media.screens.length, signs: media.signs.length, signImages: media.signImages.filter(Boolean).length, images: n, fails }));
      c('saved', /^ok/.test(await post(wid + '.media.json', JSON.stringify(media))));
    });
    step('world ' + wid + ': static world GLB (native bake, welded)', async c => {
      let glb = null, err = ''; try { glb = window.__deskNative ? await AV.bab.native.exportGLB(wid + '.static') : await AV.bab.exportGLB(wid + '.static', (n, o) => !n._skin && !n.skeleton && !(o && (o.isSkinnedMesh || o.isSprite))) } catch (e) { err = String(e) }
      c('GLB exported', glb && glb.size > 100000, glb ? Math.round(glb.size / 1048576) + ' MB' : err); if (glb) c('saved', /^ok/.test(await post(wid + '.static.glb', glb)));
    });
  }
  step('clean up own save key', async c => { try { localStorage.removeItem('apeverse_desktop_export'); localStorage.removeItem('apeverse_desktop_export_bak') } catch (e) { } c('ok', true) });
  return { names() { return steps.map(s => s.name) }, async exec(i) { const s = steps[i], checks = [], c = (n, pass, d) => checks.push({ n: s.name + ': ' + n, pass: !!pass, d: d == null ? '' : String(d) }); try { await s.fn(c) } catch (e) { checks.push({ n: s.name + ': exception', pass: false, d: String(e && e.stack || e).slice(0, 400) }) } return { checks, shot: s.shot || null } } };
})();
