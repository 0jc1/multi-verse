# Native engine choice: Godot 4 vs Unity vs Unreal

Decision: **Godot 4.7.2** for the native prototype, with Forward+ (Vulkan) as the renderer.

The reference machine is the owner's laptop: i7-12700H, Intel Iris Xe (integrated, shares system RAM), 16 GB RAM, Windows 11.

| Criterion | Godot 4.7 | Unity 6 | Unreal 5.x |
|---|---|---|---|
| Runs well on Iris Xe | Yes. Forward+ / Vulkan: 4 presets from FSR-scaled Low to SDFGI Ultra. A Mobile/Compatibility fallback exists. | Yes (URP). HDRP is too heavy. | Poorly. Lumen, Nanite and virtual shadow maps target discrete GPUs. Usable only with most features off, losing Unreal's main advantage. |
| Graphical ceiling (gaming PCs) | Good: SDFGI/VoxelGI, SSR, SSIL, volumetric fog, clear-coat PBR, decals. Below Unreal and HDRP for photorealism. | High (HDRP), but that means a separate pipeline from URP laptops. | Highest: photoreal out of the box. |
| Open world | Manual work: streaming, LOD, HLOD via code (visibility ranges, MultiMesh). There is no built-in world partition. | Addressables and scenes; some third-party streaming. | World Partition, HLOD, PCG. Best in class. |
| Install / footprint | 86 MB, single exe. No account, no installer. | Hub + editor about 10 GB, account required. | 50–100 GB, Epic account. |
| Licence / cost | MIT, free, no royalties. | Free tier with revenue caps, account terms. | 5 % royalty above $1 M. |
| Developing through Claude Code | **Best.** Scenes, scripts and project files are plain text (GDScript, `.tscn`, `project.godot`). The engine runs headless from the command line: import, parse check, smoke tests, export, benchmarks and screenshots all run from a terminal (used throughout this prototype). | C# is fine, but scenes and prefabs are YAML with GUIDs, and much work assumes the editor GUI. Batch mode needs a licence activation. | C++/Blueprints. Blueprints are binary assets that Claude cannot edit as text. Builds take hours. |
| glTF import | Runtime glTF (GLTFDocument), so the browser pipeline's GLB loads without an editor step. | Needs a package (glTFast). | Needs the Interchange/glTF plugin, mostly editor-time. |
| Skeletal animation, physics | Skeleton3D, AnimationTree, VehicleBody3D, Jolt (built in since 4.4). | Mature. | Mature (Chaos vehicles). |

**Why Godot wins for this project:**
- It is the only option that runs well on the owner's laptop *and* can be driven end to end from Claude Code. Every step of this prototype ran from the terminal: export, import, parse checks, smoke tests, screenshots, benchmarks and the Windows build.
- Unreal would be the pick for a photoreal flagship on gaming PCs. It is a bad fit for an Iris Xe laptop and for text-based development.
- Unity sits in between. It brings licence/account friction and editor-centric assets without a clear graphics win over Godot on this hardware.

**Re-evaluate if:**
- the target audience moves to discrete-GPU gaming PCs only, where Unreal is worth the cost; or
- open-world streaming needs grow past what code-driven streaming in Godot handles. Cities several km across would need district streaming in Godot; see DESKTOP_STATUS.md.
