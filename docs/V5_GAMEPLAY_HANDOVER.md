# Apeverse 5.0 Gameplay & Interactivity: milestone 1 handover

- **Branch:** `apeverse-5.0-gameplay`, based on master `apeverse-4.0-master` `24792c4`.
- **Worktree:** `C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-5.0-gameplay-wt`
- **Dev server:** http://localhost:8119 (`node tools/serve.mjs --port 8119`).
- **Not merged** into master or `main`. Ports 8115 (master), 8101/8103/8105/8107/8109/8111 and the other agents' worktrees were not touched.
- **Other 5.0 agent:** the world-building agent works in `apeverse-5.0-wt` (branch `apeverse-5.0-world-expansion`, `x50_*` files). That is a different folder.

## What milestone 1 delivers

| # | Owner's request | What was built |
|---|---|---|
| 1 | Camera bug: full body **and** first-person hands visible at the same time (also floating in Club Graviton) | **`js/v5_camera.js`**. See details below the table. |
| 2 | Lila: "found something" but unclear what or where | **`js/v4_lila.js`**, discovery rewritten. See details below the table. |
| 3 | More spontaneous NPC offers; decline, postpone, accept later; not too many interruptions | **`js/v5_opps.js`**. See details below the table. |
| 4 | Reusable navigation: searchable businesses, landmarks, missions; Lila's finds on the map | **`js/v5_find.js`**: 🔍 Find (`/`, the 🔍 button on the T map, or the phone app). See details below the table. |
| 4 | Every item: name, icon, description, price, what it does | **`js/v5_items.js`**: `AV.itemInfo(id)` builds a card from the item's own data. See details below the table. |

### 1. Camera modes (`js/v5_camera.js`)
- **Viewmodel layer:** everything hanging off the camera goes on render layer 5: the held item and hand, the punch fist, the Portal Pipe, the basketball, the scooter handlebars and the smoke. The camera only sees layer 5 in first person. Objects added to the camera later are tagged automatically.
- **Never both:** if any system puts the camera at your eyes while third person is on (rides, metro pod, Ferris wheel, swimming bob), the avatar hides and the hands come back.
- **C switches the camera.** Y is the garage and V is punch.
- **Zero gravity:** C no longer also sinks you there. Sinking is Ctrl or the Sink button (`core.js`, and the Club Graviton hint text in `world_astro9.js`).
- **Settings (O):** a "Camera" choice, remembered in `S.set.cam`. The controls guide lists "C camera (1st / 3rd person)".

### 2. Lila's discoveries (`js/v4_lila.js`)
- **Alert:** she stops and points her nose at the find. A small card (not modal) names it, with its category, distance and direction ("…· 32 m to your left").
- **Your choice:** E (on Lila) or **Follow her**; **Later**; **Not now**. Ignoring the card = Later.
- **Lead:** she follows a real route (`AV.path.route`). She stops, looks back and barks if you fall behind. A soft paw beacon floats over the spot, and an optional GPS marker is set.
- **Arrival:** a card names the place and gives its **own action button** (talk, enter, play), plus "Good girl!" (a treat).
- **Saved sniffs:** kept in `S.lila.later` (12 max). They appear in her menu, in 🔍 Find and as 🐾 on the map; "Take me there" makes her lead you.
- **Fewer interruptions:**
  - Her menu sets how often she sniffs on her own (often / sometimes / only when I ask) and turns the GPS marker on or off.
  - Two "Not now" in a row switch her to "only when I ask".
- **More dog behaviour:** she trots over to say hello to someone near you while you stand around, sometimes gets zoomies after a treat, and points her head at what she found.
- **Kept:** treats, petting, fetch and sit, the `lila_found` / `lila_pet` / `lila_fetch` mission events, following through portals and riding along. Lucy stays an optional ApePhone purchase.

### 3. Offers and street jobs (`js/v5_opps.js`)
- **`AV.interrupt`: one shared interruption budget** for Lila's scents, social.js strangers and the new offers.
  - At least 75 s between interruptions, and none in the first 25 s after arrival.
  - None while a panel, activity, vehicle or the guided demo is busy.
  - Each "no thanks" in a row doubles the gap; accepting resets it.
- **Settings:** "Quiet exploring" (nobody interrupts unasked).
- **Street offers:** a passer-by from the crowd **really walks up** to you. A card shows their line, the job and the pay. **Accept (E) / Later / No thanks.** Ignoring = Later. "No thanks" has no consequence.
- **Reusable templates** for every current and future world. They only read `W.places`, `W.T` shops and the crowd:
  - delivery: you carry a 📦 parcel item;
  - lost and found: Lila leads you to it, then you give it back to the owner;
  - a photo for their blog: E at the 📷 spot;
  - "bring me something to eat": any food or drink in your bag; you are paid back plus a fee;
  - a pointer to a real mission giver nearby.
- **The person remembers:** a completed job gives social.js relationship +2, and next time the card says "your friend". Templates offered recently are picked less often, and the same person never asks twice on the same day.
- **📋 Offers phone app:**
  - the active job, which you can drop;
  - saved offers (kept 3 in-game days), which you can accept now or forget;
  - a switch for "People may come up to me with offers".
- **Saves:** the active job is in `S.gig`, with an objective chip and a GPS marker; saved offers are in `S.opps`.

### 4. Find (`js/v5_find.js`)
- **One search list with category chips** (All / Missions / Shops & food / Things to do / Places / People / Saved). It covers:
  - every business, service and activity point in the world;
  - named places, marked "not visited yet";
  - residents;
  - missions on offer and your tracked objective;
  - Lila's saved sniffs and saved offers.
- **Rows** show the distance and a 📍 Route button (the existing minimap GPS route and arrival). Enter routes to the first hit.
- **Map markers:** `MM.extra` is chained after `lw_missions` to show 🐾 saved sniffs and the active street-job step.

### 5. Item cards (`js/v5_items.js`)
- `AV.itemInfo(id)` builds the card from the item's own data (`n`, `ic`, `cat`, `use`, `fx`, `price`, `say`, `keep`, `adult`, plus the new optional `desc` and `fx` text).
- **Backpack:** an ⓘ on every item.
- **Shops:** any shop button carrying `data-i`, `data-i2`, `data-buy` or `data-u` gets the full text as a hover tooltip; Buy buttons also get an ⓘ. This works whichever module built the shop.
- **Adult items** are labelled "adults only · fictional". The effect adjustments (intensity, duration, reduced motion, X to clear) stay in the backpack.

## Changed files

| File | Kind | Note |
|---|---|---|
| `js/v5_camera.js`, `js/v5_opps.js`, `js/v5_find.js`, `js/v5_items.js` | new (owned by this agent) | All hook in through `AV.onWorldEnter`, `AV.frameFns`, `AV.keymap`, `AV.toggleSettings` and `AV.phone.APPS`, chaining the previous handler |
| `js/v4_lila.js` | owned by this agent (from 4.0) | discovery flow, behaviours, menu |
| `js/core.js` | shared, 3 lines | zero-G sink is Ctrl, not C; controls line adds "C camera"; Spanish toast |
| `js/world_astro9.js` | shared, 1 line | Club Graviton hint text: Ctrl sinks, C = camera |
| `index.html` | shared | the 4 `v5_*` scripts before `main.js` (the likely merge spot with the world agent) |
| `tools/tests/suite_v5_m1.js` | new | milestone 1 test |
| `tools/tests/suite_v4_lila.js`, `suite_v4_apetown.js` | updated | the player now follows Lila to the find (the new lead flow) |

**Shared APIs used (please keep them):**
- `AV.LW.avatar` / `LW.toggleTP` (`lw_onboard.js`) and `AV.g4cam` (`g4_camera.js`).
- `AV.minimap.setDest`, `clearDest`, `extra`, `places`, `atlas`; `AV.path.route`.
- `AV.social.trigger` (wrapped) and the being targets `t.being` (`b.h`, `b.tg`, `b.target`, `b.play`).
- `AV.mis.defs`, `available`, `mapMarks`.
- `AV.bag.add`, `remove`, `equip`; `AV.ITEMS`; `AV.cons.spec`; `AV.txn`.

**New save keys** (all optional; old saves load unchanged): `S.set.cam`, `S.set.v5quiet`, `S.set.noOffers`, `S.lila.later`, `S.lila.freq`, `S.lila.marker`, `S.lila.noStreak`, `S.opps`, `S.gig`, `S.v5`.

## For the other agents
- **World-building:** the street-job templates use your `W.places` and shop `W.T` labels. Clear shop labels ("Buy", "Menu", "Café"…) make them show under 🛍️ in Find and in delivery jobs. Pedestrian density and Pineapple Express stock are yours, as the owner asked.
- **Graphics:** layer 5 is now "first-person viewmodel". Please don't use it for anything else. The Babylon renderer (`?engine=babylon`) ignores Three layers, so there the viewmodel hiding does not apply yet; the default Three renderer is covered.

## Tests (headless, through the shared GPU lock, below-normal priority, Iris Xe laptop)

| Suite | Result | Notes |
|---|---|---|
| `suite_v5_m1` (new) | **55/55** (run 3) | camera FP/TP, never both; Lila alert → later → lead → arrival; offer walk-up → delivery paid; Later → 📋 Offers → photo job; No thanks → no cost, longer gap; 🔍 Find → GPS; item cards. Run 2: 53/54 (the 1 failure was the test reading another module's label without a guard; fixed) |
| `suite_v4_lila` (updated for the lead flow) | **27/27** | |
| `suite_v4_apetown` (updated for the lead flow) | **27/27** | the Lila's Nose chain still works with the new discovery |
| `suite_v4_lucy` | **37/37** | the guided demo still works with the new discovery and offers |

The screenshots are in `docs/shots_v5/`.

## Known limitations (milestone 1)
- In third person, a held item is not shown in the avatar's hand (it is hidden, never floating). Proper held-item attachment on the avatar is for the next milestone.
- Babylon renderer: viewmodel hiding not applied (see above).
- Offers need a crowd (`W.T` beings). Worlds without a crowd get no walk-up offers yet. Ape Town residents still use their own `lw_life` invitations.
- Lila leads along the pathfinding route, but in very dense interiors she can still hop to the target after being stuck for 2.5 s (as in 4.0).
