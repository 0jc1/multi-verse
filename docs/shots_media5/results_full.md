# Apeverse test run 2026-12-01 13:45

**60 / 60 passed** (desktop)

| Check | Result | Detail |
|---|---|---|
| boot: game starts | PASS |  |
| boot: modules | PASS |  |
| boot: catalogue | PASS | 193 entries |
| boot: library film reachable (range) | PASS | 206 bytes 0-15/2681842207 |
| boot: audio running + output stage | PASS | {"out":true,"level":-19.8,"mute":false,"badge":"","dom":null,"domP":0,"srcs":1,"lists":{"m5_house":3,"m5_dubmix":1,"m5_hiphop_mix":1,"m5_experimental":1,"m5_ztonedape":26,"m5_jazzhop":6,"m5_psych":11,"m5_xmas":1},"library":"ok","ctx":"running"} |
| boot: library playlists registered | PASS | {"m5_house":3,"m5_dubmix":1,"m5_hiphop_mix":1,"m5_experimental":1,"m5_ztonedape":26,"m5_jazzhop":6,"m5_psych":11,"m5_xmas":1} |
| V2 scratch set: tempo map (not a constant 89 BPM?): decoded (V2 = 19:35) | PASS | 1174.5 |
| V2 scratch set: tempo map (not a constant 89 BPM?): tempo map measured | PASS | min 70 max 107.75 windows 77 |
| volume: level, mute badge, low-music badge, fix: music audible in Ape Town | PASS | -8.6 dBFS |
| volume: level, mute badge, low-music badge, fix: mute badge shown | PASS | 🔇 Sound muted - press M or click |
| volume: level, mute badge, low-music badge, fix: mute saved | PASS |  |
| volume: level, mute badge, low-music badge, fix: silent when muted | PASS | -120 |
| volume: level, mute badge, low-music badge, fix: click restores | PASS |  |
| volume: level, mute badge, low-music badge, fix: low-music badge (DJ master fader case) | PASS | 🔉 Music volume 8% - click to restore |
| volume: level, mute badge, low-music badge, fix: restored to 80 % | PASS |  |
| volume: level, mute badge, low-music badge, fix: settings: master + video sliders | PASS |  |
| Ape Town: billboards play from a distance: billboards placed | PASS | {"placed":[{"kind":"billboard","x":1.4,"z":92.2,"items":20},{"kind":"billboard","x":1.4,"z":41.7,"items":32},{"kind":"art","x":3.2,"z":-50.3,"items":29}],"px":false,"nuni":false,"karaoke":false,"noSpot":[]} |
| Ape Town: billboards play from a distance: live at 32 m (not only up close) | PASS | {"decoders":3,"live":3,"shared":0,"idle":0,"lowres":0,"created":3,"released":0,"errors":0,"resumed":0,"visible":3,"uploads":19} |
| Ape Town outdoor cinema: box office, ticket, seat, full film: cinema venue | PASS | [{"id":"cine_ape_town_outdoor_cinema","kind":"outdoor","items":15}] |
| Ape Town outdoor cinema: box office, ticket, seat, full film: screen moving before any ticket (trailer loop) | PASS |  |
| Ape Town outdoor cinema: box office, ticket, seat, full film: box office lists the full movie + Star Bros | PASS |  |
| Ape Town outdoor cinema: box office, ticket, seat, full film: today's screenings shown | PASS |  |
| Ape Town outdoor cinema: box office, ticket, seat, full film: ticket paid | PASS | 14 ¢ |
| Ape Town outdoor cinema: box office, ticket, seat, full film: seat map | PASS |  |
| Ape Town outdoor cinema: box office, ticket, seat, full film: film playing on the big screen | PASS | {"f":"film_full_movie_last_classic_bangers","t":2.1,"paused":false,"dur":3695.733991,"ready":4,"err":null} |
| Ape Town outdoor cinema: box office, ticket, seat, full film: film owns the sound (priority mixer) | PASS | {"out":true,"level":-22,"mute":false,"badge":"","dom":"film:film_full_movie_last_classic_bangers","domP":1,"srcs":2,"lists":{"m5_house":3,"m5_dubmix":1,"m5_hiphop_mix":1,"m5_experimental":1,"m5_ztonedape":26,"m5_jazzhop":6,"m5_psych":11,"m5_xmas":1},"library":"ok","ctx":"running"} |
| cinema: seek into the film, pause, progress saved, resume: plays at 30:00 (full film, not a loop) | PASS | 1801.111856 |
| cinema: seek into the film, pause, progress saved, resume: paused | PASS |  |
| cinema: seek into the film, pause, progress saved, resume: progress saved | PASS | 1802 |
| cinema: seek into the film, pause, progress saved, resume: resumes there | PASS | 1802 |
| cinema: seek into the film, pause, progress saved, resume: fullscreen view created | PASS |  |
| cinema: seek into the film, pause, progress saved, resume: screen back to the loop | PASS |  |
| Chiang Mai: Pineapple Express screen behind the DJ booth: loads | PASS |  |
| Chiang Mai: Pineapple Express screen behind the DJ booth: screen built | PASS |  |
| Chiang Mai: Pineapple Express screen behind the DJ booth: playing | PASS | {"decoders":1,"live":1,"shared":0,"idle":0,"lowres":0,"created":6,"released":5,"errors":0,"resumed":0,"visible":1,"uploads":45} |
| Chiang Mai: Pineapple Express screen behind the DJ booth: venue music still in charge (screen silent) | PASS |  |
| Nuni's bar: white walls, TV with sound, karaoke takes over: TV built | PASS |  |
| Nuni's bar: white walls, TV with sound, karaoke takes over: TV playing | PASS |  |
| Nuni's bar: white walls, TV with sound, karaoke takes over: TV has the sound inside the bar | PASS | {"out":true,"level":-36,"mute":false,"badge":"","dom":"nuni_tv","domP":0.93,"srcs":1,"lists":{"m5_house":3,"m5_dubmix":1,"m5_hiphop_mix":1,"m5_experimental":1,"m5_ztonedape":26,"m5_jazzhop":6,"m5_psych":11,"m5_xmas":1},"library":"ok","ctx":"running"} |
| Nuni's bar: white walls, TV with sound, karaoke takes over: ray camera to TV | PASS | {"cam":[45.6,1.7,52.9],"tv":[40.87,2.45,55.9],"hits":[{"d":1.3,"n":"Sprite","col":"ffffff","p":[44.51,1.87,53.59],"tv":false},{"d":3.51,"n":"bd_roll","col":"ffffff","p":[42.66,2.17,54.77],"tv":false},{"d":3.74,"n":"bd_roll","col":"ffffff","p":[42.47,2.2,54.89],"tv":false},{"d":5.65,"n":"Mesh","col":"ffffff","p":[40.87,2.45,55.9],"tv":true}]} |
| karaoke on the TV: song list | PASS | 31 songs |
| karaoke on the TV: karaoke mode on the TV | PASS |  |
| karaoke on the TV: OG venues yield to karaoke | PASS |  |
| karaoke on the TV: TV sound off (karaoke song has priority) | PASS |  |
| karaoke ends: TV back to music videos: back | PASS |  |
| Astro-9: club wall near Graviton plays music videos, not films: loads | PASS |  |
| Astro-9: club wall near Graviton plays music videos, not films: club wall | PASS | [{"id":"cine_cinema_9_astro_9","kind":"club","items":40},{"id":"cine_cinema_9_art_avenue","kind":"alien","items":15}] |
| Astro-9: club wall near Graviton plays music videos, not films: only music videos / animation | PASS | 40 items |
| Astro-9: club wall near Graviton plays music videos, not films: playing at 22 m | PASS |  |
| Astro-9: club wall near Graviton plays music videos, not films: old Astro-9 world videos released on travel | PASS | {"decoders":2,"live":2,"shared":0,"idle":0,"lowres":0,"created":9,"released":7,"errors":0,"resumed":0,"visible":2,"uploads":60} |
| Entertainment Guide: search, filter, travel + route: hip-hop events listed | PASS | ["Rooftop Orbit Sessions @astro9","The Crate Cellar @ape_town","Wharf Block Party @amsterdam"] |
| Entertainment Guide: search, filter, travel + route: cinema screenings in the guide | PASS | 24 rows |
| Entertainment Guide: search, filter, travel + route: Amsterdam block party findable | PASS |  |
| Entertainment Guide: search, filter, travel + route: travelled to Amsterdam | PASS |  |
| Entertainment Guide: search, filter, travel + route: GPS route to the block party | PASS | ⛴ Ferry, then Wharf Block Party |
| guide panel shot: ok | PASS |  |
| performance snapshot (cloud/SwiftShader numbers are NOT the laptop): decoders within cap | PASS | {"decoders":0,"created":9,"released":9,"uploads":75,"lowres":0,"fps":1.3054830287206267} |
| summary: data | PASS | {"tempo":{"dur":1174.5,"map":[[0,70],[15,95.5],[30,86],[45,86],[60,99.5],[75,103.25],[90,103.25],[105,89.25],[120,92.25],[135,92.25],[150,86.25],[165,86.25],[180,89.25],[195,78.5],[210,78.5],[225,107.75],[240,89.25],[255,89.25],[270,107.75],[285,107.75],[300,107.75],[315,107.75],[330,107.75],[345,107.75],[360,107.75],[375,107.75],[390,107.75],[405,107.75],[420,89],[435,89],[450,89],[465,89],[480,83.5],[495,83.25],[510,89],[525,89],[540,89],[555,89],[570,76],[585,76],[600,73.75],[615,73.75],[630,78.25],[645,78.25],[660,92.25],[675,83.5],[690,83.5],[705,83.25],[720,83.25],[735,83.25],[750,83.25],[765,83.25],[780,80.75],[795,73.75],[810,74],[825,73.75],[840,73.75],[855,92.5],[870,92.5],[885,95.5],[900,92.25],[915,89],[930,89],[945,89],[960,89.25],[975,89],[990,89],[1005,103.5],[1020,86],[1035,103.5],[1050,99.25],[1065,70],[1080,95.5],[1095,92.25],[1110,92.25],[1125,92.25],[1140,95.75]]},"lvlApeTown":-8.6,"apePlaced":{"placed":[{"kind":"billboard","x":1.4,"z":92.2,"items":20},{"kind":"billboard","x":1.4,"z":41.7,"items":32},{"kind":"art","x":3.2,"z":-50.3,"items":29}],"px":false,"nuni":false,"karaoke":false,"noSpot":[]},"bbFar":{"screens":4,"pool":[{"f":"triple_a_tailandia_V1.mp4","users":1,"t":15,"paused":false,"low":false,"iv":0,"ready":true,"audible":false},{"f":"viral_ztonedape_animated_hip_hop_album_short_promo_V6.mp4","users":1,"t":15.1,"paused":false,"low":false,"iv":150,"ready":true,"audible":false},{"f":"sax_circle_chant_I_1_V1.mp4","users":1,"t":14.8,"paused":false,"low":false,"iv":300,"ready":true,"audible":false}],"stats":{"decoders":0,"live":0,"shared":0,"idle":0,"lowres":0,"created":9,"released":9,"errors":0,"resumed":0,"visible":0,"uploads":75}},"bbShotD":12,"cinemaV":"cine_ape_town_outdoor_cinema","lcb":{"id":"film_full_movie_last_classic_bangers","dur":3695.7},"lvlFilm":-11.3,"nuniRay":{"cam":[45.6,1.7,52.9],"tv":[40.87,2.45,55.9],"hits":[{"d":1.3,"n":"Sprite","col":"ffffff","p":[44.51,1.87,53.59],"tv":false},{"d":3.51,"n":"bd_roll","col":"ffffff","p":[42.66,2.17,54.77],"tv":false},{"d":3.74,"n":"bd_roll","col":"ffffff","p":[42.47,2.2,54.89],"tv":false},{"d":5.65,"n":"Mesh","col":"ffffff","p":[40.87,2.45,55.9],"tv":true}]},"nuniShot":true,"karSongs":31,"guide":["Rooftop Orbit Sessions @astro9","The Crate Cellar @ape_town","Wharf Block Party @amsterdam"],"perf":{"decoders":0,"created":9,"released":9,"uploads":75,"lowres":0,"fps":1.3054830287206267}} |
| no JS errors: clean | PASS |  |
| no uncaught JS errors during the run | PASS |  |
