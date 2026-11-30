# Apeverse Desktop: roadmap (Unreal Engine 5, native Windows)

Apeverse Desktop is a separate native Windows game in Unreal Engine 5.8. It shares content with the browser game through `apeverse-shared/1` (see `shared/README.md`).

- **Branch:** `apeverse-desktop-unreal`.
- **Worktree:** `C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-desktop-unreal-wt`.
- **Never** merged into `main` or into any browser branch.
- **The browser game stays the source of truth** for worlds, NPCs, missions, homes, items and wardrobe until the desktop edition takes over authoring (Milestone G decides).

> Milestones C–G below are reconstructed from the brief summary given to this session ("open world, living NPCs, traffic, economy, businesses, creator studio, music and sports", "start with a polished vertical slice"). Before C starts, check their order and scope against the owner's full brief.

Status key: ✅ done · 🟡 in progress · ⬜ not started · ⛔ blocked on the owner.

## Milestone A: audit, tooling, shared data (🟡 code done; engine install ⛔)

| # | Deliverable | Status |
|---|---|---|
| A1 | Audit the browser repo, worktrees, docs and assets (read-only) | ✅ `DESKTOP_PROGRESS.md` § Audit |
| A2 | Hardware facts and UE5 feature feasibility for the Iris Xe laptop | ✅ `PERFORMANCE_REPORT.md` |
| A3 | Toolchain check, with install steps for anything missing | ✅ checked: UE / Epic Launcher / Visual Studio / Blender missing; steps in `BUILD_INSTRUCTIONS.md` ⛔ the owner installs them (needs their Epic login) |
| A4 | Separate worktree + branch `apeverse-desktop-unreal` | ✅ |
| A5 | Docs: roadmap, progress, asset register, purchase list, performance, build | ✅ |
| A6 | UE5 C++ project skeleton: world data, NPC sim, traffic, economy, save | ✅ written, **not compiled yet**: no engine on the laptop |
| A7 | Shared JSON format + exporter from the browser game | ✅ `tools/desktop/export_shared.mjs`, validator, schema docs; 22/22 worlds |

**Exit criteria:** the project opens and compiles in UE 5.8 on the laptop, and `Play` shows the Chiang Mai block-out. The first part waits for the installs.

## Milestone B: vertical slice, Chiang Mai old city (🟡 started)

Chosen district: **Chiang Mai**, from the Giant Hostel (pink front, Moon Muang side), with Big Blues opposite, along the route to Tha Phae Gate and the Night Bazaar. It has the strongest references:
- real photos in `assets/reference/giant_hostel/`;
- an illustrated map in `assets/maps/chiang_mai.png` (laptop-only);
- 427 colliders, 24 named places and 19 streets in the browser layout;
- 13 named NPCs, 30+ missions and 5 homes in the shared data.

Ape Town has more art direction (masterplan maps) but no real-world photo references, and no street network for traffic.

| # | Deliverable | Status |
|---|---|---|
| B1 | District built from shared data: block-out at measured roof heights and colours, streets, landmarks | 🟡 code done (`AApeWorldBlockoutActor`); top-view preview verified; not seen in-engine yet |
| B2 | Third-person movement: walk / run / jump, orbit camera, gamepad | 🟡 code done (`AApeCharacter`, Enhanced Input built in code) |
| B3 | Driving: Chaos vehicle + asset-free fallback; enter / exit | 🟡 code done (`AApeChaosCar` needs the free Vehicle template mesh; `AApeArcadeCar` works with no assets) |
| B4 | Graphics presets Laptop / Medium / High / Ultra / Cinematic, auto-detect, F5 and `ape.Preset` | 🟡 code done (`UApeGraphicsPresets`) |
| B5 | Living district: residents with schedules and needs, tiered simulation, ambient traffic driving on the left | 🟡 code done (`UApeNPCSimSubsystem`, `AApeTrafficActor`) |
| B6 | Art pass: Megascans / Fab kits for shophouses, the Giant Hostel hero facade, Big Blues, the moat wall, Tha Phae Gate brick, street clutter, scooters and tuk-tuks | ⬜ needs the engine plus the free asset claims (`PURCHASE_RECOMMENDATIONS.md`) |
| B7 | Lighting: golden hour + night neon on Moon Muang Road; Laptop at ≥30 FPS, measured on the Iris Xe | ⬜ |
| B8 | Capture a slice video and screenshots per preset | ⬜ |

## Milestone C: characters and animation

- Skinned ape player and crowd characters, replacing the basic-shape placeholders.
- The browser wardrobe (`catalog/wardrobe.json`: 115 tops, hair, beards, accessories) mapped to modular meshes.
- Motion-matched locomotion from Epic's free Game Animation Sample.
- Facial expressions; the human NPCs of the browser's realistic worlds.
- Character creator parity with the browser (shared `LookJson` in saves).

## Milestone D: open world and gameplay systems

- World Partition streaming of Chiang Mai beyond the slice, then Pai, Koh Tao and Ape Town.
- Missions from `catalog/missions.json` (211): talk / go / item / event stages.
- Dialogue with the shared NPC lines (English + Spanish), phone, GPS, minimap, interiors.
- Wormhole travel between worlds; police, health, hospital.

## Milestone E: economy, businesses, property

- Homes (39) and businesses from `catalog/economy.json`: rent, purchase, furnishing.
- Running a business: stock, prices, staff, footfall from the NPC simulation; careers (5 tracks).
- Vehicle ownership: scooters, tuk-tuks, cars (8 kinds), garage, fuel.
- Save import from the browser (already started: `UApeSaveSubsystem::ImportBrowserSave`).

## Milestone F: creator studio, music, sports

- **Creator studio:** place and decorate props and buildings in game, publish to local files, design merch (the owner's brands only).
- **Music:** DJ set, Stone Ape Band stage and sound systems.
  - The owner's tracks are laptop-only and never shipped without their decision.
  - Spatial audio, festival nights.
- **Sports:** football, basketball, Muay Thai gym, surfing (Koh Tao), skate. Matches against residents.

## Milestone G: content scale-up, polish, release readiness

- Remaining worlds through the exporter; LODs, HLOD, performance passes per preset.
- Accessibility, controller polish, localisation (EN/ES).
- Steam / Epic packaging dry runs (no publishing without the owner).
- Decide the long-term source of truth for content: browser data vs Unreal Data Assets.

## Rules carried by every milestone

- Original Apeverse content only: no copied games or brands.
- Real places are recreated as original art. Real business names, such as Giant Hostel and Big Blues, are used only as the browser game already does, and their permission is flagged in `ASSET_REGISTER.md`.
- No purchases, subscriptions or downloads without the owner's explicit approval.
- FPS is always labelled by machine; the Iris Xe laptop is the reference.
- GPU-heavy test runs are serialised through `%TEMP%\apeverse_gpu.lock`.
