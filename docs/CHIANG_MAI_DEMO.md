# Apeverse 3.1: Chiang Mai demo walk (branch `apeverse-3.1-chiangmai-demo`, port 8105)

Cut from `apeverse-3.0-babylon-exp` at 225e192. 8101 (classic) and 8103 (3.0 Babylon) are untouched.

## Start it

1. Serve: `powershell -ExecutionPolicy Bypass -File tools\serve.ps1 -Port 8105 -NoBrowser -Root "<this folder>"`
2. Open http://localhost:8105 and press **🌆 Chiang Mai tour (demo)** on the title screen.

The tour:
- uses its own save key, `apeverse_demo_cm`, so the normal save on 8105 and the saves on 8101 / 8103 are never touched; the previous demo save is kept as `_prev`;
- starts on Medium at 18:15, on a slower demo clock (30 game minutes per real minute), so evening arrives during the walk;
- puts you just outside Giant Hostel's door, facing Big Blues across Moon Muang Rd;
- shows a route card with seven stops.

Controls:
- WASD: move;
- Shift: run;
- E: talk / use;
- T: city map;
- G: missions;
- C: third person;
- Z: phone;
- F3: FPS;
- P: portal pipe;
- Esc: menu / release mouse.

## What changed

**Map** (`js/world_chiang_mai.js`):
- Two new connected blocks east of Tha Phae Gate: Chang Khlan Rd (x153, north-south) and Loi Kroh Rd (z50, east-west).
- Both new roads have shophouses on both sides and street-name signs.
- The new streets feed the painted ground, the minimap and GPS (`mapRoads`), the collisions and the walk graph together.
- Zebra crossings on:
  - Moon Muang at the hostel door;
  - the moat road by the gate;
  - the ring road;
  - Chang Khlan.

**Graphics:**
- Giant Hostel has a pink frontage: pink render, deeper pink plinth and fascia.
- Big Blues has a lit stage, visible from the street: a truss, four colour cans, soft beams and colour pools. The colours drift slowly and never flash, and stay still with reduced motion.
- Loi Kroh has neon bar names and festoon bulbs.
- Babylon fixes:
  - glow is now limited to small coloured neon (this removed the white haze);
  - transparent shader effects are no longer mirrored as opaque.

**Street life:**
- Nuni finishes her pool game at 19:30, with a bark, and goes out to the terrace.
- Steve walks over to Big Blues to listen from 19:00.
- Four hostel guests (Jonas, Mai, Lea, Tom) cross to Big Blues for the band and go home after 23:30.

**Traffic** (`js/city_life.js`, generic, so any city can opt in):
- `crossings` + `walkers` options.
- Vehicles slow down near a zebra and stop while the player or a walker is on it.
- They queue behind each other using the existing gap rule.
- Side-street traffic keeps left.

**Mission "Soundcheck at Big Blues"** (`js/cm_soundcheck.js`):
- Nuni offers it; you can ask for directions or say you'll come back to it.
- Steve is at the Tha Phae Gate busker stage.
- He walks back with you using `AV.escort`, a generic helper that follows you, waits and calls out, and catches up.
- At Big Blues the stage lights come up and the band plays for about 14 seconds.
- Then tell Nuni. She remembers it afterwards with a bark, and it can be completed once.
- It is saved at every stage and resumes after a load or after travelling.
- During the mission, E on Steve / Nuni goes straight into the mission talk.

**Interaction** (`js/core.js`, all worlds): E now prefers the thing you are facing over the merely nearest one. Previously, on the crowded terrace E opened the job board instead of Nuni.

**Clock** (`js/core.js`): the clock rate is per save (`S.clock`, default 2 game minutes per second). Only the demo save sets 0.5.

## Tested on this laptop (headed Chrome, real GPU, `tools/tests/suite_cm_tour.js`)

Result: **41 / 41** (run 6, 2026-11-30).

The suite walks by holding W and steering. It never sets the position.

- The tour button leads to the demo save at the hostel door, facing Big Blues. The frame is not black or white.
- Walk in to Nuni, take the mission, ask for directions, accept. The save holds `cm_soundcheck` at stage 1.
- Walk from the hostel to Tha Phae Gate: 184 m in 47.5 s with no stuck points. Steve is there; talk to him.
- Walk back with Steve. He averages 5.6 m behind (max 7.8 m). The soundcheck starts and the stage lights come on.
- Tell Nuni. The mission completes, is no longer offered, and Nuni's memory flag is set.
- Hostel to the ring-road zebra, then stand on it for 25 s: 66 stop events, 104 stopped samples, 0 overlapping vehicles.
- Walk on to the Night Bazaar (64 m), then the Loi Kroh corner. The frames render.
- Travel to Ape Town and back. Both render, the mission is still done, and there are no JS errors.

Earlier runs found these problems, all now fixed:
- E picked the pool-table wager instead of Nuni;
- the job board beat Nuni on the terrace;
- the clock was too fast for a 5-minute walk;
- the escort was too slow.

Two runs broke because the laptop was saturated by other agents' jobs (a world export, another test suite). They were not game errors.

## Frame rate at the hostel door (Iris Xe laptop, headed Chrome, Medium on both renderers, same viewpoint)

`tools/tests/suite_cm_fps.js`, 3 rounds, alternating which build goes first, 20 s apart:

| Build | Runs (median FPS) |
|---|---|
| Old 3.0 (8103 copy) | 35, 31, (third run timed out: laptop busy) |
| New 3.1 (8105 copy) | 20, 37, 21 |

The spread inside each build (20 to 37) is as large as the gap between them. Other agents were running GPU jobs on the laptop in between. So there is **no clear evidence the new build is slower**, but no proof it isn't either.

During the full tour run the HUD showed 34–38 FPS at Big Blues and the ring road. The suite's hostel-door median was 29.

An in-page A/B test, toggling the new stage rig, guests and side traffic, could not finish: Chrome dropped the WebGL context twice under GPU memory pressure.

To cope with that, `cm_tour.js` now resumes the tour save automatically after a context-loss reload. This was verified with a forced `WEBGL_lose_context`.

## Still to do

- Re-measure FPS on a quiet laptop (no other agents running).

- Hostel / Big Blues interiors are still the old low-detail meshes.
- Characters are still the simple ape bodies.
- Only Chiang Mai uses crossings and escort. Other cities can opt in with `crossings` / `walkers` in `CY.traffic` and with `AV.escort`.
- No traffic lights yet; crossings are zebra-only.
- The 7-Eleven-style store on Tha Phae Rd shows the real brand's look. Rename it before any public release.
