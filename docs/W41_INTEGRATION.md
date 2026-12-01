# 4.1 world-building (Agent 4): integration handover

**Status: READY FOR MASTER INTEGRATION.** Milestone 1 (Chiang Mai venues) is the stable checkpoint. No other milestone has started.

- **Branch:** `apeverse-4.1-living-cities` on `origin` (github.com/0jc1/multi-verse)
- **Base:** `bf637ee` (tip of `apeverse-4.0-living-worlds` on 2026-12-01)
- **Feature commit:** `9f784ca` (the handover commit that adds this file sits on top of it)
- **Worktree on the laptop:** `Downloads\ape multiverse 1\apeverse-worlds-wt`
- **Preview:** http://localhost:8111 (Three.js: `?engine=three`)
- **Full report:** `docs/W41_WORLD_BUILDING.md` (features, FPS before/after, business coverage, licensing)

## Changed files (`git diff --stat bf637ee`)

**New (owned by this agent):**

| File | What it is |
|---|---|
| `js/w41_kit.js` | Reusable venue kit: registry, genre music, hidden-venue discovery, menus, karaoke, builders, `W.noLot`, NPC distance culling |
| `js/w41_cm.js` | Chiang Mai content: Pineapple Express, Bamboo Leaf Café, Nuni's bar (unnamed) + mission `cm_nuni_invite`, Irie Yard, The Crate, Moonbeam |
| `docs/W41_WORLD_BUILDING.md`, `docs/W41_INTEGRATION.md` | Report and this handover |
| `docs/w41/` | Test reports and screenshots: `before_gpu`, `after_gpu`, `m1`, `m1_babylon` |
| `tools/tests/suite_w41_m1.js`, `suite_w41_look.js`, `probe_w41_space.js` | Test suites and the occupancy probe |

**Shared files edited:**

| File | Change | Overlap |
|---|---|---|
| `js/world_chiang_mai.js` | `X41` hook: 4 lines at the start of `build()`, plus 4 one-condition guards (frontage gap, old Pineapple sign / counter / map place). Inert without `w41_cm.js`. | The graphics branch also edits this file (12 lines). Trial merge: **clean**. |
| `index.html` | Two script tags (`w41_kit.js`, `w41_cm.js`) just before `main.js`. They must load after `v4_surface.js` / `lw_*` and before `main.js`. | Agent 1, graphics and music all add script tags. Trial merges: **clean**. Keep both lines when resolving by hand. |
| `tools/tests/run_tests.mjs` | The `--query` option. | **Byte-identical** to the graphics branch's change. |
| `tools/tests/bg_run.mjs` | New file. | **Byte-identical** copy of the graphics branch's file. |

## Trial merges (done in a throwaway worktree, since removed)

| Merge | Result |
|---|---|
| This branch + `apeverse-4.0-living-worlds` (Agent 1, `e63c23c`) | Clean |
| This branch + `apeverse-4.0-graphics` (`91c8e5c`) | Clean |
| This branch + `apeverse-4.0-music` (`f380ab8`) | Clean |
| All three in sequence | Conflicts only in `.gitignore` and `docs/ROADMAP_AND_PROGRESS.md`, between the graphics and music branches. None in this branch's files. |

## Runtime dependencies on other agents' code (unchanged, only called)

| API | From | Used for |
|---|---|---|
| `AV.pool.openGame` | `pool.js` | Pool games; `lw_games.js` auto-adds tournaments and wagers to tables labelled "pool table" |
| `AV.escort` | `cm_soundcheck.js` | Nuni walks you to her bar |
| `AV.mis.def` / `start` / `emit` | `lw_missions.js` | The mission |
| `AV.cm.crew.nuni`, `AV.cm.replan` | `world_chiang_mai.js` | Nuni's whereabouts |
| `AV.audio.track.setWorld` / `stop`, `AV.audio.prof` / `stage` | `audio.js` | Venue music, one track at a time |
| `AV.snd.zone` | `audio2.js` | Room reverb |
| `AV.npc.spawn`, `AV.chars.crew.guest` | `npc.js` / chars | Staff bodies |
| `AV.LW.bizCoverage` / `cannabisLegal` / `rel` / `rep` | `lw_*` | Coverage and rules |

**Runtime wrappers to keep in mind:**
- `w41_kit.js` wraps `AV.isFree`: it returns false inside `W.noLot` rects, which keeps `lw_interiors` lots and `v4_dress` props out of the venues. The original is kept as `AV.w41.isFreeRaw`. Player collision does not use `isFree`.
- `w41_kit.js` adds one `AV.onWorldEnter` wrapper and one `AV.frameFns` entry. It does not patch any other file.

## Potential conflicts and coordination points

**Graphics (Agent 2):**
- G4 makes Three.js the default and re-materials `world_kit` / `arch_kit` materials (PBR detail) and tiles districts.
- My venues use the same `A.mats()` materials and `K.batch` meshes, so they should pick up G4 surfaces. They are added after build (in `onWorldEnter`), so G4's 48 m tiling may not include them as tiles; each venue is its own merged mesh and is frustum-culled normally.
- **Check after merging:** the Pineapple Express garden and Nuni's bar under G4 shadows and AO.

**Music (Agent 3):**
- There is no venue/event registry on the music branch yet, so nothing collides.
- The music agent can attach programmes with `AV.w41.events[venueId] = (day, hour) => ({ genre, title, playlist })`, or by registering `AV.MUSIC.w41_<genre>` playlists.
- Hip-hop nights pick up `og_turntablists` automatically when the music branch defines that playlist.
- **Venue ids:** `cm_pineapple_express`, `cm_nuni_bar`, `cm_hidden_reggae_garden`, `cm_hidden_basement`, `cm_hidden_moonbeam`.

**Gameplay (Agent 1, Lila):**
- No core NPC or mission files were edited.
- If Agent 1 adds its own karaoke system, there are two call sites in `w41_cm.js` to repoint.
- Agent 1's uncommitted 4.0 work (`v4_lila.js` etc.) was not touched. It is not in this branch, so merge it from Agent 1's branch.

## Local media, textures and models

- **This milestone adds no media files.** Every sign, mural, poster, graffiti and texture is painted in code (canvas). Models are procedural.
- The game's existing git-ignored media (films, music, maps, CC0 models and textures) are needed as before. In this worktree they are hard links to the copies in `apeverse-4.0-wt`: 302 files, ~3 GB, under `assets/models`, `assets/media`, `assets/music`, `assets/maps`. The originals are untouched.
- To give the integration worktree the same media, run this from the 4.0 worktree:

```bash
cd "apeverse-4.0-wt" && git ls-files --others --ignored --exclude-standard > /tmp/ign.txt
node -e 'const fs=require("fs"),p=require("path");const[s,d,l]=process.argv.slice(1);for(const f of fs.readFileSync(l,"utf8").split(/\r?\n/).filter(Boolean)){const t=p.join(d,f);if(fs.existsSync(t))continue;fs.mkdirSync(p.dirname(t),{recursive:true});fs.linkSync(p.join(s,f),t)}' "$PWD" "../<integration-wt>" /tmp/ign.txt
```

  Hard links need the same drive and copy nothing.
- **Music used by the venues:** `assets/music/jungle_dub/*` and `assets/music/chiang_mai/*` (the owner's own tracks, already in that set). The Stone Ape set is deliberately excluded.

## Tests (headless, background, GPU via the shared lock)

| Suite | Result |
|---|---|
| `suite_w41_m1.js`, Three.js (`--query engine=three`) | 60 / 60 (`docs/w41/m1/`) |
| `suite_w41_m1.js`, Babylon (branch default) | 60 / 60 (`docs/w41/m1_babylon/`) |
| `suite_w41_look.js` | 16 / 16 before (frozen `bf637ee`) and after (`docs/w41/before_gpu`, `docs/w41/after_gpu`) |

**Business accessibility (Chiang Mai):** 92 % functional (35 / 38), 58 % physically enterable. It was 94 % (34 / 36) before this milestone.

Re-run command:

```bash
node tools/tests/bg_run.mjs --owner integration -- --suite tools/tests/suite_w41_m1.js --query engine=three --gpu --w 1280 --h 720 --port 8137 --step-timeout 600 --out <dir>
```

## Known bugs and limitations

- **Babylon:** the gravel floors (Pineapple passage and garden, Irie Yard, Moonbeam) render flat teal because the canvas gravel texture is not mirrored. Three.js is correct.
- **Recordings:** hip-hop, electronic, funk, psychedelic and Thai-pop nights use procedural music until recordings are registered.
- **Reference photos:** Pineapple Express and Nuni's bar follow the brief's descriptions. No reference photos were available.
- **Nuni's bar:** it has no name on purpose (the owner has not confirmed one). Nuni does not yet spend her evenings at the bar outside the mission.
- **The Crate:** a teleport interior (a closed "godown" on the east bank), because the ground cannot go below street level.
- **Performance:** the busiest night view (Moon Muang Rd) measured 40 → 35 FPS in the headless test. Other views are within about ±6 FPS of before.
- **Test flakiness:** one CPU-rendered (SwiftShader) test boot failed on the first try with "AV is not defined" (a flaky script load). The re-run passed, and all GPU runs were clean.
