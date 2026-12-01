/* APEVERSE 5.0 G5 - g5_people.js : new pedestrian CHARACTERS from free CC0 packs (owner approved the download, 2026-12-01).
   Bodies: Quaternius "Universal Base Characters" (Superhero male / female, 65-bone humanoid rig, PBR skin with dark / light tones),
   hair meshes skinned to the same rig (parted, long, buns, buzzed, beard) and eyebrows. Clothing: the pack ships bodies in underwear
   only, so G5 paints modern clothes onto the body by skeleton region in the shader (shirt or tank top, long trousers or shorts,
   shoes), keeping the skin texture's shading underneath; colours vary per person.
   Animation: Quaternius "Universal Animation Library" 1 + 2 (CC0). UAL 2 uses this exact rig; UAL 1 uses Rigify names with the
   SAME rest pose, so its clips are retargeted by renaming tracks (DEF-upper_arm.L -> upperarm_l, ...). Clips kept: walk, run,
   idle, talk, phone, sit, dance, drive, swim, consume (eat / drink), carry, yes, fold-arms.
   Plugs into js/gta_people.js through AV.people.make5 (the street walking, fleeing and pooling stay the gameplay agent's code).
   Assets are local (assets/models/g5/, git-ignored; re-fetch with tools/assets/fetch_g5.mjs). Missing assets = old pedestrians.
   ?g5=0 or ?g5people=0 keeps the old pedestrians. */
'use strict';
(function (AV) {
const G5 = AV.g5 = AV.g5 || {}, Q = location.search + location.hash; if (/[?&#]g5(people)?=0/.test(Q) || !window.THREE || !THREE.GLTFLoader) return;
const PP = AV.people; if (!PP) return;
const PE = G5.people = { stats: { loaded: false, err: null, made: 0, clips: 0 } };
const DIR = 'assets/models/g5/', BODY = ['Superhero_Male_FullBody', 'Superhero_Female_FullBody'];
const HAIR = { m: ['Hair_SimpleParted', 'Hair_Buzzed', 'Hair_Long', 'Hair_SimpleParted'], f: ['Hair_Long', 'Hair_Buns', 'Hair_BuzzedFemale', 'Hair_Long'] };
const HAIRCOL = [0x2a1a10, 0x1a1412, 0x5a3a1e, 0x8a6a3a, 0xc8a060, 0x3a2a20, 0x0e0e10];
const SHIRT = [0xf2f2ee, 0x1a1a1e, 0x2a4a8a, 0xc83a2a, 0x3a7a4a, 0xe8c84a, 0x8a3ab8, 0xff8a5a, 0x4ab8c8, 0xd8d0c0];
const PANTS = [0x2a3a5a, 0x1a1a1e, 0xc8b898, 0x3a3a3e, 0x4a5a3a, 0x6a4a2a, 0x8a8a92];
const SHOES = [0xf4f4f0, 0x1a1a1a, 0x6a4a2a, 0xc83a2a];
const load = u => new Promise((ok, no) => new THREE.GLTFLoader().load(DIR + u, ok, undefined, no));
/* ---------- retarget: UAL 1 (Rigify names, sanitised by the loader) -> UE names of the base characters ---------- */
const SIDE = { L: 'l', R: 'r' }, PART = { hips: 'pelvis', spine001: 'spine_01', spine002: 'spine_02', spine003: 'spine_03', neck: 'neck_01', head: 'Head' },
  SIDED = { shoulder: 'clavicle', upper_arm: 'upperarm', forearm: 'lowerarm', hand: 'hand', thigh: 'thigh', shin: 'calf', foot: 'foot', toe: 'ball' };
function ueName(n) { if (n === 'root') return 'root'; let m = /^DEF-(.+)$/.exec(n); if (!m) return null; const k = m[1]; if (PART[k]) return PART[k];
  m = /^(.+?)([LR])$/.exec(k); if (!m) return null; const b = m[1], s = SIDE[m[2]]; if (SIDED[b]) return SIDED[b] + '_' + s;
  m = /^f_(index|middle|pinky|ring)0?(\d)$/.exec(b); if (m) return m[1] + '_0' + m[2] + '_' + s; m = /^thumb0?(\d)$/.exec(b); if (m) return 'thumb_0' + m[1] + '_' + s; return null }
function retarget(clip, rename) { const c = clip.clone(); c.tracks = c.tracks.filter(t => { const i = t.name.lastIndexOf('.'), node = t.name.slice(0, i), prop = t.name.slice(i + 1), to = rename ? ueName(node) : node; if (!to) return false; if (prop === 'scale') return false;
    if (prop === 'position' && to !== 'pelvis') return false; t.name = to + '.' + prop; if (prop === 'position') { const v = t.values; for (let k = 0; k < v.length; k += 3) { v[k] = v[0]; v[k + 2] = v[2] } } return true }); return c }
const WANT1 = { walk: 'Walk_Loop', run: 'Jog_Fwd_Loop', sprint: 'Sprint_Loop', idle: 'Idle_Loop', talk: 'Idle_Talking_Loop', sit: 'Sitting_Idle_Loop', sitTalk: 'Sitting_Talking_Loop', dance: 'Dance_Loop', drive: 'Driving_Loop', swim: 'Swim_Fwd_Loop', interact: 'Interact', pickup: 'PickUp_Table' },
  WANT2 = { phone: 'Idle_TalkingPhone_Loop', consume: 'Consume', carry: 'Walk_Carry_Loop', yes: 'Yes', foldArms: 'Idle_FoldArms_Loop', no: 'Idle_No_Loop' };
/* ---------- clothing painted by skeleton region (attribute aG: 0 skin, 1 shirt, 2 sleeve, 3 trousers, 4 shins, 5 shoes) ---------- */
function regions(mesh) { const g = mesh.geometry; if (g.attributes.aG) return; const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = mesh.skeleton.bones, n = si.count, a = new Float32Array(n);
  const cls = bones.map(b => { const s = b.name; return /^(spine_0[123]|clavicle)/.test(s) ? 1 : /^upperarm/.test(s) ? 2 : /^(pelvis|thigh)/.test(s) ? 3 : /^calf/.test(s) ? 4 : /^(foot|ball)/.test(s) ? 5 : 0 });
  for (let i = 0; i < n; i++) { let bj = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.array[i * 4 + k]; if (w > bw) { bw = w; bj = si.array[i * 4 + k] } } a[i] = cls[bj] || 0 }
  g.setAttribute('aG', new THREE.BufferAttribute(a, 1)) }
function clothe(mat, o) { const m = mat.clone(); m.userData.lin = 1; if (o.map) m.map = o.map; const U = { gShirt: { value: new THREE.Color(o.shirt).convertSRGBToLinear() }, gPants: { value: new THREE.Color(o.pants).convertSRGBToLinear() }, gShoe: { value: new THREE.Color(o.shoe).convertSRGBToLinear() }, gMode: { value: new THREE.Vector2(o.sleeves ? 1 : 0, o.shorts ? 1 : 0) } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float aG;\nvarying float vG;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vG = aG;');
    sh.fragmentShader = 'varying float vG;\nuniform vec3 gShirt, gPants, gShoe;\nuniform vec2 gMode;\nfloat gCloth = 0.;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  { float r = floor(vG + .5), lum = dot(diffuseColor.rgb, vec3(.3, .59, .11)), shade = clamp(.78 + lum * .5, .78, 1.05); vec3 cl = vec3(0.); float k = 0.;
    if (r == 1.) { cl = gShirt; k = 1.; } else if (r == 2. && gMode.x > .5) { cl = gShirt; k = 1.; } else if (r == 3.) { cl = gPants; k = 1.; } else if (r == 4. && gMode.y < .5) { cl = gPants; k = 1.; } else if (r == 5.) { cl = gShoe; k = 1.; }
    diffuseColor.rgb = mix(diffuseColor.rgb, cl * shade, k); gCloth = k; }`).replace('#include <normal_fragment_maps>', 'if (gCloth < .5) {\n#include <normal_fragment_maps>\n}').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  if (floor(vG + .5) > .5 && !(floor(vG + .5) == 2. && gMode.x < .5) && !(floor(vG + .5) == 4. && gMode.y > .5)) roughnessFactor = max(roughnessFactor, .82);') };
  m.customProgramCacheKey = () => 'g5cloth'; return m }
/* ---------- textures: the pack ships 4K PNGs; keep at most 1024 px on the GPU ---------- */
function shrink(t, px) { const im = t && t.image; if (!im || !im.width || im.width <= px) return; const c = document.createElement('canvas'), s = px / Math.max(im.width, im.height); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); if (im.close) try { im.close() } catch (e) { } t.image = c; t.needsUpdate = true }
/* ---------- skinned clone (no SkeletonUtils in lib/): clone the scene, rebind each SkinnedMesh to the cloned bones by name ---------- */
function cloneSkinned(src) { const dst = src.clone(true), byName = {}; dst.traverse(o => { if (o.isBone) byName[o.name] = o }); const srcMeshes = [], dstMeshes = []; src.traverse(o => { if (o.isSkinnedMesh) srcMeshes.push(o) }); dst.traverse(o => { if (o.isSkinnedMesh) dstMeshes.push(o) });
  dstMeshes.forEach((m, i) => { const s = srcMeshes[i]; m.bind(new THREE.Skeleton(s.skeleton.bones.map(b => byName[b.name]), s.skeleton.boneInverses), s.bindMatrix) }); return dst }
/* hair / eyebrows: separate glTFs on the same rig -> bind their meshes to the character's bones */
function addRigged(root, src, mat) { const byName = {}; root.traverse(o => { if (o.isBone) byName[o.name] = o }); let host = null; root.traverse(o => { if (!host && o.isSkinnedMesh) host = o });
  src.traverse(o => { if (!o.isSkinnedMesh) return; const m = new THREE.SkinnedMesh(o.geometry, mat || o.material); m.bind(new THREE.Skeleton(o.skeleton.bones.map(b => byName[b.name] || byName.Head), o.skeleton.boneInverses), o.bindMatrix); m.frustumCulled = false; m.castShadow = true; (host ? host.parent : root).add(m) }) }
let LP = null; const A = { bodies: [], hair: {}, brows: {}, clips: {} };
function loadAll() { if (LP) return LP; const t0 = performance.now();
  LP = Promise.all([...BODY.map(b => load('quaternius_base_chars/' + b + '.gltf')), load('quaternius_ual/UAL1_Standard.glb'), load('quaternius_ual2/UAL2_Standard.glb'),
    ...[...new Set([...HAIR.m, ...HAIR.f, 'Hair_Beard', 'Eyebrows_Regular', 'Eyebrows_Female'])].map(h => load('quaternius_base_chars/hair/' + h + '.gltf').then(g => [h, g]))]).then(r => {
    A.bodies = r.slice(0, 2).map(g => { g.scene.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; const m = o.material; for (const k of ['map', 'normalMap', 'roughnessMap']) shrink(m[k], k === 'map' ? 1024 : 512); if (o.isSkinnedMesh && /Superhero/.test(m.name)) { o.userData.body = true; regions(o) } } }); return g.scene });
    const u1 = r[2], u2 = r[3]; for (const [k, n] of Object.entries(WANT1)) { const c = u1.animations.find(a => a.name === n); if (c) A.clips[k] = retarget(c, true) } for (const [k, n] of Object.entries(WANT2)) { const c = u2.animations.find(a => a.name === n); if (c) A.clips[k] = retarget(c, false) }
    for (const [h, g] of r.slice(4)) { g.scene.traverse(o => { if (o.isMesh) for (const k of ['map', 'normalMap']) shrink(o.material[k], 512) }); (/Eyebrows/.test(h) ? A.brows : A.hair)[h] = g.scene }
    const tl = new THREE.TextureLoader(); return Promise.all(['T_Superhero_Male_Ligh.png', 'T_Superhero_Female_Light_BaseColor.png'].map(f => new Promise(ok => tl.load(DIR + 'quaternius_base_chars/' + f, t => { t.flipY = false; t.encoding = THREE.sRGBEncoding; shrink(t, 1024); ok(t) }, undefined, () => ok(null))))).then(L => { A.light = L;
    PE.stats.loaded = true; PE.stats.clips = Object.keys(A.clips).length; PE.stats.ms = Math.round(performance.now() - t0) }) }).catch(e => { PE.stats.err = String(e); console.warn('g5 people', e); throw e }); LP.catch(() => { }); return LP }
const hairMats = {}; const hairMat = (src, col) => { const k = src.uuid + col; if (hairMats[k]) return hairMats[k]; const m = src.clone(); m.color.setHex(col).convertSRGBToLinear(); m.userData.lin = 1; return hairMats[k] = m };
PE.make = async function (i, tint, idx) { await loadAll(); const r = Math.abs(Math.sin((idx || 0) * 12.9898 + i * 78.233)) % 1, rnd = k => (Math.abs(Math.sin((idx || 0) * 91.7 + k * 37.1)) * 1000) % 1, female = i === 1;
  const root = cloneSkinned(A.bodies[female ? 1 : 0]); let body = null; root.traverse(o => { if (o.isSkinnedMesh && o.userData.body) body = o });
  const o = { shirt: SHIRT[(rnd(1) * SHIRT.length) | 0], pants: PANTS[(rnd(2) * PANTS.length) | 0], shoe: SHOES[(rnd(3) * SHOES.length) | 0], sleeves: rnd(4) < .55, shorts: rnd(5) < .4, map: A.light && rnd(9) < .5 ? A.light[female ? 1 : 0] : null };
  if (body) body.material = clothe(body.material, o);
  const hl = HAIR[female ? 'f' : 'm'], hn = hl[(rnd(6) * hl.length) | 0], hc = HAIRCOL[(rnd(7) * HAIRCOL.length) | 0]; let hm = null; A.hair[hn] && A.hair[hn].traverse(x => { if (!hm && x.isMesh) hm = x.material });
  if (A.hair[hn]) addRigged(root, A.hair[hn], hm && hairMat(hm, hc)); if (!female && rnd(8) < .35 && A.hair.Hair_Beard) { let bm = null; A.hair.Hair_Beard.traverse(x => { if (!bm && x.isMesh) bm = x.material }); addRigged(root, A.hair.Hair_Beard, bm && hairMat(bm, hc)) }
  const br = A.brows[female ? 'Eyebrows_Female' : 'Eyebrows_Regular']; if (br) { let bm = null; br.traverse(x => { if (!bm && x.isMesh) bm = x.material }); addRigged(root, br, bm && hairMat(bm, hc)) }
  root.traverse(x => { if (x.isMesh) { x.frustumCulled = false; x.castShadow = true } });
  const holder = new THREE.Group(); holder.add(root); const mixer = new THREE.AnimationMixer(root), clips = {}; for (const [k, c] of Object.entries(A.clips)) clips[k] = mixer.clipAction(c); (clips.walk || Object.values(clips)[0]).play();
  PE.stats.made++; return { root: holder, mixer, clips, cur: 'walk', g5: o } };
PP.make5 = PE.make; PE.preload = loadAll; PE.assets = A;
})(window.AV);
