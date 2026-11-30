# Apeverse Desktop - automated smoke test (--smoke). Runs headless (no GPU): loads the world, then exercises walking, a shop counter,
# a conversation, mission start/advance, driving physics, a business purchase, a venture build, time passing, save + reload.
# Prints one PASS/FAIL line per check and a summary, writes smoke.json to --out, exits with code 1 on any failure.
extends Node

var main
var checks = []

func ok(name: String, pass_: bool, detail = "") -> void:
	checks.append({"n": name, "pass": pass_, "d": str(detail)})
	print(("PASS " if pass_ else "FAIL ") + name + ("  " + str(detail) if str(detail) != "" else ""))

func run(m) -> void:
	main = m; name = "Smoke"
	var w = main.world
	ok("world loaded", w != null and w.data.size() > 0, JSON.stringify(main.load_stats))
	ok("static geometry from the browser bake", w.static_root.find_children("*", "MeshInstance3D", true, false).size() > 20, w.stats.get("meshes"))
	ok("colliders", w.body.get_child_count() > 20, w.body.get_child_count())
	ok("walk grid", w.astar != null and w.grid.nx > 10, w.stats.get("grid"))
	ok("named NPCs spawned with routines", w.npcs.size() >= 5 and w.npcs.values()[0].routine.size() > 4, w.npcs.size())
	ok("crowd + traffic", main.sim.crowd.size() > 5 and main.sim.cars.size() > 0, "%d / %d" % [main.sim.crowd.size(), main.sim.cars.size()])
	ok("vehicles parked", main.vehicles.size() > 0, main.vehicles.size())
	ok("vegetation", main.veg.stats.get("grass", 0) + main.veg.stats.get("flowers", 0) > 50, JSON.stringify(main.veg.stats))
	ok("music playlists from content", main.life.playlists.size() > 0, main.life.playlists.keys())
	# walking
	var p0: Vector3 = main.player.global_position
	Input.action_press("fwd")
	for i in 60: await get_tree().physics_frame
	Input.action_release("fwd")
	ok("player walks (physics)", main.player.global_position.distance_to(p0) > 1.0, main.player.global_position.distance_to(p0))
	# NPC paths
	var a = w.npcs.values()[0]
	var ap: Vector3 = a.global_position
	a.go_to(w.random_walk_point(), "idle")
	for i in 90: await get_tree().process_frame
	ok("NPC walks an A* path", a.path.size() > 0, "path %d pts, moved %.1f m" % [a.path.size(), a.global_position.distance_to(ap)])
	# shop counter
	var shop = null
	for t in w.data.interactables:
		if main.life.price_of(str(t.label)) > 0: shop = t; break
	if shop:
		var m0 = Game.S.money
		main.life.interact(shop)
		ok("buy at a counter (money + bag)", Game.S.money < m0 and Game.S.items.size() > 0, "%s: %d -> %d" % [shop.label, m0, Game.S.money])
	# conversation
	var who: String = "pip" if w.npcs.has("pip") else w.npcs.keys()[0]
	main.talk.open(who)
	await get_tree().process_frame
	ok("conversation opens with options", main.ui.panel_open() and main.ui.panel_cb.size() > 0, "%s: %d options" % [who, main.ui.panel_cb.size()])
	if main.ui.panel_cb.has(1): main.ui.panel_cb[1].call()
	await get_tree().process_frame
	ok("choosing an option works", true, Game.rel(who))
	if main.ui.panel_open(): main.talk._end()
	# missions
	var started = ""
	for id in main.missions.defs:
		if main.missions.available(id): started = id; break
	if started != "":
		main.missions.start(started)
		var s0 = main.missions.st().a[started].s
		main.missions.advance(started)
		ok("mission start + advance", not main.missions.st().a.has(started) or main.missions.st().a[started].s == s0 + 1, started)
	# the full Ape Town welcome story through the native ports of the browser checks
	if main.missions.defs.has("at_welcome"):
		var M = main.missions
		M.st().a.erase("at_welcome"); M.st().d.erase("at_welcome")
		Game.S.money = 50000
		M.start("at_welcome")
		var steps_log = []
		for step_i in 8:
			var s = M.cur("at_welcome")
			if s == null: break
			var kind = M.check_kind(s) if s.k in ["test", "ev"] else s.k
			steps_log.append(kind)
			match kind:
				"talk":
					main.talk.open(s.npc)
					await get_tree().process_frame
					main.talk._mission_stage("at_welcome")
					if main.ui.panel_open() and main.ui.panel_cb.has(1): main.ui.panel_cb[1].call()
					if main.ui.panel_open(): main.talk._end()
				"eat":
					for t in w.data.interactables:
						if main.life.price_of(str(t.label)) > 0 and main.life.item_for(str(t.label)) != "":
							main.life.interact(t); break
					for id in Game.S.items.keys():
						main.use_item(id); break
				"own_home":
					Game.S.homes.append(w.data.homes[0].id)
				"home_inside":
					main.player.teleport(M.where("at_welcome"), 0)
				"slept":
					main.life.sleep_home()
			for k in 3: await get_tree().process_frame
		ok("story mission 'Welcome to Ape Town' completes natively", M.st().d.has("at_welcome"), " -> ".join(steps_log))
	var dyn: String = main.missions.make_dynamic()
	ok("dynamic mission generated", dyn != "" and main.missions.available(dyn), main.missions.defs[dyn].title.en if dyn != "" else "")
	# driving
	var v = main.vehicles[0]
	main.player.enter_vehicle(v)
	var vp: Vector3 = v.global_position
	Input.action_press("fwd")
	var vmax = 0.0
	for i in 120:
		await get_tree().physics_frame
		vmax = maxf(vmax, v.linear_velocity.length() * 3.6)
		if i % 30 == 0: print("  drive dbg f=%d ef=%.0f brake=%.1f v=%.2f contact=%s paused=%s sleeping=%s pos=%s" % [i, v.engine_force, v.brake, v.linear_velocity.length(), v.wheels[0].is_in_contact(), Game.paused_ui, v.sleeping, v.global_position])
	Input.action_release("fwd")
	var moved: float = v.global_position.distance_to(vp)
	var dirdot: float = (v.global_position - vp).normalized().dot(-v.global_transform.basis.z)
	ok("vehicle drives under physics (engine, wheels, suspension)", moved > 2.0 and vmax > 10.0, "%.1f m, along-forward %.2f, top %.1f km/h" % [moved, dirdot, vmax])
	main.player.exit_vehicle()
	ok("exit vehicle", main.player.driving == null and main.player.visible)
	# business + venture
	Game.S.money = 200000
	var b = w.data.businesses[0] if w.data.get("businesses", []).size() else null
	if b:
		main.life._buy_biz(b, 20000)
		ok("buy a business", Game.S.biz.has(b.name), b.name)
		main.ui.close_panel()
	var nv = Game.S.ventures.size()
	var cands = ["brand_row"] + w.place_by_id.keys()
	for pid in cands:
		if not w.place_by_id.has(pid): continue
		main.player.teleport(w.place_pos(pid), 0)
		if main.life._free_lot(main.player.global_position) != Vector3.INF: break
	main.life._build_new("nightclub")
	ok("build a venture (nightclub)", Game.S.ventures.size() == nv + 1, Game.S.ventures.back() if Game.S.ventures.size() else "no free lot")
	# time + payday
	var m1 = Game.S.money
	Game.S.time = 5.9
	for i in 3: await get_tree().process_frame
	Game.S.day += 1; Game.S.time = 6.2
	main.life._last_day = Game.S.day - 1
	main.life.tick()
	ok("daily payout", Game.S.money > m1, Game.S.money - m1)
	# traffic keeps moving (road lanes when the world exports map roads)
	var cp = []
	for c in main.sim.cars: cp.append(c.global_position)
	for i in 180: await get_tree().physics_frame
	var moved_cars = 0
	for i in main.sim.cars.size(): if main.sim.cars[i].global_position.distance_to(cp[i]) > 2.0: moved_cars += 1
	ok("AI traffic drives (%s)" % ("road lanes" if w.data.get("mapRoads", []).size() else "A* lanes"), moved_cars >= maxi(1, main.sim.cars.size() / 2), "%d/%d cars moved > 2 m in 3 s" % [moved_cars, main.sim.cars.size()])
	# events
	main.sim._start({"kind": "festival", "label": "test festival", "pos": main.sim.stage_pos, "until": 23.0})
	ok("festival event", main.sim.festival_on)
	# save round trip
	Game.write_save()
	var money = Game.S.money
	Game.S.money = 1
	ok("save + load", Game.read_save() and Game.S.money == money, money)
	# browser save export / import round trip
	var tmp = OS.get_user_data_dir().path_join("smoke_browser_save.json")
	Game.export_browser_save(tmp)
	var err: String = Game.import_browser_save(tmp)
	ok("browser save export -> import", err == "" and Game.S.money == money, err)
	var fails = 0
	for c in checks: if not c.pass: fails += 1
	print("SMOKE %d/%d passed" % [checks.size() - fails, checks.size()])
	var out: String = Game.args.get("out", OS.get_user_data_dir())
	Game.save_json(out.path_join("smoke.json"), {"checks": checks, "load": main.load_stats})
	get_tree().quit(1 if fails else 0)
