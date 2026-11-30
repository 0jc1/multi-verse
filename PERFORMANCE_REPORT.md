# Apeverse Desktop: performance report

## 1. The owner's laptop (measured 2026-11-30)

| Part | Fact (Windows CIM / WMI query) | Against Epic's UE5 *recommended* spec |
|---|---|---|
| Model | HP Spectre x360 2-in-1 16-f1xxx | n/a |
| CPU | 12th Gen Intel Core i7-12700H: 14 cores (6P + 8E), 20 threads | ✅ well above "quad-core 2.5 GHz" |
| RAM | 15.7 GB usable (2 × 8 GB at 3200 MT/s), shared with the GPU | ⚠️ half of the 32 GB recommended |
| GPU | Intel Iris Xe Graphics (integrated, 96 EU on this CPU), driver **31.0.101.4146, dated 2023-02-22** | ❌ recommended is 8 GB dedicated VRAM; Iris Xe borrows system RAM |
| Disk | 954 GB NVMe SSD; **C: 218 GB free** (735 GB used); G: 84.7 GB free (100 GB volume) | ✅ enough for engine + VS + project, not for City Sample-size content |
| OS | Windows 11 Pro 23H2 (build 22631) | ✅ |

Epic's published recommendation for UE5 development is Windows 11, a quad-core CPU at 2.5 GHz, 32 GB RAM and 8 GB+ of VRAM. Nanite and Lumen have their own requirements. (Sources: Epic "Hardware and software specifications" page; UE 5.8 release notes, June 2026.)

### Notes

- **The GPU driver is 21 months old.** Intel's newer Xe drivers fix DX12 / SM6 issues that matter for UE5. Updating is a download, so the owner does it (`BUILD_INSTRUCTIONS.md`, step 0).
- **RAM.** On the 16-inch Spectre x360 (2022) the memory is very likely soldered (LPDDR4x). WMI lists two 8 GB modules either way, so check HP's spec sheet for the exact model before planning an upgrade. Assume 16 GB is permanent.
- **Disk budget on C:.** Plan for about 150–175 GB of the 218 GB free. The figures are typical sizes, not measured here:

| Item | Size |
|---|---|
| UE 5.8 editor (no debug symbols, Windows only) | ~55–70 GB |
| Visual Studio 2022 with the Game C++ workload | ~25–40 GB |
| Derived Data Cache + shader caches | 10–30 GB |
| Project + Megascans / Fab content for one district | 10–30 GB |

## 2. Which UE5 features the Iris Xe laptop can use

These are estimates. Nothing has been measured yet, because the engine is not installed. Each row gets a measured number in `DESKTOP_PROGRESS.md` once Milestone B runs. Every FPS figure will say **Iris Xe laptop**.

| Feature | Feasible on the laptop? | Decision |
|---|---|---|
| **Lumen (software)** | Runs on SM6 DX12 GPUs, but the cost (~8–15 ms at low resolution on integrated graphics) leaves little for the game. | **Off in Laptop**: sky light + SSAO + SSR. On from Medium up. Try UE 5.8's new lightweight Lumen GI mode on the laptop once installed. |
| **Lumen hardware ray tracing** | No: Iris Xe has no RT cores. | Ultra / Cinematic only, on RT GPUs. |
| **Nanite** | Needs DX12 SM6 + 64-bit atomics. Xe-LP support depends on the driver; unverified with driver 4146. | **Off in Laptop** (`r.Nanite 0` draws fallback meshes). Every Nanite asset keeps a fallback mesh. Test after the driver update. |
| **Virtual Shadow Maps** | Heavy on page-table memory and bandwidth; integrated GPUs struggle. | **Off in Laptop**: 2 cascaded shadow maps at 1024. On from Medium. |
| **TSR upscaling** | Yes: the main lever on this GPU. | Laptop renders at 67 % (≈1029×579 for a 1536×864 window) and upscales with TSR. |
| **Volumetric fog / clouds** | Costly. | Off in Laptop. |
| **World Partition + HLOD** | Yes: CPU and disk features, which the i7 handles well. | Used for the open world (Milestone D). |
| **Chaos vehicles / physics** | Yes: CPU. | Used. A handful of Chaos cars near the player; ambient traffic is kinematic instanced cars. |
| **Mass / large crowds** | CPU-bound, fine. GPU-bound when skinned. | Tiered simulation: ≤40 visible actors, the rest simulated without actors. |
| **MetaHumans** | Too heavy in numbers; one hero character at LOD 1–2 is possible. | Not for crowds. |

**Expected Laptop-preset target:** 30 FPS at 1536×864 (67 % + TSR) in the Chiang Mai slice. Greybox will be well above that; final Megascans art is the risk. This is the gate for B7.

### Editor work on the laptop

- The editor will run, but shader compilation (first open, ~30–90 min) and lighting / HLOD builds will be slow.
- With 16 GB, close the browser and other games while compiling.
- Set the editor's "Engine Scalability" to Medium.
- Build the game in Development, not DebugGame, for play testing.

### Verdict

The laptop is **adequate to develop and play the vertical slice at the Laptop preset**. It is **not adequate to judge or build the High / Ultra / Cinematic look**: Lumen, VSM, Nanite at full quality, or City Sample-scale content. Before the art pass (B6–B8), get one of the options below.

## 3. Options when the laptop is not enough

Prices are November 2026 snapshots from public listings and reviews. They change weekly, so they are **estimates for planning, not quotes**. Nothing is bought without the owner's approval.

### A. Desktop PC (recommended for Milestones B6 onward)

| Tier | Spec | Estimated price (USD) | What it gives |
|---|---|---|---|
| **Recommended** | Ryzen 7 9700X or Core Ultra 7, **RTX 5070 Ti 16 GB**, **32 GB DDR5** (64 GB better), 2 TB NVMe | **$1,700–2,500** prebuilt (seen $1,699 at Walmart and $2,199 at Newegg, 2026) | High / Ultra at 1440p with Lumen + Nanite + VSM, fast shader compiles, hardware RT for Ultra and Cinematic |
| Budget | Ryzen 5 / Core i5, **RTX 5060 Ti 16 GB**, 32 GB, 1 TB NVMe | ~$1,100–1,400 (estimate) | Medium / High at 1080p; fine for the whole project except Cinematic renders |
| Workstation | Ryzen 9 / Core Ultra 9, RTX 5080 / 5090, 64–128 GB | $3,000–5,000+ | Cinematic renders, very large worlds; not needed now |

16 GB of VRAM matters for Megascans-heavy scenes. Avoid 8 GB cards. Memory prices rose in 2026, so check the RAM amount in any "deal".

### B. Cloud workstation (no hardware purchase; monthly cost)

| Option | GPU | Estimated cost | Notes |
|---|---|---|---|
| Shadow PC "Neo" | RTX 4060-class 16 GB (RTX 2000 Ada) | ~$38 / month, 210 h cap | Persistent Windows PC; install UE there. Third-party summary, Oct 2026; check shadow.tech before buying. |
| Shadow PC "Power" | higher tier | ~$55 / month | Same caveats. |
| AWS EC2 G5 / G6 (A10G / L4) with NICE DCV | 24 GB datacenter GPU | ~$1–2.5 per hour on demand, plus storage (~$10–25 / month for 250 GB) | Pay per use; best for bursts (packaging, cinematic renders). Needs an AWS account, budgets and alarms. |

Streaming needs a stable 30–50 Mbit/s connection. All files stay in the cloud, so keep the git remote as the source of truth.

**Recommendation:**
- Keep developing B1–B5 on the laptop at the Laptop preset (no cost).
- Before the art pass, choose between:
  - the **RTX 5070 Ti desktop** (one-off ~$1,700–2,500), the best long-term value for a multi-year UE project;
  - **Shadow Neo** (~$38 / month) to try High / Ultra before committing.

## 4. What gets measured once UE is installed

The same viewpoints every time, with the laptop on mains power and the "Best performance" power mode.

1. Hostel front.
2. Big Blues across the road.
3. Tha Phae Gate plaza.
4. Night Bazaar (night).

| Measurement | Tool |
|---|---|
| Average / 1 % low FPS per preset | `stat fps`, `stat unit` |
| GPU ms by pass | `stat gpu` |
| Memory | `stat memory`, `memreport -full` |
| Shader compile time (first open) and package size | stopwatch, file size |

Results go to `DESKTOP_PROGRESS.md`, labelled **Iris Xe laptop**. GPU-heavy runs take `%TEMP%\apeverse_gpu.lock` first, because other agents share this GPU.
