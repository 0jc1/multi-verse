# G5 graphics (5.0): integration handoff (2026-12-01)

**Status: READY FOR 5.0 MASTER INTEGRATION, with one open item.** The frame-rate check on an idle laptop has not been done (§5).

- **Branch:** `apeverse-5.0-graphics`, pushed to `origin`. Never merged anywhere.
- **Worktree:** `C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-graphics5-wt`
- **Based on:** master 4.0, `24792c4`.
- **Play:** http://localhost:8141 (a hidden node server from this worktree).
  - `?g5=0` turns all of G5 off in the same build.
  - Per part: `?g5veh=0`, `?g5sign=0`, `?g5people=0`.
- **Design, before/after screenshots and test details:** `docs/G5_GRAPHICS.md`
- **Screenshots:** `docs/shots_g5/`

## 1. Changed files (vs `24792c4`)

**New files.** These cannot conflict.

| File | What it does |
|---|---|
| `js/g5_vehicles.js` | Lofted vehicle kit. Replaces the `CY.VB` builders: car, hatch, taxi, suv, van, sport, pickup, songthaew, scooter, bicycle, bus, tram. Detail tiers; `aMat` material classes. |
| `js/g5_signs.js` | Designed signage. Replaces the `AV.kit.sign` entry point. |
| `js/g5_cm.js` | 7-ELEVAPE storefront dressing, Nuni's white wall panels, photo-sign hook. |
| `js/g5_people.js` | New pedestrians: Quaternius CC0 bodies + UAL 1/2 clips. |
| `tools/assets/fetch_g5.mjs` | Re-downloads the free packs. |
| `tools/tests/suite_g5_*.js`, `probe_g5_*.js` | Showroom, signs, Chiang Mai, people; performance and triangle probes. |
| `docs/G5_GRAPHICS.md`, `docs/G5_INTEGRATION.md`, `docs/G5_ASSET_LICENSES.md`, `docs/shots_g5/` | Documentation and evidence. |
| `assets/reference/signs/manifest.json` | Owner photo signs: empty until the owner adds photos. |

**Edits to shared files.** All are small.

| File | Change |
|---|---|
| `index.html` | 4 script tags plus a comment after `g4_cm.js` (`g5_vehicles.js`, `g5_signs.js`), after `w41_cm.js` (`g5_cm.js`) and after `g5_cm.js` (`g5_people.js`). |
| `js/gta_people.js` | One line: `populate()` uses `AV.people.make5` when present, with the old `make` as fallback. |
| `js/vienna_city.js` | Five lines: the parked cars on the radial avenues use `CY.parked` with G5 models instead of merged boxes. Only when `AV.g5.veh.on`. |
| `.gitignore` | `assets/models/g5/` |
| `docs/ROADMAP_AND_PROGRESS.md` | G5 section and a log entry, appended. |

`js/w41_cm.js` is **not** changed. An earlier wall-colour edit was reverted; Nuni's walls are now done from `g5_cm.js`.

## 2. Load order and hooks (what the merge must keep)

**Load order.**
- `g5_vehicles.js` must load after `city_life.js`, `chars_regional.js` (bus), `gta_vehicles.js` and `gta_streets.js`. It wraps `AV.veh.geo` and `CY.parked`.
- `g5_signs.js` must load after `world_kit.js`.
- `g5_cm.js` must load after `lw_stores.js` and `w41_kit.js`.
- `g5_people.js` must load after `gta_people.js`.

**Hooks.**

| Area | Hook |
|---|---|
| Vehicles | `CY.VB[kind]` replaced; originals kept in `AV.g5.veh.orig`. `CY.vehMat` wrapped with the `aMat` classes. `CY.parked` and `AV.veh.geo` wrapped so that static parked cars use the Low tier. |
| Signs | `AV.kit.sign` replaced; original in `AV.g5.sign.orig`. Street plates (`style: 'street'`) and `opt.g5 === false` keep the old path. API: `AV.g5.sign.make(ctx, {...})`, `AV.g5.sign.brand(re, spec)`. |
| 7-ELEVAPE | `AV.LW.stores.build` wrapped (ELEVAPE stores only). |
| Venue signs | `AV.w41.builder` → `H.sign` wrapped: the photo-sign hook, matched by draw-function name (`drawPineSign`, `drawPoolKaraoke`, `drawLeafCafe`). |
| People | `AV.people.make5`. `AV.onWorldEnter` is chained by `g5_signs.js` (texture cache) and `g5_cm.js` (Nuni panels). |

## 3. Assets the master worktree needs

| Path | In git | Size | How to get it |
|---|---|---|---|
| `assets/models/g5/` (Kenney Car Kit, Quaternius UAL 1, UAL 2, Universal Base Characters; all CC0) | no | about 64 MB | `node tools/assets/fetch_g5.mjs`, **or** hard-link / copy from this worktree. Without it, pedestrians fall back to the old models and nothing else changes. |
| All earlier laptop-only assets (films, music, maps, Poly Haven, Quaternius, G4 textures) | no | — | Already hard-linked from `apeverse-master-wt` (345 files). The master worktree already has them. |

## 4. Trial merges with the other 5.0 branches

These were done in memory with `git merge-tree`. No worktree was touched.

| Branch | Textual result | Resolution / semantic notes |
|---|---|---|
| `apeverse-5.0-gameplay` (camera modes, Find, items) | conflict in `index.html` only | Both sides add script tags at the same place: **keep both blocks**. No shared JS files. The first-person / third-person camera fix (`v5_camera.js`) is theirs; G5 changes no camera or avatar code. |
| `apeverse-5.0-media` (screens, cinema, catalog) | conflicts in `index.html`, `.gitignore` and `docs/ROADMAP_AND_PROGRESS.md` | All are appends: **keep both**. Media edits `w41_cm.js` / `w41_kit.js` (reserved plots, `noLotEarly`); they do not touch the sign draw functions or Nuni's bounds, so the G5 hooks still apply. The Pineapple Express DJ screen is theirs. |
| `apeverse-5.0-world-expansion` (larger Ape Town) | conflict in `index.html` only | **Keep both**. `x50_apetown.js` does not call `ctx.sign` or `CY.VB`, so its new districts will **not** get G5 signs or vehicles automatically. Route their shop signs through `ctx.sign` or `AV.g5.sign.make` after the merge. |

**Recommended merge order:** world-expansion → gameplay → media → graphics (G5 last). G5 wraps entry points, so it should be applied over the others' content.

## 5. Remaining performance tests (not done: the laptop was shared with other agents)

All earlier numbers are from the owner's Iris Xe laptop, headless, through the GPU lock, while other agents worked. The same configuration measured anywhere from 13 to 30 FPS, so the results are indicative only.

| Test | Last measurement | Status |
|---|---|---|
| Hostel street, vehicles on vs off (Medium tier then) | 23 / 22 and 27 / 27 FPS | no measurable cost |
| Traffic view, Medium-tier fleet | 18 / 16 vs 24 / 28 FPS | about 9 FPS lost, so Low and Medium now use the light tier everywhere |
| With the light tier: hostel / traffic, vehicles on vs off | 16 vs 26, and 21 vs 24 FPS; 4.9 M vs 4.2 M triangles | **unclear**: contradicts the first two rounds |
| New pedestrians (10 skinned characters) | 18 FPS with them; the old build measured 13 FPS in the same busy period | not comparable |

**To run on an idle laptop** (no other agent holding the GPU lock), on the **merged master**:

1. Frame-rate A/B, alternating three times each:
   `node tools/tests/bg_run.mjs --owner master -- --suite tools/tests/probe_g5_perf.js --gpu --w 1536 --h 864 --port 8149 --step-timeout 400 --query "<q>" --out <dir>`
   with `<q>` taking these values in turn:
   - `g5people=0`
   - `g5people=0&g5veh=0`
   - `g5=0`
   - empty (everything on)
   
   **Pass:** hostel street and traffic view within 2 FPS of `g5=0`, or above 30 FPS on Medium.
2. If vehicles still cost more than 2 FPS:
   - Run `probe_g5_tris.js` to see the triangles per group.
   - The suspects, in order:
     1. the GTA kerbside parked cars (`gta_streets.js` `parkAlong`: one `Mesh` per car; could be instanced);
     2. the about 40 unmerged 7-ELEVAPE dressing meshes per store (could be merged with `K.merge`);
     3. the vehicle shadow casters on Medium.
3. **High / Ultra** with the full-detail fleet: not measured yet. Run `suite_g5_showroom.js` with `window.__G4_Q = 'High'`, or the gq setting.
4. **Memory over travel:** the pedestrian assets (about 64 MB on disk, textures shrunk to 1K / 512 at load) and the sign textures (per-world cache, rebuilt on return).
   - Re-run `suite_master_travel.js` and compare the heap plateau with master 4.0 (850–900 MB).
5. **Babylon (`?engine=babylon`):** not tested with G5.
   - Signs and vehicles are plain meshes, so they should mirror.
   - The `aMat` / clothing shader patches are Three-only, so expect flat materials there.

## 6. Known issues

**Vehicles**
- The light-tier cars (Low / Medium) have coarser glass edges.
- The tuk-tuk keeps its 4.x model.
- The Kenney Car Kit special vehicles (ambulance, fire truck, garbage truck, delivery, police) are downloaded but not in the fleets yet.
- Wheels do not visibly steer; the rentals' drive code moves the whole mesh.

**Signs**
- Info and instruction signs ("… press F") get the shop-sign treatment, though without an invented founding year or category line.
- Hand-drawn hero signs with their own canvas code are not routed through G5:
  - the 4.1 Chiang Mai venues, Chiang Mai `boardSign`;
  - Astro-9 `TX.sign`;
  - some Amsterdam helpers;
  - the new 5.0 Ape Town districts.
- Several older sign helpers in Amsterdam, Tokyo and others draw their own boards.

**People**
- The clothes are painted onto the body, so they are skin-tight, with a jagged hem at the waist and sleeves.
- The eyebrows are too pale.
- Only the superhero body proportions are available as glTF in the free pack.
- Named NPCs, Lucy, the band and the player avatar still use the sculpted characters. They need the gameplay agent's camera fix first.

**Chiang Mai**
- The **Pineapple Express** sign still waits for the owner's photo: `assets/reference/signs/manifest.json` plus the photo file.
- **7-ELEVAPE** is a trademark parody: clear it before any public release.
- The **Nuni bar** wall panels are placed by fixed bounds (`w41_cm.js` NB). If the world-building agent moves the bar, update the bounds in `g5_cm.js`.

**Tests**
- There is **no clean screenshot of the 7-ELEVAPE storefront yet**.
  - The first runs put the camera inside a building. The suite now searches for a free spot.
  - The last shot (`docs/shots_g5/cm_after/g5cm_711_day.png`) shows the G5 scooters, the canopy and a poster, but a wall blocks half the frame and the fascia is out of view.
  - The storefront dressing is therefore visually **unverified**. Re-check it in the merged build: stand in front of any 7-ELEVAPE on Moon Muang Rd.
- The FPS numbers are contaminated by the shared machine (§5).

## 7. Test results (all PASS, no JS errors; after = G5, before = `?g5=0`, same build)

| Suite | After | Before |
|---|---|---|
| `suite_g5_showroom` | 11/11 | 11/11 |
| `suite_g5_signs` (6 worlds, 195 signs) | 34/34 | 34/34 |
| `suite_g5_cm` | 14/14 | 14/14 |
| `suite_g5_people` | 9/9 | 9/9 |

**Suites to re-run after the merge:**
- `suite_g5_cm`, `suite_g5_signs` and `suite_g5_people`;
- the other agents' suites: gameplay `suite_v4_lucy` and the 5.0 camera suite, the media screens suite, and the world-expansion Ape Town probe.

Run them all through `tools/tests/bg_run.mjs`.
