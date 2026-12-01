# Apeverse test run 2026-12-01 13:13 (win32, GPU)

**37 / 38 passed** (desktop)

| Check | Result | Detail |
|---|---|---|
| setup: New York 1990s: page | PASS |  |
| setup: New York 1990s: in New York | PASS | new_york |
| setup: New York 1990s: built without errors | PASS | {"live":null,"stats":{"buildings":4200,"blocks":521,"meshes":447,"biz":220,"roads":335,"buildMs":786,"crowdNodes":7415,"live":{"ms":185,"T":375,"places":55}}} |
| navigable area + city size: area | PASS | {"navigable_m2":4325337,"buildings":4200,"blocks":521,"businesses":220,"roads":335,"stations":20} |
| walk the sidewalk from Apeverse HQ (W held): walked | PASS | {"moved":10.8} |
| subway ride: station entrance | PASS |  |
| subway ride: line list | PASS |  |
| subway ride: arrived at another station | PASS | {"to":[-754,-826]} |
| Staten Island Ferry: ferry terminal | PASS |  |
| Staten Island Ferry: on Staten Island | PASS | [-918,643] |
| Apeverse HQ: beat lab, Time Rift, the roof: HQ door | PASS |  |
| Apeverse HQ: beat lab, Time Rift, the roof: HQ panel | PASS |  |
| Apeverse HQ: beat lab, Time Rift, the roof: beat lab | PASS |  |
| Apeverse HQ: beat lab, Time Rift, the roof: beat tape saved | PASS |  |
| Apeverse HQ: beat lab, Time Rift, the roof: Time Rift lists Timeline B + C | PASS |  |
| Apeverse HQ: beat lab, Time Rift, the roof: on the roof | **FAIL** | {"y":8.2} |
| The Vault (underground): door | PASS |  |
| The Vault (underground): inside | PASS | [-496.5,-326] |
| The Vault (underground): open-mic cypher | PASS |  |
| collect a rare record + paint a piece: a crate | PASS |  |
| collect a rare record + paint a piece: record collected | PASS |  |
| collect a rare record + paint a piece: graffiti spot | PASS |  |
| collect a rare record + paint a piece: piece painted | PASS |  |
| business coverage: businesses interactive >= 40 % | PASS | {"total":86,"interactive":86,"pct":100,"enter":99} |
| the city map: map open | PASS |  |
| the city map: search finds Coney Island | PASS | ["Coney Island","🚇 Coney Island – Stillwell Av station (B D F M / N Q R)"] |
| map: Lower Manhattan up close: GPS set | PASS |  |
| view times_square: rendered | PASS | {"fps":59,"calls":260,"tris":1308054,"visible":173,"y":0} |
| view brooklyn_bridge: rendered | PASS | {"fps":60,"calls":227,"tris":415152,"visible":173,"y":4} |
| view dumbo_skyline: rendered | PASS | {"fps":54,"calls":276,"tris":723290,"visible":171,"y":0} |
| view harlem_apollo: rendered | PASS | {"fps":47,"calls":169,"tris":996112,"visible":163,"y":0} |
| view midtown_from_lic: rendered | PASS | {"fps":52,"calls":227,"tris":857290,"visible":208,"y":0} |
| view bushwick_el: rendered | PASS | {"fps":46,"calls":308,"tris":1029176,"visible":177,"y":0} |
| view coney_island: rendered | PASS | {"fps":58,"calls":338,"tris":688377,"visible":63,"y":0} |
| view central_park: rendered | PASS | {"fps":60,"calls":180,"tris":631855,"visible":185,"y":0} |
| summary + no errors: summary | PASS | {"area":{"navigable_m2":4325337,"buildings":4200,"blocks":521,"businesses":220,"roads":335,"stations":20},"biz":{"total":86,"interactive":86,"pct":100,"enter":99},"fps_times_square":59,"fps_brooklyn_bridge":60,"fps_dumbo_skyline":54,"fps_harlem_apollo":47,"fps_midtown_from_lic":52,"fps_bushwick_el":46,"fps_coney_island":58,"fps_central_park":60} |
| summary + no errors: no JS errors | PASS |  |
| no uncaught JS errors during the run | PASS |  |