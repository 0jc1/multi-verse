# Apeverse G4: the graphics system (branch `apeverse-4.0-graphics`)

The owner's brief (2026-12-01) asked for a generational visual leap: GTA-style realism and immersion while keeping Apeverse's identity. Chiang Mai is the first prototype, and the system must be reusable for every city and planet. This branch is a separate worktree (`apeverse-graphics-wt`). It never touches the stable builds or the other agents' branches.

## 1. Engine assessment (what limits the current look, and what to do about it)

**The engine itself is not the bottleneck. How the cities are drawn is.**
- Three.js r128 already has:
  - physically based materials;
  - soft shadow maps;
  - image-based lighting through PMREM;
  - an HDR post chain (bloom, ACES, grade);
  - instancing.
- The 3.0 Babylon mirror did not improve the image. It copied the same flat geometry into another engine, approximated every custom shader (sky, water, foliage sway) and added a second scene graph. That cost frame time and caused the black / white screen and the GPU freeze.

**Measured limits of the current Chiang Mai** (baseline, `docs/shots_g4/before/`):

| Limit | Evidence | G4 answer |
|---|---|---|
| Every surface is a flat vertex colour or a small canvas drawing | roads, pavements, walls look like plastic | `g4_surface.js`: per-pixel PBR materials (14 CC0 photo-scanned sets) |
| No shadows on Medium (the preset the laptop uses) | `core.js` enabled shadows on High only | shadows from Medium up, sized per preset |
| Nothing sits on the ground | no ambient occlusion | baked contact AO (ground skirts + wall feet) |
| Trees are blobs, cones and spheres | `K.species.candyTree`, `bush` | `g4_flora.js`: leaf-card trees with dappled shadows |
| Night is flat blue | no light falls from the lamps | `g4_night.js`: light pools, halos, real lights on High+ |
| Washed-out milky sky | haze and cloud cover too high, ambient too strong | per-world LOOK (sky, fog, ambient, grade) |
| 4–6.7 M triangles per frame, 27–38 FPS | the 4.0 prop streamer drew zero-scaled instances; whole districts drawn even off-screen | draw only the near instances; split districts into 48 m tiles (frustum, shadow and fog culling) |

**Decision.** G4 runs on Three.js. On this branch it is the default: `index.html` adds `?engine=three` when no engine is given, and `?engine=babylon` still opts into the Babylon renderer. `babylon_mirror.js` is not modified here; the gameplay agent owns a fix to it.

**When another engine is worth it.** For photoreal humans, cars and Nanite-scale cities, the answer is a **separate desktop prototype**. It does not replace this game. The Unreal desktop branch (`apeverse-desktop-unreal`) already exists for that. Inside the browser, WebGPU with Three r16x is the next step: node materials, GPU-driven culling and real SSAO / SSR. It needs a Three.js upgrade from r128, which touches every file that uses the r128-only APIs. It is planned as its own milestone, not mixed into this one.

## 2. Modules

| File | What it does | Reusable how |
|---|---|---|
| `js/g4_core.js` | Low / Medium / High / Ultra presets, shadows per preset, contact AO, 48 m spatial chunking + fog culling, per-world LOOK, world hooks, `AV.g4.status()` | A world joins with `AV.g4.WORLDS[id] = { ... }` |
| `js/g4_surface.js` | Triplanar world-space PBR detail chosen per pixel. Floors: asphalt, paving, grass, earth, cobbles, stone. Walls: plaster, old plaster, brick, timber. Roofs: clay tiles, corrugated metal. Keeps each world's colours. | Works on any world built with `world_kit` materials |
| `js/g4_flora.js` | Biome vegetation: rain trees, round trees, palms, bananas, bougainvillea, hedges, streamed grass tufts. Leaf atlas painted in code, leaf-shaped shadows, chunked instancing. | `flora: 'tropical'`. Other biomes (temperate, desert, alien) are added as new functions. |
| `js/g4_night.js` | Lamp light pools + halos, nearest real point lights (High 2, Ultra 4) | World fills `ctx.g4lamps` |
| `js/g4_cm.js` | Chiang Mai config + LOOK | Template for the next city |
| `tools/assets/fetch_g4.mjs` | Downloads the CC0 Poly Haven texture sets (28 MB, not in git) | Re-runnable |
| `tools/tests/suite_g4_cm.js` | 9 fixed viewpoints. Per view: FPS, draw calls, triangles, a white / black / flat-screen check, a screenshot. Plus a triangle probe. | Copy per city |
| `tools/tests/bg_run.mjs` | Runs any suite in the background: shared GPU lock, below-normal priority, headless | All suites |

## 3. Presets

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Sun shadows | off | 1024, 40 m | 2048, 55 m | 4096, 75 m |
| Surface detail | off | 512² layers | 512² | 1024² |
| Contact AO | off | on | on | on |
| Vegetation density | old procedural set | ×1 | ×1.4 | ×2 |
| Real lamp lights at night | 0 | 0 | 2 | 4 |
| Pixel ratio cap | 1 | 1.15 | 1.5 | 2 |

## 4. Adding the next city

1. In the world builder, push lamp positions to `ctx.g4lamps`.
2. Add `AV.g4.WORLDS.<id> = { flora: '<biome>', aoK, surfFade }` and `AV.g4.LOOK.<id> = { grade, sky, fog }` in a `g4_<city>.js`.
3. Copy `suite_g4_cm.js` with the city's own viewpoints. Capture *before* from the commit before the change, and *after*.

## 5. Asset licences

- Every G4 texture is CC0 1.0 from Poly Haven. See `assets/g4/LICENSES.md`.
- Vegetation, AO and light textures are generated in code: no licence needed.
- The large Poly Haven tree and grass scans (1.7–4.7 M triangles each) were evaluated and rejected as far too heavy for a browser city.
