# G5 graphics (Apeverse 5.0), milestone 1: vehicles, designed signage, new characters, Chiang Mai storefronts

- **Branch:** `apeverse-5.0-graphics`
- **Worktree:** `C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-graphics5-wt`
- **Based on:** master 4.0 `24792c4`, so every G4 improvement is included.
- **Play:** http://localhost:8141 (a hidden server from this worktree).
- **Compare:** `?g5=0` turns all G5 changes off in the same build.
  - `?g5veh=0` turns off only the vehicles.
  - `?g5sign=0` turns off only the signs.
- **Renderer:** Three.js, the master default. Under `?engine=babylon` the G5 geometry still draws, but the per-part material classes are approximated.

## What changed (actual geometry and assets, not lighting)

### 1. Reusable vehicle model kit: `js/g5_vehicles.js`

**Old fleet.** Every vehicle was a side profile extruded straight across the car's width:

- slab sides and flat roofs;
- cylinder tyres and box lights;
- Vienna's parked cars were three stacked boxes.

**New fleet: bodies are lofts.** Each body is built from rounded cross-sections along the car:

- a curved flank with tumblehome (it narrows towards the roof);
- a crisp lower edge;
- a nose and tail rounded in plan;
- real wheel-arch cut-outs with dark wheel wells.

**New fleet: cabins.** The cabin is a painted shell with inset glass panels:

- windscreen, side windows split by the B pillar, and rear window;
- the pillars and the roof are the painted gaps between the panels.

**New fleet: wheels.** Lathed tyres with sidewall bulge, dished rims (5, 6, 8 or 10 spokes), hub and brake disc.

**New fleet: details.** Recessed headlights with housings, wrap-around tail lights, grille slats, badge, bumpers, intakes, number plates, mirrors, door seams, handles, side skirts, wipers and exhausts.

**New per-part materials.** A new vertex attribute, `aMat`, drives the vehicle material:

| Class | Look |
|---|---|
| 1 | glossy paint |
| 2 | reflective glass |
| 3 | chrome |
| 4 | rubber and plastic |

Per-car paint colour and night lights work as before.

**Fleet.** All names are fictional and carry no real badges.

| Builder (`CY.VB.*`) | Model |
|---|---|
| `car` | Kanok Vio sedan |
| `hatch` | Pommo City hatchback |
| `taxi` | sedan with a roof sign and checker stripe |
| `suv` | Ridgeback SUV, with roof rails and a spare wheel |
| `van` | Mulah Cargo van |
| `sport` | Vela GT coupe, with a spoiler |
| `pickup` | Saw Thong 4x4 pickup, with a bed cover and rear glass |
| `songthaew` | Chiang Mai rot daeng, with benches, roof and posts |
| `scooter` | lofted scooter body and seat, with an optional rider |
| `bicycle` | tube frame, 12-spoke wheels, basket, rider |
| `bus` | city bus |
| `tram` | Wiener Linie tram |

The tuk-tuk keeps its 4.x model.

**Same contract as before:**

- front is +z, ground is y 0;
- the same wheelbase, track and length, so driving reach, collisions, parked rows and rentals are unchanged.

**Where it reaches.** One kit covers every city, because traffic (`gta_streets.js`, `traffic.js`), parked rows (`CY.parked`), rentals and the garage (`vehicles.js`), police, missions and 7-ELEVAPE scooters all call `CY.VB`.

**Vienna parked cars.** `js/vienna_city.js` used merged boxes. It now uses `CY.parked` (instanced, per-avenue culling) with a mixed fleet.

**Cost: detail tiers by preset** (triangles per car):

| Tier | Triangles | Used for |
|---|---|---|
| Low | about 1.5–2.5 k | **every parked car**, on all presets |
| Medium | about 4 k | moving traffic and your vehicle, on Medium |
| High / Ultra | 7.7–8.5 k | moving traffic and your vehicle, on High / Ultra |

There are hundreds of parked cars along the streets, and on Medium they were the whole frame-rate cost.

- The templates are cached; each instancing site gets its own copy.
- Traffic is instanced: one draw call per type.

### 2. Designed signage pipeline: `js/g5_signs.js`

Every world builds its shop signs through `AV.kit.sign` (`ctx.sign`). G5 replaces that single entry point.

**Family: the world's graphic identity.**

| Family | Worlds | Style |
|---|---|---|
| `ape` | Ape Town | psychedelic: wobbly lettering, swirl backgrounds, organic cut-out boards, mushroom and orb finials |
| `astro` | Astro-9, Verdalux, Nimbus | holographic: chamfered emitters, scanlines, alien glyph strip, floating light bars, slow shimmer (no strobing) |
| `jdub` | Jungle Dub | carved wood planks on ropes: inset carved letters, rasta band, leaf ornaments |
| `tropic` | Koh Tao, Koh Samui, Da Nang | sun-faded painted driftwood |
| `thai` | Chiang Mai, Pai | aluminium lightboxes, lit at night, with a Thai category line (ร้านกาแฟ, บาร์ …) and kanok corner flourishes |
| `vienna`, `paris` | Vienna, Paris | gilded lacquer with a moulded frame, "GEGR. / MAISON FONDÉE EN", wrought-iron scroll brackets |
| `dutch` | Amsterdam | canal-shop boards |
| `iberia`, `barna` | Madrid, Cádiz, Sevilla, Barcelona | azulejo tile borders and trencadís |
| `maghreb`, `levant` | Chefchaouen, Jerusalem, Judean Desert | arched boards |
| `mex` | Oaxaca, Rio | — |
| `ny20`, `ny79`, `ny90` | the three New York timelines (keyed by world id, ready for when they exist) | Art Deco sunburst / hand-painted script / 1990s block colour |
| `rave` | Jungle Rave | banners on poles |

**Category.** The business type is read from the name and drives an illustrated icon. There are 28 painters, among them coffee, noodle bowl, vinyl, mic, pizza, bread, scissors, bed, dive flag, surfboard, lotus, leaf, fish, guitar, film, hanger, pineapple, cocktail, mushroom, planet and the APEVERSE ape.

**Structure.** Each sign is a real 3D object:

- a shaped, bevelled board, lacquered frame, lightbox, carved plank, holographic emitter, neon tube on a backing, or banner;
- brackets, ropes, scrolls, posts or a floating base.

**Brands registry.** `AV.g5.sign.brand(match, spec)` holds hand-designed identities. Pre-registered: Pineapple Express, Groove Dealers, Swag, ZtonedApe (that spelling), APEVERSE, Comet Ramen, Tech Market, Club Graviton, Big Blues, Giant Hostel.

**API.** `AV.g5.sign.make(ctx, {...})` for new venues. Street-name plates keep the municipal plate. Results are deterministic per name.

**Coverage.** This covers every sign that goes through `ctx.sign`, which is most shop signs in most worlds. Hand-drawn hero signs built with their own canvas code are not routed through it yet; they need per-venue work:

- the 4.1 Chiang Mai venues (`w41_kit` `H.sign`);
- the Chiang Mai board signs `boardSign`;
- Astro-9's `TX.sign`;
- some Amsterdam helpers.

### 3. Chiang Mai corrections: `js/g5_cm.js`

**7-ELEVAPE storefronts.** These are the 7-Eleven-style parody stores in `lw_stores.js`. G5 adds:

- a deep illuminated fascia box with the stripes wrapping both corners;
- an entrance canopy with downlights;
- a projecting "7" lightbox on a bracket;
- aluminium door frames and handles, and kick plates;
- ceiling light panels you can see through the glass;
- stripe bands along the side walls;
- an ATM, an ice chest and an entrance mat;
- G5 scooters in place of the box scooters.

Gameplay (door, counter, clerk, collisions) is unchanged.

**LICENSING FLAG.** 7-Eleven's name, logo and stripes are trademarks. The build uses the parody mark 7-ELEVAPE. Clear the real marks before any public or commercial release.

**Nuni's pool and karaoke bar.** The interior walls are now white, like the real venue.

- They are separate plaster panels added by `g5_cm.js`, flagged so the G4 surface shader does not turn pale walls into brick.
- `w41_cm.js` is **not** modified.

**Pineapple Express.** The entrance, chill area and interior are untouched. The owner's reference photo of the sign is **not in the repository**, so the sign was **not** redesigned from guesswork.

- A photo hook is ready: put the photo in `assets/reference/signs/` and add `"pineapple_express": "<file>.jpg"` to `assets/reference/signs/manifest.json`.
- The lightbox face then shows the photographed design.
- The same hook works for `nuni_bar` and `bamboo_leaf_cafe`.

**Giant Hostel and Big Blues.** The pink frontage and the bar opposite are preserved. Both are registered as brands for any `ctx.sign` use.

### 4. New street characters: `js/g5_people.js` (free CC0 packs, downloaded with the owner's approval)

**Bodies.** Quaternius Universal Base Characters: a male and a female body on a 65-bone humanoid rig, with fingers and PBR skin.

- Skin tones: the dark and light textures from the pack.
- Hair: parted, long, buns, buzzed, plus a beard, skinned to the same rig.
- Eyebrows, tinted to the hair colour.
- Textures are shrunk at load from 4K to 1K (colour) and 512 px (normal), so the GPU memory stays modest.

**Clothes.** The pack ships the bodies in underwear only. G5 paints modern clothes onto the body by skeleton region in the shader:

- shirt, or a tank top (bare arms);
- trousers or shorts;
- shoes;
- colours vary per person.

Under the clothes the skin's muscle relief is turned off. The cloth is still skin-tight; real garment meshes are the next step.

**Animation.** Quaternius Universal Animation Library 1 + 2.

- UAL 2 uses the base characters' own rig.
- UAL 1 has the same rest pose under Rigify bone names, so it is retargeted by renaming tracks.
- 18 clips: walk, run, sprint, idle, talk, phone, sit, sit-talk, dance, drive, swim, interact, pick-up, eat / drink, carry, yes, no and fold-arms.

**Where it is used.** Every street pedestrian (`js/gta_people.js`, 6 / 10 / 16 by preset) now uses these characters, through a one-line hook (`AV.people.make5`).

- The gameplay agent's code for walking, fleeing and pooling is unchanged.
- If the assets are missing, the old pedestrians are used.

**Not yet replaced:** named NPCs (the Giant Hostel crew, venue staff, Lucy, the band) and the player avatar still use the sculpted characters. Moving them needs the gameplay agent's camera and avatar work (first-person hands bug) and their dialogue rigs; this is the next milestone.

**Assets.** `assets/models/g5/` (git-ignored).

- Re-fetch with `node tools/assets/fetch_g5.mjs`.
- Licences are in `docs/G5_ASSET_LICENSES.md`.
- The Kenney Car Kit (ambulance, fire truck, garbage truck, delivery trucks, police, tractors) is downloaded and ready, but **not used yet**.

## Test results (Iris Xe laptop, headless GPU, shared GPU lock, 1536×864)

The before and after runs come from the same build: `?g5=0` gives the "before".

| Suite | After (G5) | Before (`g5=0`) | Evidence |
|---|---|---|---|
| `suite_g5_showroom` (every fleet builder, 4 camera groups + close-up + night) | 11/11 | 11/11 | `docs/shots_g5/showroom_*` |
| `suite_g5_signs` (6 worlds × 3 most prominent signs) | 34/34 | 34/34 | `docs/shots_g5/signs_*` |
| `suite_g5_cm` (7-ELEVAPE, Pineapple Express, Nuni, live traffic, Vienna parked cars) | 14/14 | 14/14 | `docs/shots_g5/cm_*` |
| `suite_g5_people` (6-clip lineup, close-up, street pedestrians) | 9/9 | 9/9 | `docs/shots_g5/people_*` |

No JS errors in any run.

**Signs.** G5 built 195 designed signs: Chiang Mai 31, Ape Town 56, Vienna 22, Astro-9 47, Jungle Dub 15, Koh Tao 24.

**Characters.** 10 street pedestrians; all 18 clips load in 4–9 s.

**Frame rate (honest).** The laptop was shared with other agents' work during these runs. The same configuration measured anywhere from 13 to 30 FPS, so single numbers are not reliable.

| Comparison | Result |
|---|---|
| Hostel street, vehicles on vs off | 23/22 and 27/27 FPS: no measurable cost |
| Traffic view, Medium-tier fleet | 18/16 vs 24/28 FPS (about 9 FPS lost) |

That 9 FPS loss is why moving traffic on Low and Medium now uses the light tier.

**Last measurement with the light tier.** Hostel 16 vs 26 FPS, and traffic 21 vs 24 FPS. Total triangles: 4.9 M vs 4.2 M.

**Next.** An A/B run on an idle laptop is still needed. If the hostel gap persists, the next suspects are:
- the GTA kerbside parked cars, which are separate meshes;
- the 7-ELEVAPE extra meshes, which are not merged.

To switch the vehicles off: `?g5veh=0`.

**Known visual issues.**
- Painted-on clothes are skin-tight, with a jagged hem line at the waist.
- Eyebrows are still too pale.
- The Low-tier cars have coarser glass edges.
- Some info signs use the shop-sign treatment.

## Not done in this milestone (honest scope)

**Characters and NPC animation.** This is the next milestone. The current people are SDF-sculpted, skinned and IK-driven (`chars_*.js`, `anatomy*.js`). The highest-value free upgrade is in the asset proposal below.

**Lila's dachshund model.** It needs reference photos of Lila.

**The first-person / third-person camera bug.** This belongs to the gameplay agent. G5 changes no camera or avatar code.

**Ape Town plaza, Astro-9, Jungle Dub / Rave, the NYC timelines, Koh Tao architecture.** These come in the next milestones. The sign families for them are already in place.

## Asset status

The free CC0 packs below were downloaded after the owner's OK ("download the free character and animation pack, don't purchase anything"). Nothing was bought. The original proposal follows.

### Original proposal

| Pack | Price | License | Formats | Size | Use |
|---|---|---|---|---|---|
| Quaternius **Universal Animation Library** 1 + 2 | free Standard tier (Pro / Source are pay-what-you-want, about $10–15) | CC0 | glTF / FBX / OBJ | about 13 MB Standard (v1) | About 120 + 130 humanoid clips on one rig: walk, run, sit, swim, dance, interact. Retarget onto our rigs, or use them with the model below. |
| Quaternius **Ultimate Modular Women / Men** | free | CC0 | glTF / FBX / OBJ / Blend | small (low-poly) | Swappable head, torso, legs and feet parts with a humanoid rig; matches the animation library. |
| Kenney **Car Kit** | free | CC0 | glTF / FBX / OBJ | small | About 45 low-poly vehicles with separate wheels. Optional: G5's own fleet already covers the main types, so this is low priority. |
| Mixamo | free, needs the owner's Adobe account | Adobe terms (game use allowed) | FBX | — | Specific clips: DJing, playing instruments, drinking. Signing in needs the owner. |

**Browser impact.** All of these are low-poly GLB. Expect roughly 5–15 k triangles per character with one skinned draw call, and 1–3 ms per frame of skinning for about 20 animated NPCs on the Iris Xe laptop. Characters would use LOD: near characters skinned, far ones the existing instanced walkers.

Sources:
- [quaternius.com Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html)
- [quaternius.itch.io UAL](https://quaternius.itch.io/universal-animation-library)
- [UAL 2](https://quaternius.com/packs/universalanimationlibrary2.html)
- [Ultimate Modular Women](https://bazaar.blendernation.com/listing/ultimate-modular-women-pack/)
- [Kenney Car Kit](https://www.kenney.nl/assets/car-kit)
