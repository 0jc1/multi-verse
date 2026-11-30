/* APEVERSE DESKTOP - pipeline helper: decode EXT_mesh_gpu_instancing from a GLB into a JSON sidecar.
   Godot 4.7's runtime glTF importer ignores this extension (each instanced node would show once), so the desktop world loader
   builds one MultiMeshInstance3D per instanced node from <world>/instances.json. Output: [{node, name, n, trs:[tx,ty,tz,qx,qy,qz,qw,sx,sy,sz, ...]}] */
import fs from 'node:fs';
const COMP = { 5126: ['readFloatLE', 4], 5123: ['readUInt16LE', 2], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5120: ['readInt8', 1] };
const NUM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
export function extractInstances(glbPath) {
  const b = fs.readFileSync(glbPath);
  const jlen = b.readUInt32LE(12); const j = JSON.parse(b.slice(20, 20 + jlen).toString());
  const binStart = 20 + jlen + 8;               // BIN chunk header (length + type) follows the JSON chunk
  const read = (ai) => {
    const a = j.accessors[ai], bv = j.bufferViews[a.bufferView], [fn, sz] = COMP[a.componentType], n = NUM[a.type];
    const stride = bv.byteStride || sz * n, base = binStart + (bv.byteOffset || 0) + (a.byteOffset || 0), out = new Array(a.count * n);
    const norm = a.normalized ? { 5123: 65535, 5121: 255, 5122: 32767, 5120: 127 }[a.componentType] : 0;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) { let v = b[fn](base + i * stride + k * sz); if (norm) v = Math.max(v / norm, -1); out[i * n + k] = v }
    return { v: out, count: a.count };
  };
  const res = [];
  (j.nodes || []).forEach((nd, idx) => {
    const e = nd.extensions && nd.extensions.EXT_mesh_gpu_instancing; if (!e || nd.mesh == null) return;
    const at = e.attributes || {}, T = at.TRANSLATION != null ? read(at.TRANSLATION) : null, R = at.ROTATION != null ? read(at.ROTATION) : null, S = at.SCALE != null ? read(at.SCALE) : null;
    const count = (T || R || S).count, trs = [];
    for (let i = 0; i < count; i++) trs.push(...(T ? T.v.slice(i * 3, i * 3 + 3) : [0, 0, 0]), ...(R ? R.v.slice(i * 4, i * 4 + 4) : [0, 0, 0, 1]), ...(S ? S.v.slice(i * 3, i * 3 + 3) : [1, 1, 1]));
    res.push({ node: idx, name: nd.name || '', n: count, trs: trs.map(x => Math.round(x * 1e4) / 1e4) });
  });
  return res;
}
