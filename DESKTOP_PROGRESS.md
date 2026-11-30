# Apeverse Desktop: progress

Newest entries first. FPS figures always name the machine. Nothing here has run inside Unreal yet, because the engine is not installed.

## Status at a glance (2026-11-30)

| Area | State | Verified how |
|---|---|---|
| Worktree / branch | ✅ `apeverse-desktop-unreal-wt` on `apeverse-desktop-unreal`, cut from `apeverse-3.0-babylon-exp` @ `225e192` | `git worktree list` |
| Hardware facts | ✅ recorded in `PERFORMANCE_REPORT.md` | Windows CIM queries on the laptop |
| Toolchain | ⛔ UE 5.8, Epic Launcher, Visual Studio, Blender missing; Git LFS 3.8.1 + Node 26 present | Filesystem, registry and `vswhere` checks. Install steps in `BUILD_INSTRUCTIONS.md` |
| Shared data exporter | ✅ `apeverse-shared/1`: 22/22 playable worlds, 60 NPCs, 211 missions, 615 items, 115 tops, 39 homes, 8 vehicle kinds | `export_shared.mjs` + `validate_shared.mjs` (OK) + `test_shared.mjs` (all pass) |
| UE5 C++ project | 🟡 6 modules written (~3,100 lines including build files). **Never compiled**: no engine or compiler on this machine | Manual API review only |
| Milestone B slice | 🟡 code paths for the district, movement, driving, presets, NPCs and traffic exist; art, lighting and measurement not started | Top-view preview of the exact block-out data: `docs/desktop/chiang_mai_blockout_ue.svg` |

## Audit (Milestone A1, read-only)

### Repository: github.com/0jc1/multi-verse (main clone: `apeverse GITHUB (multi-verse repo)`)

| Branch | Head | State |
|---|---|---|
| `apeverse-2-integration` | `7d046e3` "ledger for rounds 6-7 (22 worlds, int22 161/161, gps 140/142)" | Integrated 2.x line; pushed |
| `apeverse-3.0-babylon-exp` | `225e192` "FPS-after-travel suite … Ape Town 24 → 23 → 22 FPS" | Babylon.js 7.31 adapter, ApeEstate, wardrobe; pushed. **Base of this branch.** |
| `apeverse-3.1-chiangmai-demo` | `225e192` (no commits of its own yet) | Local only (not on origin). Its worktree has **10 uncommitted files** from the session building the Chiang Mai 3.1 demo; left untouched. |
| `apeverse-desktop-godot` | `225e192` | Earlier desktop attempt in **Godot 4.7.2**: `apeverse-desktop-wt\desktop\` (uncommitted, modified 2026-11-30 11:10–11:26) has a Godot project, a content pipeline and GLB exports of Ape Town and Chiang Mai. **Not touched.** That is why this work uses a new folder, `apeverse-desktop-unreal-wt`. |
| `main` | `60a9240` "da nang 2" | Never touched |

Other worktrees exist as well (integration, gameplay, global worlds, living world, new worlds, cinematic, preview, sevilla). None were modified.

### Local builds (servers listening at the time of the audit)

| Folder | Port | HEAD | Dirty |
|---|---|---|---|
| `apeverse-play-wt` | 8101 | `b627c6e` (detached, stable 2.3 release) | clean |
| `apeverse-babylon-wt` | 8103 | `225e192` | clean |
| `apeverse-chiangmai-wt` | 8105 | `225e192` + work in progress | 10 files (another session) |

### Docs read

- `CLAUDE.md`: no build step; classic scripts on a global `AV`; Three.js r128; owner's rules.
- `docs/ROADMAP_AND_PROGRESS.md`: the 3.0 priorities. Native migration and NPC / vehicle physics are not started there; laptop-only assets are listed.
- `docs/BABYLON_MIGRATION_AUDIT.md`:
  - 174 scripts: 55 reuse, 100 adapter, 19 rewrite;
  - the existing `apeverse-world/1` export from inside the browser;
  - the adapter runs at 55–65 % of Three.js FPS on the Iris Xe laptop.

The desktop exporter extends `apeverse-world/1` instead of inventing a new world format.

### Assets

| Folder | Size | Notes |
|---|---|---|
| `assets/media` | 3.0 GB | Owner's films, laptop-only |
| `assets/maps` | 65 MB | 16 illustrated city maps (incl. `chiang_mai.png`, `chiang_mai_hostel.png`), laptop-only, present in `apeverse-play-wt` |
| `assets/music` | 63 MB | Owner's tracks, laptop-only parts |
| `assets/models` | 9.4 MB | 21 Quaternius CC0 models + 3 Astro-9 generated |
| `assets/estate` | 2.3 MB | ApeEstate photos |
| `assets/reference/giant_hostel` | 12 MB | 5 reference photos, provenance not recorded |
| `assets/sfx` | 17 MB | CC0 packs |
| `assets/hdri` | 1.6 MB | 1 CC0 HDRI |

There is no top-level `models/` folder: models live in `assets/models/`. Licences are in `ASSET_REGISTER.md`.

### Content in the browser game (from the exporter)

| Content | Count |
|---|---|
| Worlds | 22 playable (31 catalogue entries plus 8 builder-only) |
| Named NPCs | 60, with English + Spanish lines |
| Missions | 211 |
| Items | 615 |
| Wardrobe | 115 tops, 33 hairstyles, 17 beards; bottoms, shoes, hats, accessories, 8 outfit presets |
| Homes | 39 |
| Businesses | 1 commercial unit (Madrid) |
| Careers | 5 |
| Vehicle kinds | 8 (bicycle, scooter, e-scooter, hover, tuk-tuk, car, hoverbike, woblr) |

## What was implemented this session

### Shared data (`tools/desktop/`, `shared/`)

- **`export_shared.mjs`** loads the browser game's 180 scripts in index.html order into a Node `vm` sandbox, with the real Three.js r128 and stubbed DOM / audio. 179 of them run; `local/music_local.js` is laptop-only and absent from the worktree.
  - It reads the live `AV` object and **builds each world headlessly**, with a fresh sandbox per world so results don't depend on order.
  - It never edits the browser sources. Module-private tables (the wardrobe) are exposed by an in-memory patch only.
- **2.5-D block-out:** every collider footprint gets a roof height and colour by raycasting down into the real browser geometry. The browser merges static meshes, so mesh bounds were useless.
  - For street-network worlds (Sevilla, Cádiz, Oaxaca, Chefchaouen, Rio) it rasterises the walk mask: buildings are where `surface()` is null.
  - Each world also gets a coarse ground-height grid.
- **`validate_shared.mjs`** checks sha256 hashes against the manifest, required fields, cross-references and tuple shapes.
- **`test_shared.mjs`** checks:
  - the coordinate conversion: determinant −1, north → UE +X, yaw at 6 angles;
  - slice facts: the hostel and Big Blues face each other across the road; the hostel → gate → bazaar order; pink facade blocks at the hostel; streets and named NPCs present.
- **`preview_world.mjs`** draws a top-view SVG of what Unreal will build, in Unreal's frame.
- **`sync_shared_to_unreal.ps1`** stages the export into `Content/SharedContent` for packaged builds.
- `shared/README.md` documents the format; `shared/schema/apeverse-world-1.schema.json` is the JSON Schema.

### Unreal project (`unreal/ApeverseDesktop/`, UE 5.8, C++)

| Module | Contents |
|---|---|
| `ApeverseWorldData` | `FApeCoords` (the single conversion), shared structs, `UApeSharedContentSubsystem` (loads manifest, NPCs, missions, homes, vehicles, items, worlds), `AApeWorldBlockoutActor` (instanced, colour-bucketed block-out with collision, streets, ground, landmark labels) |
| `ApeverseNPCSim` | `UApeNPCSimSubsystem`: residents with homes, workplaces, shifts and needs (hunger / energy / social); three detail tiers (Full actor < 60 m, Near moving < 250 m, Statistical); nearest-first cap of 40 actors; tier-change event |
| `ApeverseTraffic` | `AApeTrafficActor`: lane graph from the shared road segments (two directions, joined at junctions, U-turns at dead ends), left-hand traffic for Thailand / Japan, car following, instanced bodies |
| `ApeverseEconomy` | `UApeEconomySubsystem`: credits (starting at 120, as in the browser), ledger, rent / buy homes from the shared catalogue, businesses with stock, price and footfall, daily tick |
| `ApeverseSave` | `UApeSaveGame` + `UApeSaveSubsystem`: own slots (never the browser's saves), economy round-trip, read-only import of a browser "Export save" JSON (name, world, money, day, look, homes) |
| `ApeverseDesktop` | See below |

The `ApeverseDesktop` module contains:
- `AApeGameMode`: on the engine's empty Entry map it builds the sky, sun (time of day), sky light, fog, post-process, district, traffic, residents and parked cars, and places the player 4 m outside the Giant Hostel.
- `AApeCharacter`: third-person, WASD / mouse / gamepad, run, jump, talk (E) using the shared NPC lines, drive (F), preset cycling (F5). Enhanced Input is built in code.
- `AApeChaosCar`: Chaos wheeled vehicle with wheel classes and the template's bone names.
- `AApeArcadeCar`: asset-free fallback tuned from the browser's `car` stats.
- `AApeNpcActor`.
- `UApeGraphicsPresets`: Laptop / Medium / High / Ultra / Cinematic, GPU auto-detect, saved choice, `-ApePreset=` flag, `ape.Preset` console command.
- `AApeHUD`: time, credits, preset, FPS labelled with the GPU name, speed, prompts, dialogue.

Config: DX12 SM6 (SM5 fallback), Lumen / VSM / Nanite enabled at project level and switched per preset, Enhanced Input classes, Git LFS attributes and a `.gitignore` for generated folders.

## What was tested

| Test | Result | Machine |
|---|---|---|
| Full export, all worlds | 22/22 worlds; ~9.5 min | Iris Xe laptop (CPU only; no GPU used, so no GPU lock needed) |
| `validate_shared.mjs` | OK | laptop |
| `test_shared.mjs` | 17/17 pass (an earlier "pink facade" check failed; it showed the browser builds the hostel off-white, see Known gaps) | laptop |
| Chiang Mai block-out preview | `docs/desktop/chiang_mai_blockout_ue.svg`: 408 blocks, hostel / Blues / gate / bazaar in the expected places, map orientation kept | laptop |
| **Unreal C++ compile** | **Not run: no UE, Visual Studio or any C++ compiler on the machine** | n/a |
| **In-engine play, FPS per preset** | **Not run** (needs the engine) | n/a |

## Known gaps and risks

- **The Giant Hostel's pink front is not in the browser data at `225e192`.**
  - `js/world_chiang_mai.js:355` builds the hostel walls off-white (`0xf2efe8`).
  - The photo textures (`data/tex_giant_hostel.js`, `AV.TEX_GH`) exist but `index.html` does not load them.
  - So the block-out shows an off-white hostel. The pink facade is modelled in the B6 art pass from `assets/reference/giant_hostel/`.
  - The 3.1 Chiang Mai demo session may be changing this in its own worktree; re-export after it lands.
  - The exporter now marks textured blocks (`texture` field) so hero facades can be found automatically.
- **The C++ is unverified.** It was written against the UE 5.x APIs as I know them and reviewed by hand. Expect a few compile fixes on the first build, most likely around engine API signature changes in 5.8. Fix them before anything else.
- **Wheel bone names** for the Vehicle template SportsCar are preset as `Phys_Wheel_FL/FR/BL/BR`. Check them in the template (BUILD_INSTRUCTIONS step 8).
- **NPC and car movement is straight-line** toward targets. There is no navmesh yet, so NPCs can walk into walls between venues. Next step: a NavMesh bounds volume around the district plus `UNavigationSystemV1` paths, or the browser's walk graph (`W.mapNav` is exported for worlds that have one).
- **The block-out is boxes.** Roofs, awnings and the hostel's exact facade come from the B6 art pass. Some colliders are thin walls or fences that render as low slabs, which is correct, but they look odd.
- **Street-network worlds** get their buildings from a 2 m walk-mask raster: blocky edges, good enough for layout.
- **Laptop-only media** (films, music, maps) are referenced by path only.
- Real venue names and the Giant Hostel photos need permission before any public build (`ASSET_REGISTER.md`).

## Next steps (in order)

1. The owner runs `BUILD_INSTRUCTIONS.md` steps 0–5. Then a session compiles, fixes compile errors and measures FPS for the four viewpoints at each preset (Iris Xe laptop, GPU lock held).
2. B3: Vehicle template migration plus `BP_ApeCar`; tune the Chaos car on the moat road.
3. Navmesh for residents; promote nearby traffic cars to Chaos on contact.
4. B6 art pass with free Megascans (F1) and, if approved, P1–P3. Start with the Giant Hostel hero facade, Big Blues and the Tha Phae Gate brick.
5. B7 lighting: golden hour and night neon; Laptop preset ≥ 30 FPS gate.

## Log

- **2026-11-30** (Iris Xe laptop, this session):
  - Milestone A done apart from the owner-only installs: audit, hardware, toolchain check, docs, worktree.
  - Shared exporter, validator and tests: 22/22 worlds.
  - UE 5.8 C++ project (6 modules) written but not compiled.
  - Milestone B code started: district boot, movement, Chaos plus arcade driving, presets, residents, traffic.
