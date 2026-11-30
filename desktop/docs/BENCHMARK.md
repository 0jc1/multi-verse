# Apeverse Desktop vs browser: benchmark

Generated 2026-11-30T11:31:58.721Z by `desktop/pipeline/bench_report.mjs` from `desktop/exports`.

Method: same laptop (i7-12700H, Intel Iris Xe, 16 GB), same window size, same viewpoints (Ape Town: the 3.0 suite's 4 views; other worlds: the first 4 public places), same light (15:00). Browser and desktop runs are **interleaved** over rounds and each run holds the shared GPU lock. Values are **medians across rounds**; every round is listed in brackets. Browser runs are headless Chrome on the GPU (the existing test infrastructure); desktop runs are a normal window kept on top.

| World | Edition / renderer | Graphics | Avg FPS (rounds) | Worst 1% low | Worst p95 frame | Draw calls | Primitives | Time to playable | Memory |
|---|---|---|---|---|---|---|---|---|---|
| ape_town | Desktop · Godot 4.7 (Vulkan Forward+) | low | **62.9** (62.9, 69.5) | 42.3 | 16.7 ms | 197 | 1494k | 5.9 s | 2292.2 MB process working set, 228.9 MB VRAM, GPU 13.3 ms, sim 0.4 ms |
| ape_town | Browser · Babylon 3.0 (experimental) | medium | **38** (38) | 18.5 | 39.3 ms | 0 | 0k | 7 s | 405.2 MB JS heap |
| ape_town | Browser · Three.js (stable renderer) | medium | **30.2** (30.2) | 11.2 | 77.8 ms | 522 | 1936k | 7 s | 366.9 MB JS heap |
| ape_town | Desktop · Godot 4.7 (Vulkan Forward+) | medium | **46.1** (46.5, 46.1) | 36.1 | 24.5 ms | 267 | 1584k | 5.9 s | 2292.2 MB process working set, 276.8 MB VRAM, GPU 20.2 ms, sim 0.6 ms |
| ape_town | Browser · Babylon 3.0 (experimental) | high | **29.6** (29.6, 30.9) | 13.2 | 59.1 ms | 0 | 0k | 7 s | 442 MB JS heap |
| ape_town | Browser · Three.js (stable renderer) | high | **20.2** (20.2, 22.3) | 9.9 | 71 ms | 932 | 4802k | 7 s | 426.1 MB JS heap |
| ape_town | Desktop · Godot 4.7 (Vulkan Forward+) | high | **23.3** (23.3, 24) | 16.3 | 48.5 ms | 436 | 2653k | 5.9 s | 2292.2 MB process working set, 445.8 MB VRAM, GPU 40.8 ms, sim 0.9 ms |
| chiang_mai | Desktop · Godot 4.7 (Vulkan Forward+) | low | **50.7** (50.7) | 35.6 | 26.7 ms | 316 | 3023k | 8.3 s | 2769.9 MB process working set, 259.8 MB VRAM, GPU 17.4 ms, sim 0.4 ms |
| chiang_mai | Browser · Babylon 3.0 (experimental) | medium | **29.5** (35.1, 29.5) | 11.4 | 50.4 ms | 0 | 0k | 21.5 s | 552.3 MB JS heap |
| chiang_mai | Browser · Three.js (stable renderer) | medium | **25.9** (26.6, 25.9) | 12 | 71.9 ms | 646 | 1196k | 21.5 s | 456.7 MB JS heap |
| chiang_mai | Desktop · Godot 4.7 (Vulkan Forward+) | medium | **38.5** (38.5) | 29.5 | 32.5 ms | 535 | 3184k | 8.3 s | 2769.9 MB process working set, 307.7 MB VRAM, GPU 23.7 ms, sim 0.6 ms |
| chiang_mai | Browser · Babylon 3.0 (experimental) | high | **16.3** (20, 16.3) | 9.5 | 81.9 ms | 1069 | 3091k | 16.4 s | 447.4 MB JS heap |
| chiang_mai | Browser · Three.js (stable renderer) | high | **15.9** (24.9, 15.9) | 8.8 | 76.9 ms | 1078 | 2953k | 16.4 s | 461.2 MB JS heap |
| chiang_mai | Desktop · Godot 4.7 (Vulkan Forward+) | high | **19.8** (19.8) | 16.9 | 58.3 ms | 1016 | 5282k | 8.3 s | 2769.9 MB process working set, 475.7 MB VRAM, GPU 49.6 ms, sim 1 ms |
