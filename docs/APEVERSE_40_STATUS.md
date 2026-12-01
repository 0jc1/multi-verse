# Apeverse 4.0 Living Worlds: development report

Branch `apeverse-4.0-living-worlds`, worktree `Downloads\ape multiverse 1\apeverse-4.0-wt`, served on **http://localhost:8105**.
It was cut from 3.1 (`c4bf031`, Chiang Mai living city + business ladders) with 3.2 Street Life (`ab295bf`, GTA systems + Ape Town Reimagined) merged in. The merge had no conflicts. Nothing has been merged into `main`.

Ports, all restored on 2026-12-01 after the laptop restart:

| Port | Build | Folder |
|---|---|---|
| 8101 | Classic (2.2 integration, 22 worlds) | `apeverse-integration-wt` |
| 8103 | Babylon fallback (3.0) | `apeverse-babylon-wt` |
| 8105 | **Apeverse 4.0 development** | `apeverse-4.0-wt` |
| 8107 | 3.2 Street Life (kept as it was) | `apeverse-streets-wt` |

The Unreal desktop agent works in `apeverse-desktop-unreal-wt` (branch `apeverse-desktop-unreal`). It was idle and has not been touched. The Godot attempt (`apeverse-desktop-wt`) has not been touched either.

## Milestone A: what is really implemented vs planned (inventory, 2026-12-01)

**Implemented and tested in earlier milestones (code exists, suites passed at the time):**
- **22+ worlds.**
- **Ape Town Reimagined:** 13 districts on a ring and radial street web (3.2), plus the Canal Quarter (3.1 M6).
- **GTA systems (3.2):**
  - steal any car or scooter (G), parked vehicles, chase cam;
  - 1–5★ pursuit with rams, roadblocks at 4★ and a helicopter at 5★;
  - police station (busted, fine) and hospital (knocked out);
  - traffic on road graphs in every city except Astro-9 and Nimbus;
  - realistic CC0 pedestrians;
  - 7 street jobs × 15 cities in the Hustle app.
- **Living city (3.1):**
  - Chiang Mai lite crowds and NPC memory, traffic lights;
  - 7 new festivals plus the F festival picker;
  - Empire app with fashion, hospitality and events ladders, pub crawl, festival organising;
  - hostel social events and reviews.
- **ApePhone** with 15 apps; ApeEstate (24 homes); two starter homes plus starter vehicles (2.3); vehicle workshop, paint and sell (garage_plus).
- **Music and entertainment:** two-deck DJ mixer, pool and arcade minigames, Songkran water fight, Consumables 2.0 (eat, drink, smoke in steps).
- **Your music:** Stone Ape Band and Jungle Dub play your tracks (Jungle Dub from the Canal Square stage, with positional audio).

**Planned, not done (honest list):**
- **Characters:** the realistic human and ape characters are still SDF-sculpted procedural people. Only the 2 CC0 pedestrians are realistic.
- **Vehicles:** cars and scooters are still procedural meshes.
- **Club Graviton:** real zero-gravity gameplay.
- **Audio:** the "constant breathing / white noise" loop the brief mentions has not been located yet.
- **Commerce and creators:** Creator Studio (imports, bands, labels, radio), real-world merch marketplace (not activated), ACE-Step research.
- **Sports and trains:** football and basketball beyond the basic activities; trains, metros, ferries and aircraft as driven transport.
- **Measurements:** 40 % accessible businesses per city, re-measured under the 4.0 rules.

## Owner request (2026-12-01): Lucy replaces the demos
- **Title screen:** the 🌆 Chiang Mai tour and 👪 Family demo buttons are gone. Their code stays, so old demo saves still load. In their place is **🎮 Gameplay demo with Lucy** (`js/v4_lucy.js`).
- **Who Lucy is:** your ApePhone and home AI. A separate demo save (`apeverse_demo_lucy`; your real save is never touched) starts like a real new game in Ape Town: two furnished starter homes, a car, bicycle and scooter, snacks.
- **12 guided steps,** each completed by really doing it: walk, ApePhone, eat or drink, Maps, ride your own vehicle, take a job, earn 100, the law and wanted stars, Empire ladders, Calendar and festivals, sleep at home, Lucy's 5 rules of success.
- **Human form:** a realistic, softly glowing figure (CC0 skinned model with a walk animation, hologram tint, light ring). Lucy steps out next to you, walks with you, goes back into the phone while you drive, and comes back when you get off. **L** calls her or sends her back.
- **Test:** `tools/tests/suite_v4_lucy.js`.

## Milestone B: graphics (in progress)
- **Street props:** 34 professionally made **CC0 Poly Haven** models: lamps, bins, benches, planters, café sets, crates, plants, utility boxes. Licenses are recorded in `assets/models/polyhaven/LICENSES.md`.
  - `js/v4_dress.js` places them along every street of every city with a street network.
  - Each part is instanced. Only the nearest instances are drawn (lamps 120 m, furniture 70 m, clutter 45 m).
  - Lamp heads glow at night.
- **Real PBR maps in Babylon:** `js/babylon_mirror.js` now passes normal maps and packed AO/roughness/metal maps to Babylon. Before, every imported model lost its surface detail.
- **Surface materials** (`js/v4_surface.js`, Medium and up): a Babylon material plugin gives the flat, untextured city geometry world-space photographic detail (asphalt, paving, plaster, grass, clay roof tiles) with real normal maps. It fades with distance so tiling never shows, keeps each world's own colours, leaves signs, characters, glow and textured props alone, and switches itself off if a shader ever fails to compile.
- **Before/after evidence:** `docs/shots_v4/before` and `docs/shots_v4/after` (`tools/tests/suite_v4_look.js`, the same 6 Ape Town viewpoints).
- **Paid packs:** prioritised list in `docs/ASSET_SHOPPING_LIST_40.md`. Nothing has been bought.

### Milestone B results so far (honest)

Tested with `suite_v4_look`, the same 6 views, Iris Xe laptop, Medium preset, GPU free:

| | Before | After |
|---|---|---|
| Checks | 13/13 | 13/13 |
| Median FPS | 35 | 30 |
| Props placed in Ape Town | none | 1,063 (210 lamps, 33 café sets at 19 cafés, benches, bins, planters, plants, crates) |
| Untextured materials with surface detail | none | 198 |

- **Visible result: a modest step, not yet the "huge" upgrade.**
  - On the ring streets, pavements now show real paving and walls show plaster grain.
  - Lamps and furniture appear along the streets.
  - The Canal Quarter barely changed. Its walkways are wooden decks (already textured) and its lanes are not on the road graph, so few props were placed there.
  - Grass areas use a shader material the detail pass skips.
  - Compare `docs/shots_v4/before/*.png` with `docs/shots_v4/after/*.png`.
- **Next for B:**
  - Dress the Canal Quarter and Jungle Avenue from their walk graph.
  - Extend the detail pass to the grass shader.
  - Replace the flat box facades in one showcase street with modular facade meshes (window frames, balconies, cornices).
  - A brighter afternoon sky: Babylon renders 15:30 as dusk blue.
  - Better character models (shopping list item 1).

### Critical fix found while measuring: the 2-minute GPU freeze (Babylon builds 3.0 → 4.0)
- **Symptom:** the game froze completely about 2 minutes after loading Ape Town, even standing still, every time; the page could not even be paused. Earlier "context loss / busy GPU" notes from 3.1 may have been this.
- **Cause:** NPC status lines and speech bubbles swap their canvas texture every few seconds. The game frees the old one, but `babylon_mirror.js` kept every old Babylon texture and its sprite material until the next world change. That is about one new 512×72 texture every 2 s, until the Iris Xe GPU locked up.
- **Fix:** freed game textures are now released in Babylon 1.5 s later, once no mesh shows them (`BB.stats.reaped`).
- **Verified:** 4 minutes standing still with no freeze (before: froze at 2:16). Scene textures stay flat at about 342 and materials at about 470; 164 copies released.
- **Not yet applied to the other branches:** the same bug is in the 8103 Babylon fallback and the 3.1/3.2 branches.

## Test environment notes
- On 2026-12-01 the owner's own Chrome held the laptop GPU at about 65 %. GPU test windows then froze. Screenshots were taken with the software renderer (SwiftShader), so **FPS numbers from those runs do not represent the laptop**. Laptop FPS will be measured when the GPU is free.
- `tools/tests/run_tests.mjs` now pauses a frozen page and records the JavaScript stack in the report.

## Progress log
- 2026-12-01:
  - Recovered: the 3.1 and 3.2 work was all committed and pushed, so nothing was lost. Servers restarted.
  - 4.0 branch created (3.1 + 3.2).
  - Lucy demo; Poly Haven props + surface materials + PBR maps in the mirror; asset shopping list.

## Test results (2026-12-01; headless from the owner's background-testing rule on)

| Suite | Result | Notes |
|---|---|---|
| `suite_v4_lucy` | 37 / 37 | All 12 demo steps complete through real game actions; no JS errors. |
| `suite_v4_look` before | 13 / 13 | Median 35 FPS (laptop, Medium). |
| `suite_v4_look` after | 13 / 13 | Median 30 FPS. |
| Texture-leak check (4 min standing still) | 33 / 33 | Before the fix: froze at 2:16. |

**Open issue: Lucy's human form is not yet confirmed on screen.**
- It is spawned, follows you and hides while driving, by the checks.
- It no longer renders as exploded shards: its packed vertex data is now converted the way `gta_people.js` does it.
- But the screenshots taken outside the starter flat do not show her yet. Next: check her placement and scale.

## Session 2 (2026-12-01): Lila, Lucy as an option, renderer fix, Ape Town gameplay

**Division of work (owner's decision):** architecture, lighting and environment belong to the dedicated graphics agent.
- `js/v4_dress.js` (street props) and `js/v4_surface.js` (surface detail) stay as they are, for that agent to integrate or replace.
- This agent now works on companions, gameplay, missions and NPCs.

### Babylon renderer fix: moving objects stuck where they first appeared (commit `bf637ee`)
- **Cause:** `babylon_mirror.js` `syncObj` re-froze each mirrored mesh with `freezeWorldMatrix(m, true)` while it was already frozen, so Babylon kept the first world matrix.
- **Symptom:** anything that moved after it first appeared was drawn at its starting point. This is why Lucy's human form and Lila were invisible.
- **Fix:** unfreeze before re-freezing, for meshes and for merged character meshes.
- **Verified headless:** Lila's world matrix now matches Three's. Lila and Lucy are visible next to the player (`docs/shots_v4/lila/lila_1_side.png`, `docs/shots_v4/lucy/lucy_1_human_form.png`).
- Committed on its own so the graphics agent can cherry-pick it.

### Lila, the owner's black-and-tan dachshund (`js/v4_lila.js`)
- **Model:** procedural, no files. Lofted body, head, ears and tail; short crooked front legs; tan points (eyebrows, muzzle, chest, paws); glossy eyes and nose; pink collar and tag.
- **Animation:** lateral walk, bounding run with spine flex, spring ears, mood-driven tail wag, head tracking, sniff, head tilt, sit, lie down, play bow, panting, happy wiggle and hop, fetch.
- **Companion:**
  - follows everywhere: walks, trots and runs to catch up;
  - sits when you stop and lies down when you wait;
  - rides along in vehicles and hops out next to you;
  - follows you through portals.
- **Discovery:** every 1–2 minutes she runs to someone with an available mission (via `AV.mis`), or else a shop or activity, barks and sits. The card offers a GPS route.
- **E near her:** pet, treat, fetch, sit, or "find something to do".
- **Mission events:** `lila_found`, `lila_pet`, `lila_fetch`.
- **The title-screen demo is now "🐾 Gameplay demo with Lila".** Same 12 steps, in Lila's voice ("ApePhone dog translator"); at the job step she runs to a mission giver.

### Lucy, now an optional purchase (`js/v4_lucy.js`, nothing removed)
- 🤖 Lucy AI app in the ApePhone: 2,500 ¢ installs her as your home AI. L or the app then calls her human form.
- `AV.lucy.start({ guide: 'lucy' })` still runs the original Lucy demo (`suite_v4_lucy`: 37/37).

### Ape Town gameplay (`js/v4_apetown_life.js`)
- **Resident lives** (the AV.life system, as in Chiang Mai) for Zil, Luma, Pip, Sol and Kiko: job, goal, friends, memories, greetings that change with your choices. Five paid job invitations, from Zil's morning rush to Luma's school tour.
- **"Lila's Nose", a branching chain:**
  1. **Lila's lost tag** (Pip → lotus pond → Lila sniffs → Kiko): pay 20, haggle to 10, or let Lila "sit pretty" for free.
  2. **Lunch for the band** (Sol): walk with Lila or take the scooter; the drummer wants to see fetch.
  3. **A corner for Lila** (Zil):
     - invest 400 for a daily share (more on festival days);
     - become Ape Town's dog walker (unlocks a repeatable 75 ¢ job);
     - or decline (Zil remembers).
- **Tests:** `suite_v4_apetown`, `suite_v4_lila`, and `suite_v4_soak` (22 portal trips over about 30 minutes, with memory, blank-screen and error checks).

### Stability: long sessions and repeated portal travel
- **Soak test** (`suite_v4_soak`): 22 portal trips through 11 worlds, walking in each.
- **First run:** all 22 trips arrived, with no JS errors and renderer textures and materials flat. Two problems:
  1. The test's own pixel readback switched Babylon off after the first trip. That check is now replaced by "Babylon still on, not fallen back, FPS > 0", backed by screenshots.
  2. **A real memory leak: no world was ever freed after you left it.** The JS heap grew about 250 MB per trip (4 GB after 22 trips). Holders found by an in-page reference search: the police/hospital tables (`LW.station`, `LW.hospital`), `AV.apetownExt.last.venues`, `AV.brandDistrict`, `AV.canals.water`, and the world LOD list `AV.kit._lod` (hundreds of old objects).
- **Fix: `js/v4_janitor.js`.** 3 s after each arrival it:
  - drops every reference to the departed world: per-world records removed, 3D-object references replaced by an empty detached group, list entries removed;
  - detaches the old scene tree;
  - swaps the old world's arrays for empty ones (never mutating shared data).
- **Result so far:** about 135 MB per trip instead of about 220 MB, with no JS errors after the placeholder fix. The old world object itself is still kept alive by some function closure, but it is now mostly an empty shell. Finding the last closure needs a heap snapshot, which is too heavy to run on the owner's laptop while they use it.
