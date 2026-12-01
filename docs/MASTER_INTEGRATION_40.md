# Apeverse 4.0 Master Integration (2026-12-01)

**Status: MASTER INTEGRATION READY.** One playable build combining the four agents' upgrades.

## Where it is

- **Branch:** `apeverse-4.0-master` (local; not merged into `main` or any release branch)
- **Worktree:** `C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-master-wt`
- **Play:** http://localhost:8115 (port 8105 is taken by the gameplay agent's 4.0 server, which was left running)
- **Renderer:** Three.js by default (the G4 graphics live there). Babylon is still available with `?engine=babylon`.
- **Fallbacks, all untouched:**
  - 8101 Classic
  - 8103 Babylon
  - 8105 4.0 living worlds
  - 8109 G4
  - 8110 music
  - 8111 4.1
  - the agents' branches and worktrees

### Restart the game

```powershell
cd "C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-master-wt"
Start-Process node -ArgumentList 'tools/serve.mjs','--port','8115' -WindowStyle Hidden
```

Then open http://localhost:8115.

## What was merged

Merge order: gameplay (base) → graphics → living cities → music.

| Agent | Branch (tip) | Feature commit |
|---|---|---|
| Gameplay: Lila, Lucy, Ape Town life, janitor | `apeverse-4.0-living-worlds` (`9bd00c6`) | `e63c23c` |
| Graphics G4 | `apeverse-4.0-graphics` (`84d6237`) | `91c8e5c` + checkpoint |
| Living Cities 4.1 (Chiang Mai venues) | `apeverse-4.1-living-cities` (`f97747a`) | `9f784ca` |
| Music: OG Turntablists | `apeverse-4.0-music` (`1e0fc3f`) | `f380ab8` |

Each branch tip is the handover commit plus one notes commit on top. All were verified as ancestors of the master branch.

Only `.gitignore` and `docs/ROADMAP_AND_PROGRESS.md` conflicted. Both sides were kept.

**`v4_surface` vs `g4_surface`:** they are not duplicates. One is a Babylon plugin, the other a Three shader. `g4_core` now turns G4 on only under the Three renderer, so exactly one surface system runs per renderer.

## Fixes made during integration

| Problem | Cause | Fix |
|---|---|---|
| Blue patch in the sky (Wat Chedi Luang) | The six sky cube-face cameras never got world matrices (r128 only updates parentless cameras), so every face was a copy of the −Z view. The +Y face showed that copy's below-horizon half. | `sky.js`: `cubeCam.updateMatrixWorld()`. The sky is now correct in **every** world: deep-blue zenith, haze at the horizon. |
| Black frames on High | SSAO read depth from composer target 1 only; on every other frame it sampled the target it was writing to. 75 of 150 frames were black. | `g4_ssao.js`: both targets get depth, and SSAO samples the buffer it reads. Now 0 of 150. |
| Overlapping music | OGT venues were audible to 95 m but ducked the world music only within about 30 m (Canal Square is 78 m from The Crate Cellar). The 4.1 hip-hop night and the OGT festival tent also played the same set twice, out of sync. | `og_turntablists.js`: full level within 30 m, silent past 55 m, the world duck equals the venue level, and the venue yields when the world track already plays the set. Music suite: 24/24. |
| Babylon → classic renderer after about 13 trips | Very likely the watchdog treating a long post-arrival stall (one starved 2 s window) as a dead renderer. | `babylon_mirror.js`: starved windows are counted as stalls; a fallback now needs 3 normal dead windows. |
| Missing local assets | Not in git | Hard-linked (no copies; originals untouched): films, paintings, maps, music, 34 Poly Haven models, Quaternius, G4 textures. 344 files, about 2.9 GB, zero extra disk space. |
| Serato recording V1 vs V2 | The music agent linked `Downloads\Serato_Recording_22_V1 (1).mp3` | Now linked to **V2**: `Desktop\apeverse\apeverse music\hip hop mix\scratch mix\Serato_Recording_22_V2.mp3` (19:34, measured 89 BPM, which matches the module). |

## Owner's new media folder (recorded for the next media upgrade; not integrated yet)

Location: `C:\Users\Alejo\Desktop\apeverse`

| Folder | Contents |
|---|---|
| `adverts` | 51 mp4 (751 MB): `promos` (25), `short song promos` (14 + 2 in `Nueva carpeta`), `WEED FLAVOURZ` (8) |
| `apeverse music` | 67 files (~10.6 GB): `hip hop mix` (wav + `scratch mix\Serato_Recording_22_V2.mp3`), `house music sets` (3 wav, 5.9 GB), `reggue dub set` (1 wav, 836 MB), `expirimental` (1 wav), `music videos` (3 mp4), `ztonedape` (`short music art` 29 mp4, `ztonedape new music` 28 mp4, empty `music videos`) |
| `cinema` | 4 mp4 (3.5 GB) |
| `star bros` | 5 mp4 (840 MB) |

## Tests (Iris Xe laptop, headless, through the GPU lock, below-normal priority)

Results and screenshots are in `test-results/2026-12-01/` (git-ignored).

| Test | Result | Notes |
|---|---|---|
| `suite_v4_lucy`: 12-step gameplay demo (walk, scooter, phone, jobs, Lucy's human form) | **37/37** | TURNTABLISM FM plays the V2 set while riding |
| `suite_w41_m1`: Chiang Mai venues, menus, karaoke, Nuni mission, hidden venues, businesses | **60/60** | Pineapple Express, Irie Yard, The Crate, Moonbeam |
| `suite_master_music`: overlapping audio at 7 hotspots, recording check | **24/24** (was 17/24 before the fix) | exactly one music source everywhere |
| `probe_master_gfx`: black frames on High | **0/150** dark (was 75/150) | hostel street, day and night |
| Sky probe (Wat Chedi Luang) | patch gone | the six cube faces are now distinct |
| `suite_master_travel`: 14 portal trips, Three | 14/14 arrived, 0 JS errors, FPS 27 → 29 | memory: see remaining bug 1 |
| Visible browser (in-app pane, port 8115) | title → creator → new game → Ape Town → walk → portal to Chiang Mai | 0 JS errors; Lila followed |

Not re-run in this cycle:
- the full 22-trip Babylon soak;
- `suite_g4_cm`'s full 9 views (the Chiang Mai views were checked by the probes and the suites above);
- films and cinema screens. Their files are linked and served (53 files), but no dedicated cinema suite was run.

The character creator was checked by hand in the pane; the suites skip it under `#autotest`.

## Remaining bugs (for the next cycle)

1. **Departed worlds are not freed (Three default).**
   - In the 14-trip soak, about 6–8 old worlds stay alive at once. The first two (Ape Town, Chiang Mai) are never freed.
   - The heap rises from 380 MB to a plateau of about 850–900 MB, then stops growing. FPS does not degrade (27 → 29).
   - The holder is a closure: a walk of everything reachable from `AV`/`window` finds no property path.
   - Next step: `node tools/tests/heap_retainers.mjs` (heap-snapshot retainer chains, already written, not yet run to completion).
2. **Babylon only: flat teal floor in Chiang Mai** (roads and the 4.1 gravel).
   - The gravel mesh, UVs and texture are mirrored correctly; a teal ground layer draws over the thin floor layers.
   - Not visible on the default Three renderer.
3. **Babylon only: the watchdog fix is not soak-verified** over 13+ trips (the soak was cut for delivery).
4. **G4:** night streets cost FPS; High preset is 18–25 FPS on the Iris Xe, so **Medium is recommended**. Character/vehicle and building-depth upgrades are not started.
5. **4.1:** some nights (electronic, funk, psychedelic, Thai-pop) still use procedural music. Nuni's bar is unnamed (owner to confirm).
6. **Music:** the beat is a fixed 89 BPM (verified on V2); tempo drift inside the mix is not followed.
7. **Lila** is procedural (a rigged dog model is on the shopping list).
