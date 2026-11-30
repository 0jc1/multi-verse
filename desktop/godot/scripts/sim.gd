# Apeverse Desktop - living-world simulation: named NPCs with daily routines and relationships, crowds, AI traffic,
# spontaneous events and festivals. Budgeted by the graphics preset (crowd / traffic counts, animation LOD).
extends Node3D

const AgentScript := preload("res://scripts/agent.gd")
const TrafficCar := preload("res://scripts/traffic.gd")

var world
var player
var agents: Array = []           # named NPCs
var crowd: Array = []
var cars: Array = []
var event = {}                  # current spontaneous event {kind, until, pos, label}
var next_event_hour = 11.0
var festival_on = false
var no_festival = false
var stats = {"npcs": 0, "crowd": 0, "traffic": 0, "sim_ms": 0.0, "events": 0}
var _hour_last = -1
var social_places = []
var food_places = []
var night_places = []
var stage_pos = Vector3.ZERO

const PALETTE := [0xff4fd8, 0x3de6ff, 0xffd23d, 0x7cff5a, 0xff7a3d, 0x9b6bff, 0x18b5a4, 0xf2f2f2, 0x2c2c48, 0xd6336c]
const FURS := [0x7a4a2a, 0x5b3a22, 0x9a6a3f, 0x3b2a20, 0xb88a5a, 0x6e5b4e, 0x4a3b33]

func setup(w, p) -> void:
	world = w; player = p
	name = "Sim"
	for pid in world.place_by_id:
		if pid.begins_with("home_") or pid.begins_with("lw_in_"): continue
		social_places.append(pid)
	for pid in ["zil", "at_snack", "plaza", "asia", "finca"]: if world.place_by_id.has(pid): food_places.append(pid)
	for pid in ["stage", "plaza", "zil", "cinema", "crystal"]: if world.place_by_id.has(pid): night_places.append(pid)
	if food_places.is_empty(): food_places = social_places.duplicate()
	if night_places.is_empty(): night_places = social_places.duplicate()
	stage_pos = world.place_pos("stage") if world.place_by_id.has("stage") else world.place_pos(social_places[0]) if social_places.size() else Vector3.ZERO

func spawn_all(preset: Dictionary) -> void:
	var looks: Dictionary = world.data.get("npcLooks", {})
	var personas: Dictionary = Game.shared.get("npcs", {})
	var ids = []
	for n in world.data.get("npcs", []):
		if n.id in ids: continue
		ids.append(n.id)
		var lk = looks.get(n.id)
		if lk == null and personas.has(n.id): lk = personas[n.id].get("look")
		if lk == null: lk = _random_look(n.id.hash())
		var a = AgentScript.new()
		add_child(a)
		var nm: String = n.get("name") if n.get("name") else n.id.capitalize()
		a.setup(world, n.id, nm, lk)
		a.post = Vector3(n.x, world.ground_y(n.x, n.z), n.z)
		a.global_position = a.post
		_make_routine(a)
		world.npcs[n.id] = a
		agents.append(a)
	# friendships between NPCs (stable per pair): they look for each other in the evening
	for a in agents:
		if agents.size() > 1:
			var b = agents[abs(("f" + a.npc_id).hash()) % agents.size()]
			if b != a: a.friend = b.npc_id
	set_density(preset)
	stats.npcs = agents.size()

func _random_look(h: int) -> Dictionary:
	h = absi(h)
	return {"fur": FURS[h % FURS.size()], "shirt": PALETTE[(h >> 3) % PALETTE.size()], "pants": PALETTE[(h >> 7) % PALETTE.size()], "hat": PALETTE[(h >> 11) % PALETTE.size()] if h % 3 == 0 else 0}

func _make_routine(a) -> void:
	var h = absi(a.npc_id.hash())
	var home_pid: String = social_places[h % social_places.size()] if social_places.size() else ""
	a.home = world.place_pos(home_pid) + Vector3((h % 7) - 3, 0, ((h >> 4) % 7) - 3)
	var food: String = food_places[(h >> 2) % food_places.size()]
	var eve: String = night_places[(h >> 5) % night_places.size()]
	var start = 6.5 + (h % 4) * 0.5
	a.routine = [
		[0.0, a.home, "sleep", "home"],
		[start, world.place_pos(food), "sit", "breakfast at " + food],
		[start + 1.5, a.post, "work", "work"],
		[12.5 + (h % 3) * 0.5, world.place_pos(food_places[(h >> 3) % food_places.size()]), "sit", "lunch"],
		[14.0, a.post, "work", "work"],
		[18.0, null, "talk", "meet a friend"],
		[20.0, world.place_pos(eve), "dance" if eve == "stage" else "sit", "evening at " + eve],
		[23.0 + (h % 2) * 0.5, a.home, "sleep", "home"],
	]

func set_density(preset: Dictionary) -> void:
	var want_crowd: int = preset.get("crowd", 30)
	var want_cars: int = preset.get("traffic", 5)
	while crowd.size() < want_crowd:
		var a = AgentScript.new(); add_child(a)
		a.setup(world, "", "", _random_look(randi()), randf_range(0.92, 1.06))
		a.global_position = world.random_walk_point()
		a.speed = randf_range(1.0, 1.6)
		crowd.append(a)
	while crowd.size() > want_crowd: crowd.pop_back().queue_free()
	while cars.size() < want_cars:
		var c = TrafficCar.new(); add_child(c); c.setup(world, cars.size()); cars.append(c)
	while cars.size() > want_cars: cars.pop_back().queue_free()
	for a in agents + crowd: a.rig.mesh_inst.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if preset.get("char_shadows", true) else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	stats.crowd = crowd.size(); stats.traffic = cars.size()

func slot_for(a, hour: float) -> int:
	var k = 0
	for i in a.routine.size():
		if hour >= a.routine[i][0]: k = i
	return k

func _process(delta: float) -> void:
	var t0 = Time.get_ticks_usec()
	var hour: float = fmod(Game.S.time, 24.0)
	var ppos: Vector3 = player.global_position
	var cam: Camera3D = get_viewport().get_camera_3d()
	var cpos = cam.global_position if cam else ppos
	# named NPCs: follow the routine
	for a in agents:
		var s = slot_for(a, hour)
		if event.get("kind", "") == "festival" and hour >= 18.0 and a.routine[s][2] != "sleep": s = -2
		if s != a.cur_slot:
			a.cur_slot = s
			if s == -2:
				a.hidden_sleep = false; a.visible = true
				a.go_to(stage_pos + Vector3(randf_range(-6, 6), 0, randf_range(-6, 6)), "dance", "festival")
			else:
				var slot = a.routine[s]
				var where = slot[1]
				if slot[2] == "talk":
					var f = world.npcs.get(a.friend)
					where = (f.global_position + Vector3(1.2, 0, 0)) if f else world.place_pos("plaza")
					a.face_target = f.global_position if f else null
				else:
					a.face_target = null
				if slot[2] == "sleep" and a.global_position.distance_to(where) < 3.0:
					a.hidden_sleep = true; a.visible = false
				else:
					a.hidden_sleep = false; a.visible = true
					a.go_to(where, slot[2], slot[3])
		if a.hidden_sleep == false and a.act == "sleep" and a.arrived():
			a.hidden_sleep = true; a.visible = false
		_lod(a, cpos)
		a.tick(delta, ppos, false)
		# barks when the player walks past
		if a.visible and not a.bubble.visible and ppos.distance_to(a.global_position) < 4.0 and randf() < delta * 0.15:
			a.say_bubble(_bark(a.npc_id), 3.5)
	# crowd: wander between places, gather at events
	for a in crowd:
		_lod(a, cpos)
		if a.arrived():
			if event.has("pos") and randf() < 0.6:
				a.go_to(event.pos + Vector3(randf_range(-7, 7), 0, randf_range(-7, 7)), "dance" if event.kind in ["festival", "busker"] else "idle", event.kind)
			elif randf() < delta * 0.5 or a.act != "idle":
				var pid: String = social_places[randi() % social_places.size()] if social_places.size() else ""
				a.go_to(world.place_pos(pid) + Vector3(randf_range(-5, 5), 0, randf_range(-5, 5)), "idle", pid)
		a.tick(delta, ppos, false)
	_events(hour)
	stats.sim_ms = lerpf(stats.sim_ms, (Time.get_ticks_usec() - t0) / 1000.0, 0.1)

func _lod(a, cpos: Vector3) -> void:
	var d = a.global_position.distance_to(cpos)
	a.rig.lod_skip = 0 if d < 18 else (1 if d < 40 else 3)
	a.rig.visible = d < 140

func _bark(id: String) -> String:
	var p = Game.shared.get("npcs", {}).get(id, {})
	var lines: Array = p.get("barks", [])
	if lines.is_empty(): lines = p.get("greet", [])
	if lines.is_empty():
		lines = ["Nice day for it.", "Have you seen the stage tonight?", "Zil's coffee is dangerous.", "Ape Town never sleeps. Well, I do."]
	return str(lines[randi() % lines.size()])

# ---------------------------------------------------------------- spontaneous events + festivals
func _events(hour: float) -> void:
	var h = int(hour)
	if event.has("until") and (hour > event.until or (hour < 1 and event.until > 23)):
		Game.say("The %s is over." % event.label)
		if event.kind == "festival": festival_on = false
		event = {}
	if h == _hour_last: return
	_hour_last = h
	# a festival every third evening (and on the first night, so a short play session sees one)
	if h == 19 and (Game.S.day % 3 == 1) and event.is_empty() and not no_festival:
		_start({"kind": "festival", "label": "Stone Ape night festival", "pos": stage_pos, "until": 23.5})
		return
	if hour >= next_event_hour and event.is_empty() and h >= 9 and h <= 22:
		next_event_hour = hour + randf_range(2.0, 4.0)
		var kinds = ["busker", "market_rush", "help", "rain"]
		var k: String = kinds[randi() % kinds.size()]
		var pid: String = social_places[randi() % social_places.size()] if social_places.size() else ""
		match k:
			"busker": _start({"kind": "busker", "label": "street performance at " + pid.capitalize(), "pos": world.place_pos(pid), "until": hour + 1.5})
			"market_rush": _start({"kind": "market_rush", "label": "market rush (prices -30%)", "pos": world.place_pos("finca") if world.place_by_id.has("finca") else world.place_pos(pid), "until": hour + 1.0})
			"rain": _start({"kind": "rain", "label": "tropical shower", "until": hour + 1.0})
			"help":
				if get_parent().has_method("offer_dynamic_mission"): get_parent().offer_dynamic_mission()

func _start(e: Dictionary) -> void:
	event = e
	stats.events += 1
	Game.say("Happening now: " + e.label)
	if e.kind == "festival": festival_on = true
	if get_parent().has_method("on_event"): get_parent().on_event(e)
