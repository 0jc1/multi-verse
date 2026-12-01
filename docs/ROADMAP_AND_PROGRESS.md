# Apeverse 3.0: roadmap and progress report

This is the persistent progress report. Every development session appends to the progress log at the bottom.

**Owner's rules for this work** (autonomous development, 2026-11-29):
- Work on branch `apeverse-3.0-babylon-exp`. Never merge it into `main` or into the stable game.
- Never delete original assets or player saves.
- No paid charges, no public publishing, no exposed credentials.
- Commit and push meaningful checkpoints often.
- Use one development agent.
- If a task is blocked, document it here and move on to the next independent priority.
- Mark every FPS figure as either **cloud** (container, software or virtual GPU) or **Iris Xe laptop** (the owner's machine). They are not comparable.

## 5.0 Media (branch `apeverse-5.0-media`, worktree `apeverse-media-wt`, port 8112)

**Milestone 1 done. READY FOR 5.0 MASTER INTEGRATION.** The owner's Desktopapeverse library is catalogued and hard-linked: 130 files, 15.35 GB, no copies. Also built:
- the sound badge, plus master and video volume and the priority mixer;
- continuous video screens;
- the full-film cinema (box office, seat, full movie, saved progress, fullscreen);
- Pineapple Express and Nuni's screens, with karaoke;
- billboards in 4 worlds;
- the Entertainment Guide (F2);
- the measured tempo map of the V2 set.

Details, test results and the integration notes are in `docs/MEDIA_5.0.md`; the catalogue is in `docs/MEDIA_CATALOG_5.0.md`.

## 4.0 MASTER INTEGRATION (branch `apeverse-4.0-master`, worktree `apeverse-master-wt`, port 8115)

**Status: READY: one playable build** with gameplay (Lila, Lucy, Ape Town life), G4 graphics, 4.1 Chiang Mai venues and the OG Turntablists music. Three.js is the default renderer; Babylon is available with `?engine=babylon`. Full report, fixes, test results and remaining bugs: `docs/MASTER_INTEGRATION_40.md`.

## 5.0 Graphics: G5 (branch `apeverse-5.0-graphics`, worktree `apeverse-graphics5-wt`, port 8141)

**Status: READY FOR 5.0 MASTER INTEGRATION** (2026-12-01), with one open item: the frame-rate A/B on an idle laptop. It starts from master 4.0 (`24792c4`). The handoff (merge notes, remaining performance tests, known issues) is `docs/G5_INTEGRATION.md`; the design and evidence are in `docs/G5_GRAPHICS.md`.

What was built, all of it real geometry and assets:
- **Vehicle kit:** a lofted vehicle model kit for every city, with detail tiers.
- **Signage:** a designed-signage pipeline with a graphic identity per world, covering every `ctx.sign`; 195 signs verified in 6 worlds.
- **7-ELEVAPE:** a new storefront.
- **Vienna:** real parked cars.
- **Nuni's bar:** white walls.
- **Pineapple Express:** a photo-sign hook. It waits for the owner's photo.
- **Characters:** new street characters from free CC0 Quaternius packs, with 18 retargeted animation clips.

Open items:
- the frame-rate A/B on an idle laptop;
- named NPCs and the avatar (needs the gameplay agent's camera fix);
- real garment meshes;
- the Kenney Car Kit special vehicles;
- Ape Town, Astro-9, New York and Koh Tao architecture (next milestones).

## 4.0 Graphics: G4 (branch `apeverse-4.0-graphics`, worktree `apeverse-graphics-wt`, port 8109)

The owner's brief (2026-12-01): a generational visual leap, Chiang Mai first, reusable for every world. Design and engine assessment are in `docs/G4_GRAPHICS.md`.

**Play it:** **http://localhost:8109**. The server runs hidden. To restart it after a reboot:

```powershell
$A = "C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-graphics-wt"; Start-Process node -ArgumentList "`"$A\tools\serve.mjs`" --port 8109" -WorkingDirectory $A -WindowStyle Hidden
```

- This branch runs on Three.js by default. Add `?engine=babylon` to compare with Babylon. `?g4=0` switches the whole G4 system off.
- **Missing textures** (fresh clone): `node tools/assets/fetch_g4.mjs` and `node tools/assets/fetch_polyhaven.mjs`.

| Area | Status (2026-12-01) |
|---|---|
| Engine decision | **Done.** Three.js native, no new engine, no Babylon dependency (`babylon_mirror.js` not modified; the gameplay agent owns its fix). |
| Presets Low / Medium / High / Ultra | **Done.** Ultra added to the menus and the Q cycle. |
| PBR surfaces (14 CC0 Poly Haven sets, chosen per pixel) | **Done** for Chiang Mai. |
| Shadows on Medium, contact AO, SSAO (High / Ultra) | **Done.** |
| Tropical vegetation (leaf-card trees, palms, bananas, bougainvillea, grass) | **Done** for Chiang Mai. |
| Night: lamp light pools + halos, shopfront light spill (138 open shops), real lights on High / Ultra, weaker moonlight | **Done.** Hostel street at night: 26 FPS before, 21 in the full run, 30 after the backdrop fix (`docs/shots_g4/after_backdrop_fix/`). |
| Sky / fog / moon per world, mountain backdrop with aerial perspective (Doi Suthep) | **Done.** The afternoon sky is still paler than a real one. |
| Cinematic third-person camera | **Done** (default in G4 cities, C switches). |
| Performance: draw only near prop instances, 80 m tiles + fog culling, character shadow LOD, shadow refresh every 2nd frame on Medium | **Done.** 4.0–6.7 M → 1.0–3.8 M triangles per frame. |
| Building architecture (facade depth, interiors), vehicles, characters | **Not started in G4.** Vehicles and characters belong to other agents' files. |

**Tests** (`tools/tests/suite_g4_cm.js`, 9 fixed views + probes; Iris Xe laptop, headless GPU, 1536×864, Medium):

| | Before (`d982870`) | After (G4) |
|---|---|---|
| Checks | 24 / 24 | 31 / 31 |
| Median FPS | 28 | 35 |
| Night view (hostel street) | 26 FPS | 30 FPS (backdrop-fix re-run) |
| Triangles per frame | 4.0–6.7 M | 1.0–3.7 M |

Screenshots: `docs/shots_g4/before/` and `docs/shots_g4/after/`. The comparison viewer is `docs/shots_g4/compare.html` (open it through the 8109 server: http://localhost:8109/docs/shots_g4/compare.html).

The verified Babylon renderer fix from the gameplay agent (`bf637ee`, moving objects stuck at their first position) is cherry-picked here as `dd01611`.

## 3.2 Street Life (branch `apeverse-3.2-street-life`, port 8107)

Cut from `225e192` on 2026-11-30, at the owner's request: "steal any car or scooter, GTA-style police, respawn at the police station or hospital, cities expanded from the new illustrated maps, better NPCs / traffic / graphics, lots of missions".

To play it on the laptop:

```powershell
$A = "C:\Users\Alejo\Downloads\ape multiverse 1"
Start-Process powershell -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$A\apeverse-streets-wt\tools\serve.ps1`" -Port 8107 -NoBrowser -Root `"$A\apeverse-streets-wt`"" -WindowStyle Hidden
```

Then open **http://localhost:8107**. It has its own save (separate from 8101 / 8103). Port 8105 belongs to another session's server.

| Area | What exists | Files |
|---|---|---|
| Traffic everywhere | Any-angle road graph from every world's `mapRoads`; regional fleets; left-hand traffic in Thailand and Japan; junction reservation; cars stop for people; parked vehicles along streets. Madrid keeps its traffic-light grid. No traffic in Astro-9 / Nimbus. | `gta_streets.js` |
| Steal anything | **E** next to any slow vehicle in traffic jacks it: the driver runs, people nearby flee. **E** at a parked car / scooter / bike hot-wires it. The patrol car outside each police station counts as +3 ★. | `gta_streets.js`, `gta_police.js` |
| Driving | Third-person chase camera (**V** toggles driver view). Vehicle damage: smoke below 40 %, wreck at 0. New vehicles: hatchback, SUV, van, taxi, sports coupe, pickup, songthaew, police car. | `gta_streets.js`, `gta_vehicles.js` |
| Police | Pursuit cars routed over the street graph; ramming; boxed-in **BUSTED**; officers and (at 5 ★) cars shoot; roadblocks at 4 ★+; helicopter with a searchlight at 5 ★. A walk-in police station in every city: you respawn there when busted. Knocked out → hospital. | `gta_police.js`, `lw_police.js` |
| Street jobs | 7 jobs × 15 cities = 105 missions, taken from the 🎭 Hustle phone app or the payphone near each arrival: Hot Wheels, Heat Check, Most Wanted, Night Rider taxi, Street Race, Crate Run, Sound System Heist. | `gta_missions.js` |
| Amsterdam East | From the owner's master map: Prins Hendrikkade + Oosterdok (Het Wetenschapsschip), Rembrandtplein, the Amstel with 4 bridges incl. the Magere Brug, Dierentuin De Plantage (zoo with ticket gate + 18 animals), Hortus glasshouse, De Pijp (Cuypmarkt, Brouwerij De Rode Ster tour, Sarphatipark), Oosterpark, Oostelijke Docklands (De Walvis, Pythonbrug). 7 walk-in venues, 3 missions. | `amsterdam_oost.js` |
| Ape Town Reimagined | From the owner's new map: the garden bowl is the heart; around it 13 districts on 3 rings + 12 avenues (Old Quarter, Music, Nightlife Strip / Dub Temple, Creative Quarter, Central Station, Jungle Edge, Shops, Riverfront + river, Canal Gardens, Residential Groves, Market Maze, Groove, Verdomus, Eco-Tech). 13 walk-in venues, 10 portal gates to other worlds, pedestrians, 4 missions. | `apetown_districts.js` |

**Not done yet (honest list):**
- Photorealistic people. The crowds still use the sculpted soft-body characters. Real scanned or CC0 human models need a download decision from the owner.
- Other cities got traffic, theft, police, stations and street jobs, but no new districts. Chiang Mai is being worked on in a separate session (`apeverse-3.1-chiangmai-demo`).
- No player weapons. Police gunfire is stylised: tracers, a red vignette, health loss.

**Tests** (through `gpu_queue.ps1 -Owner streets`):
- `suite_gta.js`: 41/41. Amsterdam with 22 cars at 35–45 FPS, Chiang Mai 56 FPS (Iris Xe laptop, headless GPU, Medium).
- `suite_cities32.js`: Ape Town + Amsterdam East views and FPS.

## 4.0 Music (branch `apeverse-4.0-music`, worktree `apeverse-music-wt`, port 8110)

Cut from `d982870` on 2026-12-01 (same baseline as `apeverse-4.0-graphics`). Scope: music, animated DJs, live bands, concerts, radio, playlists, spatial audio. Do not touch gameplay or graphics work.

| Item | Status |
|---|---|
| OG Turntablists: owner's scratch set (Serato Recording 22, 40:12, ~89 BPM) at 3 venues + every festival | done, `js/og_turntablists.js` |
| DJ / MC / hype-man / b-girl animation (scratch, crossfader, mixing, headphone cue, head nod) | done (gesture hook `C.GEST` in `js/chars_real.js`) |
| Spatial audio (HRTF panner at the speakers, floor bed, club reverb), world music ducks | done |
| Music-reactive lights + crowd (kick detection on the recording) | done |
| Car radio: TURNTABLISM FM + the other playlists as stations (N while riding) | done |
| Playback position memory per venue + per station (save `S.ogt`) | done |
| Live bands / concerts / more stations / more DJs | next |

Venues: The Crate Cellar (Ape Town, underground club, 20-05), Wharf Block Party (Amsterdam NDSM, 12-21), Rooftop Orbit Sessions (Astro-9 rooftop bar, 17-01), turntablism tent beside any running festival.
The recording is NOT copied: `assets/music/og_turntablists/serato_recording_22.mp3` is a hard link to the owner's Downloads file (`node tools/music_link.mjs`), gitignored. Without it the venues stay silent and the board says so.
Test: `tools/tests/suite_ogt.js` (headless, through `gpu_queue.ps1`); results in `test-results/<date>/suite_ogt*` (gitignored), screenshots copied to `docs/shots_music/`.

## How to play the 3.0 build

On the owner's laptop (Windows), after a reboot, run in PowerShell:

```powershell
$A = "C:\Users\Alejo\Downloads\ape multiverse 1"
cd "$A\apeverse-babylon-wt"; git pull; Start-Process powershell -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$A\apeverse-babylon-wt\tools\serve.ps1`" -Port 8103 -NoBrowser -Root `"$A\apeverse-babylon-wt`"" -WindowStyle Hidden
```

Then open **http://localhost:8103**. The stable game is still **http://localhost:8101**; your save lives there and is never touched.

Anywhere else (Linux / macOS / cloud): `git clone`, then `git checkout apeverse-3.0-babylon-exp`, then `node tools/serve.mjs --port 8103`, then open http://localhost:8103.

URL switches on the Babylon build:
- `?engine=three`: pure Three.js.
- `?engine=webgpu`: try WebGPU.
- `?native=0`: mirror only.
- `?chars=1`: merged characters.

## Roadmap (owner's priority order) and status

| # | Priority | Status (2026-11-29) |
|---|---|---|
| 1 | **ApeEstate real-estate app**: more homes, real previews, maps, nearby missions, compare, starter-home chooser, phone app | **Done.** `js/lw_estate.js`: 38 homes in 12 playable worlds (24 new: villas, eco-houses, canal house, lofts, penthouses, bungalows, alien homes), 16 starter-eligible. Real in-game exterior + furnished interior photos for every home and a facts index (door, nearby businesses, missions, activities, landmarks, map) in `assets/estate/`, produced by `tools/tests/suite_estate_capture.js`. App: filters, sort, detail, SVG map, compare 3, rent/buy, GPS; in the creator, the estate agents and the phone. `suite_estate` 28/28. Limits: a few street photos are partly blocked by walls; Nimbus (not loaded in this build) has a villa that stays hidden. |
| 2 | Black / white screens, slow loading, FPS degradation after travel | **Mostly done.** Black screen fixed (WebGPU stall, backwards camera, characters drawn at twice their distance, shadow bug); never-black watchdog; memory sweep after travel. **Open:** revisit FPS after many trips needs measuring on the laptop; Madrid warm-up. |
| 3 | Native Babylon migration of Ape Town, then other worlds in validated batches | **Started.** Static Ape Town baked natively; dynamic objects still mirrored; GLB export pipeline exists. Next: load baked GLB + world JSON on arrival (no Three build for statics), then district streaming. |
| 4 | Remove the Three.js dependency in the new version | **Not started.** Gameplay still uses the Three scene graph as its world model. Plan in `docs/BABYLON_MIGRATION_AUDIT.md` (reuse 55 / adapter 100 / rewrite 19 files). |
| 5 | Graphics: lighting, shadows, reflections, textures, environment | **First pass done.** Physical sky, image lighting and reflections, shadows, glow, water; Auto / Low / Medium / High / Ultra presets. Iris Xe: Medium 38–40 FPS (headless GPU, 1536×864). |
| 6 | Higher-quality meshes (characters, vehicles, furniture, buildings, vegetation) + licence manifest | **Not started.** Needs CC0 / CC-BY sources and an `assets/LICENSES.md` manifest. |
| 7 | Character customisation | **Done (first full pass).** 33 hairstyles, 17 facial hair, 115 tops incl. brand prints, accessories, colours, builds, height. **Missing:** face shapes, eyebrows. |
| 8 | Hairdressers, clothing shops, wardrobes | **Done.** Barber + boutique in every world; closet (home wardrobe + phone); purchases persist. |
| 9 | Psychedelic spiral wormhole (reduced motion, skip) | **Done.** Cinematic / short / instant; skip; always clears. |
| 10 | NPC behaviour, navigation, animation, crowds, vehicle physics | **Not started** (Havok / Recast prototypes planned). |
| 11 | Missions, businesses, careers, activities | 2.3 content exists (missions in every world, ≥40 % enterable businesses, DJ, minigames, police). Expansion not started in 3.0. |
| 12 | Mobile, asset streaming, public-deployment readiness | **Not started.** Notes in the migration audit (hosting, accounts, cloud saves, ethical monetisation). |

## Assets that exist ONLY on the owner's laptop

These are not in git, so a clone or cloud environment does not have them:

| Path | Size | What | What the game does without it |
|---|---|---|---|
| `assets/media/films/*.mp4` (53) | 3.0 GB | owner's films / music videos (cinema, TVs) | screens show posters / stay dark |
| `assets/media/paintings/*.mp4` (8) | 68 MB | animated painting adverts | static paintings |
| `assets/music/jungle_dub/` (9) | 27 MB | owner's dub tracks | Jungle Dub sound system silent |
| `assets/music/stone_ape_band/` (7) | 18 MB | owner's band tracks | Lotus Stage band silent |
| `assets/maps/` (16 PNG) | 65 MB | illustrated city maps (T map) | T map falls back to the drawn map |
| `assets/models/quaternius/{flower_group,mushroom_b,twisted_tree_a}.glb` | 8 MB | CC0 models | procedural fallbacks |
| `assets/music/og_turntablists/` (1) | 34 MB | hard link to the owner's Serato Recording 22 (OG Turntablists) | venues + TURNTABLISM FM silent |
| `assets/library/` (127) | 15.3 GB | hard links to `Desktopapeverse` (`node tools/link_local_assets.mjs --library`) | screens show the animated card, the box office says not on this machine, playlists fall back |
| `local/`, `exports/` | | audio library catalogue, GLB exports | not needed |

Nothing here blocks building or testing. Never add the owner's films or music to the public repo without the owner's explicit decision.

## ApeEstate design notes (priority 1, next steps)

- Homes are `AV.home.PROPS` entries (`js/housing.js`, `js/lw_property.js`): `{ w, cat, sign, name, anchor:[placeIds], near:[x,z]?, rent, price, area, dist, desc, room:{x,z,w,d,h}, starter? }`.
  - The street door is found near the anchor places on a real building wall (or a facade is added).
  - The interior is built at `room.x/z` (x ≈ 2000+). Keep rooms unique per world.
- Existing: 15 homes (Ape Town 3, Chiang Mai 2, Madrid 1, and one starter in 9 more worlds). Categories: budget, studio, shared, standard, loft, penthouse, beach, country, futuristic, hostel.
- Place ids available as anchors (from source):
  - **ape_town:** finca, stage, plaza, zil, cinema, gallery, muria, falls, jungle, temple, grove, crystal, asia.
  - **chiang_mai:** hostel, gate, bazaar, luang, river, field, pool, blues, chat, pine, kae, chada.
  - **madrid:** pinar, chamartin, tetuan, salamanca, chueca, malasana, granvia, sol, opera, latina, letras, lavapies, embajadores, atocha, moncloa, retiro.
  - **pai:** pai_jam, walking, rainny, ganita, tea, sunset, paradise, fall, springs, canyon, yunlai, temple.
  - **koh_tao:** parrot, butterfly, anemone, barracuda, ray, turtle, shark.
  - **astro9:** plaza, club, dj, casino, art.
  - **nimbus:** plaza, gardens, cafe, res, windows, lounge, skyport.
  - **amsterdam:** nd_werf, nd_koffie, nd_oog, ams_puur, ams_zuidkant.
- To add: affordable flats, lofts, canal houses, tropical bungalows, modern villas, beachfront, eco-houses, penthouses, futuristic alien homes. Target about 2–3 per major world, about 35+ in total.
- App plan (`js/lw_estate.js`):
  - premium listing cards and a detail view;
  - real previews: exterior from a camera at the door, interior from a camera in the room; rendered with a single offscreen renderer and cached as data URLs;
  - map mini-view (minimap atlas, door dot);
  - size / rooms / parking / included furniture and vehicles;
  - nearby businesses (`LW.bizCoverage`), missions within ~150 m (`AV.mis.defs` stage coordinates), distances to the world's landmarks (`W.places`);
  - price / rent / starter eligibility; compare up to 3; filters by world / type / budget.
  - Used by: the creator's "Home & start" tab, the estate agents (Remy / Pim), and a phone app 🏠 ApeEstate.

## Progress log

- **2026-11-27/28** (laptop):
  - 2.3 Living World released up to `b627c6e` (stable, 8101).
  - 3.0 Babylon:
    - adapter, audit and export pipeline (`489545b`);
    - black-screen fix (`1ccb474`);
    - correct rendering, native static Ape Town, graphics presets, wormhole, save import (`6daf018`, `c7bbcc1`);
    - creator, wardrobe, barbers, boutiques, memory sweep (`a1bc250`).
- **2026-11-29** (laptop): cross-platform tooling added (`tools/serve.mjs`, `tools/tests/run_tests.mjs`) so the project builds and tests without Windows; this report; agent instructions in `CLAUDE.md`.
- **2026-11-30** (laptop; the cloud session never produced commits, so development resumed locally): ApeEstate finished: 24 new homes, real photos (76 JPEGs, ~2 MB) + facts index, app + integrations; suite_estate 28/28; screenshots `docs/shots/apeestate/`.
- **2026-11-30** (laptop, 3.2 Street Life, branch `apeverse-3.2-street-life`): traffic in every city + steal anything + chase cam + police pursuit / rams / gunfire / roadblocks / helicopter + police stations + 105 street jobs (`b9ec717`); Amsterdam East (`88cc23c`); Ape Town Reimagined, 13 districts (`ac86335`); richer fleet + fleeing pedestrians (`9eaa739`). suite_gta 41/41 (Iris Xe laptop: Amsterdam 35-45 FPS with 22 cars, Chiang Mai 56 FPS).
- **2026-12-01** (laptop, 4.0 Graphics G4, branch `apeverse-4.0-graphics`):
  - Restored the laptop-only assets in this worktree as hard links: Poly Haven models, films, paintings, music, maps, Quaternius models.
  - Measured the Chiang Mai baseline.
  - Built the G4 system (`e19e8b1`): presets incl. Ultra, PBR surfaces, Medium shadows, contact AO, SSAO, leaf-card vegetation, night pools, cinematic camera, tiling/culling.
  - Fixed the 4.0 prop streamer drawing zero-scaled instances (~2–3 M wasted triangles per frame).
  - Later the same day: night light pools fixed (they worked but were too faint), shopfront spill added, mountain backdrop, sky/moon/ambient tuning, a pale-albedo cap, the cinematic camera tested, and the gameplay agent's Babylon fix cherry-picked.
  - Final `suite_g4_cm`: before 24/24 (median 28 FPS), after 31/31 (median 35 FPS) (Iris Xe laptop, headless GPU, Medium).
  - Integration checkpoint:
    - G4 vegetation respects the 4.1 reserved venue plots.
    - High check: 10/12, 21 FPS. Two daytime pixel probes read zero while the screenshots are correct: open.
    - Stray blue patch in the Wat Chedi Luang sky: open.
    - Handoff: `docs/G4_INTEGRATION.md`. **READY FOR MASTER INTEGRATION.**
- **2026-12-01** (laptop, 4.0 Music, branch `apeverse-4.0-music`, port 8110): OG Turntablists - the owner's scratch set (Serato Recording 22, 40:12, uncut, hard-linked not copied) at The Crate Cellar / Wharf Block Party / Rooftop Orbit Sessions + a tent at every festival; DJ scratch / crossfader / MC / hype-man / b-girl animation; HRTF spatial audio + club reverb + world-music ducking; kick-reactive lights and crowd; TURNTABLISM FM car radio (+ other playlists as stations); per-venue / per-station position memory. `suite_ogt` 63/63 (cloud-style SwiftShader run on the laptop, ~1-2 FPS: correctness only, no FPS claim); screenshots `docs/shots_music/suite_ogt/`. Not yet measured: FPS on the Iris Xe GPU with a full stage + crowd.
- **2026-12-01** (laptop, MASTER INTEGRATION 4.0, branch `apeverse-4.0-master`, port 8115): merged gameplay → G4 → 4.1 → music. Fixed: sky cube faces (blue patch, every world), High black frame every 2nd frame (SSAO), overlapping music (OGT crossfade + duplicate set), Babylon watchdog stall false-positive. Media hard-linked (2.9 GB, no copies); Serato **V2** linked. Desktop media folder recorded (`C:UsersAlejoDesktopapeverse`). Open: departed-world memory (bounded plateau ~0.9 GB), Babylon teal floor. Details: `docs/MASTER_INTEGRATION_40.md`.
- **2026-12-01** (laptop, 5.0 Media M1, branch `apeverse-5.0-media`, port 8112): catalogued the owner's media library and hard-linked it (`tools/media_catalog.mjs`, `tools/link_local_assets.mjs`). Found two causes of quiet music: the 0.55 music gain, and the DJ booth master fader being the saved global volume. Added the leveller, the badge, the Master and Video sliders, and the priority mixer with hysteresis. Built continuous screens (shared decoders, LOD uploads, timeline memory), the full-film cinema, Pineapple Express and Nuni screens with karaoke, billboards, and the Guide. The test servers now chunk open-ended ranges to 8 MB (6-connection limit). V2 tempo map: 74-108 BPM, mean 90. Tests: `docs/MEDIA_5.0.md`. FPS on the Iris Xe laptop is not measured yet (SwiftShader runs only).
- **2026-12-01** (laptop, 5.0 GRAPHICS G5 milestone 1, branch `apeverse-5.0-graphics`, port 8141):
  - New: a lofted vehicle kit (all `CY.VB`, tiers: light on Low / Medium, full on High / Ultra) and designed signage for every world.
  - Chiang Mai: the 7-ELEVAPE storefront, Vienna parked cars, Nuni's white walls, the photo-sign hook.
  - Characters: Quaternius base characters + UAL 1/2 (CC0, downloaded with the owner's OK) for the street pedestrians.
  - Free packs: `tools/assets/fetch_g5.mjs`.
  - Tests:
    - showroom 11/11, signs 34/34, Chiang Mai 14/14, people 9/9 (all before and after);
    - frame rate on the shared laptop is noisy; see `docs/G5_GRAPHICS.md`.
