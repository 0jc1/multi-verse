# Apeverse 4.0 Living Worlds: integration handover

- **Branch:** `apeverse-4.0-living-worlds`, pushed to `origin`.
- **Worktree:** `C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-4.0-wt`
- **Dev server:** http://localhost:8105 (`node tools/serve.mjs --port 8105 --root <worktree>`)
- **Base:** 3.1 `c4bf031` (Chiang Mai living city + business ladders), with 3.2 `ab295bf` (Street Life / GTA + Ape Town Reimagined) merged in, no conflicts.
- Nothing is merged into `main`. No other worktree was modified.

## Commits on this branch (after the 3.1 + 3.2 merge)

| Commit | What |
|---|---|
| `9585120` | Fix: Babylon texture leak (2-minute GPU freeze); first Lucy demo; CC0 Poly Haven props (`v4_dress`) + surface detail (`v4_surface`); PBR maps in the mirror; background-testing rule in CLAUDE.md |
| `d982870` | Report: test results |
| `bf637ee` | **Babylon mirror fix, standalone:** moving objects stuck at their first position. Already cherry-picked by the graphics branch as `dd01611`. |
| `e63c23c` | Lila (dachshund companion + guide); Lucy as an optional ApePhone app; Ape Town lives + the "Lila's Nose" mission chain; `v4_janitor` (portal-travel memory); soak / Lila / Ape Town suites |
| (this commit) | This handover document |

## Changed files (relative to 3.1 + 3.2)

**New modules (owned by this agent):**
- `js/v4_lila.js`: Lila, the procedural black-and-tan dachshund.
  - Companion AI: follows you, rides along, follows through portals.
  - Discovery: runs to mission givers, shops and activities.
  - Interactions: pet, treat, fetch, sit, find.
  - Mission events: `lila_found`, `lila_pet`, `lila_fetch`.
- `js/v4_lucy.js`: the guided 12-step gameplay demo (title button `#bLucy`, now labelled "🐾 Gameplay demo with Lila"). Lucy's human form; Lucy as the 🤖 ApePhone app (2,500 ¢); `AV.lucy.start({ guide: 'lucy' })` keeps the original Lucy demo.
- `js/v4_apetown_life.js`:
  - `AV.life.def('ape_town', …)` for Zil, Luma, Pip, Sol and Kiko, with 5 paid invitations.
  - Missions `v4_lila_tag` → `v4_lila_band` → `v4_dog_corner` → `v4_dogwalk` (repeatable).
  - Daily payout for "Lila's Corner" (`S.v4.dogCorner`).
- `js/v4_janitor.js`: 3 s after each world change it drops references to the departed world (`LW.station` / `LW.hospital` records, `AV.apetownExt.last`, `AV.brandDistrict`, `AV.canals`, `AV.kit._lod`, …) and detaches its scene tree.

**Graphics modules (handed to the graphics agent, owner's decision):**
- `js/v4_dress.js`: CC0 street props, instanced and distance-streamed.
- `js/v4_surface.js`: Babylon MaterialPlugin with triplanar surface detail.

**Edited shared files:**

| File | Change | Note |
|---|---|---|
| `js/babylon_mirror.js` | (1) passes normal maps and AO/roughness/metal maps to Babylon; (2) `reap()` frees Babylon textures and materials when the Three texture is disposed (the 2-minute GPU freeze); (3) unfreeze before re-freezing world matrices (`bf637ee`) | The graphics branch has (3) too; trial merge is clean |
| `index.html` | adds `v4_janitor`, `v4_lila`, `v4_lucy`, `v4_apetown_life`, `v4_dress` after `gta_people.js`, and `v4_surface` after `babylon_gfx.js` | `v4_apetown_life` must load after `lw_life`, `lw_missions` and `v4_lila` |
| `js/cm_tour.js`, `js/gameplay_dev.js` | the Chiang Mai tour and Family demo title buttons appear only if `AV.SHOW_OLD_DEMOS`; their code and saves are kept | owner's request |
| `tools/tests/run_tests.mjs` | on a step timeout, pauses the page and records the JS stack; launches Chrome with `--js-flags=--expose-gc` | graphics and 4.1 also edit this file; trial merge is clean |
| `CLAUDE.md` | appended: the owner's permanent background-testing rule | nothing removed |
| `.gitignore` | ignores `assets/models/polyhaven/*/` and `textures/` | |

**Assets and tools:**
- `tools/assets/fetch_polyhaven.mjs`
- `assets/models/polyhaven/manifest.json` and `LICENSES.md` (CC0)

**Tests and docs:**
- Suites: `suite_v4_look`, `suite_v4_lucy`, `suite_v4_lila`, `suite_v4_apetown`, `suite_v4_soak`.
- Docs: `docs/APEVERSE_40_STATUS.md`, `docs/ASSET_SHOPPING_LIST_40.md`, this file, and `docs/shots_v4/` (screenshots + results).

## Shared code this work depends on (do not rename without updating)
- **Missions and talk:**
  - `AV.mis`: `def`, `start`, `available`, `emit`, `st`, `defs`; stages `go`, `ev`, `talk` with `if` / `aff` / `adv` options.
  - `AV.convo` and `AV.openChat` (mission chips inside a chat).
  - `AV.life` (`lw_life.js`): `def`, `defs`, `lifeTalk`.
- **ApePhone:** `AV.phone` (`APPS`, `app`, `home`, `stats`).
- **Vehicles and activities:**
  - `AV.veh` (`mine`, `ride`, `rent`), `AV.act.end`, `AV.drive`.
  - `AV.LW.startNew`, `STARTER_HOMES`, `defaultMe`, `AV.home.sleep`.
- **World:**
  - `AV.onWorldEnter` (wrapped, chained), `AV.frameFns`, `W.ctx.group` / `upd` / `leave`, `W.T` (Lila's E target is pushed there).
  - `W.surface`, `AV.isFree`, `AV.minimap.setDest`.
- **Babylon:** `AV.bab.scene`, `.map`, `.stats`, `.gfx.preset`, `._frz`.
- **Lucy's model:** `assets/models/people/ape_woman.glb` (CC0, in git, shared with `gta_people.js`).

## Local assets (not in git: how the integration agent gets them)

| What | Where on the laptop | How to get it into another checkout |
|---|---|---|
| Poly Haven CC0 models + textures (about 90 MB) | `apeverse-4.0-wt\assets\models\polyhaven\<id>\…` and `…\textures\` | run `node tools/assets/fetch_polyhaven.mjs` (re-downloads the same files), or copy or hard-link the folder |
| Films, music, illustrated maps (owner's media) | hard-linked from `apeverse-chiangmai-wt` (`assets/media/films`, `assets/maps`, …) | the usual hard-link step (see the 3.1 overnight report). The game runs without them. |

Lila is fully procedural, so she needs no asset files.

## Save data written by this branch (all optional, old saves unaffected)
- `S.lila`: name, mood, seen spots, off switch.
- `S.lucy`: demo guide progress; `g: 'lila' | 'lucy'`. Demo save key: `apeverse_demo_lucy`.
- `S.lucyAI`: Lucy bought.
- `S.v4`: tag, tagCharm, bandFriends, bandWalk, dogCorner, walker, cornerNo.
- Ape Town `S.life` memories (existing system).

## Test results (headless, low priority, through the shared GPU lock, Iris Xe laptop, Medium)

| Suite | Result | Notes |
|---|---|---|
| `suite_v4_lila` | 26 / 26 | close-ups in `docs/shots_v4/lila/` |
| `suite_v4_lucy` | 37 / 37 | Lucy's human form visible (`lucy_1_human_form.png`) |
| `suite_v4_apetown` | 27 / 27 | the full Lila's Nose chain, lives, daily payout |
| `suite_v4_soak` | 89 / 98 | 22 portal trips over 19 minutes. All arrived, no JS errors. Heap steady at about 1.1–1.25 GB (it used to grow by about 250 MB a trip, to 4 GB). The 9 failures are the Babylon watchdog fallback below. |
| `suite_v4_look` before / after | 13 / 13 each | median 35 → 30 FPS with `v4_dress` + `v4_surface` on (graphics agent's call) |

## Known bugs and limitations
1. **Babylon watchdog fallback after about 13 portal trips:** "no frames were being drawn", then the classic Three renderer takes over and the game continues. The cause is not found yet; it may be a long stall during a world build being taken for a dead renderer.
2. **The departed world object is still held by some closure.** The janitor empties it, so the leak is now small. Finding the last holder needs a heap snapshot.
3. **Lila is procedural:** recognisably a dachshund, but simple up close. A rigged dog model is on the shopping list.
4. **`v4_surface` + the graphics branch's `g4_surface` would both run** after a merge. The graphics agent should keep one.
5. **The old Lucy-vs-Lila card button text** is shared code in `v4_lucy.js`; `suite_v4_lucy` covers the Lucy path.

## Possible conflicts with other agents (trial merges in a scratch worktree, removed afterwards)

| Branch (tip) | Files both changed | Result |
|---|---|---|
| `apeverse-4.0-graphics` (`91c8e5c`) | `index.html`, `js/babylon_mirror.js`, `tools/tests/run_tests.mjs`; it also edits `js/v4_dress.js` | **merges cleanly** |
| `apeverse-4.0-music` (`f380ab8`) | `index.html` | **merges cleanly** |
| `apeverse-4.1-living-cities` (`9f784ca`, based on `bf637ee`) | `index.html`, `tools/tests/run_tests.mjs` | **merges cleanly** |
| All four together | — | only `.gitignore` and `docs/ROADMAP_AND_PROGRESS.md` conflict, **between graphics and music**; no file from this branch is involved |

**Suggested merge order:** this branch → graphics → 4.1 living-cities → music. Then resolve `.gitignore` (keep all ignore lines) and the ROADMAP (concatenate both logs).
