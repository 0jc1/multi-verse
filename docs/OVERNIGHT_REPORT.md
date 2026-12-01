# Apeverse overnight development report (2026-11-30 → 12-01)

**Where:**
- Branch `apeverse-3.1-chiangmai-demo`, worktree `C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-chiangmai-wt`, served on **http://localhost:8105**.
- Untouched: **http://localhost:8101** (Classic) and **http://localhost:8103** (Babylon fallback).
- Other agents' work is left alone: the Unreal/Godot desktop editions, and `apeverse-3.2-street-life` on 8107.

**How it was tested:**
- Headed Chrome on the owner's Iris Xe laptop, real GPU, one GPU-heavy run at a time (`%TEMP%\apeverse_gpu.lock`).
- Throwaway browser profiles and a separate demo save (`apeverse_demo_cm`).
- All FPS figures below are from **this laptop** (not cloud).

## Milestones

### M0: Chiang Mai demo walk (commit 52cbd3c)

- **Map and buildings:** two new blocks (Chang Khlan, Loi Kroh), pink Giant Hostel, Big Blues' lit stage straight across the street.
- **Street life:**
  - Nuni finishes her pool game, Steve walks over for the band, and guests head across in the evening.
  - Zebra crossings where vehicles stop and queue.
- **Mission:** "Soundcheck at Big Blues".
- **Tour:** a title-screen "Chiang Mai tour (demo)" button.
- **Test:** `suite_cm_tour` 41/41 (walks without teleporting).

### M1: living city (commit 05cbe34)

**More people, every city that uses `CY.crowd`:**
- Extra "lite" people get a detailed rigged body only when you come close (a small lazy budget).
- Everyone else is drawn as low-poly instanced stand-ins (4 draw calls).

**Chiang Mai crowd sizes:**

| | Before | After |
|---|---|---|
| Evening | about 76 | 171 |
| Songkran | — | 271 |

**Living NPCs** (`lw_life.js`, reusable by any city; `cm_life.js` is Chiang Mai's data):
- Each person has a job, home, interests, a goal and friends; "💬 How's life?" lets you ask about them.
- A memory diary records what you did together.
- Friends chat when they meet.
- People **walk up to you** with invitations: Dino's reggae night, Mai's Night Bazaar crawl, Zape painting at the gate.
- They also offer paid jobs: Mud's check-ins pay 120, Nunyin's laundry pays 80.
- Accepted dates are kept or broken, and they remember which.

**Traffic lights** (`CY.lights`, reusable): a 24 s cycle; vehicles stop at red. Placed at the ring road / Tha Phae and Chang Khlan / Tha Phae junctions.

**Test:** `suite_cm_life` 29/30. The single failure was a test route, since fixed.

### M2: Chiang Mai expansions + Sunday Walking Street

**Sunday Walking Street** is a new festival mode (F menu and festival board):
- Ratchadamnoen closes to cars from Wat Phra Singh to Tha Phae Gate.
- 52 stalls; every third one opens a real menu (food, crafts, desserts, drinks).
- Festoon lights and red paper lanterns.
- Four busker circles with dancers.
- 150 strollers plus shoppers at the stalls.
- You can **rent a stall and sell your merch** (an hour passes; earnings grow with your Chiang Mai reputation).

**Daytime crowds**, out 07:00–18:30: Wat Chedi Luang visitors, worshippers at Wat Phra Singh, the Tha Phae Gate plaza, and walkers on the river promenade.

**Ping riverside cafés** (bigger map: a new walkable promenade along the river):
- Four cafés on timber decks with umbrellas, string lights and signboards: Bamboo Deck Coffee, Lanna Riverside Kitchen, Mango Pier Bar, Slow Boat Noodles.
- Each has a real menu, café customers, and is registered as a map place.

**Realistic signage** (`world_kit.js` `K.sign` styles, opt-in per world):
- Chiang Mai now uses painted shop boards with a timber frame and wall brackets.
- Street names use blue municipal plates.
- Neon is kept only for nightlife and festival banners (Loi Kroh bars, Night Bazaar, Songkran, Lantern Field).

**Crowd rendering bug found and fixed (affects every city):** the Babylon mirror merged identical materials, and several instanced meshes sharing one material drew only their first part. Crowd stand-ins showed legs only, or nothing. The same flaw hit the **festival crowds in every city** (`lw_festivals.js`). Each part now gets its own material. Stand-ins also start at real positions, and the closest people get detailed bodies first, with far bodies recycled to near people.
Screenshots: `docs/shots_overnight/before_walking_street_no_crowd.png` → `after_walking_street_crowd.png`.

**Measured (headed, laptop, Medium):**

| What | Result |
|---|---|
| People in Chiang Mai, normal day | 244 (225 out in the evening, 167 at 10:00) |
| People during Walking Street | 408 (359 out) at **45 FPS** |
| Songkran crowd | 37 FPS |
| Hostel door FPS with the bigger crowd (tour suite) | 38 |
| Tour suite with all of this on | 41/41 |
| `suite_cm_m2` | 19/19 |
| `suite_cm_life` | 30/30 |

### M3: festivals in every city

**New festivals** (`lw_fest_modes.js`):
- Día de Muertos (Oaxaca)
- Carnaval de Cádiz
- Carnaval do Rio
- San Isidro and Nochevieja (Madrid)
- Christkindlmarkt (Vienna, switches the city to winter)
- Hanami (Tokyo)

They join the existing festivals: King's Day, La Mercè, Festa de Gràcia, Fête de la Musique, Feria de Abril, Bon Odori, Koh Tao fire night, and the Apeverse ones. That makes **20 festivals on the calendar**.

**Themed dressing**, overhead or on free ground only:
- papel picado, marigold arches, petal paths and ofrendas with candles;
- carnival bunting and streamer poles;
- samba colours and verbena red-white;
- feria farolillos;
- Christmas huts with lights and a decorated tree;
- cherry trees in bloom, chōchin lanterns and picnic mats;
- New Year's countdown clock.

Each festival's crowd also gets its own palette.

**F = festival picker** in every city that has festivals: start any festival now, or go back to the normal city (back to the calendar). Vienna also gets summer/winter (Shift+F). Chiang Mai keeps its own F modes.

**Fixed:**
- Festival jobs (stall shift, photo challenge) were only created for the 4 original festivals. Every festival has them now.
- Festivals in cities without a named centre now fall back to the main square, then the first named place.
- Festival crowds now render fully in Babylon (the M2 material fix).

**Test** `suite_fest_m3`, headed on the laptop, Medium: **78/78 + 14/14** (Vienna recheck). Every festival is live with crowd, dressing, 3 stalls with menus and 2 jobs.

| Festival | People | FPS |
|---|---|---|
| King's Day | 220 | 47 |
| Día de Muertos | 220 | 60 |
| San Isidro | 308 | 36 |
| Christkindlmarkt | 220 | 34–42 |
| Hanami | 308 | 49 |
| Carnaval de Cádiz | 308 | 60 |
| Carnaval do Rio | 220 | 60 |
| La Mercè | 220 | 56 |
| Feria de Abril | 308 | 60 |

Screenshots: `docs/shots_overnight/fest_*.png`.

**Missing:** Medellín (no Medellín world exists yet). Festival parades still use the stationary dancing crowd, except Chiang Mai's.

### M4: business progression

**`lw_empire.js`, a 🏆 Empire app in the ApePhone with three ladders.** Each step is read from what you actually did:
- 👕 **Fashion:** market stall sales (3) → your clothing shop → register your brand (unlocks a brand pop-up at every festival) → shops in 2 cities → an international brand in 3 cities.
- 🏨 **Hospitality:** 3 shifts (jobs people offer you, festival stall shifts) → your own café, bar or food spot → a hostel of your own → a hostel chain.
- 🎉 **Events:** pub crawl → hostel party → jungle rave → organise a festival. The last two show what unlocks them; they are not built yet.

**Playable now:**
- **🍻 Pub crawl** (Giant Hostel events board, from 18:00):
  - choose the ticket price and flyers; the expected turnout formula is shown;
  - 3–9 real guests walk behind you through Big Blues → Sunset Rock Bar (Loi Kroh) → Night Bazaar;
  - each bar you reach together pays a commission; lose the group and guests drop out.
- **🎸 Party at Big Blues:**
  - pick the act (house band, DJ Dino or Steve acoustic), the ticket price and the promo;
  - at 21:00 the stage lights up and the room fills;
  - you keep 40 % of the door after the act, promo and venue costs, plus 20 % if you host it in person.
- **™️ Brand pop-up:** after registering a brand, every festival has a pop-up where you sell to the crowd.

**Fixed on the way:**
- The Loi Kroh walk-graph link ran through the new shophouses and the scooter stand; it now uses the ring-road sidewalk.
- The test runner could hang after its report and keep the GPU lock; it now always exits.

**Test** `suite_empire_m4`, headed on the laptop: **29/29**.
- Pub crawl walked without teleporting: 7 guests, all 3 stops, +1,095 net.
- Party: 68 people.
- Events ladder at level 2.
- Party revenue was balanced afterwards: 68 people at 100 used to pay 6,800 to you; with the 40 % door share it is about 2,200 net.

**Not done yet:** the jungle rave and festival-organiser rungs, and hostel guest management. The Hospitality ladder uses the existing `ventures.js` hostel loop.

### M5: the last Events rungs

**🌴 Jungle rave** (🏆 Empire app, after a party):
- **Where and when:** at the Jungle Dub sound system, 22:00–02:00.
- **Your choices:**
  - lineup: your Jungle Dub album live, Bongo's dubplates, or the Stone Ape Band jungle set;
  - ticket price;
  - promo.
- **The night:** it runs on the festival machinery, so you get a crowd scaled by your turnout, stalls, a stage and jobs.
- **Pay:** you keep 30 % of the door, plus 20 % if you host it in person.

**🎪 Organise a festival** (after a rave):
- Back **any festival in any city** at small, medium or large size (budget 600, 1,500 or 3,200) and pick a day-ticket price.
- Your budget scales the crowd, and you keep 35 % of tickets.

**Shared scheduler** (`EM.book`): it forces the festival on in its window, scales the crowd (`D.scale` in `lw_festivals`), tracks whether you are there, pays out afterwards and switches the festival off again.

**Test** `suite_empire_m5`, headed on the laptop: **25/25**. The party rung was pre-marked as done, since M4 plays it.

| Event | Crowd | Cost | Your share |
|---|---|---|---|
| Jungle rave | 435 | 600 | 8,424 at the old 45 % share; about 5,600 now at 30 % |
| King's Day, large | 418 | 3,200 | 10,542 |

The Events ladder is complete (level 4 of 4). Screenshots: `empire_jungle_rave.png`, `empire_kings_day_large.png`.

### M6: Ape Town, the Canal Quarter

**A new connected neighbourhood** (`apetown_canals.js`, about 18,300 m², nothing in the old town moved):

**Jungle Gate:** a lantern-lit arch through Ape Town's eastern bank.

**Jungle Avenue:**
- palms, bananas, giant ferns and flowers;
- festoons;
- 8 vendor stalls with real menus: jackfruit chips, tie-dye, coconuts, crystals, jungle curry, kombucha, banana pancakes, carvings.

**The canal:**
- stone quays with railings;
- 3 arched timber bridges you walk over;
- painted boats drifting.

**24 colourful canal houses:**
- gabled roofs, shutters, balconies with flowers, doors;
- 12 ground-floor businesses with signs, awnings and real counters: café, records, kitchen, gallery, bar, clothing, lassi house, print studio, bakery, hostel, dispensary, noodles.

**Canal Square:**
- a live-band stage with coloured lights at night, a drummer and a dancing crowd;
- 3 food trucks with menus;
- benches.

**Everything is wired in:**
- walkable surface, collisions and quay railings;
- minimap roads, GPS places, and the minimap now covers the quarter;
- its own crowd (110 people) on its own walk graph.

**Fixed:** the town's horizon peaks stood where the quarter is. A new opt-in `AV.arch.mountainsPush` moves them behind it.

**Test** `suite_canals_m6`, headed, walked without teleporting through the gate, avenue, bridge, café and square: **26/26**.
- Ape Town business coverage: **27/27 interactive (100 %), 26 walk-in (96 %)**, up from 85 % / 60 %.
- FPS in the square: 23–25 (Medium, this laptop), about Ape Town's usual.
- JS heap peak about 490 MB.

**Honest notes:**
- One of 3 runs had the Chrome tab crash mid-walk; 2 runs were clean.
- Screenshots catch FPS dips while the quarter's people are first built.
- The band is visual only: no audio track is attached yet.

### M7: Canal Square music + hostel life (this round)

**Canal Square plays your music.** At night, near the stage, Ape Town's music switches to **your Jungle Dub album**, positioned on the stage: louder as you approach, panned as you turn. Walk away and the town's Stone Ape Band music comes back.

**Hostel owners** (🏆 Empire app → 🛏️ Your hostels):
- **One social event a day,** which needs guests in the house:
  - family dinner (some guests stay an extra night);
  - hostel pub crawl (bar commissions);
  - rooftop movie night.
- **A guest review every morning,** written from what really happened: the events, dirty rooms, staff and prices.
- **Star rating** from reputation, which already drives bookings. This sits on top of the existing `ventures.js` check-ins, rooms, housekeeping and staff.

**Test** `suite_m7`, headed: **22/22**.
- Music switched to `jungle_dub` at the stage and back to `stone_ape_band` when leaving.
- Family dinner: reputation 45 → 48.
- The next morning's review mentioned both the dinner and the uncleaned room.
- Shortcuts: the hostel was leased through the ventures API, and two guests were placed directly.

## Business accessibility (`LW.bizCoverage()`, the game's own honest measure)

| City | Businesses | Interactive | % | Walk-in interiors | % |
|---|---|---|---|---|---|
| Ape Town (with the Canal Quarter) | 27 | 27 | 100 % | 26 | 96 % |
| Chiang Mai | 29 | 28 | 97 % | 18 | 62 % |
| Amsterdam | 58 | 44 | 76 % | 29 | 50 % |
| Astro-9 | 57 | 52 | 91 % | 33 | 58 % |
| Tokyo | 38 | 36 | 95 % | 21 | 55 % |
| Vienna | 30 | 24 | 80 % | 17 | 57 % |
| Paris | 29 | 24 | 83 % | 14 | 48 % |
| Madrid | 23 | 19 | 83 % | 13 | 57 % |
| Sevilla | 24 | 23 | 96 % | 19 | 79 % |
| Barcelona | 20 | 18 | 90 % | 16 | 80 % |
| Pai | 16 | 16 | 100 % | 10 | 63 % |
| Da Nang | 15 | 15 | 100 % | 13 | 87 % |
| Jungle Dub | 14 | 13 | 93 % | 9 | 64 % |
| Cádiz | 14 | 12 | 86 % | 10 | 71 % |
| Rio | 13 | 11 | 85 % | 8 | 62 % |
| Oaxaca | 12 | 12 | 100 % | 6 | 50 % |
| Chefchaouen | 12 | 10 | 83 % | 10 | 83 % |
| Jerusalem | 11 | 9 | 82 % | 7 | 64 % |
| Koh Tao | 11 | 10 | 91 % | 7 | 64 % |
| Verdalux, Judean Desert, Koh Samui Jurassic | 3 each | 3 | 100 % | 3 | 100 % |

Measured by visiting **every city** in one headed run (`suite_empire_m4`, step "business coverage"). Every city with 5 or more businesses is ≥ 76 % interactive and ≥ 48 % walk-in.

## Remaining bugs / limits (honest)

- **WebGL context loss:** Chrome drops the graphics context under GPU memory pressure when other agents run GPU jobs at the same time. The tour now auto-resumes into its save.
- **FPS noise:** frame rates on this laptop vary a lot between runs (20–38 at the same spot), so before/after comparisons need a quiet laptop.
- **Not changed yet:**
  - Characters, buildings and vehicles are still the procedural meshes. No new GLB assets were imported, because downloads need the owner's approval; candidates are in the purchase/asset docs on the desktop branch.
  - Festivals in other cities, business progression, Creator Studio, sports and Club Graviton were not touched in this round.
- **Branding:** the Tha Phae Rd convenience store copies the 7-Eleven look. Rename it before any public release.

## Next milestone

The next unfinished items in the owner's queue:
1. Festival framework for other cities, starting with King's Day in Amsterdam and Día de Muertos in Oaxaca.
2. Business progression: market stall, then shop, then brand.
3. A Ape Town expansion.

## Handover: where the next session starts

- **Checkout:**
  - Branch `apeverse-3.1-chiangmai-demo`, HEAD `1a8bdda`, pushed.
  - Worktree `C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-chiangmai-wt`, server on 8105.
  - After a reboot, start it with `tools\serve.ps1 -Port 8105 -NoBrowser -Root <worktree>`.
- **Tests:** run these headed, one at a time, holding `%TEMP%\apeverse_gpu.lock`:
  - `node tools/tests/run_tests.mjs --suite tools/tests/suite_cm_{tour,life,m2}.js --gpu --headed --w 1536 --h 864 --port 8118 --step-timeout 300 --out <dir>`
- **M3 is done** (0e732bd). Its suite: `node tools/tests/run_tests.mjs --suite tools/tests/suite_fest_m3.js ... --port 8119 --step-timeout 400` (add `--only "vienna|summary"` to run one city).
- **M4 is done.** Its suite is `suite_empire_m4.js` (port 8120).
- **M5 is done** (`suite_empire_m5.js`, port 8121).
- **M6 is done** (`suite_canals_m6.js`, port 8122).
- **M7 is done** (`suite_m7.js`, port 8123).
- **Next:** the Amsterdam / Madrid / Vienna expansions; the Creator Studio (upload a T-shirt design: business.js already has a design studio); sports foundations; a graphics pass on the low-poly crowd (needs approved assets).
- **Older plan notes:**
  - business progression: stall, then shop, then brand; hostel job, then owner;
  - Ape Town expansion;
  - re-measure business coverage for every city with `LW.bizCoverage()`.
- **Watch out for:**
  - The Babylon mirror merges identical materials. Instanced meshes need distinct materials (see `city_life.js` / `lw_festivals.js`).
  - New random placement must use its own RNG, never `ctx.rng`, or existing props move.
  - Other agents share the GPU.
