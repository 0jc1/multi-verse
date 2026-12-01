# Apeverse test run 2026-12-01 12:47 (win32, GPU)

**34 / 34 passed** (desktop)

| Check | Result | Detail |
|---|---|---|
| setup: Ape Town: page | PASS |  |
| setup: Ape Town: in Ape Town | PASS |  |
| setup: Ape Town: Greater Ape Town built | PASS | {"stats":{"buildings":420,"businesses":106,"trees":900,"parts":17047,"chunks":222,"roads":268,"bridges":16,"signs":106,"buildMs":648,"live":{"ms":42,"T":355,"places":78}}} |
| navigable area: at least 5x the original 702 800 m²: navigable area >= 5x | PASS | {"navigable_m2":4198676,"ground_m2":4273100,"ratio":5.97} |
| walk out of the old city into the new belt (W held): crossed r 500 on foot | PASS | {"r":549} |
| outdoor cinema: nothing stands in front of the screen: no raised shop between screen and audience | PASS | [] |
| outdoor cinema: nothing stands in front of the screen: refreshments + viewing lawn | PASS |  |
| Ape Plaza redesign: plaza market + happenings board | PASS |  |
| venue music: Stone Ape Corner, Graviton Outpost: Stone Ape Corner plays the Stone Ape Band | PASS | {"venue":"at_stone_ape_corner","genre":"hiphop","list":"stone_ape_band","procedural":false,"title":["Stone Ape Band live","Stone Ape Band en directo"]} |
| elevated decks: two levels: Skyline Walk: street below, deck above | PASS | {"ground":0,"deck":6} |
| elevated decks: two levels: Butterfly Boardwalk over the lagoon (1.2 m) | PASS | 1.2 |
| Liana Tram ride (fast travel) + cable car: tram stop | PASS |  |
| Liana Tram ride (fast travel) + cable car: stop list | PASS |  |
| Liana Tram ride (fast travel) + cable car: arrived elsewhere | PASS | {"from":[34,-658],"to":[12,99]} |
| Liana Tram ride (fast travel) + cable car: cable car station | PASS |  |
| Liana Tram ride (fast travel) + cable car: at the Monkey Observatory | PASS | {"y":44.9} |
| hidden: Treetop Tea Nook (not on the map until found): not on the map before | PASS |  |
| hidden: Treetop Tea Nook (not on the map until found): found + on the map | PASS |  |
| the city map: floor plan, search, GPS: map open | PASS | {"tOpen":1,"tErr":null} |
| the city map: floor plan, search, GPS: search finds Hip-Hop Hollow | PASS | ["Hip-Hop Hollow"] |
| the city map: floor plan, search, GPS: floor plan drawn (frames, shapes) | PASS | {"frames":75,"shapes":420,"err":null} |
| map: zoomed into Bass Valley: GPS destination set | PASS | Hip-Hop Hollow |
| close the map; business coverage: businesses interactive >= 40 % | PASS | {"total":117,"interactive":111,"pct":95,"enter":56} |
| view arrival_finca: rendered | PASS | {"fps":24,"calls":1131,"tris":5129902,"visible":67} |
| view plaza_centre: rendered | PASS | {"fps":32,"calls":670,"tris":1976936,"visible":72} |
| view plaza_to_cinema: rendered | PASS | {"fps":36,"calls":606,"tris":1779405,"visible":73} |
| view psy_bazaar: rendered | PASS | {"fps":58,"calls":255,"tris":975777,"visible":81} |
| view lagoon_boardwalk: rendered | PASS | {"fps":47,"calls":278,"tris":951662,"visible":57} |
| view hiphop_hollow: rendered | PASS | {"fps":60,"calls":252,"tris":1128351,"visible":77} |
| view glassopy: rendered | PASS | {"fps":56,"calls":245,"tris":908157,"visible":66} |
| view rim_road: rendered | PASS | {"fps":50,"calls":207,"tris":838456,"visible":41} |
| summary + no errors: summary | PASS | {"area":{"navigable_m2":4198676,"ground_m2":4273100,"ratio":5.97},"biz":{"total":117,"interactive":111,"pct":95,"enter":56},"fps_arrival_finca":24,"fps_plaza_centre":32,"fps_plaza_to_cinema":36,"fps_psy_bazaar":58,"fps_lagoon_boardwalk":47,"fps_hiphop_hollow":60,"fps_glassopy":56,"fps_rim_road":50,"stats":{"buildings":420,"businesses":106,"trees":900,"parts":17047,"chunks":222,"roads":268,"bridges":16,"signs":106,"buildMs":648,"live":{"ms":42,"T":355,"places":78},"visible":41}} |
| summary + no errors: no JS errors | PASS |  |
| no uncaught JS errors during the run | PASS |  |