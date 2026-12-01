# 4.0 Music: integration notes (OG Turntablists)

- **Branch:** `apeverse-4.0-music` (pushed to `origin`)
- **Worktree:** `C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-music-wt`
- **Dev port:** 8110
- **Base:** `d982870`, the same baseline as `apeverse-4.0-graphics`.
- **Feature commit:** `f380ab8`. This notes file is committed on top of it; `git log -1 apeverse-4.0-music` gives the tip.

## Changed files (all relative to `d982870`)

| File | Change |
|---|---|
| `js/og_turntablists.js` | **new.** The whole feature: crew, venues, stage, audio routing, reactivity, radio, position memory, gig-guide entry |
| `js/chars_real.js` | **+1 line** in `C.brain` before `solve(st, P, dt)`: calls `C.GEST[gest]` (extra performer gestures). It does nothing when no gesture is registered. |
| `index.html` | **+1 line:** `<script src="js/og_turntablists.js">` right after `js/music_life.js` |
| `.gitignore` | adds `assets/music/og_turntablists/` (linked recording) and `test-results/` |
| `docs/ROADMAP_AND_PROGRESS.md` | new "4.0 Music" section, a laptop-only asset row, one progress-log line |
| `tools/music_link.mjs` | **new.** Hard-links the owner's recording into a checkout (never copies it) |
| `tools/tests/suite_ogt.js` | **new.** Headless suite, 63 checks |
| `docs/shots_music/suite_ogt/*` | screenshots and results of the final run |

## Shared code this feature hooks into

It only reads or extends these; none of them is edited.

- `AV.audio`: `ctx`, `mediaBus`, `hold`, `on`, `beat` and `bpm`. It sets `A.beat`/`A.bpm` only while the set is the dominant music.
- `AV.media.ducks`: it pushes a duck function. The world music ducks through `media.js` → `A.setDuck` (including the `audio2.js` wrapper).
- `AV.keymap.KeyN`: wrapped. While riding, N means "next radio station"; otherwise it calls the original (next world track).
- `AV.onWorldEnter`: chained, the same pattern as `music_life.js`.
- `AV.fest.guideHtml`: wrapped on `load`, to add the crew's line to the gig guide.
- `AV.LW.fest`: `crowd()` builds the instanced crowd; it also reads `live` for the festival tent.
- `AV.chars.softActor`, `actor.ctrl.mode`, `R.attach`: crew bodies and props (headphones, mic, chains).
- `AV.act.cur`: radio detection. Activity `ride` with an engine, or `taxiride`.
- `AV.MUSIC`: adds the playlist `og_turntablists`, so the set also shows in the player's DJ booth library.
- Save: new key `S.ogt = { pos, radio, seen }` (optional). It also adds to `S.rep.music`.

## Local media: the integration agent needs this

| Path | What | How to get it |
|---|---|---|
| `assets/music/og_turntablists/serato_recording_22.mp3` (34 MB, 40:12) | the owner's Serato Recording 22 scratch set (source `C:\Users\Alejo\Downloads\Serato_Recording_22_V1 (1).mp3`) | `node tools/music_link.mjs` in the target checkout. It makes a **hard link** (same drive, no copy) and is idempotent. Use `--src "<path>"` if the file moves. |

- No new textures or models: the stage is procedural, and the banner and floor glow are canvas textures.
- Without the recording the game runs normally. The venues stay silent and their info board says the recording is not on this machine. TURNTABLISM FM is hidden.
- The other playlists (Jungle Dub, Stone Ape Band, Chiang Mai) are used as radio stations wherever their existing laptop-only files are present.

## Expected merge conflicts

These were checked with `git merge-tree` against the current branch tips. Nothing was merged.

| Other branch | Result |
|---|---|
| `apeverse-4.0-living-worlds` (`e63c23c`, gameplay) | **clean** |
| `apeverse-4.0-graphics` (`91c8e5c`) | **2 trivial text conflicts**: `.gitignore` and `docs/ROADMAP_AND_PROGRESS.md`. In both, each branch appended lines at the same spot: keep both sides. `index.html` merges cleanly. |

- No other branch touches the JS files this feature depends on: `audio*`, `media`, `festivals`, `lw_festivals`, `vehicles`, `rides`, `chars_soft`, `chars_real`, `core`, `music_play`, `dj_mixer`, `data/music`.
- **Watch item, graphics:** the stage beams and floor glow are additive transparent `MeshBasicMaterial`s. Check them once under the G4 render path and the Babylon mirror after the merge.
- **Watch item, any branch:** another module wrapping `AV.keymap.KeyN` or `AV.fest.guideHtml` keeps working, since both wrappers chain.

## Test results

- **Suite:** `tools/tests/suite_ogt.js`, **63 / 63 passed** (2026-12-01 run 6, headless, SwiftShader, through `gpu_queue.ps1`).
- **Report and screenshots:** `docs/shots_music/suite_ogt/` (reviewed by eye).
- **Covers:**
  - the recording decodes whole: 2411.9 s, about 89 BPM;
  - the venue builds in each world, with the crew of 3 posed by gesture;
  - the panner sits at the speakers, there's an audible signal, and the world music ducks;
  - kick detection, pulsing beams and a bouncing crowd;
  - the position is saved when you leave and resumed when you return;
  - the set yields to the player's own DJ booth (`A.hold`);
  - a real car ride gets the radio, N changes station, and per-station positions are kept separate from the venue's;
  - plays to the end, then loops;
  - the festival tent appears and is removed;
  - the gig-guide entry;
  - no JS errors.
- **Not measured:** FPS on the **Iris Xe laptop GPU** with a full stage and crowd. The software-rendered runs are 1–2 FPS and say nothing about performance.

How to re-run:

```powershell
powershell -ExecutionPolicy Bypass -File tools\tests\gpu_queue.ps1 -Owner music -Run "-Suite '<abs path>\tools\tests\suite_ogt.js' -W 1280 -H 720 -Port 8122 -StepTimeout 600 -Out '<abs out dir>'"
```

## Known bugs and limitations

- The Crate Cellar is an open stage under a canopy in a narrow Ape Town alley (anchored next to the record shops), not a real basement. In the close-up the right speaker stack sits near a wall.
- The beat used for dancing and the scratch hands is a fixed 89 BPM over the set's position. Tempo drift inside the 40-minute mix isn't followed. The lights and the crowd bounce follow the real kicks.
- The instanced crowd is the simple festival style.
- Each new crew look is sculpted once on first view, then cached in IndexedDB.
- Kick detection samples once per frame, so at very low FPS some kicks are missed. At normal frame rates this is fine.
- Venue positions are found at runtime (free ground near a landmark). A major layout change in Ape Town, Amsterdam NDSM or the Astro-9 rooftop bar could move a stage or fail to place it (`AV.ogt.stats.noSpot` names it).
- The source file the owner attached is named "V1 (1)", while the request said "V2". If a separate V2 exists, re-run `node tools/music_link.mjs --src "<V2 path>"` after deleting the old link (the link only; never the original).
