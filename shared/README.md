# Apeverse shared content (`apeverse-shared/1`)

The browser game and Apeverse Desktop (Unreal Engine 5) share one content format, so a world, an NPC, a mission, a home or a shirt is written once.

- **Source of truth:** the browser game's data (`data/*.js`, `js/lw_*.js`, the world builders).
- **Exporter:** `tools/desktop/export_shared.mjs`.
  - It loads the game's own scripts (index.html order) in a Node sandbox, with the real Three.js r128 and a stubbed DOM.
  - It reads the live `AV` object and builds every world headlessly.
  - No browser, GPU or network is needed, and it never edits the browser sources.
- **Validator:** `tools/desktop/validate_shared.mjs` checks hashes, required fields and cross-references.
- **Consumer:** the Unreal module `ApeverseWorldData`.
  - `UApeSharedContentSubsystem` reads `manifest.json` and the catalogues.
  - `AApeWorldBlockoutActor` builds a world's block-out, colliders and markers from `worlds/<id>.json`.

```powershell
node tools/desktop/export_shared.mjs --worlds all
node tools/desktop/validate_shared.mjs
```

```powershell
node tools/desktop/test_shared.mjs
node tools/desktop/preview_world.mjs chiang_mai
```

- The export takes about 10 minutes for all 22 worlds on the Iris Xe laptop, using the CPU only. `--worlds chiang_mai,ape_town` takes about 1 minute.
- The validator must print `OK`.
- `test_shared.mjs` checks the Unreal coordinate conversion and the Chiang Mai slice facts.
- `preview_world.mjs` writes a top-view SVG of the block-out, in Unreal's frame, to `docs/desktop/`.
- Node 22 or newer is needed.
- The JSON Schema for world files is `shared/schema/apeverse-world-1.schema.json`.

## Files

| File | Contents |
|---|---|
| `manifest.json` | Format, source commit, counts, per-world results, sha256 of every file |
| `catalog/worlds.json` | 31 catalogue worlds (`playable` true for the 22 with a builder): name, identity, music, landmarks, art references |
| `catalog/npcs.json` | Every NPC: name, title, persona, colours, and sampled greet / bark / topic lines in English and Spanish. `{player}` replaces the player name. |
| `catalog/missions.json` | 211 missions: world, giver, category, repeatable, prerequisites, stages (`talk` / `go` / `event` / `item` …), rewards. `reward.money` is `"dynamic"` where the browser computes it at run time. |
| `catalog/items.json` | 615 consumables and objects (`n`, `cat`, `use`, `price`, `fx`, `model`, `col`) plus world pickups |
| `catalog/wardrobe.json` | Hair, beards, 115 tops (including the owner's brand prints), bottoms, shoes, hats, eyewear, neck, ears, backpacks, builds, outfit presets |
| `catalog/economy.json` | Homes (rent, price, area, starter), business units and upgrades, careers, vehicle kinds (speeds in m/s, acceleration, braking, turning), merch prices |
| `catalog/media.json` | Music playlists, films and placements. Metadata only: the media files are the owner's laptop-only files and are never copied. |
| `worlds/<id>.json` | `apeverse-world/1` superset (see below) |

## World file (`worlds/<id>.json`)

| Field | Meaning |
|---|---|
| `places[]` | Named landmarks `{id, name{en,es}, x, z, yaw}` (Chiang Mai: `hostel`, `gate`, `bazaar`, `blues`, `luang`, `river` …) |
| `arrivals` | Spawn points `{x, z, yaw}` keyed by arrival id |
| `colliders.boxes` | `[minX, maxX, minZ, maxZ]`: walls and building footprints, the browser's 2-D collision |
| `colliders.circles` | `[x, z, r]`: trees, posts, props |
| `roads` | `[x0, z0, x1, z1, width]` street segments (minimap and traffic) |
| `interactables[]` | Everything the player can press E on: `{x, z, r, label, npc, venue, inside}` |
| `npcSpawns[]` | Named NPCs and where they stand at load |
| `missions`, `homes` | Ids into the catalogues |
| `businesses[]` | Shop fronts `{name, kind, x, z, interactive, enterable}` |
| `surface` | Ground height grid `{origin:[x,z], step, rows[z][x]}` around the playable area |
| `blockout[]` | 2.5-D block-out `{min:[x,y,z], max:[x,y,z], color, measured}`: every collider footprint with a roof height and colour raycast from the real browser geometry. `measured: false` means no roof was hit and a default 3 m height is used. `texture` (optional) names the browser texture on a textured surface; then `color` is only its tint. |

## Coordinate frames

The browser frame is metres, right-handed, `+Y` up. Yaw 0 faces `−Z`, and forward is `(−sin yaw, 0, −cos yaw)`. A positive yaw turns left.

Unreal Engine is centimetres, left-handed, `+Z` up, with `+X` forward. The conversion is implemented once, in `FApeCoords` (`ApeverseWorldData/Public/ApeCoords.h`):

```
UE.X = −z × 100      UE.Y = x × 100      UE.Z = y × 100
UE yaw (degrees) = −yaw × 180 / π        (browser yaw 0 → UE yaw 0, facing +X)
collider [minX,maxX,minZ,maxZ] → UE X ∈ [−maxZ, −minZ]·100, Y ∈ [minX, maxX]·100
```

The axis swap has determinant −1, which is exactly the right-to-left-handed flip, so nothing is mirrored: the Giant Hostel stays on the same side of the street as in the browser.

## Rules

- Regenerate from the browser sources. Never hand-edit an export: the validator rejects edited files through their sha256.
- Bump the format (`apeverse-shared/2`) for breaking changes, and keep readers tolerant of unknown fields.
- Laptop-only media (films, the owner's music, illustrated maps) are referenced by path and never copied.
