# Apeverse: instructions for development agents

Read this first, then `docs/ROADMAP_AND_PROGRESS.md` (roadmap, status, laptop-only assets, design notes, progress log).

## The project

- A browser game: classic `<script>` files on a global `AV`, Three.js r128 in `lib/`.
- No build step and no npm dependencies. Open `index.html` through any static server.
- Branch `apeverse-3.0-babylon-exp`: the Babylon.js 3.0 experiment.
  - Babylon 7.31 is loaded from jsdelivr at runtime by `js/babylon_mirror.js`.
  - The 2.3 game modules are `js/lw_*.js`.
- Never merge into `main` or any release branch, and never force-push. The owner's stable game is a separate release (commit `b627c6e`), served on their laptop.

## Owner's rules

- Never delete original assets or player saves.
- No paid services, no public publishing, never expose credentials.
- Keep one development agent.
- Commit and push meaningful checkpoints often. Commit as "Apeverse local build" (never with the owner's personal email). End commit messages with a `Co-Authored-By` trailer for the model.
- Keep `docs/ROADMAP_AND_PROGRESS.md` up to date: status table plus progress log.
- If blocked, write the blocker there and move to the next independent priority.
- Label FPS as **cloud** vs **Iris Xe laptop**. Cloud numbers are not the owner's experience.
- Some assets exist only on the owner's laptop (films, music, illustrated maps, 3 CC0 models). The game runs without them. Do not fake them.

## Run and test (Linux / macOS / cloud)

- **Serve:** `node tools/serve.mjs --port 8103`, then open http://localhost:8103. Node ≥ 22 is required.
- **Test:** `node tools/tests/run_tests.mjs --suite tools/tests/<suite>.js --w 1536 --h 864 --step-timeout 600 --out /tmp/<name>`.
  - It needs Chrome or Chromium (`CHROME_PATH`, or install the `chromium` package).
  - Without `--gpu` it uses SwiftShader: slow but correct, and fine for screenshots.
  - It writes `results.md`, `results.json` and screenshots to `--out`. Look at the screenshots: do not trust check counts alone.
- **Suites:**

| Suite | Covers |
|---|---|
| `suite_bab1` | Babylon adapter + export + benchmark |
| `suite_bab_gfx` | presets, before/after |
| `suite_bab_vis` | owner's real path; laptop `-Headed` |
| `suite_bab_travel` | memory over 6 trips |
| `suite_worm` | wormhole |
| `suite_style` | creator / wardrobe / barber / boutique |
| `suite_lw23*` | 2.3 gameplay; their Three-canvas pixel checks are invalid when Babylon draws |

- On the owner's Windows laptop the equivalent is `tools/tests/run_tests.ps1`, run through `tools/tests/gpu_queue.ps1` (shared GPU lock).

## Hard-won gotchas

**Babylon rendering:**
- Babylon cameras look down +Z, Three's down −Z: the mirror turns the camera 180°.
- Three's front faces are CCW, so materials use `sideOrientation` CCW.
- Compare matrices in Float64. A Float32 copy never equals Three's doubles, so every mesh looked "moved".
- Three "attached" skins refresh `bindMatrixInverse = inverse(matrixWorld)` every frame. Apply it, or characters are drawn at twice their distance.
- Babylon 7.31 bugs:
  - The shadow depth pass throws for bone-texture skinned meshes, so skinned meshes do not cast shadows.
  - The `instanceColor` shader include is patched at init.
  - `whenReadyAsync` never resolves with a headless video texture: the export bypasses it.
- WebGPU in Babylon 7 converts GLSL to WGSL at runtime and stalled at 0 frames, so WebGL2 is the default.
- Off-scene renders (`sky.js` env cube) must not trigger a Babylon frame: it doubled the frame cost.
- Freed per world: `BB.sweep()` releases textures / materials / geometry / skeletons 5 s after each arrival.

**Characters and sculpting:**
- Character shapes are SDF sculpts (`js/sculpt.js`, `js/anatomy*.js`), run in workers and cached in IndexedDB under a hash of the sculpt sources.
- `js/anatomy_hair.js` is deliberately left out of that hash. Bump `AN.HAIR_V` after changing a hair/beard shape.
- Never create a WebGLRenderer per UI change: Chrome caps contexts at ~16 and drops the game's. That was the 2.3 white-screen bug. Use one persistent renderer plus `forceContextLoss()` on close.

**Tests and source files:**
- `index.html#autotest` sets `LW.AUTOTEST`, which skips the creator on New game. Tests use their own `AV.saveKey` and remove it afterwards.
- Source files use CRLF on the laptop. Keep edits exact; syntax-check JS (`node --check`) after edits.

## Background development and testing (owner's permanent rule, 2026-12-01)

The owner keeps using the laptop (browsing, video editing) while agents work. Every Apeverse agent must:

- **Run everything in the background.**
  - Tests run headless: `run_tests.mjs` without `--headed` (Chrome `--headless=new`), or Playwright with `headless: true`.
  - Never open visible browser or game windows, take over the mouse or keyboard, or steal focus.
  - Dev servers run as hidden or background processes.
- **Use separate ports.**
  - Stable playable builds stay untouched: 8101 Classic, 8103 Babylon fallback.
  - Development builds use their own ports (4.0: 8105).
  - Test runners use throwaway ports (8120+).
- **Keep the laptop usable.**
  - One resource-heavy test at a time, through the shared GPU lock (`%TEMP%\apeverse_gpu.lock`, `tools/tests/gpu_queue.ps1`).
  - Run test processes at below-normal priority and limit their CPU and RAM.
  - Never kill or touch the owner's own browser or apps.
- **Save results for later.** Screenshots, recordings, console errors and results go to a dedicated testing folder, e.g. `docs/shots_v4/<suite>` or `test-results/<date>/<suite>`. Look at the screenshots: check counts alone prove nothing.
- **Test gameplay automatically:** movement, driving, NPC interactions, missions, portals, music playback, graphics, collisions and performance. Detect white or black screens, loading errors and broken features; fix them and re-run the relevant suite.
- **Preserve what works.** Never overwrite existing working versions, assets or saved games. Tests use their own save keys and remove them afterwards.
- **Desktop engines** (Unreal, Godot): use unattended or offscreen test modes. If a visible window is unavoidable, ask the owner first.
- **Interrupt the owner only** for authentication, purchases or a genuinely important decision.
- **When an upgrade is done, report:**
  1. a working playable link or launch steps;
  2. the improvements;
  3. the automated test results;
  4. remaining bugs and limitations.
