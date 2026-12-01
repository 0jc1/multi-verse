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
