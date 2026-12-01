# Apeverse test run 2026-12-01 11:24 (win32, GPU)

**20 / 20 passed** (desktop)

| Check | Result | Detail |
|---|---|---|
| setup: Ape Town: page | PASS |  |
| setup: Ape Town: in Ape Town | PASS |  |
| setup: Ape Town: renderer | PASS | Three r128 · x50: absent |
| navigable area (2 m grid): area | PASS | {"navigable_m2":702800,"ground_m2":746140,"bbox":[-500,500,-500,500],"bound":560,"ms":4263,"cols":621,"circles":1456,"T":235,"places":75,"roads":134} |
| what stands between the cinema screen and the plaza: colliders | PASS | [[-15.1,-11.7,-81.9,-78.9],[11.7,15.1,-81.9,-78.9],[-8.2,-0.2,-76.8,-76.6],[-8.3,-8.1,-76.7,-69.7],[-0.3,-0.1,-76.7,-69.7],[-8.2,-5.1,-69.7,-69.6],[-3.3,-0.2,-69.7,-69.6],[-8.1,-7.5,-75.7,-71.3],[-0.9,-0.3,-75.7,-71.3],[-4.8,-3.6,-74.1,-71.9],[-2.6,-1,-71.8,-71.2]] |
| what stands between the cinema screen and the plaza: big circles | PASS | [[-7.1,-17.1,1],[7.1,-17.1,1],[7.5,-47.5,1.4]] |
| what stands between the cinema screen and the plaza: interactions | PASS | ["Buy cosmic dumplings (7 credits) @9.7,-23.5","Cinema programme (choose a film) @7.5,-45.3","🛍️ Outdoor cinema: browse + buy @0.0,-46.5","🛍 Outdoor cinema: browse + buy @-1.8,-72.2","🎨 Bamb mural: take a photo @-12.3,-43.9"] |
| what stands between the cinema screen and the plaza: interiors / storefronts / stores | PASS | {"IN":["Outdoor cinema @-4.2,-73.2"],"SF":[],"ST":[]} |
| business coverage: coverage | PASS | {"total":40,"interactive":29,"pct":73,"enter":53} |
| view arrival_finca: rendered | PASS | {"fps":21,"calls":1025,"tris":3955453} |
| view plaza_centre: rendered | PASS | {"fps":35,"calls":555,"tris":1439916} |
| view plaza_to_cinema: rendered | PASS | {"fps":45,"calls":516,"tris":1385448} |
| view cinema_seats: rendered | PASS | {"fps":59,"calls":372,"tris":817729} |
| view district_old: rendered | PASS | {"fps":60,"calls":286,"tris":1337860} |
| view district_music: rendered | PASS | {"fps":58,"calls":264,"tris":1200529} |
| view district_canal: rendered | PASS | {"fps":51,"calls":253,"tris":1200063} |
| view edge_south: rendered | PASS | {"fps":53,"calls":216,"tris":826828} |
| city map (T): map open | PASS |  |
| done: no JS errors | PASS |  |
| no uncaught JS errors during the run | PASS |  |