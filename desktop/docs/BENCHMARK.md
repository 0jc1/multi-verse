# Apeverse Desktop vs browser: benchmark

Generated 2026-11-30T10:55:28.795Z by desktop/pipeline/bench_report.mjs from desktop/exports.
Same laptop, same viewpoints, same window size, every run under the shared GPU lock (no overlapping GPU tests).

| World | Edition / renderer | Graphics | Avg FPS | Worst 1% low | Worst p95 frame | Draw calls | Time to playable | Memory |
|---|---|---|---|---|---|---|---|---|
| ape_town | Desktop Godot 4.7 | high | 117.1 | 12.9 | 18.78 | 478 | 5.2 s | 1958 MB process, 427.7 MB VRAM |
| ape_town | Desktop Godot 4.7 | low | 137.9 | 35.4 | 7.89 | 193 | 5.2 s | 1958 MB process, 209.8 MB VRAM |
| ape_town | Desktop Godot 4.7 | medium | 134.7 | 26 | 8.03 | 264 | 5.2 s | 1958 MB process, 257.8 MB VRAM |
