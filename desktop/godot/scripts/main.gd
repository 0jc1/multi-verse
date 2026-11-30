# Apeverse Desktop - main flow: title menu -> load world (pipeline content) -> player, vehicles, simulation, missions, life -> play.
# Command line (after the exe or `--` in the editor):
#   --world=ape_town|chiang_mai   --preset=low|medium|high|ultra   --new   --continue
#   --bench [--presets=low,medium,high] [--secs=5] [--out=DIR]      benchmark run, writes bench.json and quits
#   --shots=DIR                                                      showcase screenshots (day, dusk, night, driving, talk) and quit
#   --import-save=FILE                                               import a browser save JSON and start with it
extends Node3D

const WorldScript := preload("res://scripts/world.gd")
const EnvScript := preload("res://scripts/env.gd")
const PlayerScript := preload("res://scripts/player.gd")
const VehicleScript := preload("res://scripts/vehicle.gd")
const SimScript := preload("res://scripts/sim.gd")
const VegScript := preload("res://scripts/vegetation.gd")
const UIScript := preload("res://scripts/ui.gd")
const MissionsScript := preload("res://scripts/missions.gd")
const TalkScript := preload("res://scripts/talk.gd")
const LifeScript := preload("res://scripts/life.gd")
const BenchScript := preload("res://scripts/bench.gd")

var ui
var world
var env
var player
var sim
var veg
var missions
var talk
var life
var vehicles: Array = []
var media
var in_menu = true
var load_stats = {}
var time_to_playable = 0
var _hud_t = 0.0
var _fps_hist = []
var focus = null
var dialog: FileDialog

func _ready() -> void:
	ui = UIScript.new(); add_child(ui); ui.setup(self)
	ui.hide_loading()
	if Game.args.has("import-save"):
		var err: String = Game.import_browser_save(Game.args["import-save"])
		if err != "": print(err)
	if Game.args.has("bench") or Game.args.has("shots") or Game.args.has("smoke") or Game.args.has("new") or Game.args.has("continue") or Game.args.has("import-save"):
		if Game.args.has("continue") and Game.read_save(): pass
		start_game(Game.args.get("world", Game.S.get("world", "ape_town")))
	else:
		title_menu()

# ---------------------------------------------------------------- title menu
func title_menu() -> void:
	in_menu = true
	ui.set_loading("", 0.0); ui.load_bar.visible = false; ui.load_label.text = "Experimental native edition · content from the browser build " + str(Game.manifest.get("browserCommit", "?"))
	var opts = []
	if Game.has_save(): opts.append(["Continue", func(): Game.read_save(); start_game(Game.S.get("world", "ape_town"))])
	for w in Game.manifest.get("worlds", []):
		var wid: String = w.id
		opts.append(["New game in %s" % w.name, func(): Game.S = Game.new_save(); Game.S.world = wid; start_game(wid)])
	opts.append(["Import a browser save (.json)…", func(): _pick_save()])
	opts.append(["Graphics: %s (cycle)" % Game.settings.preset, func(): _cycle_menu_preset()])
	opts.append(["Quit", func(): get_tree().quit()])
	if Game.manifest.get("worlds", []).is_empty():
		ui.open_panel("No content found", "Run the content pipeline first (desktop/pipeline/run_export.ps1).\nLooked in: " + Game.content_dir, [["Quit", func(): get_tree().quit()]])
		return
	ui.open_panel("APEVERSE DESKTOP", "Native Windows prototype (Godot %s). WASD walk · Shift run · Space jump · E interact/talk · F drive · J journal · B business · R radio · M map · Z wait an hour · F4 graphics · Esc menu" % Engine.get_version_info().string, opts)

func _cycle_menu_preset() -> void:
	var order = ["low", "medium", "high", "ultra"]
	Game.settings.preset = order[(order.find(Game.settings.preset) + 1) % order.size()]
	Game.save_settings()
	title_menu()

func _pick_save() -> void:
	if dialog == null:
		dialog = FileDialog.new(); dialog.file_mode = FileDialog.FILE_MODE_OPEN_FILE; dialog.access = FileDialog.ACCESS_FILESYSTEM
		dialog.filters = PackedStringArray(["*.json ; Apeverse save"]); dialog.use_native_dialog = true; add_child(dialog)
		dialog.file_selected.connect(func(p):
			var err: String = Game.import_browser_save(p)
			if err != "": Game.say(err); title_menu()
			else: start_game(Game.S.get("world", "ape_town")))
	dialog.popup_centered(Vector2i(900, 600))

# ---------------------------------------------------------------- loading a world
func start_game(wid: String) -> void:
	if not wid in Game.world_ids(): wid = "ape_town"
	ui.close_panel(); in_menu = false
	ui.load_bar.visible = true
	ui.set_loading("Loading…", 0.02)
	await get_tree().process_frame
	if world:
		world.queue_free(); vehicles.clear()
		for n in [env, player, sim, veg, missions, talk, life]: if n: n.queue_free()
		await get_tree().process_frame
	world = WorldScript.new(); world.setup(wid); add_child(world)
	Game.world = world
	load_stats = await world.load_all(func(t, f): ui.set_loading(t, f))
	if load_stats.has("error"):
		ui.open_panel("Could not load " + wid, load_stats.error, [["Back", func(): title_menu()]]); return
	ui.set_loading("Lighting, vegetation and life…", 0.8)
	await get_tree().process_frame
	env = EnvScript.new(); add_child(env); env.setup(world)
	var preset: Dictionary = env.apply_preset(Game.settings.preset)
	var tv = Time.get_ticks_msec()
	veg = VegScript.new(); world.add_child(veg); veg.setup(world, preset.veg)
	media = preload("res://scripts/media.gd").new(); world.add_child(media); media.setup(world)
	load_stats.media = media.stats
	load_stats.veg_ms = Time.get_ticks_msec() - tv
	player = PlayerScript.new(); add_child(player); player.setup(world); world.player = player
	var a: Dictionary = world.arrival()
	var spawn = Vector3(a.x, world.ground_y(a.x, a.z), a.z)
	if Game.S.get("pos") is Array and Game.S.get("world") == wid: spawn = Vector3(Game.S.pos[0], Game.S.pos[1], Game.S.pos[2])
	player.teleport(spawn, a.get("yaw", 0.0))
	_spawn_vehicles(spawn)
	sim = SimScript.new(); add_child(sim); sim.setup(world, player)
	sim.spawn_all(preset)
	if Game.args.has("bench") or Game.args.has("shots") or Game.args.has("noevents"): sim.next_event_hour = 999.0; sim.no_festival = true
	missions = MissionsScript.new(); add_child(missions); missions.setup(world, self)
	talk = TalkScript.new(); add_child(talk); talk.setup(self)
	life = LifeScript.new(); add_child(life); life.setup(self)
	env.update_time(Game.S.time)
	await get_tree().process_frame
	ui.set_loading("Compiling shaders…", 0.95)
	await get_tree().process_frame
	await get_tree().process_frame
	ui.hide_loading()
	time_to_playable = Time.get_ticks_msec()
	load_stats.time_to_playable_ms = time_to_playable
	print("[apeverse] world ", wid, " ready: ", JSON.stringify(load_stats))
	Game.say("Welcome to %s. Talk to the people with names over their heads (E)." % world.data.get("name", wid))
	if Game.S.mis.a.is_empty() and missions.available("at_welcome") and not Game.args.has("bench"):
		Game.say("Pip at La Finca has a welcome job for you.")
	if Game.args.has("bench"):
		var b = BenchScript.new(); add_child(b); b.run(self)
	elif Game.args.has("smoke"):
		var sm = preload("res://scripts/smoke.gd").new(); add_child(sm); sm.run(self)
	elif Game.args.has("shots"):
		_shots()
	else:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func apply_preset(n: String, persist = true) -> void:
	var p: Dictionary = env.apply_preset(n)
	sim.set_density(p)
	if persist and not Game.args.has("bench") and not Game.args.has("shots"):
		Game.settings.preset = n; Game.save_settings()

func _spawn_vehicles(near: Vector3) -> void:
	var kinds = ["car", "tuktuk", "van"]
	var cols = [Color(1.0, 0.31, 0.85), Color(0.24, 0.9, 1.0), Color(1.0, 0.82, 0.2)]
	var placed = 0
	for r in [14.0, 20.0, 28.0, 38.0]:
		for k in 16:
			if placed >= 3: return
			var ang = TAU * k / 16.0
			var p = near + Vector3(cos(ang), 0, sin(ang)) * r
			var c: Vector2i = world.world_to_cell(p)
			if not world.road.region.has_point(c) or world.road.is_point_solid(c): continue
			var ok = true
			for v in vehicles: if v.global_position.distance_to(p) < 7: ok = false
			if not ok: continue
			var v = VehicleScript.new()
			add_child(v); v.setup(kinds[placed], cols[placed])
			v.global_position = Vector3(p.x, world.ground_y(p.x, p.z) + 0.6, p.z)
			v.rotation.y = world.open_heading(p)
			vehicles.append(v); placed += 1

# ---------------------------------------------------------------- frame
func _process(delta: float) -> void:
	if world == null or player == null or in_menu: return
	if not Game.paused_ui or talk == null:
		Game.S.time += delta / Game.HOUR_SECONDS
	if Game.S.time >= 24.0:
		Game.S.time -= 24.0; Game.S.day += 1
	env.update_time(fmod(Game.S.time, 24.0))
	missions.tick(delta)
	var want_rain = sim.event.get("kind", "") == "rain"
	if want_rain != env.raining: env.set_rain(want_rain)
	life.tick()
	var night: bool = env.is_night(fmod(Game.S.time, 24.0))
	for v in vehicles: v.set_night(night)
	_find_focus()
	_fps_hist.append(delta)
	if _fps_hist.size() > 60: _fps_hist.pop_front()
	_hud_t -= delta
	if _hud_t <= 0:
		_hud_t = 0.2
		hud_refresh()

func hud_refresh() -> void:
	if ui == null or player == null: return
	var obj = ""
	if missions and missions.tracked != "":
		obj = "⭐ " + Game.t(missions.defs[missions.tracked].title) + " — " + missions.objective(missions.tracked)
		var w = missions.where(missions.tracked)
		if w != null: obj += "  (%d m)" % int(player.global_position.distance_to(w))
	var prm = ""
	if focus and not Game.paused_ui: prm = "[E] " + focus.label
	if player.driving: prm = "[F] get out   ·   %d km/h   %s" % [int(player.driving.linear_velocity.length() * 3.6), life.now_playing() if life else ""]
	var avg = 0.0
	for d in _fps_hist: avg += d
	var fps = _fps_hist.size() / maxf(avg, 0.0001)
	var line = "%d FPS · %s · %s\nNPCs %d · crowd %d · traffic %d · sim %.2f ms" % [fps, env.preset_name.to_upper(), RenderingServer.get_video_adapter_name().substr(0, 28), sim.stats.npcs, sim.stats.crowd, sim.stats.traffic, sim.stats.sim_ms]
	if sim.event.has("label"): line += "\nNow: " + sim.event.label
	ui.refresh(obj, prm, line)

func _find_focus() -> void:
	focus = null
	if player.driving: return
	var p: Vector3 = player.global_position
	var best = 99.0
	for id in world.npcs:
		var a = world.npcs[id]
		if not a.visible: continue
		var d = p.distance_to(a.global_position)
		if d < 2.6 and d < best: best = d; focus = {"kind": "npc", "id": id, "label": "Talk to " + a.display}
	for v in vehicles:
		var d = p.distance_to(v.global_position)
		if d < 3.2 and d < best: best = d; focus = {"kind": "veh", "v": v, "label": "Drive the " + v.kind + "  (F)"}
	if focus == null:
		for t in world.data.get("interactables", []):
			if t.get("npc") != null: continue
			var d = Vector2(t.x - p.x, t.z - p.z).length()
			if d < maxf(float(t.get("r", 2.0)), 1.6) and d < best: best = d; focus = {"kind": "t", "t": t, "label": str(t.label)}
	if focus == null and media:
		for f in media.frames:
			var d = Vector2(f.pos.x - p.x, f.pos.z - p.z).length()
			if d < 2.2 and d < best: best = d; focus = {"kind": "painting", "f": f, "label": "Study the painting: " + f.title}
	if focus == null and missions.tracked != "":
		var s = missions.cur(missions.tracked)
		var w = missions.where(missions.tracked)
		if s and s.k in ["test", "ev"] and w != null and p.distance_to(w) < 4.0:
			focus = {"kind": "mis", "label": missions.objective(missions.tracked)}

func _unhandled_input(e: InputEvent) -> void:
	if world == null or player == null or in_menu: return
	if e.is_action_pressed("menu"):
		if ui.panel_open(): ui.close_panel()
		else: pause_menu()
		return
	if Game.paused_ui: return
	if e.is_action_pressed("interact") and focus:
		match focus.kind:
			"npc": talk.open(focus.id)
			"veh": player.enter_vehicle(focus.v)
			"t": life.interact(focus.t)
			"mis": missions.advance(missions.tracked)
			"painting":
				Game.say("🖼 " + focus.f.title + " — it seems to breathe as you look at it.")
				missions.emit("paintings")
	elif e.is_action_pressed("vehicle"):
		if player.driving: player.exit_vehicle()
		elif focus and focus.kind == "veh": player.enter_vehicle(focus.v)
	elif e.is_action_pressed("journal"): journal()
	elif e.is_action_pressed("inventory"): inventory()
	elif e.is_action_pressed("business"): life.business_menu()
	elif e.is_action_pressed("radio"): life.radio_toggle()
	elif e.is_action_pressed("map"): ui.minimap.big = not ui.minimap.big; ui.minimap.size = Vector2(560, 560) if ui.minimap.big else Vector2(220, 220); ui.minimap.position = Vector2(-576, -576) if ui.minimap.big else Vector2(-236, -236)
	elif e.is_action_pressed("gfx"): apply_preset(env.cycle_preset()); Game.say("Graphics: " + env.preset_name)
	elif e.is_action_pressed("wait"): Game.S.time += 1.0; Game.say("An hour passes… " + Game.clock_text())

# ---------------------------------------------------------------- journal / pause menu
func journal() -> void:
	var body = ""
	var opts = []
	for id in missions.st().a:
		if not missions.defs.has(id): continue
		body += "⭐ %s — %s\n" % [Game.t(missions.defs[id].title), missions.objective(id)]
		opts.append(["Track: " + Game.t(missions.defs[id].title), func(): missions.tracked = id; ui.close_panel()])
	if body == "": body = "No active missions. People with jobs: Pip (La Finca), Zil (café), Luma, Kiko, Sol, Dash… or take one from the board below.\n"
	for id in missions.board().slice(0, 6):
		opts.append(["Board: " + Game.t(missions.defs[id].title), func(): missions.start(id); ui.close_panel()])
	var done: int = missions.st().d.size()
	body += "\nCompleted: %d   ·   relationships: " % done
	for id in Game.S.rel: body += "%s ♥%d  " % [id.capitalize(), int(Game.S.rel[id].get("aff", 0))]
	opts.append(["Close", func(): ui.close_panel()])
	ui.open_panel("Journal", body, opts)

func inventory() -> void:
	var opts = []
	var body = ""
	for id in Game.S.items:
		if Game.item_count(id) <= 0: continue
		var it = Game.shared.get("items", {}).get(id, {})
		body += "%s %s × %d
" % [str(it.get("ic", "•")), Game.item_name(id), Game.item_count(id)]
		if str(it.get("use", "")) in ["eat", "drink", "smoke", "play", "look", "alien", ""] and opts.size() < 8:
			var iid: String = id
			opts.append(["Use: " + Game.item_name(id), func(): use_item(iid); inventory()])
	if body == "": body = "Your bag is empty. Buy food and drinks at counters and stalls (E)."
	opts.append(["Close", func(): ui.close_panel()])
	ui.open_panel("Backpack", body, opts)

func use_item(id: String) -> void:
	if Game.item_count(id) <= 0: return
	var it = Game.shared.get("items", {}).get(id, {})
	if not it.get("keep", false): Game.add_item(id, -1)
	Game.stat_add("consumed")
	Game.say(Game.t(it.get("say")) if it.get("say") != null else "You use the " + Game.item_name(id) + ".")
	missions.emit("use")

func offer_dynamic_mission() -> void:
	var id: String = missions.make_dynamic()
	if id != "": Game.say("Someone needs help: %s  (J → board)" % Game.t(missions.defs[id].title))

func on_event(e: Dictionary) -> void:
	if e.kind == "festival" and life: life._play_stage(true)

func pause_menu() -> void:
	var opts = [
		["Resume", func(): ui.close_panel()],
		["Save", func(): Game.write_save(); Game.say("Saved."); ui.close_panel()],
		["Graphics: %s (cycle)" % env.preset_name, func(): apply_preset(env.cycle_preset()); pause_menu()],
		["Export save for the browser edition", func(): var p = OS.get_system_dir(OS.SYSTEM_DIR_DOWNLOADS).path_join("apeverse-desktop-save.json"); Game.export_browser_save(p); Game.say("Saved to " + p)],
	]
	for w in Game.manifest.get("worlds", []):
		if w.id != world.id:
			var wid: String = w.id
			opts.append(["Travel to %s" % w.name, func(): Game.write_save(); Game.S.pos = null; start_game(wid)])
	opts.append(["Save and quit", func(): Game.write_save(); get_tree().quit()])
	ui.open_panel("Paused", Game.clock_text() + "   ·   ¢%d" % Game.S.money, opts)

# ---------------------------------------------------------------- showcase screenshots (--shots=DIR)
func _shots() -> void:
	var dir: String = Game.args.shots if Game.args.shots != "1" else ProjectSettings.globalize_path("user://shots")
	DirAccess.make_dir_recursive_absolute(dir)
	player.frozen = true
	var plan = [
		["01_arrival_morning", 9.5, Vector3(0, 0, 95), 0.0, -0.12, 5.0],
		["02_plaza_noon", 12.5, Vector3(6, 0, 34), 0.15, -0.18, 6.0],
		["03_stage_sunset", 18.2, Vector3(-8, 0, 66), 0.35, -0.1, 7.0],
		["04_town_dusk_high", 19.0, Vector3(30, 0, 30), 0.8, -0.35, 14.0],
		["05_night_neon", 21.5, Vector3(0, 0, 30), 0.0, -0.1, 5.0],
		["06_npc_close", 11.0, Vector3.INF, 0.0, -0.08, 2.6],
		["07_driving", 16.5, Vector3.INF, 0.0, -0.2, 7.0],
	]
	if world.id != "ape_town":
		# other worlds: the first public places, each looking at the next one
		var pl = []
		for p in world.data.get("places", []):
			if not str(p.id).begins_with("lw_in_") and not str(p.id).begins_with("home_"): pl.append(p)
		for i in mini(5, pl.size() - 1):
			plan[i][2] = Vector3(pl[i].x, 0, pl[i].z)
			plan[i][3] = atan2(-(pl[i + 1].x - pl[i].x), -(pl[i + 1].z - pl[i].z))
	for s in plan:
		Game.S.time = s[1]
		env.update_time(s[1])
		var pos: Vector3 = s[2]
		if s[0] == "06_npc_close" and world.npcs.size():
			var a = world.npcs.values()[0]
			a.busy_until = Time.get_ticks_msec() / 1000.0 + 30; a.face_target = null
			pos = a.global_position + Vector3(1.6, 0, 1.6)
			player.teleport(pos, atan2(-(a.global_position.x - pos.x), -(a.global_position.z - pos.z)))
			player.yaw += 0.75
			a.say_bubble("Welcome to Ape Town! First time here?", 20)
		elif s[0] == "07_driving" and vehicles.size():
			player.teleport(vehicles[0].global_position + Vector3(2, 0, 0), 0)
			player.enter_vehicle(vehicles[0])
			player.yaw = vehicles[0].rotation.y + 0.6
		else:
			pos.y = world.ground_y(pos.x, pos.z)
			player.teleport(pos, s[3])
		player.pitch = s[4]
		player.arm.spring_length = s[5]
		await get_tree().create_timer(2.5).timeout
		get_viewport().get_texture().get_image().save_jpg(dir.path_join(Game.args.get("world", "ape_town") + "_" + s[0] + "_" + env.preset_name + ".jpg"), 0.88)
		print("[shots] ", s[0])
	get_tree().quit()

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST:
		print("[apeverse] window close requested (", Time.get_time_string_from_system(), ")")
	elif what == NOTIFICATION_APPLICATION_FOCUS_OUT and Game.args.has("bench"):
		print("[apeverse] bench window lost focus (", Time.get_time_string_from_system(), ")")
