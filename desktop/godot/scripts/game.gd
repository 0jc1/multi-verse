# Apeverse Desktop - global state (autoload "Game"): content location, shared catalogues, save game, settings, input map, clock.
extends Node

signal toast(msg)
signal changed            # money / items / reputation changed (HUD refresh)

var SAVE_PATH = "user://save.json"            # automated runs (--smoke/--bench/--shots) use user://test_save.json
const SETTINGS_PATH := "user://settings.json"
const START_MONEY := 10000          # same start money as the browser 2.3 build (lw_core)
const HOUR_SECONDS := 60.0          # one in-game hour = 60 real seconds (24-minute day)

var args = {}
var content_dir = ""
var manifest = {}
var shared = {}
var S = {}                         # the save (see new_save)
var settings = {"preset": "medium", "lang": "en", "volume": 0.8, "mouse": 0.0025}
var world = null                    # the loaded World node
var paused_ui = false              # a panel has focus: player input off

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_parse_args()
	if args.has("smoke") or args.has("bench") or args.has("shots"): SAVE_PATH = "user://test_save.json"
	content_dir = _find_content()
	manifest = load_json(content_dir.path_join("manifest.json"))
	shared = load_json(content_dir.path_join("shared.json"))
	_setup_input()
	load_settings()
	S = new_save()

# ---------------------------------------------------------------- arguments / content
func _parse_args() -> void:
	for a in OS.get_cmdline_args() + OS.get_cmdline_user_args():
		if a.begins_with("--"):
			var kv = a.substr(2).split("=", true, 1)
			args[kv[0]] = kv[1] if kv.size() > 1 else "1"

func _find_content() -> String:
	var c = []
	if args.has("content"): c.append(args["content"])
	c.append(OS.get_executable_path().get_base_dir().path_join("content"))
	c.append(ProjectSettings.globalize_path("res://content"))
	for d in c:
		if FileAccess.file_exists(d.path_join("manifest.json")): return d
	return c[c.size() - 1]

func world_ids() -> Array:
	var out = []
	for w in manifest.get("worlds", []): out.append(w.id)
	return out

static func load_json(path: String):
	if not FileAccess.file_exists(path): return {}
	var txt = FileAccess.get_file_as_string(path)
	var v = JSON.parse_string(txt)
	return v if v != null else {}

static func save_json(path: String, v) -> void:
	var f = FileAccess.open(path, FileAccess.WRITE)
	if f: f.store_string(JSON.stringify(v, " "))

# ---------------------------------------------------------------- text helpers ({en, es} / [en, es] / variants)
func t(v) -> String:
	if v == null: return ""
	if v is String: return v
	if v is Array:
		if v.size() == 0: return ""
		if v.size() <= 2 and v[0] is String: return v[1] if settings.lang == "es" and v.size() > 1 else v[0]
		return t(v[randi() % v.size()])
	if v is Dictionary:
		if v.has("variants"): return t(v.variants[randi() % v.variants.size()]) if v.variants.size() else ""
		if v.has(settings.lang): return str(v[settings.lang])
		if v.has("en"): return str(v.en)
	return str(v)

func say(msg: String) -> void:
	toast.emit(msg)

# ---------------------------------------------------------------- input map (built in code so project.godot stays tiny)
func _key(action: String, keys: Array) -> void:
	if not InputMap.has_action(action): InputMap.add_action(action)
	for k in keys:
		var e = InputEventKey.new()
		e.physical_keycode = k
		InputMap.action_add_event(action, e)

func _setup_input() -> void:
	_key("fwd", [KEY_W, KEY_UP]); _key("back", [KEY_S, KEY_DOWN]); _key("left", [KEY_A, KEY_LEFT]); _key("right", [KEY_D, KEY_RIGHT])
	_key("run", [KEY_SHIFT]); _key("jump", [KEY_SPACE]); _key("interact", [KEY_E]); _key("vehicle", [KEY_F])
	_key("journal", [KEY_J]); _key("business", [KEY_B]); _key("map", [KEY_M]); _key("radio", [KEY_R]); _key("gfx", [KEY_F4])
	_key("menu", [KEY_ESCAPE]); _key("phone", [KEY_P]); _key("wait", [KEY_Z]); _key("inventory", [KEY_I])
	for i in range(1, 10): _key("opt%d" % i, [KEY_0 + i])

# ---------------------------------------------------------------- settings
func load_settings() -> void:
	var s = load_json(SETTINGS_PATH)
	if s is Dictionary: for k in s: settings[k] = s[k]
	if args.has("preset"): settings.preset = args.preset

func save_settings() -> void:
	save_json(SETTINGS_PATH, settings)

# ---------------------------------------------------------------- save game (browser-compatible core keys)
func new_save() -> Dictionary:
	return {"format": "apeverse-desktop-save/1", "name": "Ape", "money": START_MONEY, "items": {}, "rep": 0, "day": 1, "time": 10.0,
		"world": "ape_town", "pos": null, "rel": {}, "mis": {"a": {}, "d": {}, "last": {}}, "homes": [], "biz": {}, "ventures": [],
		"career": {"fans": 0, "gigs": 0, "tracks": 0, "label": ""}, "brand": {}, "look": {"fur": 0x7a4a2a, "shirt": 0x18b5a4, "pants": 0x2c2c48, "hat": 0},
		"log": [], "browser": {}, "stats": {"consumed": 0, "slept_day": -1}}

func has_save() -> bool:
	return FileAccess.file_exists(SAVE_PATH)

func write_save() -> void:
	if world and world.player: S.pos = [world.player.global_position.x, world.player.global_position.y, world.player.global_position.z]
	if world: S.world = world.id
	save_json(SAVE_PATH, S)

func read_save() -> bool:
	var s = load_json(SAVE_PATH)
	if not (s is Dictionary) or not s.has("money"): return false
	S = new_save()
	for k in s: S[k] = s[k]
	return true

# Import a browser save (Settings -> Export save in the browser build, apeverse-save-*.json). Core progression is mapped;
# the full original stays in S.browser so it can be exported back without losing browser-only state.
func import_browser_save(path: String) -> String:
	var b = load_json(path)
	if not (b is Dictionary) or not b.has("money") or not b.has("log"): return "That file does not look like an Apeverse browser save."
	S = new_save()
	S.browser = b
	S.money = int(b.money)
	for k in ["name", "rep", "day"]:
		if b.has(k) and b[k] != null: S[k] = b[k]
	if b.get("items") is Dictionary: S.items = b.items.duplicate()
	if b.get("rel") is Dictionary: S.rel = b.rel.duplicate(true)
	if b.get("mis") is Dictionary and b.mis.has("a"): S.mis = b.mis.duplicate(true)
	if b.get("look") is Dictionary: for k in b.look: S.look[k] = b.look[k]
	for k in ["homes", "props", "owned"]:
		if b.get(k) is Array: S.homes = b[k].duplicate()
	S.log.append("imported browser save " + path.get_file())
	write_save()
	return ""

func export_browser_save(path: String) -> void:
	var b: Dictionary = S.browser.duplicate(true) if S.browser is Dictionary else {}
	b.money = S.money; b.items = S.items; b.rel = S.rel; b.mis = S.mis; b.name = S.name; b.rep = S.rep; b.day = S.day
	if not b.has("log"): b.log = []
	save_json(path, b)

# ---------------------------------------------------------------- economy helpers
func pay(amount: int) -> bool:
	if S.money < amount:
		say("Not enough credits (%d needed)." % amount)
		return false
	S.money -= amount
	changed.emit()
	return true

func earn(amount: int, why := "") -> void:
	S.money += amount
	if why != "": say("+%d credits  %s" % [amount, why])
	changed.emit()

func add_item(id: String, n := 1) -> void:
	S.items[id] = int(S.items.get(id, 0)) + n
	if S.items[id] <= 0: S.items.erase(id)
	changed.emit()

func stat_add(k: String, v = 1) -> void:
	if not (S.get("stats") is Dictionary): S.stats = {}
	S.stats[k] = S.stats.get(k, 0) + v

func item_count(id: String) -> int:
	return int(S.items.get(id, 0))

func item_name(id: String) -> String:
	var it = shared.get("items", {}).get(id)
	return t(it.n) if it else id

func rel(id: String) -> Dictionary:
	if not S.rel.has(id): S.rel[id] = {"aff": 0, "met": 0, "f": {}, "last": 0}
	var r = S.rel[id]
	if not r.has("aff"): r.aff = 0
	if not r.has("f"): r.f = {}
	if not r.has("met"): r.met = 0
	return r

func aff(id: String, d: int) -> void:
	var r = rel(id)
	r.aff = clampi(int(r.aff) + d, -20, 50)

func clock_text() -> String:
	var h = int(S.time) % 24
	var m = int((S.time - floor(S.time)) * 60)
	return "Day %d  %02d:%02d" % [S.day, h, m]

func part_of_day() -> String:
	var h = fmod(S.time, 24.0)
	if h < 6: return "night"
	if h < 12: return "morning"
	if h < 18: return "afternoon"
	if h < 22: return "evening"
	return "night"
