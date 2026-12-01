# Apeverse 5.0 master integration

- **Branch:** `apeverse-5.0-master` (local). **Tag:** `apeverse-5.0` → `a3d1f10`. Cut from `apeverse-4.0-master` `24792c4`.
- **Merged** (the order G5 recommended): gameplay `78c950f`, world-expansion `5a28e0e`, media `e98adef`, graphics `83bdacf`, then world-expansion `f52fc7f` (owner decisions: the `x50_moon.js` layer is unhooked; NY 1990s radio is hip-hop only).
- **Conflicts:** only appended script tags, `.gitignore` and `docs/ROADMAP_AND_PROGRESS.md`. Both sides were kept, minus the `x50_moon.js` tag.

## Deliverables
- **Browser:** http://localhost:8150/index.html, served from the frozen folder `Downloads\ape multiverse 1\Apeverse-5.0`. The dev build of this worktree is served on 8121.
- **Offline launcher:** `Play Apeverse 5.0.bat`, in the release folder and the repo root. It serves on 8150, or just opens the browser if 8150 is already up.
- **Backups:**
  - `Apeverse-5.0-backup-a3d1f10.zip`: about 19 GB, all media included, stored without compression.
  - `Apeverse-5.0-a3d1f10.bundle`: a git bundle with the branch and the tag.
- **Media:** hard-linked (no copies) from the 5.0 agents' worktrees and `apeverse-master-wt`. 572 git-ignored files, of which 16 GB is the media library.

## Checks
- **Release launcher (in-app browser):** title → creator → new game → Ape Town flat. 0 JS errors; 0 requests outside localhost (`performance` resource list); the HUD shows "Offline".
- **`suite_master_travel` (headless, three):** every trip arrives. Load is 3–4 s, or about 25 s for Ape Town; 0 JS errors.
  - The "older worlds freed" check fails, as it did on all 14 trips of the 4.0 master run. This is a known holder leak and not a 5.0 regression. The heap was about 1.0–1.3 GB.
  - FPS was lowered by a concurrent in-app session.

## Not in 5.0
- The Verdalux horror mission ("The False Paradise") is not in the 5.0 tag. It is deferred so it doesn't delay delivery.

## 5.0.1: Verdalux, The False Paradise (tag `apeverse-5.0.1`)
- **Module:** `js/v5_paradise.js` (opt-in). Start it from the candle by the Verdalux portal gate, past a warning screen. Leave any time with the top-right button or Backspace.
- **Phases:**
  - the dark jungle (the Gardener stalks you; eyes in the trees; a long-legged thing)
  - the outpost dialogue
  - the grow-vaults (Pale Ones move only when unseen; caught means a scare and a respawn at the last corner)
  - the Mother Plant
  - the false paradise (MISSION COMPLETE, +50 credits)
  - the twist (every NPC turns to face you; the thing wearing Lila; the Gardener transforms; blood sky)
  - the chase to the gate
  - the epilogue scare in Ape Town
- **Safety:** audio goes through its own bus with a 110 Hz high-pass and a limiter, so it suits laptop speakers. No strobes; every change is a fade of at least 150 ms.
- **Saves:** only `S.vh.done` and the reward are saved. Lila's setting is restored even after a reload mid-run.
- **Gate:** `tools/tests/suite_v5_paradise.js`, headless through the GPU lock: **56/56**, 40–60 FPS in every phase, 0 JS errors.
