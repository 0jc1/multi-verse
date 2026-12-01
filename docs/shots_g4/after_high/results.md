# Apeverse test run 2026-12-01 09:47 (win32, GPU)

**10 / 12 passed** (desktop)

| Check | Result | Detail |
|---|---|---|
| setup: Chiang Mai, High, engine three: page | PASS |  |
| setup: Chiang Mai, High, engine three: in Chiang Mai | PASS |  |
| setup: Chiang Mai, High, engine three: renderer | PASS | Three.js r128 · preset High · G4 {"preset":"High","on":true,"world":"chiang_mai","shadow":2048,"casters":90,"ao":6102,"surf":{"state":"ready","mats":46,"size":512,"ms":8800,"err":null,"layers":14},"flora":{"world":"chiang_mai","trees":162,"plants":294,"tufts":0,"tris":68106,"ms":32},"night":{"lamps":47,"real":2,"spill":134,"k":0,"vis":false,"inGraph":true},"ssao":true,"tiles":177,"ms":190} |
| view hostel_street: rendered | PASS | {"view":"hostel_street","fps":18,"calls":2031,"tris":5753732,"heapMB":287,"img":{"mean":0,"std":0,"sat":0},"g4":{"preset":"High","on":true,"world":"chiang_mai","shadow":2048,"casters":90,"ao":6102,"surf":{"state":"ready","mats":46,"size":512,"ms":8800,"err":null,"layers":14},"flora":{"world":"chiang_mai","trees":162,"plants":294,"tufts":0,"tris":68106,"ms":32},"night":{"lamps":47,"real":2,"spill":134,"k":0,"vis":false,"inGraph":true},"ssao":true,"tiles":177,"ms":190}} |
| view hostel_street: not a white / black / flat screen | **FAIL** | {"mean":0,"std":0,"sat":0} |
| view wat_chedi_luang: rendered | PASS | {"view":"wat_chedi_luang","fps":25,"calls":1605,"tris":2846010,"heapMB":286,"img":{"mean":0,"std":0,"sat":0},"g4":{"preset":"High","on":true,"world":"chiang_mai","shadow":2048,"casters":90,"ao":6102,"surf":{"state":"ready","mats":46,"size":512,"ms":8800,"err":null,"layers":14},"flora":{"world":"chiang_mai","trees":162,"plants":294,"tufts":0,"tris":68106,"ms":32},"night":{"lamps":47,"real":2,"spill":134,"k":0,"vis":false,"inGraph":true},"ssao":true,"tiles":177,"ms":190}} |
| view wat_chedi_luang: not a white / black / flat screen | **FAIL** | {"mean":0,"std":0,"sat":0} |
| view hostel_street_night: rendered | PASS | {"view":"hostel_street_night","fps":21,"calls":2071,"tris":5946796,"heapMB":288,"img":{"mean":83,"std":69,"sat":35},"g4":{"preset":"High","on":true,"world":"chiang_mai","shadow":2048,"casters":90,"ao":6102,"surf":{"state":"ready","mats":46,"size":512,"ms":8800,"err":null,"layers":14},"flora":{"world":"chiang_mai","trees":162,"plants":294,"tufts":0,"tris":68106,"ms":32},"night":{"lamps":47,"real":2,"spill":134,"k":1,"vis":true,"inGraph":true},"ssao":true,"tiles":177,"ms":190}} |
| view hostel_street_night: not a white / black / flat screen | PASS | {"mean":83,"std":69,"sat":35} |
| summary: median FPS across views (High) | PASS | 21 [18,21,25] |
| summary: no JS errors | PASS |  |
| no uncaught JS errors during the run | PASS |  |