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

### M3: festivals in every city (this round)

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

## Business accessibility (`LW.bizCoverage()`, the game's own honest measure)

| City | Businesses | Interactive | % | Walk-in interiors | % |
|---|---|---|---|---|---|
| Chiang Mai | 29 | 28 | **97 %** | 18 | 62 % |

Other cities: not re-measured tonight. The 2.3 work targeted ≥ 40 % in every major city (`lw_interiors.js` fills in walk-in interiors).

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
- **Next milestone, M3: festival framework for other cities.** Start with King's Day in Amsterdam, then Día de Muertos in Oaxaca. Reuse:
  - `CY.crowd` lite people and stand-ins;
  - the stalls and `LW.venueCounter` menus;
  - the Walking Street "rent a stall" pattern;
  - `lw_festivals.js` (calendar, instanced crowds, now visible in Babylon).
  Each city's festival becomes a selectable mode, like Chiang Mai's F menu.
- **After M3:**
  - business progression: stall, then shop, then brand; hostel job, then owner;
  - Ape Town expansion;
  - re-measure business coverage for every city with `LW.bizCoverage()`.
- **Watch out for:**
  - The Babylon mirror merges identical materials. Instanced meshes need distinct materials (see `city_life.js` / `lw_festivals.js`).
  - New random placement must use its own RNG, never `ctx.rng`, or existing props move.
  - Other agents share the GPU.
