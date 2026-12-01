# Apeverse 4.0: professional asset shopping list (DRAFT, nothing bought)

Nothing on this list has been bought. Prices are from memory and **must be checked on the store page before buying**. Every pack must allow use in a commercial game, in **both** the browser build (GLB) and the Unreal desktop build. Fab's standard license and KitBash3D's license allow this. Check any Unity-only (Asset Store EULA) pack again before buying it for the Unreal desktop build.

## Already integrated for free (CC0, no purchase)

| What | Source | Where |
|---|---|---|
| 34 street props: lamps, bins, benches, planters, café sets, crates, plants, utility boxes | Poly Haven, CC0 | `assets/models/polyhaven/` (fetched by `tools/assets/fetch_polyhaven.mjs`) |
| 6 photo-scanned surface textures: asphalt, paving, plaster, grass, roof tiles, cobbles | Poly Haven, CC0 | same folder, `textures/` |
| 2 realistic textured pedestrians (man, woman) with walk and run | grab3d, CC0 (3.2) | `assets/models/people/` |
| Palms, flowers, market stands and other stylised nature props | Quaternius, CC0 | `assets/models/quaternius/` |

## Priority order for paid packs (biggest visual gain first)

| # | Need | Best candidate (verify) | Approx. cost | Why |
|---|---|---|---|---|
| 1 | Realistic humans with faces, hands, hair and clothing, many variants, rigged | Reallusion Character Creator 4 + Headshot, with an export license for games | high (several hundred USD) | The biggest weakness is the primitive, SDF-sculpted people. CC4 exports rigged GLB/FBX with LODs and blendshapes. |
| 2 | Natural animations: walk, idle, sit, dance, play instruments, drive | Mixamo (free with an Adobe account) first; ActorCore packs for musicians and dancers | free, then mid | Mixamo covers 80 % for free. Signing in needs your Adobe account, so I can't do it for you. |
| 3 | Expressive apes and chimps (the Apeverse identity) | A commissioned rigged ape base mesh (ArtStation or Fab artist), sharing the CC4 skeleton | mid to high | No good free realistic ape exists. One base with fur cards and face blendshapes, tinted per character. |
| 4 | Realistic cars, scooters, motorbikes, bicycles, police car | Fab vehicle packs with interiors and LODs (several "city cars" packs; low-poly-realistic for the browser) | low to mid per pack | The current cars are procedural boxes. Needs doors, wheels and lights as separate nodes for the GTA systems. |
| 5 | Modular buildings, storefronts, balconies | KitBash3D city kits (e.g. a Mediterranean or European neo-classical kit), or Fab modular European city kits | mid to high | Facades with real depth, window frames and balconies. Needs decimation for the browser build. |
| 6 | Interiors: furniture, bar, kitchen, shop fittings | Poly Haven free furniture first (already supported by the pipeline), then a Fab "bar and restaurant" interior pack | free, then low | Accessible businesses (the 40 % goal) need believable interiors. |
| 7 | Musical instruments and stage gear | Fab instrument and DJ packs (guitars, drums, decks, amps, lights) | low | Stone Ape Band and Jungle Dub stages. |
| 8 | Vegetation (jungle, tropical, European parks) | Megascans plants through Fab; SpeedTree packs for the desktop build | low to mid | Ape Town's jungle, Chiang Mai and Koh Tao. |

## Pipeline rules (any new pack)
- Export to glTF 2.0 (`.glb`) from Blender at real scale (1 unit = 1 m), +Y up, with textures ≤ 1k (browser) and 2k–4k (desktop).
- Named materials and bones, so `js/gfx_forge.js` `F.dress()` and the GTA systems can find doors, wheels and lights.
- Browser LOD: an instanced near model plus zero-scaled far instances (see `js/v4_dress.js`). Desktop: the full-detail original.
- Record every file's license in a `LICENSES.md` next to it, as `assets/models/polyhaven/LICENSES.md` does.
