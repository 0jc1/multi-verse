# Apeverse 4.1: living cities and world expansion (Agent 4, world-building)

- **Branch:** `apeverse-4.1-living-cities`
- **Worktree:** `apeverse-worlds-wt`
- **Preview:** http://localhost:8111
- **Starting point:** Agent 1's `bf637ee` (4.0 living-worlds tip: Babylon mirror fix, Lucy demo, texture-leak fix). That is the newest committed stable state.
- **Not merged anywhere.** Integration waits for the owner's approval.

## Milestone 1: Chiang Mai venues (this commit)

### What was built

| Place | Where | What is there |
|---|---|---|
| **Pineapple Express** | Tha Phae Rd, north side, entrance at x 214 | See below. |
| **Bamboo Leaf Café** | the old Pineapple plot, south side of Tha Phae Rd | New painted board; café + adults-only cannabis menu; staff (Mew). The building itself is unchanged. |
| **Nuni's pool & karaoke bar** (unnamed) | Moon Muang Rd, three doors east of Giant Hostel (x 40.5–52.5) | See below. |
| **Irie Yard** (hidden) | Old City courtyard behind the shophouses | See below. |
| **The Crate** (hidden) | Steel door off the lane from Tha Phae Rd to Warorot | See below. |
| **Moonbeam** (hidden) | East bank of the Ping, north of the footbridge | See below. |

**Pineapple Express**
- **Entrance:**
  - a white illuminated lightbox sign over a narrow gravel passage (2.6 m wide, 12 m long);
  - a gold lion medallion on a bracket (fictional "Golden Lion" beer);
  - bunting, blue and purple LED strips, fairy lights, potted tropical plants;
  - an A-frame poster showing tonight's night, redrawn every game day.
- **Garden:** gravel, a fire pit with seven Thai triangle cushions, two hammocks, banana plants, palms, monstera, heliconia.
- **Thatched deck:** low tables with triangle cushions, a sofa, beanbags, and a bamboo bar.
- **Bar:** stools, a bottle wall, staff (Joy), a menu with orders that go into your hand, and an adults-only cannabis menu.
- **Pool and stage pavilion:**
  - two working pool tables; `lw_games` adds tournaments and wagers to them automatically;
  - a stage with a DJ booth, speaker stacks, moving coloured beams and a "tonight" banner;
  - pallet-sofa chill zone;
  - DJ Ton and three regulars.

**Nuni's pool & karaoke bar**
- **Front:** teal frontage with a rolled-up shutter. The lightbox fascia reads only "POOL & KARAOKE · พูล & คาราโอเกะ". **There is no venue name** until the owner confirms it.
- **Pool:** bright green pool table under a hanging green pool lamp.
- **Lighting:** a rotating mirror ball, four colour cans, and colour pools that drift across the floor. There is a real coloured light on High/Ultra only.
- **Fixtures:**
  - two wall-mounted fans with spinning blades;
  - pallet sofas;
  - a small drinks counter with a fridge and shelf;
  - a blue neon cannabis leaf;
  - a karaoke TV and mic stand;
  - a "pool night" board.
- **People:** Fon behind the bar, Ake (a regular).

**Irie Yard** (hidden)
- **Way in:** a 2.4 m alley with graffiti and a string of bulbs, from the x = 0 road (Old City).
- **Courtyard:**
  - a home-built red/gold/green sound system;
  - a bamboo shack bar under thatch;
  - a sunset mural;
  - hammocks, cushions, a fire bowl, a jungle edge.
- **People:** Ras Noi (selector) and Mali.

**The Crate** (hidden)
- **Way in:**
  - a concrete stairwell house with a steel door and a red bulb;
  - a "↓ CRATE" stencil and a big "BOOM BAP" wall.
- **Inside:** going down fades you into a brick basement (built as a closed "Ping River godown" on the east bank). It has:
  - a DJ riser with turntables and record crates;
  - speaker stacks and graffiti walls;
  - a bar, a chalk cypher circle, and red/blue LEDs.
- **People:** Krit, DJ Nok and three heads.
- **Way out:** stairs back up to the street.

**Moonbeam** (hidden)
- **Way in:** a winding dirt path with stepping stones. It runs through dense banana, palm, monstera and heliconia, lit by UV lanterns on bamboo sticks.
- **Clearing:**
  - a thatched sala with cushions;
  - three glowing mandala canopies and glowing fungus sculptures;
  - a tea cart (Fern) and Sky.

### How it plays

**Music gets louder as you approach**
- Each venue has a stable id and a weekly rotation.
- Within hearing range, the one real track (`audio.js`) switches to the venue's genre for tonight. It is placed at the stage, so it grows clearer as you walk in, and `audio2.js` muffles it through walls.
- The rotation is never the Stone Ape band set.
- **Genres with the owner's recordings in this build:**
  - **Reggae:** ZtonedApe dub vocals (I Will Stand, The Brighter the Moment, Sunshine Every Day, Dubbul O).
  - **Dub:** Dub Hype I–V.
  - **Lo-fi / travel beats:** ZtonedApe travel instrumentals and songs.
- **Genres without recordings yet** play the game's procedural generator in a matching style. The DJ booth says "live set (the DJ is improvising)". These are:
  - hip-hop (boom bap) — it uses the music agent's `og_turntablists` playlist automatically once that exists;
  - electronic / house (four-on-the-floor);
  - funk;
  - psychedelic (ambient);
  - Thai pop.

**Pineapple Express week:**

| Day of the week | Night |
|---|---|
| 1 | Roots Reggae Night |
| 2 | Lo-fi Lounge |
| 3 | Hip-Hop & Turntables |
| 4 | Dub Sound System |
| 5 | Electronic Garden |
| 6 | Saturday Skank |
| 7 | Sunday Chill-out |

The A-frame board by the entrance lists the next 7 nights.

**Hidden venues**
- They are not on the map until found.
- You hear them first: the music carries 26–44 m, through walls, before you see anything.
- Stepping into the venue discovers it: a toast, a map entry, +1 reputation, saved in `S.w41.found`, and a `w41_found` mission event.

**Nuni's invitation** (mission `cm_nuni_invite`, giver Nuni)
1. In the evening at Giant Hostel she mentions her bar once a day.
2. Ask her, and she walks you over (escort).
3. A game of pool against her on the green table.
4. One karaoke song.
5. A last word. Reward: 40 credits + reputation.

**Karaoke** is a new shared mini-game (`AV.w41.karaoke`), usable by any bar. It plays one of the owner's songs (titles only, no lyrics) with a rhythm-timing lane: hit SPACE / E / tap on the line. It gives a score and best score per venue, vibe and a mission event. The Crate reuses it as a freestyle cypher.

**Leaving safely**
- Pineapple Express: walk back out through the passage.
- Nuni's bar: open front.
- The Crate: stairs teleport back to the street door.
- Irie Yard: alley.
- Moonbeam: path.

### Test results

All runs were headless in the background, on the GPU, through the shared lock, at 1280×720, preset Medium.

- **`suite_w41_m1.js`, Three.js:** 60 / 60 (`docs/w41/m1/`).
- **`suite_w41_m1.js`, Babylon** (the branch default): 60 / 60 (`docs/w41/m1_babylon/`).
- **`suite_w41_look.js`:** 16 / 16 before and 16 / 16 after.

The functional suite covers:
- walking into Pineapple Express through the passage;
- music starting on Tha Phae Rd, and never the Stone Ape set;
- ordering and paying, the cannabis menu, both pool tables, the DJ booth, staff, and leaving back to the road;
- the Bamboo Leaf Café menu;
- walking into Nuni’s bar, the menu, pool, and a karaoke game with a score;
- all four mission stages advancing;
- each hidden venue: not on the map before discovery, heard from the approach, walked in (alley / stair door / jungle path), discovered and added to the map, its menu works;
- the basement stairs back to the street;
- no JavaScript errors.

**Before / after:** the same viewpoints, captured on the GPU. Screenshots are in `docs/w41/before_gpu/` and `docs/w41/after_gpu/`. The FPS figures come from a headless test browser, not the owner’s HP Spectre playing.

| Viewpoint | FPS before | FPS after | Draw calls before → after |
|---|---|---|---|
| pine_street_day | 40 | 37 | 271 → 393 |
| pine_passage_night | 43 | 42 | 271 → 377 |
| pine_garden_night | 49 | 42 | 274 → 390 |
| pine_old_plot_day | 39 | 42 | 398 → 484 |
| nuni_front_night | 40 | 35 | 417 → 511 |
| nuni_inside_night | 34 | 39 | 366 → 434 |
| reggae_alley_night | 41 | 37 | 588 → 697 |
| reggae_garden_night | 43 | 39 | 398 → 433 |
| basement_lane_night | 44 | 44 | 323 → 319 |
| moonbeam_path_night | 49 | 48 | 245 → 280 |

The first after-run showed the Pineapple passage at night dropping from 43 to 27 FPS. The cause was 15 new venue characters, each a ~50k-triangle skinned body, drawn from across the city. Two fixes brought the view back to 42 FPS:
- Venue characters are now only drawn within 70 m.
- Three extra crowd members were removed.

Across all views the difference is now within about ±6 FPS of the baseline, and it is not consistently worse. The worst remaining case is the busy Moon Muang Rd view at night (40 → 35). Each venue adds 1–4 draw calls when its merged meshes are in view; the extra calls in the table also include the venue signs.

### Business accessibility (Chiang Mai)

- **Chiang Mai named businesses:** 38. Functional: 35 (**92 %**). Physically enterable: 58 %.
- **Before this milestone:** 36 businesses, 34 functional (94 %).
- The two new businesses counted are Pineapple Express and the Bamboo Leaf Café, both functional.
- The percentage dipped by 2 points only because the denominator grew. All five new venues have staff and a working counter. The three hidden venues are not counted as named city businesses until they are discovered.

### Known limitations

- **No owner reference photos were available** to this agent for Pineapple Express or Nuni's bar. Both are built from the written descriptions in the brief. Send the photos and I will match colours, sign lettering and layout.
- **Hip-hop, electronic, funk, psychedelic and Thai-pop nights use procedural music.** No recordings of those genres exist in this build except the excluded Stone Ape set. The music agent can register playlists (see below), and those nights switch to them with no code change.
- **The Crate is a "teleport interior".** It is a basement room placed on a closed-off part of the east bank, entered by fading through the door. The ground in this engine cannot go below street level.
- **Nuni** walks with you to her bar during the mission. Afterwards she returns to her normal Giant Hostel schedule; she does not yet keep evening hours at her bar.
- **With Babylon** (the branch default), the gravel floors render as flat teal: the canvas gravel texture is not mirrored. Three.js renders them correctly. The graphics branch already makes Three.js the default.
- **Real lights** are capped at 2 on High and 4 on Ultra per venue. Everything else is emissive (glowing) material, so Low and Medium cost nothing extra.

## Coordination

### For the music agent (Agent 3)

- **Venue ids:**
  - `cm_pineapple_express`
  - `cm_nuni_bar`
  - `cm_hidden_reggae_garden`
  - `cm_hidden_basement`
  - `cm_hidden_moonbeam`
- **Programme a night** (overrides the built-in rotation):

```js
AV.w41.events['cm_pineapple_express'] = (day, hour) => ({ genre: 'electronic', title: ['Techno Garden', 'Jardín techno'], playlist: 'my_playlist' })
```

- **Genre playlists**, tried in this order: `w41_<genre>`, then `og_turntablists` for hip-hop. Any `AV.MUSIC` entry registered under those names is used automatically.
- **Genres:** `reggae`, `dub`, `lofi`, `hiphop`, `electronic`, `house`, `jazz`, `funk`, `psychedelic`, `thai`.
- **State:** `AV.w41.stats.music` reports the active venue, genre, playlist, and whether music is procedural.
- **One-track rule:** respected. Karaoke takes the track with `AV.w41.hold()` and releases it at the end.

### For the gameplay agent (Agent 1)

- **Pool** uses `AV.pool.openGame` unchanged. `lw_games.js` finds the new tables by their "pool table" label.
- **Karaoke** (`AV.w41.karaoke`) is new and self-contained. If you build a shared karaoke system, `w41_cm.js` has two call sites to point at it.
- **Escort** uses `AV.escort` from `cm_soundcheck.js` unchanged.
- **No NPC or mission core files were edited.**

### Shared-code changes (need care at integration)

| File | Change |
|---|---|
| `js/world_chiang_mai.js` | A 4-line `X41` block at the start of `build()` reads `AV.w41.cmPlan()`: reserved plots (kept free of shophouses, poles, vegetation), a gap in the Tha Phae Rd frontage, and `skipPine`. The old Pineapple sign, the shake counter and the map place are skipped when `skipPine` is set. Without `w41_cm.js` loaded, the world builds exactly as before. |
| `index.html` | Two script tags before `main.js`. |
| `tools/tests/run_tests.mjs` | The `--query` option, byte-identical to the graphics agent's change. |
| `tools/tests/bg_run.mjs` | Copied unchanged from the graphics branch. |

### Assets and licensing

- **All new signs, murals, graffiti, posters and textures are painted in code** (canvas). No new image or model files.
- **Fictional brands:** "Golden Lion" lager (a gold lion medallion, deliberately not the real Singha logo), Bamboo Leaf Café, Irie Yard, The Crate, Moonbeam, "Ping River Godown".
- **Real-world names that need clearance before public distribution:**
  - **Pineapple Express:** the owner's real venue, recreated at the owner's request.
  - **7-Eleven style:** existing `7-ELEVAPE` parody, unchanged.
- **Music:** only the owner's own recordings (`assets/music/jungle_dub`, `assets/music/chiang_mai`). These are git-ignored and never committed.
