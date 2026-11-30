# Benchmark findings (2026-11-30)

The raw table is in BENCHMARK.md (regenerate it with `pipeline/bench_report.mjs`). The median of two rounds is the *lower* round, so it is conservative.

## Like-for-like: graphics Medium at 1600×900, the same viewpoints

| | Ape Town | Chiang Mai |
|---|---|---|
| Desktop (Godot) avg FPS | **46.1** | **38.5** |
| Browser, Three.js (the stable renderer) | 30.2 | 25.9 |
| Browser, Babylon 3.0 (experimental) | 38.0 | 29.5 |
| Desktop vs stable browser | **+53 %** | **+49 %** |
| Worst 1 % low (desktop / stable browser) | 36 / 11 FPS | 30 / 12 FPS |
| Worst p95 frame (desktop / stable browser) | 25 / 78 ms | 33 / 72 ms |
| Time to playable (desktop / browser) | 5.9 / 7.0 s | 8.3 / 21.5 s (the browser's figure includes travel from Ape Town) |
| Simulation cost, desktop (12 NPCs, 28 walkers, 5 cars) | 0.6 ms | 0.6 ms |

- **Frame pacing is the clearest gain.** The worst 1 % lows are about 3× better and the worst p95 frame times are 2–3× shorter, so the desktop build stutters far less.
- **Average FPS** is about 50 % higher than the stable browser renderer, and 20–30 % higher than the experimental Babylon path.
- **Desktop Low** reaches 63–70 FPS in Ape Town and 51 FPS in Chiang Mai. The browser has no equivalent setting.

## Not like-for-like

- **High.** The desktop "High" preset is much heavier than the browser's: native resolution, SSR, volumetric fog, TAA + 2× MSAA, 4k shadows over 140 m.
  - Ape Town: desktop 23–24 FPS, against 20 (Three) and 30 (Babylon).
  - Chiang Mai: desktop 19.8, against 15.9 and 16.3.
  - Desktop High is the "gaming laptop" preset; on Iris Xe, Medium is the right default.
- **Memory.** The desktop process working set is 2.3–2.8 GB, against a 0.37–0.55 GB browser JS heap. These aren't comparable: the JS heap excludes Chrome's GPU and renderer processes. Even so, the desktop footprint is high: about 300 MB of VRAM plus the editor-build runtime and the Vulkan driver. Next: measure Chrome's total process memory too, and try the stripped export templates.
- **Graphics.** Real-time lighting, shadows, SSAO and vegetation (desktop) against the browser's look. The visuals are not identical (see the screenshots and DESKTOP_STATUS.md).

## Caveats

- Five sessions share this laptop's GPU. Identical single runs earlier measured anywhere from 20 to 135 FPS. Every run here held the shared GPU lock and the editions were interleaved.
- The browser runs are headless Chrome, while the desktop runs are a real window. Two desktop round-2 runs were closed from outside: the window received a close request. Chiang Mai's desktop figures are therefore one round, against two for its browser figures.

## Verdict for the brief's gate ("do not migrate every world until the native prototype shows meaningful benefits")

**There are meaningful benefits** in smoothness and frame rate at equal settings, and in load time for a large city. They aren't decisive in visual quality yet: the characters are procedural, the films are images and the memory footprint is higher.

Recommendation: keep the scope to Ape Town and Chiang Mai. Spend the next milestone on the gaps instead (real character meshes, film transcoding, interiors, memory). Re-run this benchmark before migrating more worlds.
