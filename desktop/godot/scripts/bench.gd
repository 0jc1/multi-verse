# Apeverse Desktop - benchmark mode (--bench). Same 4 viewpoints as the browser's suite_bab1 / desktop suite_bench_browser,
# per graphics preset: FPS (mean, 1% low), frame-time p95, draw calls, primitives, video + static memory, simulation cost,
# load time and a screenshot per view. Writes bench.json (+ PNGs) to --out (default user://bench) and quits.
extends Node

const VIEWS := [[0, 95, 0, 60], [0, 30, 0, 0], [-20, -40, -30, -70], [60, 0, 74, -10]]

var main
var out_dir = ""
var res = {}

func run(m) -> void:
	main = m; name = "Bench"
	out_dir = Game.args.get("out", ProjectSettings.globalize_path("user://bench"))
	DirAccess.make_dir_recursive_absolute(out_dir)
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	DisplayServer.window_set_title("Apeverse Desktop - automated benchmark running (about 2 min), please leave it open")
	DisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_ALWAYS_ON_TOP, true)     # never occluded: Godot skips drawing hidden windows
	RenderingServer.viewport_set_measure_render_time(get_viewport().get_viewport_rid(), true)
	Engine.max_fps = 0
	var presets: Array = Game.args.get("presets", "low,medium,high").split(",")
	var hold = float(Game.args.get("secs", "5"))
	res = {"engine": "Godot " + Engine.get_version_info().string, "renderer": RenderingServer.get_current_rendering_method(), "adapter": RenderingServer.get_video_adapter_name(),
		"api": RenderingServer.get_video_adapter_api_version(), "window": [get_viewport().get_visible_rect().size.x, get_viewport().get_visible_rect().size.y],
		"world": main.world.id, "load": main.load_stats, "time_to_playable_ms": main.time_to_playable, "presets": {}}
	Game.S.time = 15.0                                 # same light for every run
	if Game.args.has("ablate"):
		await _ablate()
		return
	main.player.frozen = true
	var views_def = VIEWS
	if main.world.id != "ape_town":
		var pl = []
		for p in main.world.data.get("places", []):
			if not str(p.id).begins_with("lw_in_") and not str(p.id).begins_with("home_"): pl.append(p)
		views_def = []
		for i in mini(4, pl.size() - 1): views_def.append([pl[i].x, pl[i].z, pl[i + 1].x, pl[i + 1].z])
	res.views = views_def
	for p in presets:
		main.apply_preset(p)
		await get_tree().create_timer(2.0).timeout
		var views = []
		for vi in views_def.size():
			var v: Array = views_def[vi]
			var pos = Vector3(v[0], main.world.ground_y(v[0], v[1]), v[1])
			var yaw = atan2(-(v[2] - v[0]), -(v[3] - v[1]))
			main.player.teleport(pos, yaw)
			main.player.pitch = -0.05
			await get_tree().create_timer(1.5).timeout
			var frames = []
			var t0 = Time.get_ticks_usec()
			var last = t0
			var dc = 0.0; var prim = 0.0; var n = 0; var sim = 0.0; var gpu = 0.0; var cpu = 0.0
			while Time.get_ticks_usec() - t0 < hold * 1e6:
				await get_tree().process_frame
				var now = Time.get_ticks_usec()
				frames.append((now - last) / 1000.0); last = now
				dc += Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)
				prim += Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)
				sim += main.sim.stats.sim_ms
				gpu += RenderingServer.viewport_get_measured_render_time_gpu(get_viewport().get_viewport_rid())
				cpu += RenderingServer.viewport_get_measured_render_time_cpu(get_viewport().get_viewport_rid())
				n += 1
			frames.sort()
			var total = 0.0
			for f in frames: total += f
			var fps = 1000.0 * frames.size() / maxf(total, 1.0)
			var low1: float = frames[int(frames.size() * 0.99)] if frames.size() else 0.0
			var shot = out_dir.path_join("godot_%s_v%d.png" % [p, vi + 1])
			get_viewport().get_texture().get_image().save_png(shot)
			views.append({"view": vi + 1, "fps": snappedf(fps, 0.1), "p95_ms": snappedf(frames[int(frames.size() * 0.95)] if frames.size() else 0.0, 0.01),
				"low1_fps": snappedf(1000.0 / maxf(low1, 0.001), 0.1), "draw_calls": int(dc / maxi(n, 1)), "primitives": int(prim / maxi(n, 1)), "sim_ms": snappedf(sim / maxi(n, 1), 0.01), "gpu_ms": snappedf(gpu / maxi(n, 1), 0.01), "render_cpu_ms": snappedf(cpu / maxi(n, 1), 0.01), "shot": shot.get_file()})
		var avg = 0.0
		for v in views: avg += v.fps
		res.presets[p] = {"avg_fps": snappedf(avg / views.size(), 0.1), "views": views,
			"video_mem_mb": snappedf(Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED) / 1048576.0, 0.1),
			"static_mem_mb": snappedf(Performance.get_monitor(Performance.MEMORY_STATIC) / 1048576.0, 0.1),
			"objects": Performance.get_monitor(Performance.OBJECT_COUNT), "nodes": Performance.get_monitor(Performance.OBJECT_NODE_COUNT)}
		print("[bench] ", p, " avg fps ", res.presets[p].avg_fps)
	res.sim = main.sim.stats.duplicate()
	res.vegetation = main.veg.stats if main.veg else {}
	res.process_rss_mb = _rss_mb()
	Game.save_json(out_dir.path_join("bench.json"), res)
	print("[bench] wrote ", out_dir.path_join("bench.json"))
	get_tree().quit()

# --ablate: medium preset, one viewpoint, switch one feature off at a time -> its cost in ms per frame
func _measure(secs: float) -> Dictionary:
	await get_tree().create_timer(1.2).timeout
	var t0 = Time.get_ticks_usec(); var last = t0; var fr = []
	while Time.get_ticks_usec() - t0 < secs * 1e6:
		await get_tree().process_frame
		var now = Time.get_ticks_usec(); fr.append((now - last) / 1000.0); last = now
	var tot = 0.0
	for f in fr: tot += f
	return {"fps": snappedf(1000.0 * fr.size() / tot, 0.1), "ms": snappedf(tot / fr.size(), 0.01), "prims": int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)), "draws": int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME))}

func _ablate() -> void:
	main.apply_preset(Game.args.get("preset", "medium"))
	var v = VIEWS[1] if main.world.id == "ape_town" else [main.world.arrival().x, main.world.arrival().z, 0, 0]
	main.player.teleport(Vector3(v[0], main.world.ground_y(v[0], v[1]), v[1]), atan2(-(v[2] - v[0]), -(v[3] - v[1])))
	main.player.pitch = -0.05
	var env: Environment = main.env.env
	var vp = get_viewport()
	var out = {"base": await _measure(5)}
	var tests = [
		["no_sun_shadows", func(on): main.env.sun.shadow_enabled = not on],
		["no_ssao", func(on): env.ssao_enabled = not on and main.env.preset.ssao],
		["no_glow", func(on): env.glow_enabled = not on and main.env.preset.glow],
		["no_fog", func(on): env.fog_enabled = not on],
		["no_vegetation", func(on): main.veg.visible = not on],
		["no_characters", func(on):
			for a in main.sim.agents + main.sim.crowd: a.visible = not on],
		["no_char_shadows", func(on):
			for a in main.sim.agents + main.sim.crowd: a.rig.mesh_inst.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if on else GeometryInstance3D.SHADOW_CASTING_SETTING_ON],
		["no_traffic", func(on):
			for c in main.sim.cars: c.visible = not on],
		["no_static_world", func(on): main.world.static_root.visible = not on],
		["scale_0.6", func(on): vp.scaling_3d_scale = 0.6 if on else main.env.preset.scale],
		["sim_paused", func(on): main.sim.process_mode = Node.PROCESS_MODE_DISABLED if on else Node.PROCESS_MODE_INHERIT],
	]
	for t in tests:
		t[1].call(true)
		out[t[0]] = await _measure(4)
		t[1].call(false)
		print("[ablate] ", t[0], " ", out[t[0]])
	print("[ablate] base ", out.base)
	Game.save_json(out_dir.path_join("ablate_%s_%s.json" % [main.world.id, Game.args.get("preset", "medium")]), out)
	get_tree().quit()

func _rss_mb() -> float:
	# Windows working set of this process (tasklist), so it is comparable with Chrome's process memory
	var out = []
	OS.execute("tasklist", ["/FI", "PID eq %d" % OS.get_process_id(), "/FO", "CSV", "/NH"], out)
	if out.size():
		var parts: PackedStringArray = str(out[0]).split("\",\"")
		if parts.size() >= 5:
			var kb = parts[4].replace("\"", "").replace(" K", "").replace(",", "").replace(".", "").strip_edges()
			return snappedf(float(kb) / 1024.0, 0.1)
	return -1.0
