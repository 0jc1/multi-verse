/* APEVERSE 4.0 - v4_janitor.js : STABILITY FIX for repeated portal travel.
   Found with the soak test: no world was ever garbage-collected after you left it (JS heap +250 MB per trip, 4 GB after 22 trips),
   because modules keep the last world in global state - e.g. LW.hospital[id].W / LW.station[id].W (police), AV.apetownExt.last.venues.*.W,
   AV.brandDistrict.group / staff, AV.canals.water.  Each such reference keeps the whole previous city (meshes, colliders, NPCs) alive.
   3 s after you arrive in a new world, this walks the game's object graph (AV.*, bounded) and drops every reference to the world you
   left: properties pointing at the old world / its ctx / its scene group or at any 3D object that lived inside it are removed
   (array entries spliced out, Map / Set entries deleted).  Modules rebuild their state when you visit that world again.
   AV.janitor = { stats: { runs, removed, last: [paths] } } */
'use strict';
(function (AV) {
const J = AV.janitor = { stats: { runs: 0, removed: 0, ms: 0, last: [] } };
let prev = null;
const isDead = (v, T, oldGroup) => { if (T.has(v)) return true; if (v && v.isObject3D) { let p = v; for (let i = 0; i < 64 && p; i++) { if (p === oldGroup) return true; if (p === AV.scene) return false; p = p.parent } } return false };
J.clean = function (old) { if (!old || old === AV.W) return 0; const t0 = performance.now(), cur = AV.W, oldGroup = old.ctx && old.ctx.group, T = new Set([old, old.ctx, oldGroup, old.group].filter(Boolean));
  const seen = new Set([AV.scene, cur, cur && cur.ctx, AV.R, AV.cam, AV.bab]), q = [[AV, 'AV', null, null, 0]], log = []; let n = 0, removed = 0;
  while (q.length && n < 400000) { const [o, path, par, pk, depth] = q.shift(); n++;
    if (o instanceof Map) { for (const [k, v] of [...o]) { if (isDead(k, T, oldGroup) || isDead(v, T, oldGroup)) { o.delete(k); removed++; log.length < 30 && log.push(path + '<map>') } else if (v && typeof v === 'object' && !seen.has(v) && !(v.isObject3D)) { seen.add(v); q.push([v, path + '<map>', null, null, depth + 1]) } } continue }
    if (o instanceof Set) { for (const v of [...o]) if (isDead(v, T, oldGroup)) { o.delete(v); removed++; log.length < 30 && log.push(path + '<set>') } continue }
    if (Array.isArray(o)) { for (let i = o.length - 1; i >= 0; i--) { const v = o[i]; if (v && isDead(v, T, oldGroup)) { o.splice(i, 1); removed++; log.length < 30 && log.push(path + '[' + i + ']') } else if (v && typeof v === 'object' && !seen.has(v) && !v.isObject3D && !ArrayBuffer.isView(v)) { seen.add(v); q.push([v, path + '[]', null, null, depth + 1]) } } continue }
    let keys; try { keys = Object.keys(o) } catch (e) { continue }
    for (const k of keys) { let v; try { v = o[k] } catch (e) { continue } if (!v || typeof v !== 'object') continue;
      if (isDead(v, T, oldGroup)) { /* a per-world record deep inside a module (e.g. LW.hospital.ape_town = { W, ... }): drop the whole record; on a module namespace itself (depth 1): drop just the property */
        try { if (T.has(v) && depth >= 2 && par && pk != null && !Array.isArray(par)) { delete par[pk]; log.length < 30 && log.push(path + ' (record)') } else { o[k] = v.isObject3D ? new THREE.Group() : null; log.length < 30 && log.push(path + '.' + k) }   /* a detached stand-in: late async code (model loads) can still .add() to it harmlessly */ } catch (e) { } removed++; continue }
      if (seen.has(v) || v.isObject3D || ArrayBuffer.isView(v) || v instanceof ArrayBuffer || (typeof Node !== 'undefined' && v instanceof Node) || v.isMaterial || v.isBufferGeometry || v.isTexture) continue; seen.add(v); q.push([v, path + '.' + k, o, k, depth + 1]) } }
  /* gut the departed world itself: whatever closure still holds it now holds an empty shell (worlds are always rebuilt fresh on entry) */
  let gutted = 0; try { if (oldGroup) { const all = []; oldGroup.traverse(x => all.push(x)); for (const x of all) { if (x.children.length) gutted++; x.children = []; x.parent = null } }   /* detach only: geometries may be module caches reused on the next visit */
    for (const o of [old, old.ctx]) if (o) for (const k of Object.keys(o)) { const v = o[k]; try { if (Array.isArray(v)) o[k] = []; else if (v instanceof Map) o[k] = new Map(); else if (v instanceof Set) o[k] = new Set() } catch (e) { } }   /* replace, never mutate: arrays may be shared module data (e.g. a city's road list) */ } catch (e) { console.warn('janitor gut', e) } J.stats.gutted = gutted;
  J.stats.runs++; J.stats.removed += removed; J.stats.last = log; J.stats.visited = n; J.stats.ms = Math.round(performance.now() - t0); return removed };
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); const old = prev; prev = W; if (old && old !== W) setTimeout(() => { if (AV.W === W) try { J.clean(old) } catch (e) { console.warn('janitor', e) } }, 3000) } }
})(window.AV);
