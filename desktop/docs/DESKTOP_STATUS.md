# Apeverse Desktop: status, limitations, next steps

Branch `apeverse-desktop-godot`, cut from the browser 3.0 branch at `225e192`. Engine: Godot 4.7.2 (see ENGINE_CHOICE.md). Benchmark: BENCHMARK.md (raw table) and BENCHMARK_FINDINGS.md (comparison + verdict). Screenshots: `screenshots/`.

## Failures and open problems first

| Problem | Effect | Status / next step |
|---|---|---|
| The MP4 films and living paintings do not play | Godot only decodes Ogg Theora video. | Screens and paintings show images captured from the browser (posters and film frames), and cinema screens cycle them. Next: transcode the films to `.ogv` in the pipeline, which needs a converter (ffmpeg) download and the owner's OK. |
| Characters are procedural | Each one is a 17-bone Skeleton3D with one GPU-skinned mesh and blended code poses (idle / walk / run / talk / dance / sit / work). They read as chunky toy apes, not the browser's sculpted `chars_real` apes. | Needs real rigged meshes (Blender, or a CC0 rig + Mixamo-style clips). Bone names are already set up for a drop-in `build()` replacement. Needs the owner's approval for assets. |
| The browser's custom shaders are not ported | Water, flora wind and the sky dome are not carried over. | Native replacements: a water shader (applied when a material matches the water heuristic; Ape Town's current bake has none), wind-animated vegetation (MultiMesh), a procedural sky with time of day, and rain. The browser flora (palms etc.) is not in the static bake, so the town has native vegetation instead of the browser's trees. |
| Some signs and boards were black | The GLB bake drops canvas textures. | The pipeline now captures every canvas-textured sign plane (world matrix + image) and the desktop rebuilds it. Boards whose face is welded into a merged mesh can still show their dark backing. |
| Browser JS mission checks (`test` stages) are JS functions | Native code can't run them directly. | The common patterns are ported as named native checks: ate/drank, owns a home, inside the home, slept, deliver to a named place, stay with the crowd for 20 s, finish N missions here. So are events: paintings studied, shift, pool, plus talks via `at`. The whole "Welcome to Ape Town" story is tested end to end. Unrecognised checks still complete on the next interaction. |
| Dialogue `if` / `do` functions are snapshots | Options that depend on JS conditions always show; JS side effects are skipped. | Plain-data effects (go / end / adv / aff / money / give / start) work. The function sources are exported (`ifSrc` / `doSrc`) for porting. |
| First run compiles shaders | The first launch of a new driver/build took 40–75 s to first frame; warm launches take about 5 s. | Next: ship a pipeline cache warm-up or the Compatibility renderer for Low. |
| Benchmark noise | Several sessions share this laptop's GPU, and the Iris Xe throttles. Identical runs measured 20–135 FPS on Medium depending on the moment. | The benchmark interleaves browser and desktop over rounds under the GPU lock and reports medians with every round shown. Treat single numbers with care. |
| Export templates are not installed | The exe is the official Godot runtime binary (172 MB, includes the editor) plus a 0.1 MB `.pck`. | With the 1.28 GB templates (owner approval needed), the same preset exports a stripped exe of about 70 MB. |
| Traffic lanes | Chiang Mai: cars drive the browser map roads (right-hand lane, turning at junctions). Ape Town exports no roads, so cars drive A* lanes on a wide-clearance grid and also use plazas. | Author a road graph for Ape Town (or pedestrianise it and keep only delivery carts). |
| Venture lots in dense cities | Chiang Mai's old town has few free 10 × 10 m lots near the player. | The search widens to 55 m. Next: authored lots per world. |
| Save compatibility is partial | Money, items, name, reputation, day, relationships, missions and look are mapped both ways. Browser-only state is kept verbatim in `S.browser` and written back on export. | Desktop-only state (businesses, ventures, career, brand) is not understood by the browser build yet. |

## What works (tested)

`--smoke` passes **25/25 headless** (Ape Town; Chiang Mai 24/24 — it has no welcome story) on Ape Town, on Chiang Mai, and on the built exe. It checks:
- world load, static geometry, colliders and walk grid;
- 10–12 named NPCs with routines, the crowd, traffic, parked vehicles, vegetation and music;
- the player walks under physics and NPCs walk A* paths;
- buying at a counter (money + bag), and conversations with options;
- starting and advancing a story mission, and generating a dynamic mission;
- driving under VehicleBody3D physics (59 km/h in 2 s), getting out;
- buying a business, building a nightclub venture, the daily payout and festival events;
- save + load, and a browser-save export → import round trip;
- the full "Welcome to Ape Town" story mission played through the native checks.

### Content pipeline (automated, re-runnable)

1. `run_export.ps1` drives the real browser build headless on the GPU, through the shared GPU lock, with its own save key.
2. It exports:
   - `apeverse-world/1` data, extended: places, colliders, interactables, NPCs, 15 / 12 missions with stages and inline talks, 19 dialogue trees, businesses, homes;
   - a 1 m walk/height field;
   - NPC looks;
   - the shared catalogue: 615 items, 5 playlists (47 tracks), 60 NPC personas, the save schema;
   - media surfaces: paintings, cinema screens, sign canvases;
   - the static world GLB: Ape Town's native bake (17 MB); Chiang Mai via the mirror (64 MB, 352 instanced nodes).
3. `build_content.mjs` builds `godot/content`. It decodes `EXT_mesh_gpu_instancing` (which Godot's runtime importer ignores) into MultiMeshes and hard-links media and music.

### Coverage of the brief's content list

| Brief item | Status |
|---|---|
| Cities | Ape Town and Chiang Mai. The loader is generic, so any world the browser can export loads. |
| Planets | Not migrated yet (the brief says to wait). |
| Buildings | Yes. |
| Interiors | Only what is in the static bake. The walk-in interiors are separate browser scenes and are not exported yet. |
| Characters | Looks are imported; the meshes are procedural. |
| Clothing | Colours only. |
| Cars | Native physics vehicles. |
| Missions and conversations | Yes. |
| Businesses and properties | Yes. |
| Music | Yes. |
| Multimedia | Images; video is a limitation (see above). |
| Progression and inventory | Via save import/export. |

### Native graphics

- Physically based materials, with the browser's unlit and blended materials corrected: sRGB vertex colours, emissive-as-albedo, opaque where alpha is 1.
- A dynamic sun with cascaded shadows and a time-of-day sky; Apeverse colour grading (saturation, ACES).
- SSAO / SSR / SSIL / SDFGI / volumetric fog by preset, and FSR upscaling on Low and Medium.
- Clear-coat car paint, glass and emissive lamps with real spotlights at night; warm business lights at night.
- Wind-animated grass, flowers, bushes and a jungle tree ring.
- Rain; visibility ranges (distance culling) by preset.

### Graphics presets (F4)

| Preset | Settings | Target |
|---|---|---|
| Low | 0.67 × FSR, 1k shadows | Ordinary laptops |
| Medium | 0.85 × FSR, SSAO, glow | The default here |
| High | Native resolution, TAA + 2× MSAA, SSR, volumetric fog | Gaming laptops |
| Ultra | 4× MSAA, SDFGI, SSIL, 8k shadows | Gaming PCs |

Crowd size, traffic, lamp budget and vegetation density follow the preset too.

### Simulation

- **Named NPCs** have daily routines: home → breakfast → work post → lunch → work → meet a friend → evening venue → sleep. Each has a friend, shows a speech-bubble when you walk past, and has affinity ("relationships") that changes through dialogue and gifts.
- **Crowds** wander between places and gather at events.
- **AI traffic** is kinematic: it brakes for obstacles and lights up at night.
- **Events:**
  - spontaneous ones: a busker, a market rush (−30 % prices), a tropical shower, and NPCs needing help (dynamic errand missions);
  - a night festival every third evening;
  - player-organised festivals.

### Creative and business systems

- Buy and run the world's businesses: staff, prices, promo nights, daily income.
- Buy homes and sleep in them.
- Build ventures on free lots: a hostel, bar, restaurant or nightclub, as a real building with a neon sign.
- A music career: gigs on the stage gather a crowd and pay; record tracks for royalties; found a label.
- A clothing brand: produce stock; the crowd visibly wears your colours, and it sells daily.

### Windows build

`build_windows.ps1` produces `build/ApeverseDesktop/`: `ApeverseDesktop.exe`, `.pck`, `content/` and `README.txt`, plus a zip.

## Next steps (in order)

1. Run the interleaved benchmark after every graphics change. Decide on migrating more worlds only if the native build shows a clear, repeatable benefit.
2. Real rigged characters and clothing meshes (asset approval).
3. Film transcoding to Ogg (converter approval).
4. The GPS road graph for traffic, and walk-in interiors as separate scenes.
5. Port the common JS mission checks and dialogue conditions as named desktop checks.
6. Export templates (approval) for a ~70 MB stripped exe, and a shader warm-up.
