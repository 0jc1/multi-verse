# G4 graphics: integration handoff (2026-12-01)

**Status: READY FOR MASTER INTEGRATION** (stable checkpoint, nothing in progress).

- **Branch:** `apeverse-4.0-graphics` (pushed to `origin`)
- **Worktree:** `C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-graphics-wt`
- **Based on:** `d982870` (4.0 living worlds)
- **Contains:** the gameplay agent's Babylon fix `bf637ee`, cherry-picked as `dd01611`
- **Playable:** http://localhost:8109 (hidden server from this worktree)
- **Design:** `docs/G4_GRAPHICS.md`
- **Status and progress log:** `docs/ROADMAP_AND_PROGRESS.md`, section "4.0 Graphics: G4"

## 1. Changed files (vs `d982870`)

**New files.** These can't conflict.
- `js/`: `g4_core.js`, `g4_surface.js`, `g4_flora.js`, `g4_night.js`, `g4_backdrop.js`, `g4_ssao.js`, `g4_camera.js`, `g4_cm.js`
- `assets/g4/`: `manifest.json`, `LICENSES.md`. The textures themselves are not in git (§3).
- `tools/assets/fetch_g4.mjs`
- `tools/tests/`: `bg_run.mjs`, `suite_g4_cm.js`, `g4_compare_page.mjs`
- `docs/`: `G4_GRAPHICS.md`, `G4_INTEGRATION.md`, `shots_g4/` (before, after, after_high, after_backdrop_fix, `compare.html`)

**Edits to shared files.** All are small and additive.

| File | Change | Why |
|---|---|---|
| `index.html` | Loads the 8 `g4_*.js` scripts before `babylon_mirror.js`. A one-line inline script adds `?engine=three` when the URL names no engine. | G4 is Three.js-native. **Integration decision:** see §4.1. |
| `js/sky.js` | Per-world `W.sky.skyK` (sky radiance + matching fog), `W.sky.amb` (ambient scale), `W.sky.moonK` (moonlight scale). | All default to 1, so worlds that don't set them are unchanged. |
| `js/gfx.js` | One line: `X.preBloom` pass hook after the RenderPass. | Used by the SSAO pass. Empty by default. |
| `js/v4_dress.js` | `im.count = n`: draw only the near instances. Per-world `lamp: [null]` (Chiang Mai has no European lamps). | Zero-scaled instances still cost every vertex: 2–3 M wasted triangles per frame. **This helps every world.** |
| `js/world_chiang_mai.js` | Exports `ctx.g4lamps` (pole lamps) and `ctx.g4spill` (open shopfronts). Old blob trees, bushes and ferns are skipped when G4 vegetation is on, with the same `rng` use so the layout is unchanged. | Night lighting and vegetation. |
| `js/babylon_mirror.js` | Only the cherry-picked `bf637ee`, byte-identical to the gameplay branch. | |
| `tools/tests/run_tests.mjs` | `--query` option, e.g. `--query engine=three`. | A/B runs. |
| `.gitignore`, `docs/ROADMAP_AND_PROGRESS.md` | Appended sections. | |

## 2. Shared code dependencies

G4 hooks into the game only through existing public points. It never edits gameplay state.

- **World hooks.** `AV.onWorldEnter` is chained; work starts 0.9 s after arrival.
- **Quality.**
  - `AV.applyQuality` and `AV.cycleQuality` are wrapped (Ultra added).
  - `AV.R.render` is wrapped for the shadow refresh every 2nd frame on Medium.
  - `AV.frameFns` hosts the camera.
- **World and kit APIs.**
  - It reads `W.ctx.group`, `W.ctx.cols` / `circles`, `W.ctx.upd`, `W.mapRoads`, `W.surface`, `AV.isFree`.
  - Vegetation materials are built with `AV.kit.floraMat` / `swayify`.
- **`AV.gfx` (gfx.js).** `defPost.grade` (per-world look), `preBloom`, `debug().rebuild()`.
- **`AV.LW.avatar` / `AV.LW.toggleTP` (lw_onboard.js).** The cinematic camera sits on top of the existing third person.
  - It is the default in G4 cities, except under `#autotest`.
  - The player's choice of first person is saved in `S.set.g4fp`.
- **`AV.w41.cmPlan` (4.1 branch, optional).** Wrapped once at `load` to capture the reserved venue plots, so G4 never plants on them. G4 never calls it itself, because it resets the alley gaps.
- **Rendering-only property changes on game objects.**
  - `castShadow` on skinned characters within 14 / 22 / 34 m. `perf_guard.js` also writes this.
  - Large static district meshes are split into 80 m child tiles. The original Mesh stays in place, with empty geometry, and parents its tiles, so world code that toggles `.visible` or swaps `.material` still works.
- **Escape hatch.** `?g4=0` turns the whole G4 system off.
- **Scope.** Only worlds listed in `AV.g4.WORLDS` get G4; currently only `chiang_mai`. Every other world keeps the classic shadow rules: High / Ultra only, 2048 px, 45 m.

## 3. Local assets (what the integration worktree needs)

| Path | In git | Size | Where the integration agent gets it |
|---|---|---|---|
| `assets/g4/tex/` (42 jpg, 14 CC0 Poly Haven PBR sets) | no | 28 MB | `node tools/assets/fetch_g4.mjs`, **or** copy / hard-link from this worktree. **Unique to this branch.** Without it G4 runs with no surface detail, without errors. |
| `assets/models/polyhaven/` (34 CC0 models) | manifest only | 91 MB | `node tools/assets/fetch_polyhaven.mjs`, or hard-link from `apeverse-4.0-wt` |
| `assets/media/films`, `media/paintings`, `music/jungle_dub`, `music/stone_ape_band`, `maps/`, 3 Quaternius GLBs | no | ~3.2 GB | Owner-only originals in `apeverse-4.0-wt\assets\...`. In this worktree they are **NTFS hard links** to those same files: no copy was made, and nothing was moved or modified. |

Hard-link recipe (PowerShell): `New-Item -ItemType HardLink -Path <target> -Target <source>`. In Git Bash, `ln src dst` does the same. Do not delete the originals in `apeverse-4.0-wt`: a hard link is another name for the same file, so the data is safe while any name remains, but editing one edits both.

## 4. Potential conflicts with other agents

Trial merges were done in memory with `git merge-tree`; no worktree was touched.

| Branch (agent) | Textual result | Semantic notes |
|---|---|---|
| `apeverse-4.0-living-worlds` (gameplay: Lila, janitor, Ape Town life) | **clean** | Lila, Lucy and the janitor were tested with Babylon on. With this branch's `?engine=three` default they run on Three.js. Re-run their suites after the merge (§4.1). |
| `apeverse-4.1-living-cities` (Chiang Mai venues) | **clean**, including `world_chiang_mai.js` | 4.1 reserves plots and opens an alley. G4 vegetation respects the reserved plots (hook above). G4 contact AO and night pools follow the final collision rects, so they adapt. Not yet run together: run `suite_g4_cm` on the merged build. |
| `apeverse-4.0-music` (OG Turntablists) | **conflict** in `.gitignore` and `docs/ROADMAP_AND_PROGRESS.md` only | Both sides appended text. Resolve by **keeping both** blocks. `index.html` auto-merges. |

### 4.1 Decision for the integrator: default renderer

- This branch defaults to **Three.js**, which is where every G4 feature is implemented and measured.
- The other 4.0 branches default to the **Babylon mirror**. Babylon cannot show G4 surfaces, vegetation shadows, SSAO or the backdrop shaders, because it approximates custom shaders.
- Recommended: keep Three as the master default; Babylon stays available with `?engine=babylon`.
- If master must stay Babylon-first, delete the one inline `<script>` line in `index.html`. G4 then only takes effect with `?engine=three`.

## 5. Known bugs and limitations

- **Night cost.** The hostel street at night ran at 21 FPS in the full run and 30 FPS after the backdrop fix (26 before G4). The 185 additive light pools add overdraw.
- **Afternoon sky.** Still paler than a real tropical sky.
- **Grass tufts.** Appear only on green ground (parks, moat banks). The old city's ground is paved, so most streets show none (`tufts: 0` at the hostel).
- **Not upgraded yet:**
  - vehicles and characters (other agents' files, and they need assets);
  - building geometry: facade depth and interiors are the next milestone.
- **Shadow refresh.** On Medium the shadow map refreshes every 2nd frame, so fast-moving shadows can lag one frame.
- **Character shadows.** The G4 character-shadow distance and `perf_guard.js` both write `castShadow`. The G4 value wins in G4 worlds (rendering only).
- **High / Ultra coverage and cost.**
  - High: 18–25 FPS on the Iris Xe laptop. **Medium is the right preset for the owner's laptop.**
  - Ultra has not been screenshot-tested; it uses the same code paths with bigger maps.
- **Open: zero pixel probe on High by day.**
  - On High, the suite's in-page pixel probe (canvas `drawImage` right after the game's frame) reads all zeros on the daytime views.
  - The CDP screenshots of the same moments show correct images, and the night view reads normally.
  - Not resolved: treat it as possibly a real intermittent black frame on High until a headed check on the laptop rules that out.
- **Stray blue patch in the sky.** A small sharp-edged blue quad appears high in the sky in the Wat Chedi Luang view (Medium and High). It is not in the pre-G4 baseline. Likely candidates: a sky cube face, or the skyK / tint change. Not investigated yet.
- **Measurement noise.** The machine was shared, so FPS readings vary by a few frames between runs.

## 6. Test results

Iris Xe laptop, headless GPU, 1536×864, `tools/tests/suite_g4_cm.js`.

| Run | Checks | Median FPS | Notes |
|---|---|---|---|
| Before (`d982870`, Three.js, Medium) | 24/24 | 28 | `docs/shots_g4/before/` |
| After (Medium, 9 views + third person + probes) | 31/31 | 35 | `docs/shots_g4/after/`. No JS errors, no white, black or flat screens. Triangles 4.0–6.7 M → 1.0–3.7 M. |
| After the backdrop fix (2 views) | 10/10 | 42 (old city lane) / 30 (night) | `docs/shots_g4/after_backdrop_fix/` |
| High preset (3 views, SSAO + 2048 shadows + 2 real lamp lights) | 10/12 | 21 (18 / 25 / 21) | `docs/shots_g4/after_high/`. No JS errors. The screenshots render correctly. The 2 FAILs are the in-page pixel probe reading an all-zero canvas on the two **daytime** views (§5). |

The before/after viewer is `docs/shots_g4/compare.html`. Serve it from 8109, or open the private artifact link in the owner's report.

**Suites to run after merging:**
1. `suite_g4_cm`
2. the gameplay suites: `suite_v4_lucy`, and Lila's suite from `apeverse-4.0-living-worlds`
3. the 4.1 Chiang Mai venue suite

Run all of them through `tools/tests/bg_run.mjs` (shared GPU lock, below-normal priority, headless).
