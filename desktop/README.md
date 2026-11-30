# Apeverse Desktop (experimental native Windows edition)

A native Windows build of Apeverse on **Godot 4.7.2** (Vulkan Forward+). It runs without a browser and loads the same content as the browser game.

- **Branch:** `apeverse-desktop-godot`.
- **Worktree:** `Downloads\ape multiverse 1\apeverse-desktop-wt`.
- **Isolation from the browser game:** everything desktop lives in `desktop/`. The browser game's files are untouched, and the browser build is only *read* (exported) through its own test infrastructure, with its own save key, under the shared GPU lock.

## Layout

| Path | What |
|---|---|
| `pipeline/suite_export.js` | Runs inside the browser build and exports `apeverse-world/1` data, plus desktop extensions and the static world GLB. Extensions: dialogue snapshots, mission stages, the height field, NPC looks, media surfaces with captured images, items, music and the save schema. |
| `pipeline/run_export.ps1` | Step 1: the receiver (port 8198) and the export suite through `tools/tests/gpu_queue.ps1`, then step 2. |
| `pipeline/build_content.mjs` | Step 2: turns `exports/` into `godot/content/`. It decodes GPU instancing, hard-links music, media and GLBs, and writes `manifest.json`. |
| `pipeline/suite_bench_browser.js`, `run_bench.ps1`, `bench_report.mjs` | The interleaved desktop-vs-browser benchmark, writing `docs/BENCHMARK.md`. |
| `godot/` | The Godot project. All game code is in `godot/scripts/*.gd`; content is loaded at runtime from `content/`. |
| `build_windows.ps1` | Builds `build/ApeverseDesktop/` (exe + pck + content) and a zip. |
| `tools/gpu_run.ps1` | Runs any GPU-heavy command (game, bench, screenshots) under the shared lock. |
| `docs/` | `ENGINE_CHOICE.md`, `DESKTOP_STATUS.md` (features, limitations, next steps), `BENCHMARK.md`, `screenshots/`. |

## Everyday commands (PowerShell, from the worktree root)

```powershell
powershell -ExecutionPolicy Bypass -File desktop\pipeline\run_export.ps1            # re-import content from the browser build
powershell -ExecutionPolicy Bypass -File desktop\build_windows.ps1                  # build the Windows game folder + zip
desktop\build\ApeverseDesktop\ApeverseDesktop.exe                                    # play
desktop\build\ApeverseDesktop\ApeverseDesktop.console.exe --headless -- --smoke     # automated smoke test (no GPU)
powershell -ExecutionPolicy Bypass -File desktop\pipeline\run_bench.ps1 -Rounds 2   # desktop vs browser benchmark
```

Godot is at `Downloads\ape multiverse 1\tools-godot\`; open `desktop\godot\project.godot` in it to edit visually. Game arguments go after `--`:
- `--world=chiang_mai`
- `--preset=low|medium|high|ultra`
- `--new` / `--continue`
- `--import-save=FILE`
- `--bench [--ablate]`
- `--shots=DIR`
- `--smoke`
- `--nocache`

## Controls

| Key | Action |
|---|---|
| WASD | Walk |
| Shift | Run |
| Space | Jump (brake while driving) |
| Mouse | Look (click to capture the mouse); wheel zooms |
| E | Talk / interact |
| F | Get in or out of a vehicle |
| J | Journal (missions, board, relationships) |
| B | Business phone (buy and run businesses, ventures, music career, clothing brand, festivals, homes) |
| R | Radio |
| M | Big map |
| Z | Wait an hour |
| F4 | Graphics preset |
| Esc | Menu: save, travel, export the save for the browser |
