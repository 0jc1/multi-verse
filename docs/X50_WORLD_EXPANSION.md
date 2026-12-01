# Apeverse 5.0: Massive World Expansion (world-building agent)

- **Branch:** `apeverse-5.0-world-expansion`
- **Worktree:** `Downloads\ape multiverse 1\apeverse-5.0-wt`
- **Base:** master integration `apeverse-4.0-master` @ `24792c4`. It contains gameplay 4.0, graphics G4, the 4.1 Chiang Mai venues and the music agent's OG Turntablists set.
- **Play:** http://localhost:8117 (preview server of this worktree)
- **Not touched:** the integrated playable version (port 8115) and its saves. Nothing is merged.

## Milestone 1: Greater Ape Town, Ape Plaza, the functional map

### Ape Town is 5.97x larger (measured)

| | Before (`24792c4`) | After (M1) |
|---|---|---|
| Navigable area (2 m grid, walkable ground not blocked by colliders) | **702,800 m²** | **4,198,676 m²** (**5.97×**) |
| Outer bound | r 500 m | r 1,180 m (Jungle Rim mountains) |
| Named businesses / interactive | 40 / 29 (73 %) | 117 / 111 (**95 %**), 56 % enterable |
| Places on the map | 75 | 78 world places + every business searchable (+ hidden places once found) |
| Roads (map + traffic) | 134 | 402 (+268) |

- **How it was measured:** `tools/tests/probe_x50_apetown.js` (before) and `suite_x50_m1.js` (after). Both use the same method: `W.surface()` sampled every 2 m, minus the 0.3 m-padded collision boxes and circles.
- **Mountain slopes count:** they are walkable.
- **Excluded:** water and building footprints.

### What was built

**The outer belt (r 500–1180).** The garden bowl and the 13 districts of 3.2 are untouched. 35 of the owner's destinations sit on new streets:

| Area | Destinations |
|---|---|
| **Echo Hills** (N) | Temple of Echoes (stepped temple on a hill, a great gong whose note echoes back five times), Zen Monkey Park (pond, meditation stones) |
| **Bass Valley** (NE) | Stone Ape Corner (bar and stage; plays the Stone Ape Band), Hip-Hop Hollow (a sunken court with a cypher, graffiti walls, basketball posts), Graffiti Grove (spray a piece), Ape Amphitheatre (tiered bowl, stage, a media screen for music videos), Club Graviton Outpost (a walk-in dome with a glowing dance floor), Funky Bazaar |
| **Psychedelic Quarter** (E) | Psychedelic Bazaar, Mushroom Mile (the 120° avenue lined with mushroom houses), LSD Garden (glowing flower spirals, alien trees, a kaleidoscope pillar), Moonfruit Market, Rainbow Steps (60 painted steps up a hill to a gazebo with the view), Sculpture Canyon (cut through the rim mountains) |
| **River Liana** (S/SW) | A new river from the old river's two outflows, looping into **Lotus Lagoon**. 16 bridges. Dub Docks (sound-system bar), Wild Orchard (pick fruit), Firefly Garden (fireflies at night) |
| **Lotus & Baths** | The **Butterfly Boardwalk** 1.2 m above the lagoon, with butterflies. Bamboo Baths (soak), Spirit Springs (hot pools) |
| **Cacao & Herbal Quarter** (W) | Herbal Market, Cacao Courtyard (ceremonial cacao), Ape Art Academy (painting class) |
| **Canopy & Glass Quarter** (NW) | **Canopy Heights**: five tree platforms at 7 m, rope bridges, a stair. The **Skyline Walk**: an elevated promenade at 6 m that crosses the 330° avenue, and you can walk under it. Verdomus Quarter (eco houses, plant shop), Glassopy Gardens (glass domes, cable car station) |
| **Jungle Rim** (mountains) | **Monkey Observatory** (cable car, mountain road, telescope), **Sunset Lookout**, **Cloudbridge Ridge** (a suspension bridge between two summits at about 38 m), **Crystal Falls** (a waterfall into a pool) |
| **Residential neighbourhoods** | Orchid Lanes, Moonlit Commons, Liana Row, Mango Terraces, Fern Hollow, Riverbend |

**Streets and buildings**
- **Streets:**
  - 12 avenues continue outwards;
  - two new ring roads (650 m: the Liana Tram ring with bike lanes; 850 m: the Orbit Ring) and the Jungle Rim Road (965 m);
  - mid streets and 48 winding lanes;
  - mountain roads that follow the terrain.
- **Buildings:** 420, from six kits chosen by district:
  - **Gaudí:** undulating façades, trencadís roof bubbles, twisted chimneys, bone balconies;
  - **eco-futurist:** cylinders, glass domes, roof gardens, solar panels;
  - **tropical:** stilts and thatch;
  - **alien:** onion towers and glowing rings;
  - **mushroom houses**;
  - **residential:** pitched roofs, gardens.
- **Trees:** 900 street trees, park groves and jungle (glowing alien trees in the Psychedelic Quarter).
- **Businesses:**
  - **106 businesses**, each with its own **designed sign** drawn in code. Each sign has one of eight styles (trencadís mosaic, carved wood, neon tube, holographic, botanical, chalkboard, festival banner, mural), one of nine palettes and ten fonts, and a motif (cup, note, leaf, mushroom, eye, sun, star).
  - **The owner's brands** where they fit: ZtonedApe Store, Groove Dealers, MOONMELT SUPPLY CO., SOLTERRA, SOLTERRA Living, Stoned Ape Supply Co., PuffPop Bar, Driftlab, WaveBandit, Glomotel, Nomad Packs, ApeWear, Graviton Boards, ApeArt Supply, Festival Gear, Cosmic Cables.
  - **Counters:** every business has a working counter with the local menu for its kind.
  - **Efficiency:** all 106 signs share **two atlas textures** (2 draw calls).

**Getting around**
- **Liana Tram:** 3 cars run round ring 650. There are 9 stops including Ape Plaza (La Finca). Riding is fast travel (3 ¢).
- **River Liana boat taxi:** 4 piers; boats move on the river.
- **Observatory cable car:** gondolas move on the cable; 4 ¢.
- **Bicycle hire:** at 4 tram stops.

**Life**
- **Creatures:** floating jellies (Glassopy, LSD Garden, Bazaar), butterflies over the boardwalk, fireflies at night.
- **People:** performers and dancers at the plaza, the club, the Hollow and Stone Ape Corner; wanderers at the bazaars, markets and parks.
- **Spontaneous events:** drum circle, fire show, pop-up night market, dance battle, busker orchestra, bubble parade. They move to a different destination every two game hours, appear on the map, and are announced when you are within 70 m.

**Venue music** (through `AV.w41`)
- **Stone Ape Corner:** the Stone Ape Band recordings.
- **Hip-Hop Hollow:** hip-hop and funk.
- **Graviton Outpost:** electronic and house, 19:00–04:00.
- **Amphitheatre:** reggae, lo-fi and dub nights.
- **Dub Docks:** dub and reggae.
- **Psychedelic Bazaar:** psychedelic.

**Hidden places** (not on the map until found; you hear them first)
- the Secret Dub Cave behind Crystal Falls;
- the Treetop Tea Nook in Canopy Heights;
- the Whispering Canyon at the end of Sculpture Canyon.

**Missions**
- **Greater Ape Town: the Grand Tour:** 8 neighbourhoods.
- **The Heights of Ape Town:** Skyline Walk, cable car, telescope.
- **Three Secrets of Ape Town.**

### Ape Plaza (the first impression)

- **Water and sculpture:**
  - a ring of 12 dancing water jets around the fountain;
  - four **alien trees** (twisting trunks, glowing canopies, hanging light-vines);
  - four **psychedelic sculptures**: a sphere spiral, rotating nested rings, a crystal totem, and a mosaic lizard (a homage);
  - a **floating golden ring** turning slowly above the fountain.
- **Seating and planting:** four serpentine trencadís benches; eight planters with exotic plants.
- **Market and wayfinding:**
  - a small **market**: crêpes, glow juice, postcards, street tacos;
  - **signposts** at the four exits pointing to the neighbourhoods;
  - a "**What is on in Ape Town today?**" board with today's spontaneous event.
- **People:** performers dancing on the plaza.

### The outdoor cinema

- **The obstruction:** the structure in front of the screen was the "Outdoor cinema" shop that `lw_interiors.js` had auto-raised on a "free lot" at (−4, −73), directly between the screen and the audience. It is relocated, not deleted. The cinema area and the plaza are now excluded from automatic placement (`W.noLot`), so the business gets its walk-in shop on another lot.
- **New:** a viewing lawn with beanbags and picnic blankets, planters along both sides, two strings of lights, a **refreshment cart** (popcorn, sodas, sweets, smoothies), and "settle in for the film".
- **Not changed:** full-film playback is unchanged (`media.cinemaScreen`, owned by the media agent).

### The functional map (every world)

- **T works again.**
  - **The bug:** before 5.0 the key opened the city map and `lw_map.js`'s "T closes it" listener shut it again within the same key press, so T looked dead. This is present in the unchanged master too.
  - **The fix:** one capture-phase handler opens and closes the map once per press.
- **All public places are on the map from the start.**
  - **The cause:** the old map only showed a place after you had been within 30 m of it. That is why Pineapple Express and the Amsterdam events were hard to find.
  - **Hidden venues still stay secret** until discovered.
- **Floor-plan layer.** It is drawn each frame from the real world data, so it is crisp at any zoom and updates automatically when geometry changes:
  - building footprints (shaped buildings, plus every collision box when zoomed in);
  - water (rivers, lagoon, pools) and parks;
  - elevated routes with their height (Skyline Walk 6 m, Boardwalk 1.2 m, Cloudbridge 38 m, Canopy bridges 7 m);
  - neighbourhood boundaries;
  - a scale bar.
- **Labels** for neighbourhoods, streets and places use category icons and colours (music, food, nature, transport, cinema, shops, hostels, portals). The label policy depends on zoom and skips overlaps: neighbourhoods when zoomed out, places at mid zoom, every business up close.
- **Search box:** type any place, business or neighbourhood, pick it, and the map centres there and sets the **GPS route** (the existing route system).
- **Map bounds:** `minimap.js` now accepts `W.mapLimit` / `W.mapProbe`, because the old limits cropped maps to 1.5 km.
- **One set of labels:** a world can set `W.mapOwnLabels`, and the old atlas then skips its own labels. Ape Town does this, because two label sets on top of each other made the centre unreadable.
- **Screenshots:** `docs/x50/m1_map/x50m1_map_city.png` (the whole city) and `x50m1_map_zoom.png` (Bass Valley up close, with the GPS route).

### Performance (headless GPU, test browser; not the owner's Iris Xe playing)

| View | Before | After |
|---|---|---|
| Arrival at La Finca | 21 FPS | 24 FPS |
| Plaza centre | 35 | 32 |
| Plaza → cinema | 45 | 36 |
| Psychedelic Bazaar (new) | — | 58 |
| Lotus Lagoon boardwalk (new) | — | 47 |
| Hip-Hop Hollow (new) | — | 60 |
| Glassopy Gardens (new) | — | 56 |
| Jungle Rim road (new) | — | 50 |

- **Streaming:** the belt is split into **222 chunks** (merged meshes), hidden beyond 520 m (checked twice a second). About 40–80 chunks are visible at a time.
- **Build time:** 0.63 s at world load; the live layer takes 43 ms.
- **Plaza views** lose 3–9 FPS: the plaza now has trees, sculptures, jets and the floating ring.

## Changed files

| File | What |
|---|---|
| `js/x50_apetown.js` (new) | The outer belt: plan, terrain, water, roads, bridges, decks, buildings, signs atlas, destinations, chunk streaming. It hooks in by wrapping `AV.apetownExt.build` (surface, roads, places). |
| `js/x50_live.js` (new) | On arrival: counters, activities, venues, hidden places, transport, creatures, events, Ape Plaza, the cinema, map data, missions. |
| `js/x50_map.js` (new) | Generic map upgrade: reveal, floor-plan layer, labels, search, the T-key fix. |
| `js/minimap.js` | 5 lines: `W.mapProbe` / `W.mapLimit` / `W.mapOwnLabels` (defaults unchanged, so other worlds behave as before). |
| `index.html` | 3 script tags after `w41_cm.js`. |
| `tools/tests/probe_x50_apetown.js`, `tools/tests/suite_x50_m1.js` (new) | Probe and suite. |
| `docs/X50_WORLD_EXPANSION.md`, `docs/x50/` | This report, results and screenshots. |

`world_ape_town.js` and `apetown_districts.js` are **not** edited.

## Tests

- **Suite:** `suite_x50_m1.js`: **34 / 34** (headless, GPU through the shared lock). Results in `docs/x50/m1/`.
- **Covered:** area ≥ 5×, walking out across r 500, the cinema lawn and refreshments with no shop in front of the screen, the plaza, Stone Ape Corner music, the Skyline Walk and Boardwalk levels, the tram ride, the cable car, the hidden Tea Nook, the map opened with T, search, floor plan and GPS, business coverage, 8 timed views, no JS errors.
- **Before probe:** `probe_x50_apetown.js` on the unchanged master gives 20 / 20, in `docs/x50/before/`.
- **Test fix:** the suite dispatches keys on the page (`document.body`), like a real key press. A key event dispatched on `window` runs listeners in registration order and hid the fix.

## Known limitations (honest)

- **Buildings:** the outer-belt buildings are walk-past façades. The enterable ones are the Graviton Outpost dome, the baths, the courtyard, plus the interiors `lw_interiors.js` raises automatically (56 % enterable overall). Hand-built interiors for the flagship businesses are next.
- **Terrain:** the mountains are procedural. Their placement follows the masterplans (observatory north, lookout west, falls north-west), but the outline is not traced from the illustration.
- **Club Graviton Outpost** is an outpost dance floor, not the zero-gravity club. The real zero-gravity club stays in Astro-9.
- **Media screen:** the amphitheatre screen uses the media agent's music-video tag. Full film and music-video programming belongs to the media agent.
- **Public transport** rides are fast travel with a fade. You cannot board the moving tram, boats or gondolas.
- **Babylon** (`?engine=babylon`) was not re-tested for the belt in this milestone. Three.js is the master default.


## Milestone 2: New York — 1990s (Timeline A, the primary New York hub)

- **Masterplan:** the owner's "Apeverse New York – 1990s Interactive City Map" (north up, five boroughs, 32 key locations).
- **World:** `new_york`. It is listed for travel and uses the `default` arrival at Apeverse HQ in Tribeca.
- **Files:** `js/x50_newyork.js` (world) and `js/x50_ny_live.js` (life).

### Measured (`suite_x50_m2.js`, 38/38 after the roof fix; results in `docs/x50/m2/` and `docs/x50/m2_roof/`)

| | |
|---|---|
| Navigable area | **4,325,337 m²** (3 m grid; buildings and water excluded) |
| Buildings / city blocks | 4,200 / 521 |
| Businesses with counters | 220 (named-business coverage 86 / 86, 100 %) |
| Roads (map + traffic) | 335 segments, incl. 9 bridges |
| Subway stations | 20, on the owner's 9 lines |
| Build time | 0.79 s, plus 0.19 s for the live layer |
| FPS (headless GPU) | Times Square 59 · Brooklyn Bridge 60 · DUMBO skyline 54 · Harlem/Apollo 47 · Midtown from LIC 52 · Bushwick el 46 · Coney Island 58 · Central Park 60 |

### What is there

**Geography.** The map is compressed about 1:12 and laid out like the owner's map:
- **Manhattan:** an avenue grid plus Broadway on the diagonal. Its crossings open into plazas.
- **The Bronx:** the Grand Concourse.
- **Queens and Brooklyn:** one landmass with two grids and the boulevards.
- **Staten Island:** with Hylan Blvd.
- **Islands:** Liberty Island and Ellis Island.
- **Water:** the Hudson, the East River, the Harlem River, the Upper Bay and Jamaica Bay.
- **Bridges** (walked and driven): Brooklyn, Manhattan, Williamsburg, Queensboro, Triborough, Verrazzano, and three Harlem River bridges.
- **Neighbourhoods:** 51, each with its building kit and heights.

**Buildings**
- **Facade kits:** tenement brick with fire escapes, brownstone, cast-iron loft, glass, art deco, housing projects, warehouses and wood-sided houses.
- **Details:** lit windows at night, water towers, setbacks and spires.
- **Storefronts:** 90s awnings and signs in seven painter styles.

**Landmarks:** Empire State Building, the Twin Towers, the Stock Exchange, Times Square with 10 animated billboards (the owner's brands, films and the radio) plus a media screen, the Apollo, Washington Square, Central Park, the Statue of Liberty, Yankee Stadium, the Bronx Zoo, the Graffiti Yards (graffiti trains), the Unisphere, Queens Street Market, Coney Island (boardwalk, beach, wheel, coaster), MCU Park, the ferry terminals, Snug Harbor, Chinatown, Little Italy, Pier 96 and Chelsea Piers.

**Transport**
- **Subway:** 20 stations with line colours. A 2 ¢ token takes you to any station (fast travel).
- **The J/Z elevated** with a graffiti train.
- **Yellow cabs** (a new `us` traffic fleet) and the taxi menu.
- **Bikes.**
- **Ferries:** the Staten Island Ferry (moving, free) and the Liberty ferry.

**Apeverse HQ**
- **The crew:** fictional mentors.
- **Mission board.**
- **Beat lab:** a working 16-step drum machine that saves beat tapes.
- **Radio:** WAPE 97.3 is built from the owner's Stone Ape Band boom bap and the OG Turntablists set; you can switch to WLOF or WDUB.
- **Memorabilia shelf.**
- **Rooftop party.**
- **The Time Rift:** Timelines B (1979) and C (1925) are unlocked by missions. The gateways open once those cities are built.

**Activities**
- **Music:** rap battles, Apollo amateur night, and **The Vault** (an underground club).
- **Street culture:** 4 basketball courts, graffiti at 10 spots, crate digging (12 rare records), and block parties that move between eight neighbourhoods every two game hours.
- **Days out:** the Coney wheel, a Yankees game, the zoo.

**Missions:** Welcome to New York, Crate Digger, Make the Beat, Paint the City, Block Party, Coney Island Night, Five Boroughs, The Time Rift.

**Map:** water drawn around the land, parks, bridges and the el with their heights, all stations, borough and neighbourhood labels, and street names.

### Shared files touched in M2

| File | Change |
|---|---|
| `js/gta_streets.js` | A `us` traffic fleet (two lines) |
| `js/x50_map.js` | Water around land (`W.mapLand`), park polygons, New York footprint colours |
| `js/x50_apetown.js` | Exports the sign atlas |
| `index.html` | Two script tags |

### Known limitations

- **Interiors:** buildings are facades with street counters. The walk-in places are The Vault, the HQ roof and the plazas.
- **Subway:** rides are a fade-and-arrive. There are no platforms or tunnels yet, and the el cannot be boarded.
- **Scale:** heights are reduced and the city is compressed. Placement follows the illustrated map, not GIS data.
- **Cannabis:** the fictional rules allow it in the lounges (`LW.RULES.new_york`), although it was illegal in 1990s New York.
- **Real names:** real landmarks appear as period scenery. Business names are fictional.
- **Timelines B and C:** the Time Rift lists them but cannot take you there until those cities exist.


## Milestone 3: New York 1979 — the Birth of Hip-Hop (Timeline B)

- **World:** `ny_1979`. It is not listed in the travel guide. You reach it through the **Time Rift** at Apeverse HQ (1990s), which opens after the mission "The Time Rift". You leave through the glowing phone booth at the Cedar Community Center, which takes you back to 1993.
- **Files:**
  - `js/x50_newyork.js`: the era system and the 1979 world factory.
  - `js/x50_timeshift.js`: the cinematic time shift, cross-era memorabilia and era atmosphere.
  - `js/x50_ny79_live.js`: life, mentors and the campaign.
  - `js/x50_ny_live.js`: the working rift gateways and the memorabilia shelf.

### Measured (`suite_x50_m3.js`, **76 / 76**; results and screenshots in `docs/x50/m3/`)

| | |
|---|---|
| Navigable area | **4,337,262 m²** (3 m grid; same five-borough footprint as the 1990s) |
| Buildings / blocks / rubble lots | 4,200 / 510 / 7 |
| Businesses with counters | 220 (named-business coverage 104 / 104, 100 %) |
| Live layer | 333 interactions, 36 map places, built in 27 ms |
| FPS (headless GPU, 1280×720) | 60 at Sedgwick Ave, the South Bronx lots, the Bronx el, the Concourse and Harlem 125th St · 59 at the Lot jam at night |

### Time shift (both directions)

- **Not a portal.** The time shift is a full-screen sequence: VHS static, the year counter rolling (1993 → 1979 → 1993), a colour wash in the destination's grade and a filtered whoosh. The world loads while the screen is covered.
- **Era atmosphere.** Each era has its own layer: 1979 uses warm film grain and a vignette; 1925 (ready for M4) uses sepia and flicker.
- **Memorabilia.** Memorabilia from every era is stored in `S.x50mem` and shown on the Apeverse HQ memorabilia shelf.

### The 1979 city (same geography, a different era)

- **Landmarks.** The era filter removes Apeverse HQ, The Vault, Pier 96, Queens Street Market and MCU Park. Period sites are added:
  - **1520 Sedgwick Avenue:** a tall brick apartment block with a community room.
  - **Cedar Park:** across the avenue.
  - **The Cedar Community Center:** with a basketball court.
  - **The Writers' Bench:** at 149th St.
  - **A Harlem rooftop:** for DJ sessions.
  - **The Lot:** a rubble lot turned into a community garden and jam spot.
- **Decay.** In the South Bronx, Morrisania, Hunts Point, Bushwick, Brownsville and East New York, some tenements are burned out (boarded or black windows, soot). Some blocks are rubble lots: walkable, fenced, with a burnt wall.
- **Storefronts.** Signs use 1970s colours: Disco Inferno Records, Bronx Breaks Exchange, Shell Toe Shoes, Bronx Stereo & Electronics, The Glitter Box (disco), Pinball Palace and others.
- **Transport:**
  - **The Bronx el:** with a moving train of graffiti whole cars.
  - **Graffiti trains:** in the yards.
  - **Gypsy cabs:** with a hand-written CAR SERVICE card.
  - **Traffic:** 1970s colours (the `us79` fleet).
- **Radio:** WBRK 1979, built from the owner's OG Turntablists set. Venue music is genre-based: funk and breaks at the jams, disco at The Glitter Box, amateur night at the Apollo.

### The Cedar Park Crew (story campaign, 9 chapters)

**Mentors.** All mentors are fictional and inspired by the era. The game uses no real names, faces, voices or recordings.
- **Mama Cedar:** community organiser.
- **DJ Thunderfoot:** breaks on two copies.
- **MC Starchild:** the first MCs.
- **Pop-Lock Pete:** b-boy.
- **Tag Saint:** writer.
- **Little Kev:** a kid at the center.

**Chapters**
1. **Summer of '79:** meet Mama Cedar, then go down to the community room at 1520 Sedgwick.
2. **Digging for Breaks:** find 3 records with a drum break.
3. **The Sound System:** speaker columns from Hunts Point, a power amp from Fordham, two turntables and a mixer from a Harlem pawn shop.
4. **Back to School Jam:** juggle the break on two copies in the rec room (rhythm game).
5. **Rock the Mic:** in Cedar Park.
6. **Battle of the B-Boys:** "moves, not fists".
7. **The Writers' Bench:** then paint 3 pieces on the el, in the yards and on the walls.
8. **Each One Teach One:** teach Little Kev to scratch, then help in the community garden. Knowledge is the fifth element.
9. **The Cedar Park Jam:** power from the park lamp post, the decks and the MCs. This unlocks **Timeline C (Prohibition)**.

**Activities and collectibles**
- **Collectibles:** 12 break records (fictional titles), 3 sound-system parts and 10 hand-drawn party flyers.
- **Memorabilia:** the first Cedar Park sound system, the crew photo and the complete flyer set.
- **Jams:** a jam moves between the rec room, Cedar Park, the Lot, the Harlem rooftop and the community center every three game hours. The map pin follows it.
- **Elsewhere:** Apollo amateur night, crate digging in the record shops, the rooftop session, hoops, and 70s-palette crowds and dancers.

### Fixes in shared or earlier code

- **The Vault (M2) was invisible.** The 1990s live layer never flushed its builder batch, so the Vault walls, floor and props were never added. Now flushed; a screenshot is in `docs/x50/m3/x50m3_vault_1990_fixed.png`.
- **Memorabilia storage.** It first used `S.mem`, which `chat.js` already uses for NPC memory. It now uses `S.x50mem`.
- **`js/w41_kit.js`:** `W41.karaoke({auto:1})` skips the song list. Rhythm games played over the venue music (DJ juggling, b-boy battles, cutting contests) use it. Default behaviour is unchanged.
- **Sedgwick Avenue, Cedar Park and the 1979 arrival** were moved a few metres onto land; they had been on the Harlem River edge.

### Historical notes

- **1520 Sedgwick Avenue** is widely credited as the birthplace of hip-hop. The back-to-school party in its community room was in August 1973.
- **The setting:** jams in Cedar Park and in parks and rec rooms across the Bronx, breaking on cardboard, the Writers' Bench at 149th St–Grand Concourse, whole-car graffiti on the IRT, and burned-out blocks in the South Bronx at the end of the 1970s. The game sets these in a generic "summer of '79" without depicting real people.
- **The Apollo:** amateur nights have run since the 1930s.

### Known limitations

- **Interiors:** the rec room is a teleport interior. It shares its closed-off island footprint with the 1990s Vault, which is a different world, so they do not collide.
- **Transport:** the Bronx el cannot be boarded. There is no 1979 subway fast travel; use gypsy cabs or walk.
- **Vehicle models:** traffic uses period colours on the shared models. The body shapes are not 1970s cars.
- **Scale:** the map is compressed like the 1990s city. Positions follow the illustrated map, not GIS data.
- **Music:** there are no real 1970s break recordings. The radio uses the owner's turntable set, and the break titles are fictional.


## Milestone 4: New York 1925 — Prohibition (Timeline C)

- **World:** `ny_1925`. You reach it through the Time Rift at Apeverse HQ once "The Cedar Park Jam" (1979) is finished. You return through the grandfather clock in The Velvet Club.
- **Masterplan:** the owner's "Apeverse New York 1920s — The Prohibition Era" map.
- **Files:**
  - `js/x50_newyork.js`: the 1925 era (landmarks, bridges, heights, storefronts).
  - `js/x50_ny25_live.js`: life, characters and the campaign.
  - `js/gta_streets.js`: the `us25` fleet.
  - `index.html`: the script tag.

### Measured (`suite_x50_m4.js`, **86 / 86**; results and screenshots in `docs/x50/m4/`)

| | |
|---|---|
| Navigable area | **4,345,416 m²** |
| Buildings / blocks | 4,200 / 508; heights capped (the Woolworth Building is the tallest tower) |
| Businesses with counters | 220 (named-business coverage 98 / 98, 100 %) |
| Live layer | 356 interactions, 27 landmarks, built in 128 ms |
| FPS (headless GPU) | Woolworth skyline 49 · Little Italy 50 · Third Avenue El 60 · Speakeasy District at night 60 · Waldorf 59 · Brooklyn Bridge 60 |

### Period accuracy

The suite checks each of these points.

**Removed (not yet built in 1925)**
- **Empire State Building** (1931) and the **World Trade Center**.
- **The Unisphere** and **both airports**.
- **The Apollo name:** the building was still a burlesque house until 1934.
- **The 1990s and 1979 sites,** including Apeverse HQ and The Vault.
- **The modern Chinatown gate.**
- **Triborough Bridge** (1936) and **Verrazzano Bridge** (1964): removed from the roads, decks and traffic as well.

**Kept**
- Brooklyn, Manhattan, Williamsburg and Queensboro bridges.
- Yankee Stadium (1923), Coney Island (Wonder Wheel 1920), the Statue of Liberty and Ellis Island.

**Added**
- **The Woolworth Building** (1913; tallest in the world until 1930), with a copper-green crown.
- **The old Waldorf-Astoria** on 34th St, where the Empire State Building now stands.
- **Radio Row** on Cortlandt St.
- **Doyers Street:** the Golden Lantern tea parlor.
- **Fictional venues:** The Velvet Club speakeasy behind Velvet Tailoring, The Lenox Lantern jazz club and The Starlight Ballroom in Harlem, and the Orpheum Royale marquee on Times Square.

**Architecture**
- No glass curtain walls (they become art deco).
- Housing projects become tenements.
- Heights are capped.

**Names and storefronts**
- **District names:** no SoHo, Tribeca or DUMBO. They appear as the Cast-Iron District, Washington Market and Fulton Ferry, and the World Trade Center area as Radio Row.
- **Storefronts:** soda fountains instead of bars (Prohibition), haberdashers, phonograph and 78 shops, chop suey houses, nickelodeons, painted and gold-leaf signs.

**Transport**
- **Third Avenue and Ninth Avenue els:** with moving wooden-car trains.
- **Subway:** IRT/BMT kiosks with a **nickel fare** (Times Sq, 125 St, Canal St, Wall St, Brooklyn Bridge, Yankee Stadium, Coney Island).
- **Ferries:** the Staten Island Ferry and the Ellis Island ferry.
- **Taxis and traffic:** 1925 yellow cabs; dark sedans and delivery trucks (`us25`).
- **A zeppelin** circles Manhattan, as on the owner's map.

### The Maranzano Affair (story campaign, 10 chapters)

**Characters.** All are fictional; the game uses no real gangsters, musicians, voices or recordings.
- **Donnie Maranzano:** from the owner's map; owns The Velvet Club.
- **Lulu Delacroix:** singer at the club.
- **"Professor" Eli Brooks:** stride pianist at the Lenox Lantern.
- **Sal Vitale:** the Vitale family, Little Italy.
- **Mickey O'Shea:** the O'Shea crew, Hell's Kitchen.
- **Mae Chen:** tea parlor and peacekeeper, Doyers Street.
- **Agent Ruby Hale:** Prohibition Bureau.
- **Scoop:** the newsie.

**Chapters**
1. **A Nickel and a Password:** buy Scoop's paper, then find Velvet Tailoring. The door refuses you without the password.
2. **The Velvet Club:** Donnie's bookkeeper Benny has vanished with the ledger.
3. **Jazz Night:** play a set with Lulu and the band (rhythm game).
4. **The Missing Ledger:** three clues across town (a Chinatown laundry ticket, a Fulton Ferry warehouse matchbook, a napkin melody at the Lenox Lantern).
5. **Rival Families:** hear Sal Vitale and Mickey O'Shea, then call a parley over tea at Mae Chen's.
6. **Rum Row:** signal the boat from the Fulton Ferry docks after 9 pm and unload the "machine parts".
7. **Harlem Nights:** win the cutting contest, then dance the Charleston at the Starlight.
8. **Broadway:** see "The Follies of 1925" at the Orpheum Royale, then decode the program's margins on Radio Row.
9. **Coney Island:** take the nickel subway and find Benny under the Wonder Wheel.
10. **The Raid:** bring the ledger back as Agent Hale's whistles sound, and lead everyone out through the secret tunnel to the Bowery. Donnie leaves you his pocket watch, engraved "Apeverse 1993", and walks into the rift. The mystery continues.

**Speakeasy and collections**
- **The Velvet Club:** tea-service bar ("tea" in teacups), the band stage, a dice room and the secret tunnel.
- **Collections:** 12 jazz 78s (fictional titles), 10 vintage ad posters (fictional products) and 10 historical discoveries. Each discovery is a plaque with a fact: Volstead Act and Prohibition from 17 January 1920; Woolworth 1913–1930; Yankee Stadium 1923; Wonder Wheel 1920; the nickel fare; the els; the Harlem Renaissance; the Immigration Act of 1924; the Holland Tunnel under construction (opened 1927); Radio Row.
- **Memorabilia:** the pocket watch, the 78s crate, the poster set and the history notebook.
- **Radio:** WJAZ 1925 uses the procedural jazz profile. There are no licensed 1920s recordings.

### Known limitations

- **Interiors:** The Velvet Club is a teleport interior on the closed-off island footprint, which every era uses for a different interior.
- **Transport:** subway rides and ferries fade and arrive; the els cannot be boarded. Traffic uses period colours on the shared modern car models.
- **Music:** the radio and the venues use the procedural jazz style (no recordings). This is the main audio gap for this era.
- **Street grid:** the same compressed geography as the other eras. Hell's Kitchen, the Village and the Bowery are labelled districts and do not have bespoke street plans.
- **Rum Row:** depicted as a mission about bootlegging (crates of "machine parts"), with no violence.
- **One screenshot,** `x50m4_harlem_lenox.png`, shows a wall in front of the club. The camera is fixed in the suite and will be correct on the next run.


## Milestone 5: Greater Koh Tao

- **World:** `koh_tao`, extended in place. The 2.0 Sairee build is kept as it was: the beach, the walking lane, Blue Turtle Divers, the Firefly fire show and house-reef snorkelling. The new layer adds the rest of the island around it.
- **Masterplan:** the owner's "Apeverse Koh Tao — Diving · Reef Life · Island Nights" map, checked against the real island.
- **Files:**
  - `js/x50_kohtao.js`: wraps `koh_tao`'s build.
  - `index.html`: one script tag.

### Measured (`suite_x50_m5.js`, **77 / 77**; results and screenshots in `docs/x50/m5/`)

| | |
|---|---|
| Island land (walkable) | **655,074 m²**, against 59,760 m² for the old Sairee map (**11.0×**) |
| Wading shallows around the coast | 266,976 m² |
| Dive sites (seabed at 12 m) | 5 (Coral Gardens, Turtle Reef, Shark Bay reef, a hidden wreck, the hidden Twin Pinnacles) |
| New storefronts | 22 with counters; named-business coverage 27 / 27 (100 %) |
| Jungle and coast | 900 trees, 255 granite boulders, palm groves in every bay |
| Build | 1.9 s for the terrain and SDF, 0.12 s for the live layer |
| FPS (headless GPU) | Mae Haad harbour 60 · Tanote 60 · Shark Bay 60 · Mango Bay view 60 · Jungle Ridge 60 · Chalok 60 |

### The island

**Outline.** One coastline polygon, with the island height computed from its signed distance field (interior mountains, flattened town areas). The old Sairee area keeps its own terrain, blended over a 28 m ring.

**Places (north up)**
- **West:** Sairee Beach and the **Island Night Strip** (Lotus Beach Club DJ deck, Moonshine Reggae Bar, Fire Rock with fire dancers after 19:30); **Mae Haad** port and village.
- **South:** **Chalok Baan Kao**, **Freedom Bay**, the **John-Suwan Viewpoint** on the south headland, and the hidden **Secret Cove** (hammock).
- **South-east:** **Shark Bay** and **Ao Leuk**.
- **East:** **Tanote Bay**, with big rocks and a cliff jump.
- **North tip:** **Mango Bay** and its viewpoint.
- **Interior:** the **Jungle Ridge** viewpoint, reached by a jungle trail.

**Geography note.** The owner's map draws John-Suwan at the top. On the real island it is in the south, and the game uses the real position.

**Roads and paths.** The concrete scooter loop: Sairee–Mae Haad–Chalok, the cross-island road to Tanote, Mango Viewpoint Rd, Shark Bay and Ao Leuk roads, the Freedom Bay track. Plus jungle trails. Roads are on `W.mapRoads`, so the scooter and songthaew traffic uses them.

### Black Reef Hostel (provisional name)

The default home base on first arrival, two minutes from Mae Haad pier.
- **Look:** black walls, two glowing psychedelic murals (an ape in sunglasses, neon swirls), a "BLACK REEF HOSTEL" neon sign.
- **Downstairs:** the **Green Reef** cannabis shop (Thai rules since 2022: adults only, no smoking in public).
- **Upstairs:** a quiet dorm with bunks and a balcony with large potted plants facing the harbour.
- **Kratom Kitchen:** a hut behind the hostel run by **Nok**, a fictionalised long-haired Thai staff member who brews kratom tea (legal in Thailand since 2021). The note on the menu says so.
- **Reception:** Bee runs it.
- **Your bunk:** sleeping there makes it your respawn point (`defaultArrival = 'home'`).
- **Mission "Black Reef":** starts automatically on first arrival.

### Diving with Chloe

**Chloe** is a fictional, friendly young French instructor at **Reef Riders Dive School** in Mae Haad.

**Chapters**
1. **Confined-water skills** in the training pool (rhythm game).
2. **Open water at Coral Gardens:** see 3 species.
3. **Turtle Reef:** find the hawksbill.
4. **Underwater photographer:** rent a camera and photograph 5 species.
5. **Certification dive at Shark Bay:** the blacktip, then the Open Water card. This unlocks the hidden sites.
6. **Reef Guardians:** collect underwater litter and plant 3 fragments in the coral nursery.
7. **The Hidden Wreck:** boat excursion and the ship's bell.

**The dives**
- **What they are:** real seabed sites at 12 m. You walk and swim the bottom among corals, sea fans and rocks, with animated schools, turtles, blacktip sharks, rays, a grouper and, at Twin Pinnacles, a whale shark.
- **Underwater view:** blue fog and veil.
- **Dive computer:** depth, air and the species log (15 species). At 30 bar you ascend automatically.
- **Getting there:** the dive desk, the dive boat at the pier, or shore dives from Shark Bay, Ao Leuk and Freedom Bay.

### Island life

- **Transport:**
  - **Scooters:** rent at Mae Haad Scooters.
  - **Songthaew taxis:** new stands at Mae Haad, Chalok, Tanote, Shark Bay and Mango Viewpoint.
  - **Longtail boat taxis:** around the coast between 8 landings (a driven ride on the existing ride system).
  - **Ferries:** the existing travel ferry.
- **Shops and services:** Island Express Ferries, a 24/7 mini mart, Mango Tango Smoothies, Bamboo Ink Tattoo (gives a tattoo), Sabai Massage, Coconut Café, Sea View Noodles, Vegan Café, Reggae Shack, Palm Shadow Hostel, Pad Thai Mama, Mae Haad Scuba, Deep Turquoise Divers, Island Wash laundry, Sea Salt Bakery, Harbour Pharmacy, Harbour Lights Bar.
- **Bays and wellbeing:** Ocean Breath Yoga on the hillside, and bay bars and huts in every bay.
- **Missions:** Scooter Loop (3 viewpoints), Bay Hopper (longtail plus 3 bays), Island Nights (a sunset DJ set plus the fire dancers).
- **Festival:** a weekly Island Night Strip beach party on the shared festival calendar.

### Known limitations

- **HUD:** the home line still says "No home yet". The 2.3 property HUD only knows rented or bought homes; Black Reef is tracked separately (`S.kt50.home` / `spawn`).
- **Dives:** they are separate seabed areas reached by a short fade from the boat or shore. You cannot swim down from the surface anywhere. House-reef snorkelling at Sairee is unchanged.
- **Hostel balcony:** the north and south ends are open, so you can step off.
- **Terrain resolution:** the island terrain is coarser than the old Sairee terrain (5–9 m against 2 m).
- **Vehicles:** the shared models.
- **Names:** businesses are fictional. "Black Reef" is the owner's provisional name; send the real one and it will be swapped.


## Milestone 6: Jungle Rave (a secret festival world)

- **World:** `jungle_rave` (new).
- **Getting there:** Pai's jungle trail now offers a choice, the Jungle Rave or Jungle Dub. Pai keeps its own world and its Chiang Mai links. On your first visit the Jungle Rave is added to the travel guide.
- **References:** the owner's Jungle Rave posters (`Pictures\jungle rave pai *.png`): the headphone DJ ape in tie-dye, the rasta sax player, aliens, sloths in hammocks, chameleons, tiki torches, paper lanterns and bamboo. "House · Deep House & Stoned Ape" and "Dub · Reggae · Sun Set Bar".
- **Files:**
  - `js/x50_junglerave.js`.
  - `index.html`: one script tag.
  - `js/minimap.js`: `W.mapIgnore` keeps far-away interior rooms out of the map bounds. This also fixes Koh Tao's map scale.

### Measured (`suite_x50_m6.js`, **76 / 76**; results and screenshots in `docs/x50/m6/`)

| | |
|---|---|
| Navigable area | **624,123 m²** (a jungle valley about 780 m across) |
| Stages | 6, plus 2 secret floors, the Sunrise Viewpoint and a fire circle |
| Vegetation | 240 bamboo clumps, 44 giant trees, 360 understorey plants (94 of them glowing), fireflies |
| Live layer | 113 interactions, built in 0.3 s |
| FPS (headless GPU) | 57–60 everywhere (valley, waterfall, Bamboo Cathedral and Mushroom Dome at night, Dub Temple, Firefly Glade) |

### What is there

**Stages** (each with its own genre)
- **Stone Ape Stage:** the main stage. The Stone Ape Band plays live at sunset, and **ZtonedApe** plays a deep house set at night. The music is the owner's ZtonedApe recordings.
- **Dub Temple:** stone pillars and a sound-system stack.
- **Reggae Sunset Bar:** on the west ridge.
- **Underground Hip-Hop Cave:** night only. It has a cypher and the owner's turntable set.
- **Deep House Treehouse:** three tree platforms 9 m up, joined by rope bridges.
- **Bamboo Cathedral:** techno, with lasers.
- **Mushroom Dome:** psy, ringed by glowing giant mushrooms.

**Secrets and the sunrise**
- **Secret floors:** **Firefly Glade** (an unmarked path) and the **Waterfall Pool Party**.
- **Sunrise Viewpoint:** on the east ridge.

**The festival day** (the timetable board at the gate shows it)
1. **Afternoon arrivals:** pitch a tent, swim, reggae and dub warm-ups.
2. **Sunset sessions.**
3. **Night:** every stage opens; fire, fireflies, lasers, the glowing jungle.
4. **Sunrise:** ambient on the ridge, sunrise dub.
5. **Morning:** quiet.

Stages open and close with the hour, and a toast announces each new phase.

**Nature and sights**
- **Water:** a river from a waterfall cliff to a natural swimming pool.
- **Forest:** bamboo, giant trees and hidden paths.
- **Sculptures:** a psychedelic ape totem with rings, and 10 glowing glyphs.
- **Animals:** sloths in the trees and colour-shifting chameleons.

**Camping and food**
- **Sleeping:** a tent field (sleep until 10:00) and bamboo cabins.
- **Food:** the Jungle Kitchen stalls (curries, coconuts, mango sticky rice, a pizza truck, smoothies, a free water station).
- **Relaxing:** a hammock lounge and the Chai Chill Tent.

**People.** Fictional characters except ZtonedApe, who is the owner's persona.
- **ZtonedApe** and the Stone Ape Band: Ras Mango (sax) and Bongo Lou (percussion).
- **Selector Moss:** dub.
- **DJ Firefly:** deep house.
- **Juniper:** festival crew boss.
- **Crowds:** dancing humans, apes, aliens, frogs and spirits.

**Story (8 chapters)**
1. **Follow the Bass:** wristband and timetable.
2. **Set the Stage:** hang 6 lanterns and light 3 tiki torches.
3. **Sunset Session.**
4. **The Stone Ape Band:** play live with the band.
5. **Into the Night:** back-to-back with ZtonedApe, then 2 more stages.
6. **Hidden Floors:** the glade, the waterfall and the cave.
7. **Festival Photographer:** 6 photo spots.
8. **Sunrise:** gives the wristband memorabilia.

### Distinct from Jungle Dub

Jungle Dub stays the calm, mystical dub planet with the working album. Jungle Rave is a festival on Earth: loud, social, organised, with a timetable and six genres.

### Known limitations

- **Music:** the stages use the owner's existing recordings (ZtonedApe songs, the dub album, the turntable set). House, techno and psy have no recordings yet, so they use the procedural styles.
- **The old Stone Ape band set:** not used, following the earlier rule in `w41_kit`. **For the music agent:** new Stone Ape Band recordings would make the sunset set real.
- **Posters:** the owner's posters are references only. They are not in the game as textures, because they are private files outside the repository.
- **Interiors:** the cave is a teleport room. The tree platforms are reached by a ladder (teleport), not by climbing.


## Milestone 7: the Astro-9 civilisation and the Jungle Dub highlands

- **Files:**
  - `js/x50_astro9.js`: wraps `astro9`.
  - `js/x50_jungledub.js`: wraps `jungle_dub`.
  - `index.html`: two script tags.
- **Tests and screenshots:** `docs/x50/m7/` (`suite_x50_m7.js`, **79 / 79**).

### Astro-9: a city, not a club

**Kept as they were**
- Comet Ramen, the Tech Market, the zero-gravity floor (the test checks `gravityAt = 0` under the dome) and every older district.

**Arrival and Club Graviton**
- **Arrival:** you now arrive in the **Central Spiral Plaza**, the heart of the metropolis, under a "Welcome to Astro-9" sign and next to the Sky Tram skyport. You no longer start beside Club Graviton.
- **Club Graviton:** now a **discovery**. It is off the map until you walk under the station dome, and then it appears with a toast.

**The Outer Rings: a new quarter south of the old metropolis** (52,461 m² of new walkable area)
- **Getting there:** the **Sky Tram** (an elevated guideway with a moving car and 6 stations) and the **Nebula Causeway**.
- **Sagrada Nebula:** organic Gaudí-style cathedral spires up to 132 m, the new skyline landmark. You can step into the nave, which has a synth choir.
- **Moss Quarter:** ecological cyberpunk streets.
  - **Buildings:** towers with vertical gardens and neon bands.
  - **Shops:** 10 businesses, including Quark & Byte Tech, Nebula Noodle Bar, Spore Café, Retro Circuit Arcade, Mycelium Records, a vertical-farm grocer, Glitch Tattoo, Orbital Optics and the night market.
  - **Screen wall:** a large audiovisual wall showing generative art that follows the beat, not films.
- **Coral Hives:** alien residential domes with round doors, lit windows and alien families you can visit.
- **Floating Gardens:** five islands from 0 to 12 m high, joined by ramps.
- **Halo Rooftop:** a DJ venue 24 m up, reached by lift.
- **Echo Field:** music-reactive sculptures that pulse with the beat and answer a clap.
- **The Undervault:** a hidden underground rave with glow pools, creatures and DJ decks, behind an unmarked door in the Moss Quarter.
- **Alien wildlife:** sky jellies, tri-leg grazers and spirits.

**Missions:** The Outer Rings · Gardens and Rooftops · Under and Over (which ends with discovering Club Graviton).

### Jungle Dub: the highlands

**Kept as they were:** the clearing (r < 108), the sound system with the **working dub album** (the world music is still `jungle_dub`), the river, the V0.9.8 zones and every interaction.

**The highlands.** The old painted backdrop ring is replaced by real land: **581,328 m²** of highlands, against about 35,000 m² before. Stone steps lead up over the rim at the five trail gaps; the test walks the rim with no gaps and checks every step is under 1.6 m.

**What is there**
- **Treehouse villages:** Canopy Village and Rasta Treetops, with platforms 8 m up, rope walkways and tree cafés.
- **Hidden sound systems:** four of them in secret clearings, playing the owner's Dub Hype tracks.
- **Echo Cave:** an underground dub cave.
- **Twin Falls Lagoon:** two waterfalls off the plateau into a swimming lagoon.
- **Temple of the Bass:** a mossy step pyramid with four braziers and a bass gong.
- **Giant Mushroom Grove.**
- **Psychedelic Gardens:** 8 chime flowers that play notes when touched.
- **Bass Totems:** they pulse with the dub beat (`AV.audio.beat`).
- **Animals:** six-legged glow deer, sky jellies, giant snails, dub frogs and spirits.
- **Collectibles:** 12 dub plates and 7 spirit stones.

**Missions:** Beyond the Rim · Hidden Sounds · Temple of the Bass · The Echo Cave · Garden Keeper · Dub Plates.

**Identity:** peaceful, mystical and slow, unlike the Jungle Rave festival.

### Known limitations

- **Astro-9 Outer Rings:** reached by tram, or on foot by the causeway from the temple and hangar paths. The towers are solid blocks with frontages; they are not enterable.
- **Moss Quarter frame rate:** about 41–52 fps headless (many neon strips and towers). This is the heaviest new view.
- **Jungle Dub:** the highlands use a coarser terrain (4 m cells) than the clearing. The treehouse platforms are reached by ladder (teleport).


## Milestone 8: Moon Planet (Verdalux and its far side)

- **Which world:** no world called "Moon Planet" exists in this repository or in any other worktree. The only moon in the multiverse is **Verdalux**, the V0.8 "jungle moon" with glow-trees, Grakk, the Drum Log and moon-berries, so this milestone treats Verdalux as the Moon Planet. **Owner to confirm.**
- **Kept unchanged:** the jungle clearing (r < 56) and everything in it. Its catalogue name becomes "Moon Planet · Verdalux (the jungle moon)".
- **Files:**
  - `js/x50_moon.js`: wraps `verdalux`.
  - `index.html`: one script tag.
- **Tests and screenshots:** `docs/x50/m8/` (`suite_x50_m8.js`, **48 / 48**).

### Measured

| | |
|---|---|
| Walkable area | **1,093,712 m²**, against 9,744 m² for the jungle clearing (**112×**) |
| Gravity | 1 g in the jungle, **0.38 g** on the far side. A jump reaches 1.06 m in the jungle and 2.85 m on the far side |
| FPS (headless GPU) | 60 in every view (jungle edge, earthrise over the craters, crater slide, Selene) |

### The far side

**Terrain.** Silver-grey regolith plains, 8 craters with raised rims, and ridges. You walk out of the jungle onto it (the test walks the edge with no gaps). The blue-green Ape planet hangs in the sky.

**Places**
- **Selene Station** (the moon settlement):
  - Five domes joined by hab tubes, and a radio dish.
  - The **Dark Side Lounge** (space jazz, regolith stout).
  - **Lunar Bounce**, a low-gravity club.
  - A **moon-berry greenhouse**.
  - An **observatory** to watch the planet rise.
  - A **rover garage**.
- **Moon Maglev:** from the Verdalux portal stop to Selene, with a moving pod.
- **Crater Rim Village:** prospectors' huts and the rock assay office.

**Games and discoveries**
- **Games:** Moon Golf (300–600 m drives in 0.38 g) and the **Crater Slide**.
- **Hidden:**
  - The **Ice Cave**, with singing ice columns.
  - The **monolith**.
  - A crashed **Ape-Probe 7**.
  - **8 moon-rock samples**.

**People:** settlers, robots, aliens, and spirits in the ice cave.

**Missions:** The Far Side · Prospector · A Moon That Listens · Low-G Games. Memorabilia: the rock set and the monolith.

### "Expand all other worlds"

This milestone covers the Moon Planet. Other fictional worlds expanded in this release:
- **Astro-9 and Jungle Dub** (M7).
- **Jungle Rave** (M6), a new world.

**Not expanded in 5.0:**
- **Playable worlds:** Nimbus and Jurassic Koh Samui.
- **Catalogue-only worlds** that are not playable yet: Cyberpunk, Bio Jungle, Mayan, Robot and the others.

These are next in line.

### Known limitations

- **Moon Planet = Verdalux** is an assumption; see the top of this section.
- **Interiors:** the Ice Cave is a teleport room.
- **Transport:** rover rides and the maglev fade and arrive.
- **Sky:** the sky keeps Verdalux's purple night, so the regolith reads lavender.


## Integration handover (5.0 world expansion, M1–M8)

- **Branch:** `apeverse-5.0-world-expansion`, from master `24792c4`. Pushed after every milestone. **Do not** merge it from this agent; the integration agent merges.
- **Load order:** every new file is a classic script added to `index.html` after `x50_ny_live.js`, in this order:
  1. `x50_timeshift.js`
  2. `x50_ny79_live.js`
  3. `x50_ny25_live.js`
  4. `x50_kohtao.js`
  5. `x50_junglerave.js`
  6. `x50_astro9.js`
  7. `x50_jungledub.js`
  8. `x50_moon.js`

  Each file needs `AV.w41` (w41_kit) and the world file it extends, already registered.

### How the new worlds plug in

- **Wrapped worlds:** `x50_kohtao.js`, `x50_astro9.js`, `x50_jungledub.js` and `x50_moon.js` wrap `AV.worldDefs[id].build`. They call the original first, then extend the result: surface, arrivals, places, map data. The original world code is untouched, and every original interaction and position is kept.
- **New worlds:**
  - `ny_1979` and `ny_1925` come from `NY.mkWorld(era)`. They are reached only through the Time Rift, so they are not in `WORLDS_DATA`.
  - `jungle_rave` is pushed to `WORLDS_DATA` on first discovery.
- **Interior rooms** sit far from each world's map and are reached by teleport, so they never overlap the world:

  | World | Interior room | Position |
  |---|---|---|
  | NY eras | Vault / rec room / Velvet Club | Roosevelt Island |
  | Koh Tao | Dive sites | x > 1300 |
  | Jungle Rave | Cave | x 2000 |
  | Astro-9 | Undervault | x 2600 |
  | Jungle Dub | Echo Cave | x 3000 |
  | Moon | Ice cave | x 3400 |

### Shared files touched (small and additive)

| File | Change |
|---|---|
| `js/minimap.js` | `W.mapLimit` / `W.mapProbe` (M1); `W.mapIgnore(x,z)` keeps interior rooms out of the map bounds (M6) |
| `js/w41_kit.js` | `karaoke({auto:1})`: a rhythm game over the venue music, with no song picker and no karaoke toast (M3) |
| `js/gta_streets.js` | `us79` and `us25` traffic fleets for the NY eras |
| `js/x50_ny_live.js` (mine) | Working Time Rift gateways; the memorabilia shelf; Vault builder flush (a fix for an M2 bug) |

### Save keys (all optional; old saves load unchanged)

- **Per world:** `S.ny79`, `S.ny25`, `S.kt50`, `S.jr`, `S.a9x`, `S.jd`, `S.moon`.
- **Cross-era memorabilia:** `S.x50mem`. Do not use `S.mem`, which `chat.js` uses for NPC memory.
- **Era and time-shift progress:** `S.ny.unlock.{b,c,d}` and `S.timeline`.

### Possible conflicts with other agents

- **Gameplay and missions:** mission ids are prefixed `hh_`, `pz_`, `kt_`, `jr_`, `a9x_`, `jd_`, `mo_`, so they do not collide with the gameplay agent's `v5_*` or other ids. Missions use the shared `AV.mis` (lw_missions).
- **Media:** none of the new worlds place films or media. Astro-9's Moss Quarter screen is generative canvas art.
  **For the media agent:** music videos and posters (including the owner's Jungle Rave posters) can be mapped to venues by id (`jr_main`, `jr_cave`, `a9o_halo`, `mo_bounce` and others).
- **Music:**
  - Venues use `W41.register` with genre rotations.
  - Jungle Rave's main stage uses `MU.jr_ztoned`, built from the owner's `chiang_mai` ZtonedApe songs.
  - The 1990s NY radio (M2) includes the Stone Ape Band set. Earlier `w41_kit` rules avoided the old Stone Ape band set. **Owner to confirm** whether WAPE 97.3 should keep it.
- **Graphics:** no shared materials are changed. All geometry uses `W41.builder` and `kit` batches.
