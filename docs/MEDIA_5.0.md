# Apeverse 5.0 Media: milestone 1 (music, cinema, video everywhere)

- **Branch:** `apeverse-5.0-media`, from the 4.0 master integration commit `24792c4`.
- **Worktree:** `C:\Users\Alejo\Downloads\ape multiverse 1\apeverse-media-wt`
- **Dev server:** http://localhost:8112
  - Port 8117 was taken by the world-expansion agent; 8101, 8103, 8115 and the other playable builds are untouched.
  - To restart it: `Start-Process node -ArgumentList 'tools/serve.mjs','--port','8112' -WindowStyle Hidden` from the worktree.
- **Not merged anywhere.** For the master integration agent: see "Integration" below.

## 1. Media library (owner's `Desktop\apeverse`)

| | |
|---|---|
| Location | `C:\Users\Alejo\Desktop\apeverse` (the real Desktop; not OneDrive-redirected) |
| Size | 130 files, 15.35 GB |
| Formats | 120 mp4, 6 wav, 1 mp3, 3 desktop.ini |
| Reaches the game via | `node tools/link_local_assets.mjs --library` |

- **How the link works:** every file is **hard-linked** into `assets/library/...`. Same bytes, zero extra space; the originals are never touched.
  - `assets/library/` is gitignored.
  - Use `--library "<path>"`, or the `APEVERSE_MEDIA` env var, if the folder moves.
  - If the owner adds files, run the command again.
- **Existing local assets:** the master checkout's films, paintings, maps, models and music were linked the same way, with `--from "<master checkout>"`: 345 files.

**Catalogue:** `node tools/media_catalog.mjs` writes:
- `data/media_catalog.js`: `AV.CATALOG`, metadata only, committed;
- `docs/MEDIA_CATALOG_5.0.md`: the human-readable table.

It reads the MP4/WAV/MP3 headers directly (no ffmpeg) for:
- duration, resolution and codecs;
- whether the moov box sits at the start or end (streaming);
- duplicates, by size plus a hash of the first and last MB;
- suggested placements, playback status and rights flags.

The owner can override any entry in `data/media_overrides.json`, by id (e.g. `"hidden": true`).

| Kind | Files | Notes |
|---|---|---|
| film | 4 | The Last Classic Bangers full movie **1:01:36**, Alejo Dreamlife short film 16:11, Emilia travel trailer 4:51, Veo car race 1:30 |
| episode (Star Bros) | 5 | Trailer 0:15, Ep 1 14:31, Ep 2 Vienna 2000s 4:51, Ep 4 2026 4:25, "meet the ZtonedApe band" 11:40. **No episode 3 in the folder.** |
| film_chapter | 28 | the existing LCB chapters (`assets/media/films/lcb_*`) |
| music_video | 37 | 28 ZtonedApe videos in `ztonedape new music`; 19 of them are the same files as the existing `mv_*` (hard links). Also 3 other music videos and 6 originals. |
| music_art | 37 | 29 short music-art loops + the 8 living paintings |
| advert / promo | 51 | Weed Flavourz: 8 adverts, **exact duplicates** of the living paintings (kept, not deleted). Also 25 promos and 16 song promos. |
| dj_set | 7 | V2 scratch set 19:35, Serato 134 1:55:54, house mega-mix part 1 1:42:51, part 2 1:57:55, "it a Hype ting" 1:09:28, reggae dub mix 1:22:47, "wake n bake" set 47:59 |
| track | 24 | the existing playlists (Jungle Dub album, Chiang Mai, Stone Ape Band) |

- **Formats:**
  - every video is H.264/AAC, and none is HEVC: all play in Chrome and Edge;
  - 124 files keep their index (moov) at the END. They still play over the local range server, with a slower start. A faststart re-mux would fix that, but is optional and has not been done.
- **Duplicates:** 9 groups of exact duplicates (the 8 Weed Flavourz adverts and 1 more). Near-versions are marked too, e.g. "Credits Rule" HQ vs LQ, and the cow abduction loops. **Nothing was deleted.**
- **Rights flags** (none block the private build; see the catalogue):
  - DJ mixes of third-party records need licences;
  - a "What a Wonderful World" cover;
  - Power Rangers material;
  - parody adverts of real brands;
  - promos for real businesses or people (2 Red Bar CNX, THC rooftop bar, Patong ganja shop, …);
  - personal greetings for named people. These are **never placed in public worlds**.
- **Serato V2:** correct. The game's `assets/music/og_turntablists/serato_recording_22.mp3` is the **same file on disk** as `Desktop\apeverse\apeverse music\hip hop mix\scratch mix\Serato_Recording_22_V2.mp3` (19:35). The master agent had already fixed the V1 link.
- **Jungle Dub album:** untouched. Same playlist, same files and spatial set.

## 2. What was built

| File | What |
|---|---|
| `js/m5_core.js` | output leveller + master volume, video bus, saved mute, **sound badge**, settings sliders, **priority mixer**, library playlists, no immediate repeats |
| `js/m5_screens.js` | continuous video screens: shared decoder pool, visibility, LOD, timeline memory, portal release |
| `js/m5_cinema.js` | box office, schedules, tickets, seat map, full films, progress, fullscreen; takes over every existing cinema screen |
| `js/m5_places.js` | Pineapple Express DJ screen; Nuni's white walls, TV and karaoke; billboards in Ape Town, Amsterdam, Chiang Mai, Astro-9; placement API |
| `js/m5_guide.js` | Entertainment Guide (F2 / 🎶): now and later, search, style and type filters, travel + GPS route |
| `tools/link_local_assets.mjs` | hard-links local-only media into a checkout (never copies) |
| `tools/media_catalog.mjs` | the catalogue generator |
| `tools/tests/suite_m5.js` | headless milestone suite |

Small edits to shared files:
- `js/audio.js` and `js/audio2.js`: the fixed music factor `.55` is now `A.MUSIC_GAIN` (3 places).
- `js/og_turntablists.js`: a `yieldTo` hook, and the beat comes from the measured tempo map.
- `index.html`: 6 script tags.
- `.gitignore`: `assets/library/`.

### Sound: why it was quiet, and what changed
- **Measured cause 1:** music ran at `0.55 × music volume` (0.44 by default), then lost more through distance attenuation (bed 0.3).
  - Music now runs at `0.8 ×`.
  - A gentle leveller (compressor, −20 dB threshold, 3:1, +2.6 dB makeup) brings quiet masters up.
  - A limiter stops the loud WAV DJ sets from clipping.
- **Likely cause 2 (Club Graviton):**
  - The DJ booth's **MASTER fader is the global music volume** (`lw_dj.js` writes `S.set.vm`), and it is saved. One pull-down in the booth leaves every world quiet.
  - **M** mutes everything, with only a 2-second toast and no saved state.
  - Now a **badge at the top** says "Sound muted - press M or click", "Music is off", "Music volume 8% - click to restore", or "Click to enable sound" (browser autoplay lock). Clicking it fixes the problem.
  - Mute is saved and restored with a reminder.
  - The club's audio system itself was not broken.
- **Settings (O):** new Master and Video & cinema sliders, a Mute checkbox and "Reset levels". These sit alongside the existing Music, Effects, Ambience and Voices controls. All are saved.
- **Recovery:** the audio context resumes after tab switches, device changes and a click, if the browser suspended it.

### Priority mixer (`AV.m5.mix`)
- **Sources:** each declares where it is, its full-level distance, its silent distance and its priority:
  - film: prio 5, 12–30 m+;
  - bar TV: 1.4, 2.5–8 m;
  - cinema loop: 1.2;
  - record-shop screen: 1.1;
  - karaoke: overrides everything.
- **Choosing:** the strongest source takes the sound.
- **Hysteresis:** a challenger needs 1.3× the score, plus 0.08, held for 0.7 s, so standing between two venues does not flap.
- **Fades:** 0.45 s in and 0.6 s out.
- **Competing music fades under it:** the world track and the 4.1 venue sets (through the existing duck), and OG Turntablists venues (through `yieldTo`).
- **Ambience stays.** Leaving brings the old music back.
- **Portal travel:** releases every source and video of the old world.

### Continuous video screens
- **Playback:** a screen plays whenever it is **visible**: in front of it, inside the camera frustum, and within its range (up to 140–200 m). It does not wait until you stand next to it.
- **Decoders:** one `<video>` per **file**, shared by every screen showing it. The cap is 5 on desktop and 2 on phones. A screen over the cap switches to something already decoding; failing that, it shows a shared animated "APEVERSE TV" card.
- **Texture uploads, by distance:** every frame under 18 m, about 15 fps under 40 m, about 6 fps under 80 m, about 3 fps beyond.
  - HD files beyond 40 m upload a 384-px downscale instead of 1080p.
- **Loading and memory:**
  - Lazy: preload is "metadata", and nothing loads until a screen is visible.
  - A video unused for 4 s is released.
  - A short loop resumes where it *would* be if it had kept playing; a long item resumes where it stopped (saved in `S.m5.vmem`).
- **Audio:** only from the screen the mixer picks; every other screen is muted.
- **Not done:** no file was transcoded; there was no need, since all files are H.264.

### Cinema
- **Venues:** every existing cinema screen becomes a venue:
  - Ape Town Outdoor Cinema: outdoor, 3 evening shows;
  - Cinema 9 · Art Avenue (Astro-9): alien, 5 shows;
  - Jungle Cinema: arthouse;
  - Cine Gran Vía: traditional;
  - Karlsplatz Summer Cinema: outdoor;
  - the Madrid flat TV: home, free, includes the music videos.
- **Watching:**
  - Between shows the screen keeps moving: trailers and music videos.
  - The box office lists the films, Star Bros (episode 3 marked as missing), the LCB chapters and today's screenings.
  - A Star Bros premiere runs every third day.
  - The ticket goes on the in-game account (6–20 ¢). The seat map has a few seats taken; the chosen seat moves you there, facing the screen.
  - The **complete** film plays on the big screen with its sound.
  - Controls: Space pause, ←/→ ±10 s, F fullscreen, Esc leave, or the on-screen bar.
- **Progress:** saved every 5 s, on pause and on leaving. Walking away pauses and saves. Next time the box office offers "Continue at mm:ss"; watched films get a ✓.
- **Club Graviton:** the screen near Club Graviton ("CINEMA 9 · ASTRO-9") is now a **club wall**: music videos and animation only, and its kiosk picks what plays. Full films are at Cinema 9 · Art Avenue.

### Venues
- **Pineapple Express:** a 4.4 × 2.5 m screen between the speaker stacks, behind the booth, playing music videos and psychedelic loops.
  - It is silent: the venue's DJ set stays in charge.
  - Tonight's event moved from the hidden back-wall banner to a caption strip on the screen.
  - Nothing of the venue was removed.
- **Nuni's bar:**
  - White inside walls, as **panels in front of** the dark paint. The city builder's `w41_cm.js` is unchanged.
  - A 3.2 m TV on the left wall above the sofa plays ZtonedApe music videos **with sound** inside the bar; the mixer wins over the bar's background set.
  - **Karaoke** (the 4.1 rhythm game) now also offers every ZtonedApe song, using the music video's audio.
  - While singing, the TV shows that song's **own music video**, muted and synced to the karaoke audio, or animated karaoke bars for songs without video.
  - Karaoke beats every other music: OG venues yield and screen sound is off. Afterwards the TV returns to music videos.
- **Billboards:** placed near named places on free ground, facing the place:
  - Ape Town: market / gateway, Lotus stage, gallery;
  - Amsterdam: Damrak, Dam, Groove Dealers Platen (a music-video screen **with sound**), Centraal (transit screen);
  - Chiang Mai: a Tha Phae portrait board;
  - Astro-9: hovering holo-screens at Spiral Plaza and the Bazaar.
  - Portrait promos get portrait boards.
- **Music everywhere:**
  - **Playlists:** the long recordings are now playlists:
    - House Nation (3 sets);
    - Roots Dub FM;
    - Hip-Hop 134;
    - Wake n Bake (experimental);
    - ZtonedApe Radio (song audio of 26 videos);
    - Jazz-hop & chants;
    - Psychedelic grooves.
  - **4.1 nights:** they fill the 4.1 genre nights that were procedural: house, electronic, psychedelic, jazz, plus more hip-hop.
  - **Car radio:** each playlist is also a car-radio station; TURNTABLISM FM is kept.
  - **Shuffle:** shuffle lists avoid repeating the last few tracks.
- **Tempo:** the V2 scratch set's tempo is **measured** in 30-s windows (`data/ogt_tempo.js`). OG Turntablists beats now follow that map instead of a constant 89 BPM.

### Entertainment Guide (F2 or the 🎶 button)
- **Contents:**
  - every 4.1 venue's night (genre, open now / later); hidden venues appear only once found;
  - the OG Turntablists' club, block party and rooftop sets;
  - today's cinema screenings in every cinema world;
  - the music-video screens in the current world.
- **Finding things:** search text, plus style chips (hip-hop, dub & reggae, house & electronic, jazz, lo-fi, psychedelic, thai, funk & soul, cinema, music videos) and type chips.
- **Go / Travel:** sets a minimap GPS route, or travels to the world first and routes after arrival. This is the fix for the hard-to-find Amsterdam block party.

## 3. Tests

- **Suite:** `tools/tests/suite_m5.js`, run headless through `gpu_queue.ps1` (SwiftShader, below-normal priority, test port 8124).
- **Final full run: 60 / 60 passed.** Report in `docs/shots_media5/results_full.md`.
- **Chiang Mai re-check after the reserved-plot fix: all passed** (`docs/shots_media5/results_chiangmai_recheck.md`). This was not re-run as a full suite: the fix only affects Chiang Mai.
- **Screenshots:** `docs/shots_media5/`, all reviewed by eye.

| Area | Result |
|---|---|
| Library | catalogue 193 entries; library film reachable with range requests; 8 playlists from the library (house 3, dub mix 1, hip-hop mix 1, experimental 1, ZtonedApe 26, jazz-hop 6, psychedelic 11, xmas 1) |
| V2 tempo | decoded 1174.5 s; 77 windows; 74-108 BPM (median-smoothed mean 90). It is not constant. |
| Volume | music −8.6 dBFS peak at the Ape Town arrival (after the leveller); mute → silent plus badge and saved; low music volume → badge, and a click restores 80 %; Master / Video / Mute in settings |
| Billboards | Ape Town: 3 placed, live at 32 m (not only up close). Screenshot: the Oktavia promo near Finca Snacks. |
| Cinema | trailer loop moving before any ticket; box office lists the full movie and Star Bros; ticket paid; seat → the **full film plays on the big screen**, the film owns the sound (−11.3 dBFS); seeks to 30:00, pause, progress saved, resume at the saved time, fullscreen view, back to the loop |
| Pineapple Express | screen behind the booth plays music videos; the venue music stays in charge |
| Nuni's bar | white walls; the TV plays with sound inside the bar (mixer dominant); 31 karaoke songs; karaoke takes over (OG venues yield, TV sound off), then hands back. The kiosk and 7-ELEVAPE stores are no longer inside the bar (kiosk at (36, 64), 5 stores elsewhere). |
| Club Graviton | the wall plays only music videos and animation; videos of the old world released after travel |
| Guide | hip-hop filter lists the 3 OG venues; cinema screenings listed; "Travel" to the Amsterdam block party → arrives, with the GPS route "Ferry, then Wharf Block Party" |
| Performance | at most 5 decoders; videos created/released 9/9 over the run (portal release works); about 75 rate-limited texture uploads |
| JS errors | none |

**FPS:** the runs are software-rendered (1-2 FPS) and say nothing about speed. **The Iris Xe laptop has not been measured yet**; next step: `run_tests.ps1 -Gpu` with a screen-heavy walk.

**Bugs found and fixed along the way:**
- **Videos stuck at "loading":** the browser allows 6 HTTP/1.1 connections per host, and every playing video held an open-ended range response. Both local servers (`tools/serve.ps1`, `tools/tests/run_tests.mjs` → `serve.mjs`) now answer `bytes=N-` with 8 MB chunks. **This also matters for the master build's server.**
- **Kiosk and stores inside Nuni's bar** (existing bug): the ApeMart Express roll-out kiosk and a 7-ELEVAPE store were placed by world-enter hooks that ran before the 4.1 hook declared its reserved plots. `w41_kit.js` now applies `W41.noLotEarly` (defined in `w41_cm.js`) **before** the rest of the enter chain.
- **G4 textured the white wall panels as old plaster:** they now use their own material with `userData.g4skip`.

## 4. Integration

**READY FOR 5.0 MASTER INTEGRATION.**
- **Branch:** `apeverse-5.0-media`, pushed. Base: master 4.0 `24792c4`.
- **Play:** http://localhost:8112

**Trial merges** (`git merge-tree`, in memory, 2026-12-01; no other worktree touched):

| Branch (tip) | Conflicts | Resolution |
|---|---|---|
| `apeverse-5.0-gameplay` (`78c950f`) | `index.html` | adjacent new script tags: keep all (theirs: v5_camera, v5_opps, v5_find, v5_items; mine: m5_core, m5_screens, m5_cinema, m5_places, m5_guide; plus data/media_catalog.js and data/ogt_tempo.js) |
| `apeverse-5.0-world-expansion` (`fff73fa`) | `index.html` | the same: keep all (x50_apetown, x50_live, x50_map + mine) |
| `apeverse-5.0-graphics` (`b071bb0`) | `.gitignore`, `docs/ROADMAP_AND_PROGRESS.md`, `index.html` | append conflicts: keep both sides |

- **No other branch edits the code this milestone touches:**
  - `audio*.js`, `media.js`, `og_turntablists.js`, `w41_kit.js` / `w41_cm.js`;
  - `brand_district.js`, `lw_stores.js`, `lw_dj.js`;
  - `serve.ps1` / `run_tests.mjs`.
- **Gameplay** changes `core.js`: C is now the camera key, and the zero-g sink moves to Ctrl. My cinema keys (Space, ←/→, F, Esc) apply only while seated, so they don't clash.
- **World expansion** enlarges Ape Town (Greater Ape Town). My Ape Town billboards find their spots at runtime near named places, so they adapt. Re-check the screenshots after the merge.
- **After merging, run once:**
  - `node tools/link_local_assets.mjs --library`;
  - `suite_m5.js` (about 25 min headless).
- **Shared files touched:**
  - `js/audio.js` and `js/audio2.js`: 3 one-token edits;
  - `js/og_turntablists.js`: the yieldTo hook and the tempo map; `data/ogt_tempo.js` is new;
  - `js/w41_kit.js` and `js/w41_cm.js` (4.1, city builder): reserved plots applied early, 3 lines;
  - `tools/serve.ps1` and `tools/tests/run_tests.mjs`: 8 MB range chunks;
  - `index.html`: script tags after `w41_cm.js`, and `data/media_catalog.js` after `data/films.js`;
  - `.gitignore`.
- **Other 5.0 agents** (read-only check, 2026-12-01; none has committed yet):
  - gameplay edits `index.html`, `core.js` and `world_astro9.js`;
  - graphics edits `index.html`.
  - Expect only a trivial `index.html` script-tag conflict: keep all tags.
- **Local media in the integration checkout:**
  - `node tools/link_local_assets.mjs --library`: the Desktop library;
  - `node tools/link_local_assets.mjs --from "<a checkout with assets>"`: the older films, music, maps and models.
  - Both make hard links on the same drive and never copy.
  - Without them the game still runs: screens show the animated card, the box office says the films are not on this machine, and the playlists fall back to the procedural music.
- **For the city-building agent:**
  - `AV.m5.places.add(worldId, { near: /place/ | at: {x, z, rotY}, kind, pool, w, y, port, audio })` places a screen.
  - Please reserve spots for: record shops, galleries, museum walls, metro screens, bus stops.
  - **Ape Town outdoor cinema:** a shop obstructs the screen (owner's report). Its plot needs moving; that's not my file.
  - Nuni's bar name is still to be confirmed.
- **For the gameplay agent:** DJ missions and rewards; "perform a set" at venues; the cinema-going missions (`AV.m5.cine.stats`, `S.m5.watched`).

## 5. Not done yet (next milestones)
- Two-deck DJ interface (jog wheels, waveforms, cue, EQ, tempo).
- Venues in the remaining worlds: Koh Tao beach, the Jungle Rave stages, 1990s New York, the Birth of Hip-Hop, Prohibition NY, Madrid / Barcelona / Vienna / Pai / Sevilla / Moon venues.
- Museum / gallery / projection-mapping installations.
- Drive-in and rooftop cinemas.
- A festival screening programme.
- **Screen visibility:** it uses the camera frustum only, not occlusion, so a screen behind a building still decodes when it is in view direction and range. That's fine at the 5-decoder cap; ray-checks are a later optimisation.
- **Iris Xe FPS:** not measured with many screens.
- Funk / soul / Thai recordings: none exist in the library, so those 4.1 nights stay procedural. That's an honest gap: the owner would need to supply such recordings.
