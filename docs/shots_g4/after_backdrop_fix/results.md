# Apeverse test run 2026-12-01 08:57 (win32, GPU)

**10 / 10 passed** (desktop)

| Check | Result | Detail |
|---|---|---|
| setup: Chiang Mai, Medium, engine three: page | PASS |  |
| setup: Chiang Mai, Medium, engine three: in Chiang Mai | PASS |  |
| setup: Chiang Mai, Medium, engine three: renderer | PASS | Three.js r128 · preset Medium · G4 {"preset":"Medium","on":true,"world":"chiang_mai","shadow":1024,"casters":81,"ao":5272,"surf":{"state":"ready","mats":40,"size":512,"ms":9592,"err":null,"layers":14},"flora":{"world":"chiang_mai","trees":116,"plants":210,"tufts":0,"tris":48758,"ms":42},"night":{"lamps":47,"real":0,"spill":138,"k":0,"vis":false,"inGraph":true},"ssao":false,"tiles":179,"ms":268} |
| view old_city_lane: rendered | PASS | {"view":"old_city_lane","fps":42,"calls":541,"tris":675519,"heapMB":267,"img":{"mean":103,"std":71,"sat":33},"g4":{"preset":"Medium","on":true,"world":"chiang_mai","shadow":1024,"casters":81,"ao":5272,"surf":{"state":"ready","mats":40,"size":512,"ms":9592,"err":null,"layers":14},"flora":{"world":"chiang_mai","trees":116,"plants":210,"tufts":0,"tris":48758,"ms":42},"night":{"lamps":47,"real":0,"spill":138,"k":0,"vis":false,"inGraph":true},"ssao":false,"tiles":179,"ms":268}} |
| view old_city_lane: not a white / black / flat screen | PASS | {"mean":103,"std":71,"sat":33} |
| view hostel_street_night: rendered | PASS | {"view":"hostel_street_night","fps":30,"calls":1178,"tris":3752733,"heapMB":275,"img":{"mean":62,"std":58,"sat":30},"g4":{"preset":"Medium","on":true,"world":"chiang_mai","shadow":1024,"casters":81,"ao":5272,"surf":{"state":"ready","mats":40,"size":512,"ms":9592,"err":null,"layers":14},"flora":{"world":"chiang_mai","trees":116,"plants":210,"tufts":0,"tris":48758,"ms":42},"night":{"lamps":47,"real":0,"spill":138,"k":1,"vis":true,"inGraph":true},"ssao":false,"tiles":179,"ms":268}} |
| view hostel_street_night: not a white / black / flat screen | PASS | {"mean":62,"std":58,"sat":30} |
| summary: median FPS across views (Medium) | PASS | 42 [30,42] |
| summary: no JS errors | PASS |  |
| no uncaught JS errors during the run | PASS |  |