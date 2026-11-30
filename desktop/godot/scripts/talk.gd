# Apeverse Desktop - conversations. Plays the browser's branching dialogue trees (exported snapshots: say / options / go / end /
# adv / aff), falls back to the NPC persona (greetings, topics) from data/npcs.js, and adds desktop options: mission offers,
# mission talk stages, gifts and relationship status.
extends Node

var main
var ui
var who = ""
var tree = {}
var agent = null

func setup(m) -> void:
	main = m; ui = m.ui; name = "Talk"

func open(npc_id: String) -> void:
	who = npc_id
	agent = main.world.npcs.get(npc_id)
	var r = Game.rel(npc_id)
	r.met = int(r.met) + 1
	r.last = Game.S.day
	if agent:
		agent.busy_until = Time.get_ticks_msec() / 1000.0 + 600.0
		agent.face_target = main.player.global_position
	main.missions.on_interact("talk")
	var dl: Dictionary = main.world.data.get("dialogue", {})
	tree = dl.get(npc_id, {}) if dl.get(npc_id) is Dictionary else {}
	if tree.has("error"): tree = {}
	var title = _title()
	ui.open_panel(title, "", [])
	if not tree.is_empty() and tree.get("nodes") is Dictionary and tree.nodes.has(tree.get("start", "start")):
		_node(tree.get("start", "start"))
	else:
		_persona_start()

func _title() -> String:
	var nm: String = agent.display if agent else npc_id_name(who)
	var p = Game.shared.get("npcs", {}).get(who, {})
	var tt = Game.t(tree.get("title")) if tree.get("title") != null else Game.t(p.get("title")) if p.get("title") != null else ""
	var r = Game.rel(who)
	var hearts = "♥".repeat(clampi(int(r.aff) / 5 + 1, 1, 6))
	return "%s%s    %s" % [nm, (" · " + tt) if tt != "" else "", hearts]

func npc_id_name(id: String) -> String:
	return id.capitalize()

func _say(txt: String) -> void:
	if txt == "": return
	var nm: String = agent.display if agent else who.capitalize()
	ui.append_body("[color=#3de6ff]%s:[/color] %s" % [nm, txt])
	if agent: agent.say_bubble(txt, 5.0)

func _me(txt: String) -> void:
	ui.append_body("[color=#ff9be8]You:[/color] [i]%s[/i]" % txt)

func _extra_opts() -> Array:
	var out = []
	for mid in main.missions.on_talk(who):
		var s = main.missions.cur(mid)
		var label = Game.t(s.get("obj")) if s.get("obj") != null else "About the job…"
		out.append(["⭐ " + label, func(): _mission_stage(mid)])
	for mid in main.missions.offers_from(who):
		out.append(["⭐ New job: " + Game.t(main.missions.defs[mid].title), func(): _offer(mid)])
	var gifts = []
	for it in Game.S.items: if Game.item_count(it) > 0: gifts.append(it)
	if gifts.size():
		var g: String = gifts[0]
		out.append(["🎁 Give %s" % Game.item_name(g), func(): _gift(g)])
	return out

func _node(id) -> void:
	var nodes: Dictionary = tree.get("nodes", {})
	if id == null or not nodes.has(str(id)):
		_end(); return
	var n: Dictionary = nodes[str(id)]
	_say(Game.t(n.get("say")))
	var opts = []
	for o in n.get("opts", []):
		var label = Game.t(o.get("t"))
		if label == "": continue
		opts.append([label, func(): _choose(o)])
	opts.append_array(_extra_opts())
	if opts.is_empty(): opts.append(["(Leave)", func(): _end()])
	ui.set_options(opts)

func _choose(o: Dictionary) -> void:
	_me(Game.t(o.get("t")))
	if o.get("aff") != null: Game.aff(who, int(o.aff))
	if o.get("money") is float or o.get("money") is int:
		if o.money < 0: Game.pay(-int(o.money))
		else: Game.earn(int(o.money))
	if o.get("pay") is float or o.get("pay") is int: Game.pay(int(o.pay))
	if o.get("give") is String: Game.add_item(o.give)
	if o.get("adv"):
		for mid in main.missions.on_talk(who): main.missions.advance(mid); break
	if o.get("start") is String: main.missions.start(o.start)
	if o.get("end") or o.get("go") == null:
		_end(); return
	_node(o.go)

func _persona_start() -> void:
	var p = Game.shared.get("npcs", {}).get(who, {})
	var g: Array = p.get("greet", [])
	var r = Game.rel(who)
	var line = ""
	if g.size(): line = str(g[randi() % g.size()])
	else:
		var part = Game.part_of_day()
		line = ["Hey! First time I see you around here.", "Oh, it's you again. Good %s!" % part][mini(int(r.met) - 1, 1)]
	_say(line)
	var opts = []
	for tp in p.get("topics", []).slice(0, 4):
		var lines: Array = tp.get("say", [])
		if lines.is_empty(): continue
		var kw: Array = tp.get("kw", [tp.get("id", "?")])
		opts.append(["Ask about %s" % str(kw[0] if kw.size() else tp.id), func(): _me("Tell me about %s." % str(kw[0] if kw.size() else tp.id)); _say(str(lines[randi() % lines.size()])); Game.aff(who, 1)])
	opts.append(["How's your day?", func(): _me("How's your day?"); _routine_line()])
	opts.append_array(_extra_opts())
	opts.append(["See you.", func(): _end()])
	ui.set_options(opts)

func _routine_line() -> void:
	var a = agent
	var line = "Just living the Ape Town life."
	if a and a.goal_name != "": line = "Right now? %s. Then who knows." % a.goal_name.capitalize()
	var f = main.world.npcs.get(a.friend) if a else null
	if f: line += " Later I'm meeting %s." % f.display
	_say(line)

func _mission_stage(mid: String) -> void:
	var s = main.missions.cur(mid)
	if s.get("take") is String:
		if Game.item_count(s.take) < 1:
			_say("You don't have it yet."); return
		Game.add_item(s.take, -1)
	if s.get("nodes") is Dictionary and s.nodes.has("start"):
		var sub = {"nodes": s.nodes, "start": "start"}
		var keep = tree
		tree = sub
		var n: Dictionary = s.nodes.start
		_say(Game.t(n.get("say")))
		var opts = []
		for o in n.get("opts", []):
			opts.append([Game.t(o.get("t")), func():
				_me(Game.t(o.get("t")))
				if o.get("aff") != null: Game.aff(who, int(o.aff))
				main.missions.advance(mid)
				tree = keep
				_end()])
		if opts.is_empty(): main.missions.advance(mid); tree = keep; _end(); return
		ui.set_options(opts)
		return
	_say(["Perfect, that's it!", "Nice one.", "You're a natural."][randi() % 3])
	Game.aff(who, 1)
	main.missions.advance(mid)
	ui.set_options([["Continue", func(): _end()]])

func _offer(mid: String) -> void:
	var d = main.missions.defs[mid]
	_say(Game.t(d.get("blurb")) if d.get("blurb") != null else "I could use a hand.")
	ui.set_options([["Count me in.", func(): _me("Count me in."); main.missions.start(mid); _end()], ["Not now.", func(): _me("Not now."); _end()]])

func _gift(item: String) -> void:
	Game.add_item(item, -1)
	Game.aff(who, 3)
	_me("This is for you.")
	_say(["For me? You're sweet.", "Oh! That's exactly what I needed.", "Ha, you remembered!"][randi() % 3])
	ui.set_options([["Glad you like it.", func(): _end()]])

func _end() -> void:
	if agent:
		agent.busy_until = Time.get_ticks_msec() / 1000.0 + 1.5
		agent.face_target = null
	ui.close_panel()
	main.hud_refresh()
