# Apeverse Desktop - creative and business life: shop counters (the browser's interactables), businesses you can buy and run,
# homes, and the long-term ventures of the browser edition (music career, clothing brand, hostels / bars / restaurants / nightclubs
# you build on a lot, festivals you organise). Daily payouts at 06:00. Plus music: stage speakers (positional) and car radio.
extends Node

var main
var world
var ui
var stage_player: AudioStreamPlayer3D
var radio_player: AudioStreamPlayer
var playlists = {}
var station = 0
var _last_day = -1
var built = []                       # venture buildings (nodes)

const BIZ_PRICE := {"cafe": 22000, "bar": 38000, "food": 15000, "shop": 30000, "gallery": 34000, "records": 28000}
const BIZ_BASE := {"cafe": 420, "bar": 760, "food": 330, "shop": 520, "gallery": 600, "records": 480}
const VENTURES := {
	"hostel":     {"name": "Hostel", "cost": 45000, "base": 900, "col": Color(0.24, 0.9, 1.0), "h": 9.0},
	"bar":        {"name": "Bar", "cost": 30000, "base": 650, "col": Color(1.0, 0.55, 0.2), "h": 5.0},
	"restaurant": {"name": "Restaurant", "cost": 36000, "base": 760, "col": Color(0.5, 0.95, 0.4), "h": 6.0},
	"nightclub":  {"name": "Nightclub", "cost": 60000, "base": 1300, "col": Color(1.0, 0.31, 0.85), "h": 7.0},
}

func setup(m) -> void:
	main = m; world = m.world; ui = m.ui; name = "Life"
	_music_setup()
	for v in Game.S.ventures: _build_venture(v)

# ---------------------------------------------------------------- interactables (browser shop counters, booths, doors…)
func label_of(t: Dictionary) -> String:
	return str(t.get("label", ""))

func price_of(label: String) -> int:
	var rx = RegEx.new(); rx.compile("\\((\\d+)\\s*credits?\\)")
	var m = rx.search(label)
	return int(m.get_string(1)) if m else 0

func item_for(label: String) -> String:
	var l = label.to_lower()
	var best = ""
	for id in Game.shared.get("items", {}):
		var it = Game.shared.items[id]
		var nm = Game.t(it.get("n")).to_lower()
		if nm != "" and (l.find(nm) >= 0 or l.find(id.replace("_", " ")) >= 0): best = id
	return best

func interact(t: Dictionary) -> void:
	var label = label_of(t)
	var price = price_of(label)
	if main.sim.event.get("kind", "") == "market_rush" and price > 0: price = maxi(1, int(price * 0.7))
	var biz = _biz_near(Vector3(t.x, 0, t.z))
	if price > 0:
		if not Game.pay(price): return
		var it = item_for(label)
		if it != "":
			Game.add_item(it); Game.say("Bought %s (−%d ¢). It's in your bag." % [Game.item_name(it), price])
		else:
			var thing = label.replace("(%d credits)" % price_of(label), "").strip_edges()
			Game.add_item("snack"); Game.say("%s  (−%d ¢)" % [thing, price])
		if biz and Game.S.biz.has(biz.name): Game.S.biz[biz.name].sales = int(Game.S.biz[biz.name].get("sales", 0)) + price
	else:
		Game.say(label if label != "" else "Nothing happens.")
	main.missions.on_interact(label)
	main.hud_refresh()

func _biz_near(p: Vector3):
	var best = null; var bd = 12.0
	for b in world.data.get("businesses", []):
		var d = Vector2(b.x - p.x, b.z - p.z).length()
		if d < bd: bd = d; best = b
	return best

# ---------------------------------------------------------------- businesses: buy and run (B = business phone)
func business_menu() -> void:
	var opts = []
	var p: Vector3 = main.player.global_position
	var near = _biz_near(p)
	var body = "Cash: ¢%d   ·   Reputation ★%d   ·   Fans %d\n" % [Game.S.money, int(Game.S.rep), int(Game.S.career.fans)]
	var owned: Dictionary = Game.S.biz
	if owned.size():
		body += "\nYour businesses:"
		for n in owned: body += "\n  • %s (%s) staff %d, prices %s, daily ≈ ¢%d" % [n, owned[n].kind, owned[n].staff, ["low", "fair", "high"][owned[n].price], _income(owned[n])]
	for v in Game.S.ventures: body += "\n  • %s \"%s\" daily ≈ ¢%d" % [VENTURES[v.kind].name, v.name, _v_income(v)]
	if near and not owned.has(near.name):
		var cost: int = BIZ_PRICE.get(near.kind, 25000)
		opts.append(["Buy %s (%s) for ¢%d" % [near.name, near.kind, cost], func(): _buy_biz(near, cost)])
	if near and owned.has(near.name):
		var b: Dictionary = owned[near.name]
		opts.append(["Hire staff (¢%d) at %s" % [1500 * (b.staff + 1), near.name], func(): if Game.pay(1500 * (b.staff + 1)): b.staff += 1; Game.say("Hired. Staff: %d" % b.staff); business_menu()])
		opts.append(["Change prices (now %s)" % ["low", "fair", "high"][b.price], func(): b.price = (b.price + 1) % 3; business_menu()])
		opts.append(["Run a promotion night (¢800)", func(): if Game.pay(800): b.promo = Game.S.day; Game.S.rep += 1; Game.say("Promo booked for tonight at %s." % near.name); business_menu()])
	opts.append(["Ventures: build a hostel / bar / restaurant / nightclub…", func(): _venture_menu()])
	opts.append(["Music career…", func(): _music_menu()])
	opts.append(["Clothing brand…", func(): _brand_menu()])
	opts.append(["Organise a festival at the stage (¢5000)", func(): _organise_festival()])
	var hm = _home_near(p)
	if hm: opts.append(["Home: %s — buy ¢%d / rent ¢%d per day" % [Game.t(hm.name), hm.price, hm.rent], func(): _home_menu(hm)])
	opts.append(["Close", func(): ui.close_panel()])
	ui.open_panel("APE·BIZ  —  businesses & ventures", body, opts)

func _income(b: Dictionary) -> int:
	var base: float = BIZ_BASE.get(b.kind, 400)
	var price_f: float = [0.8, 1.0, 1.2][b.price]
	var demand: float = [1.15, 1.0, 0.8][b.price]
	var fest = 1.6 if main.sim.festival_on else 1.0
	return int(base * price_f * demand * (1.0 + 0.25 * b.staff) * (1.0 + Game.S.rep * 0.01) * fest - 120 * b.staff)

func _v_income(v: Dictionary) -> int:
	return int(VENTURES[v.kind].base * (1.0 + Game.S.rep * 0.012) * (1.0 + int(Game.S.career.fans) * 0.0005))

func _buy_biz(b, cost: int) -> void:
	if not Game.pay(cost): return
	Game.S.biz[b.name] = {"kind": b.kind, "staff": 1, "price": 1, "sales": 0, "x": b.x, "z": b.z}
	Game.S.rep = int(Game.S.rep) + 3
	Game.say("You own %s now. Income is paid every morning at 06:00." % b.name)
	Game.write_save(); business_menu()

func _home_near(p: Vector3):
	for h in world.data.get("homes", []):
		var pid: String = "home_" + str(h.id)
		if world.place_by_id.has(pid) and world.place_pos(pid).distance_to(p) < 15: return h
	return null

func _home_menu(h) -> void:
	var owned: bool = h.id in Game.S.homes
	var opts = []
	if not owned:
		opts.append(["Buy for ¢%d" % h.price, func(): if Game.pay(int(h.price)): Game.S.homes.append(h.id); Game.say("Welcome home: " + Game.t(h.name)); Game.write_save(); ui.close_panel()])
	else:
		opts.append(["Sleep until 08:00 (saves the game)", func(): sleep_home()])
	opts.append(["Back", func(): business_menu()])
	ui.open_panel(Game.t(h.name), "Category: %s   ·   price ¢%d   ·   rent ¢%d/day" % [h.cat, h.price, h.rent], opts)

func sleep_home() -> void:
	if Game.S.time > 8.0: Game.S.day += 1
	Game.S.time = 8.0
	if not (Game.S.get("stats") is Dictionary): Game.S.stats = {}
	Game.S.stats.slept_day = Game.S.day
	Game.write_save(); Game.say("You slept well. Day %d." % Game.S.day)
	ui.close_panel()

# ---------------------------------------------------------------- ventures: architecture on the brand row / free lots
func _venture_menu() -> void:
	var opts = []
	for k in VENTURES:
		var v: Dictionary = VENTURES[k]
		opts.append(["Build a %s here (¢%d) — earns ≈ ¢%d/day" % [v.name.to_lower(), v.cost, v.base], func(): _build_new(k)])
	opts.append(["Back", func(): business_menu()])
	ui.open_panel("Build a venture", "Pick a type. It is built on the nearest free lot next to you, with your brand colours and a neon sign.", opts)

func _build_new(kind: String) -> void:
	var p: Vector3 = main.player.global_position
	var spot = _free_lot(p)
	if spot == Vector3.INF: Game.say("No free lot here. Try an open area (e.g. the brand row)."); return
	if not Game.pay(VENTURES[kind].cost): return
	var names = ["Banana Republic", "Lotus Lodge", "Vine & Dine", "The Canopy", "Moonbeam", "Ape Escape", "Jungle Juice", "Neon Grove"]
	var v = {"kind": kind, "name": names[randi() % names.size()], "x": spot.x, "z": spot.z, "yaw": main.player.yaw, "day": Game.S.day}
	Game.S.ventures.append(v)
	_build_venture(v)
	Game.S.rep = int(Game.S.rep) + 4
	Game.say("Opened %s \"%s\"!" % [VENTURES[kind].name, v.name])
	Game.write_save(); ui.close_panel()

func _free_lot(p: Vector3) -> Vector3:
	for r in [8, 12, 16, 22, 30, 40, 55]:
		for k in 12:
			var a = TAU * k / 12.0
			var q = p + Vector3(cos(a), 0, sin(a)) * r
			var ok = true
			for dx in [-5, 0, 5]:
				for dz in [-5, 0, 5]:
					var c: Vector2i = world.world_to_cell(q + Vector3(dx, 0, dz))
					if not world.astar.region.has_point(c) or world.astar.is_point_solid(c): ok = false
			for v in Game.S.ventures: if Vector2(v.x - q.x, v.z - q.z).length() < 14: ok = false
			if ok: return Vector3(q.x, world.ground_y(q.x, q.z), q.z)
	return Vector3.INF

func _build_venture(v: Dictionary) -> void:
	var spec: Dictionary = VENTURES[v.kind]
	var n = StaticBody3D.new(); n.name = "Venture_" + v.name
	world.add_child(n)
	n.global_position = Vector3(v.x, world.ground_y(v.x, v.z), v.z)
	n.rotation.y = v.get("yaw", 0.0)
	var h: float = spec.h
	var wall = StandardMaterial3D.new(); wall.albedo_color = Color(0.96, 0.92, 0.86); wall.roughness = 0.85
	var trim = StandardMaterial3D.new(); trim.albedo_color = spec.col; trim.roughness = 0.4; trim.emission_enabled = true; trim.emission = spec.col; trim.emission_energy_multiplier = 0.6
	var glass = StandardMaterial3D.new(); glass.albedo_color = Color(0.15, 0.2, 0.3); glass.metallic = 0.8; glass.roughness = 0.08
	_box(n, Vector3(8, h, 7), Vector3(0, h * 0.5, 0), wall)
	_box(n, Vector3(8.4, 0.4, 7.4), Vector3(0, h + 0.2, 0), trim)
	for fl in int(h / 3.0):
		_box(n, Vector3(6.5, 1.4, 0.1), Vector3(0, 1.6 + fl * 3.0, -3.52), glass)
	_box(n, Vector3(1.6, 2.4, 0.12), Vector3(0, 1.2, -3.55), trim)
	var sign = Label3D.new(); sign.text = v.name.to_upper() + "\n" + spec.name.to_upper(); sign.font_size = 96; sign.pixel_size = 0.012
	sign.modulate = spec.col; sign.outline_size = 18; sign.outline_modulate = Color(0.1, 0.02, 0.15); sign.position = Vector3(0, h + 1.6, -3.6)
	n.add_child(sign)
	var lamp = OmniLight3D.new(); lamp.light_color = spec.col; lamp.omni_range = 10; lamp.light_energy = 1.5; lamp.position = Vector3(0, 3, -5); n.add_child(lamp)
	var cs = CollisionShape3D.new(); var bs = BoxShape3D.new(); bs.size = Vector3(8, h, 7); cs.shape = bs; cs.position = Vector3(0, h * 0.5, 0); n.add_child(cs)
	built.append(n)

func _box(parent: Node3D, s: Vector3, p: Vector3, m: Material) -> void:
	var mi = MeshInstance3D.new(); var b = BoxMesh.new(); b.size = s; mi.mesh = b; mi.position = p; mi.material_override = m; parent.add_child(mi)

# ---------------------------------------------------------------- music career
func _music_menu() -> void:
	var c: Dictionary = Game.S.career
	var body = "Fans: %d   ·   gigs played: %d   ·   tracks released: %d%s" % [c.fans, c.gigs, c.tracks, ("   ·   label: " + c.label) if c.label != "" else ""]
	var opts = []
	var at_stage: bool = main.player.global_position.distance_to(world.place_pos("stage")) < 18 if world.place_by_id.has("stage") else true
	if at_stage: opts.append(["Play a gig on the stage now", func(): perform()])
	else: opts.append(["(Go to the stage to play a gig)", func(): pass])
	opts.append(["Record and release a track (¢1200)", func(): if Game.pay(1200): c.tracks += 1; c.fans += 20 + randi() % 30; Game.say("Track #%d is out. Royalties every morning." % c.tracks); _music_menu()])
	if c.label == "" and c.tracks >= 3: opts.append(["Found your own record label (¢15000)", func(): if Game.pay(15000): c.label = "Stone Ape Records"; Game.S.rep += 5; _music_menu()])
	opts.append(["Back", func(): business_menu()])
	ui.open_panel("Music career", body, opts)

func perform() -> void:
	ui.close_panel()
	var c: Dictionary = Game.S.career
	var crowd = 0
	for a in main.sim.crowd:
		if randf() < 0.7:
			a.go_to(world.place_pos("stage") + Vector3(randf_range(-7, 7), 0, randf_range(3, 12)), "dance", "gig"); crowd += 1
	main.player.rig.mode = "dance"
	_play_stage(true)
	Game.say("You're on! The crowd is gathering…")
	await get_tree().create_timer(12.0).timeout
	main.player.rig.mode = "idle"
	var fans = 10 + crowd * 2 + int(Game.S.rep * 0.5)
	var pay = 150 + crowd * 25 + c.fans / 10
	c.fans += fans; c.gigs += 1
	Game.earn(pay, "Gig: +%d fans" % fans)

# ---------------------------------------------------------------- clothing brand
func _brand_menu() -> void:
	var b: Dictionary = Game.S.brand
	var opts = []
	if b.is_empty():
		opts.append(["Start a brand: \"Stoned Ape Co.\" (¢8000)", func(): if Game.pay(8000): Game.S.brand = {"name": "Stoned Ape Co.", "col": 0xff4fd8, "stock": 0, "sold": 0}; _brand_menu()])
	else:
		opts.append(["Produce 50 shirts (¢1500)", func(): if Game.pay(1500): b.stock += 50; Game.say("50 shirts in stock. Walkers will start wearing them."); _wear_brand(); _brand_menu()])
		opts.append(["Change colourway", func(): b.col = [0xff4fd8, 0x3de6ff, 0xffd23d, 0x7cff5a, 0x9b6bff][randi() % 5]; _wear_brand(); _brand_menu()])
	opts.append(["Back", func(): business_menu()])
	var body = "No brand yet." if b.is_empty() else "%s · stock %d · sold %d" % [b.name, b.stock, b.sold]
	ui.open_panel("Clothing brand", body, opts)

func _wear_brand() -> void:
	# shirts sold so far show up on the crowd: rebuild the rig colours of a share of walkers
	var b: Dictionary = Game.S.brand
	if b.is_empty(): return
	var share = clampi(int(b.sold / 5) + 2, 2, main.sim.crowd.size())
	for i in share:
		var a = main.sim.crowd[i]
		var lk = {"fur": a.rig.look.get("fur", 0x7a4a2a), "shirt": b.col, "pants": a.rig.look.get("pants", 0x2c2c48)}
		a.rig.queue_free(); a.rig = ApeRig.new(); a.add_child(a.rig); a.rig.build(lk)

# ---------------------------------------------------------------- festivals
func _organise_festival() -> void:
	if not Game.pay(5000): return
	ui.close_panel()
	main.sim._start({"kind": "festival", "label": "your festival at the stage", "pos": main.sim.stage_pos, "until": minf(fmod(Game.S.time, 24.0) + 3.0, 23.9)})
	_play_stage(true)
	Game.S.rep = int(Game.S.rep) + 3
	get_tree().create_timer(Game.HOUR_SECONDS * 3.0).timeout.connect(func(): Game.earn(2500 + int(Game.S.career.fans) * 3, "Festival ticket sales"))

# ---------------------------------------------------------------- daily economy
func tick() -> void:
	if int(Game.S.day) != _last_day and fmod(Game.S.time, 24.0) >= 6.0:
		if _last_day != -1: _payday()
		_last_day = int(Game.S.day)

func _payday() -> void:
	var total = 0
	for n in Game.S.biz: total += _income(Game.S.biz[n])
	for v in Game.S.ventures: total += _v_income(v)
	total += int(Game.S.career.tracks) * (5 + int(Game.S.career.fans) / 50)
	var b: Dictionary = Game.S.brand
	if not b.is_empty() and b.stock > 0:
		var sold = mini(b.stock, 3 + int(Game.S.rep / 4) + randi() % 6)
		b.stock -= sold; b.sold += sold; total += sold * 35
	for h in Game.S.homes: pass
	if total != 0: Game.earn(total, "Morning payout from your businesses")
	Game.write_save()

# ---------------------------------------------------------------- music
func _music_setup() -> void:
	var music: Dictionary = Game.shared.get("music", {})
	for key in music:
		var files = []
		for t in music[key].get("tracks", []):
			var f: String = t.get("file", "") if t is Dictionary else str(t)
			var p = Game.content_dir.path_join("music").path_join(key).path_join(f.get_file())
			if FileAccess.file_exists(p): files.append({"path": p, "title": t.get("title", f.get_file()) if t is Dictionary else f.get_file()})
		if files.size(): playlists[key] = {"name": music[key].get("name", key), "tracks": files, "i": 0}
	stage_player = AudioStreamPlayer3D.new(); stage_player.unit_size = 14.0; stage_player.max_distance = 140.0; stage_player.volume_db = -2.0
	world.add_child(stage_player)
	if world.place_by_id.has("stage"): stage_player.global_position = world.place_pos("stage") + Vector3(0, 3, 0)
	stage_player.finished.connect(func(): _play_stage(true))
	radio_player = AudioStreamPlayer.new(); radio_player.volume_db = -6.0; add_child(radio_player)
	radio_player.finished.connect(func(): _next_radio())
	_play_stage(false)

func _stream(path: String) -> AudioStream:
	var s = AudioStreamMP3.new()
	s.data = FileAccess.get_file_as_bytes(path)
	return s

func _stage_list() -> Dictionary:
	var pl: String = world.data.get("desktop", {}).get("playlist", "")
	if playlists.has(pl): return playlists[pl]
	if playlists.has("stone_ape_band"): return playlists.stone_ape_band
	return playlists.values()[0] if playlists.size() else {}

func _play_stage(next: bool) -> void:
	var l = _stage_list()
	if l.is_empty(): return
	if next: l.i = (l.i + 1) % l.tracks.size()
	stage_player.stream = _stream(l.tracks[l.i].path)
	stage_player.play()

func radio_toggle() -> void:
	var keys = playlists.keys()
	if keys.is_empty(): Game.say("No music in the content folder."); return
	station = (station + 1) % (keys.size() + 1)
	if station == keys.size():
		radio_player.stop(); Game.say("Radio off"); return
	_next_radio()

func _next_radio() -> void:
	var keys = playlists.keys()
	if station >= keys.size(): return
	var l: Dictionary = playlists[keys[station]]
	l.i = (l.i + 1) % l.tracks.size()
	radio_player.stream = _stream(l.tracks[l.i].path)
	radio_player.play()
	Game.say("♪ %s — %s" % [l.name, l.tracks[l.i].title])

func now_playing() -> String:
	if radio_player.playing:
		var keys = playlists.keys(); var l: Dictionary = playlists[keys[station]]
		return "♪ " + l.tracks[l.i].title
	return ""
