# Apeverse test run 2026-12-01 10:04

**63 / 63 passed** (desktop)

| Check | Result | Detail |
|---|---|---|
| boot: game starts | PASS |  |
| boot: module | PASS |  |
| boot: playlist registered (DJ booth library too) | PASS |  |
| boot: recording reachable (range request) | PASS | 206 bytes 0-15/33751312 |
| boot: audio running | PASS |  |
| recording: decode, duration, tempo estimate: decoded whole file | PASS | {"dur":2411.9,"bpm":[89,88.5,89.5,88]} |
| Ape Town: The Crate Cellar built, crew on stage when live: loads | PASS |  |
| Ape Town: The Crate Cellar built, crew on stage when live: venue built | PASS | {"built":1,"crew":0,"kicks":0,"switches":1,"resumes":0,"loops":0,"radio":0,"errors":0,"festival":0} |
| Ape Town: The Crate Cellar built, crew on stage when live: crew spawned (DJ, MC, support) | PASS | cleo:dj,vee:mc,spinz:breaker |
| Ape Town: The Crate Cellar built, crew on stage when live: gestures assigned | PASS | ogt_scratch,ogt_mc,dance |
| Ape Town: The Crate Cellar built, crew on stage when live: instanced crowd | PASS | 26 |
| the set plays: spatial at the speakers, world music ducks: playing | PASS | venue:crate_cellar |
| the set plays: spatial at the speakers, world music ducks: context = this venue | PASS |  |
| the set plays: spatial at the speakers, world music ducks: Web Audio graph (panner + analyser) | PASS |  |
| the set plays: spatial at the speakers, world music ducks: panner at the speaker stacks | PASS | 177.0,-43.0 |
| the set plays: spatial at the speakers, world music ducks: world music ducked | PASS | 1.00 |
| the set plays: spatial at the speakers, world music ducks: full length known | PASS | 2411.9 s |
| the set plays: spatial at the speakers, world music ducks: audible signal near the stage | PASS | 4.09e-2 |
| music-reactive: kicks drive lights + crowd: kicks detected in the recording | PASS | 7 kicks over 15 frames |
| music-reactive: kicks drive lights + crowd: beams pulse | PASS | 0.10..0.17 |
| music-reactive: kicks drive lights + crowd: crowd bounces | PASS | 0.67..0.73 |
| stage shot: ok | PASS |  |
| DJ close-up: scratch + crossfader: DJ hands posed on decks | PASS | mix |
| DJ close-up: scratch + crossfader: platters turning | PASS |  |
| positions remembered between visits: far away: the set fades out | PASS |  |
| positions remembered between visits: position saved | PASS | left at 46.2 saved 49.8 |
| positions remembered between visits: back: playing again | PASS |  |
| positions remembered between visits: resumed where it was left (not from 0) | PASS | resumed at 49.8 |
| player DJ booth owns the music: the set yields: set silent while A.hold | PASS |  |
| player DJ booth owns the music: the set yields: back after | PASS |  |
| car radio: TURNTABLISM FM: in a vehicle | PASS | real car ride |
| car radio: TURNTABLISM FM: radio plays the set | PASS | radio:ogt |
| car radio: TURNTABLISM FM: radio UI | PASS | 📻  TURNTABLISM FMOG Turntablists · live scratch set · 0:00 / 40:11◀▶⏻N |
| car radio: TURNTABLISM FM: radio path, full duck | PASS | 1.00 |
| car radio: TURNTABLISM FM: N: next station | PASS | jungle_dub |
| car radio: TURNTABLISM FM: radio position saved (at the switch) | PASS | 5.5 / 6.5 |
| car radio: TURNTABLISM FM: back on TURNTABLISM FM, resumed | PASS | 6.6 |
| car radio: TURNTABLISM FM: venue position kept separately | PASS | 53.4 |
| leave the vehicle: radio off: radio hidden | PASS |  |
| leave the vehicle: radio off: radio source gone | PASS |  |
| the whole recording, uncut: plays to the end then loops: playing | PASS |  |
| the whole recording, uncut: plays to the end then loops: element duration = file duration | PASS | 2411.9 |
| the whole recording, uncut: plays to the end then loops: ended -> loops from the top | PASS | loops 1 at 0.1 |
| festival: turntablism tent beside the festival: an Ape Town festival | PASS | hanging_bazaar |
| festival: turntablism tent beside the festival: tent built | PASS | {"built":2,"crew":6,"kicks":40,"switches":12,"resumes":4,"loops":1,"radio":1,"errors":2,"festival":1} |
| festival: turntablism tent beside the festival: live during the festival | PASS |  |
| festival: turntablism tent beside the festival: crew | PASS |  |
| festival over: tent removed: removed | PASS |  |
| Amsterdam: wharf block party: loads | PASS |  |
| Amsterdam: wharf block party: built | PASS | {"built":3,"crew":9,"kicks":46,"switches":15,"resumes":4,"loops":1,"radio":1,"errors":2,"festival":1} |
| Amsterdam: wharf block party: live by day | PASS |  |
| Amsterdam: wharf block party: crew | PASS |  |
| Amsterdam: wharf block party: crowd | PASS | 32 people |
| Amsterdam: wharf block party: set resumes / plays | PASS |  |
| Astro-9: Rooftop Orbit Sessions: loads | PASS |  |
| Astro-9: Rooftop Orbit Sessions: built | PASS | {"built":4,"crew":12,"kicks":49,"switches":17,"resumes":4,"loops":1,"radio":1,"errors":2,"festival":1} |
| Astro-9: Rooftop Orbit Sessions: on the roof (elevated) | PASS | 30.0 |
| Astro-9: Rooftop Orbit Sessions: crew | PASS |  |
| Astro-9: Rooftop Orbit Sessions: plays | PASS |  |
| gig guide lists the crew: in the guide | PASS |  |
| summary: stats | PASS | {"decoded":{"dur":2411.9,"bpm":[89,88.5,89.5,88]},"cellar":{"x":177,"z":-43,"ry":0},"dur":2411.897007,"rmsNear":0.04092738077840404,"resume":[46.2,49.8,49.8],"fest":"fest_hanging_bazaar","block":{"x":-196,"z":-366},"roof":{"x":298,"z":62,"y":30},"stats":{"built":4,"crew":15,"kicks":59,"switches":18,"resumes":4,"loops":1,"radio":1,"errors":2,"festival":1}} |
| no JS errors: clean | PASS |  |
| no uncaught JS errors during the run | PASS |  |
