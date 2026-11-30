# Apeverse Desktop - one world: static GLB from the browser bake + apeverse-world/1 data -> native scene, collision, walk grid.
extends Node3D

var id = ""
var data = {}
var hf = {}                     # height field {x0, z0, step, nx, nz, h[]}  (null = not walkable)
var player = null
var npcs = {}                   # id -> npc node
var static_root: Node3D
var body: StaticBody3D
var astar: AStarGrid2D           # pedestrians
var road: AStarGrid2D            # vehicles (wider clearance)
var grid = {}                   # {x0, z0, step, nx, nz}
var solid: PackedByteArray       # 1 = blocked for walking (collider or not walkable)
var lamps: Array = []            # OmniLight3D / SpotLight3D from the GLB (budgeted by the graphics preset)
var shop_lights: Array = []      # warm light at every business at night (native addition; the browser bake has no lamps)
var water_mats: Array = []
var stats = {}
var place_by_id = {}

const SCREEN_SHADER := """
shader_type spatial;
// billboards / screens whose video or canvas texture cannot be exported: a slow psychedelic Apeverse screen
void fragment() {
	vec2 uv = UV * vec2(3.0, 2.0);
	float t = TIME * 0.25;
	vec3 c = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + sin(uv.x * 1.3 + t) * 0.35 + cos(uv.y * 1.7 - t * 1.3) * 0.35 + t * 0.2));
	c = mix(vec3(0.12, 0.04, 0.22), c, 0.75);
	ALBEDO = c * 0.25; EMISSION = c * 0.9; ROUGHNESS = 0.2; SPECULAR = 0.6;
}
"""

const WATER_SHADER := """
shader_type spatial;
render_mode blend_mix, cull_disabled;
uniform vec4 tint : source_color = vec4(0.12, 0.55, 0.7, 0.78);
uniform float t_scale = 1.0;
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float a = sin(wp.x * 1.7 + TIME * 1.3 * t_scale) + sin(wp.z * 2.3 - TIME * 1.1 * t_scale) + sin((wp.x + wp.z) * 3.1 + TIME * 2.0 * t_scale) * 0.5;
	float b = cos(wp.x * 2.1 - TIME * 0.9 * t_scale) + cos(wp.z * 1.5 + TIME * 1.4 * t_scale);
	NORMAL = normalize((VIEW_MATRIX * vec4(a * 0.06, 1.0, b * 0.06, 0.0)).xyz);
	float fres = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	ALBEDO = mix(tint.rgb, vec3(0.75, 0.9, 1.0), fres * 0.6);
	ROUGHNESS = 0.04; METALLIC = 0.0; SPECULAR = 0.8;
	ALPHA = mix(tint.a, 1.0, fres * 0.5);
}
"""

func setup(world_id: String) -> void:
	id = world_id
	name = "World_" + id

# Heavy load, split so the loading screen can draw between steps. Returns stats.
func load_all(progress: Callable) -> Dictionary:
	var t0 = Time.get_ticks_msec()
	var dir = Game.content_dir.path_join("worlds").path_join(id)
	data = Game.load_json(dir.path_join("world.json"))
	if data.is_empty(): return {"error": "no world.json for " + id}
	hf = data.get("heightfield", {}) if data.get("heightfield") is Dictionary else {}
	for p in data.get("places", []): place_by_id[p.id] = p
	progress.call("Loading %s geometry…" % data.get("name", id), 0.1)
	await get_tree().process_frame
	var t1 = Time.get_ticks_msec()
	static_root = _load_glb(dir.path_join("static.glb"))
	if static_root == null: return {"error": "could not load static.glb"}
	add_child(static_root)
	stats.glb_ms = Time.get_ticks_msec() - t1
	progress.call("Upgrading materials…", 0.55)
	await get_tree().process_frame
	_upgrade(static_root)
	progress.call("Collision + walk grid…", 0.7)
	await get_tree().process_frame
	_build_collision()
	_build_grid()
	_shop_lights()
	stats.load_ms = Time.get_ticks_msec() - t0
	return stats

# ---------------------------------------------------------------- GLB (runtime glTF import, cached as a binary scene)
func _load_glb(path: String) -> Node3D:
	if not FileAccess.file_exists(path): return null
	var sz = 0
	var f = FileAccess.open(path, FileAccess.READ)
	if f: sz = f.get_length(); f.close()
	var isz = 0
	var fi = FileAccess.open(path.get_base_dir().path_join("instances.json"), FileAccess.READ)
	if fi: isz = fi.get_length(); fi.close()
	var cache = "user://cache/%s_%d_%d_v3.scn" % [id, sz, isz]
	if FileAccess.file_exists(cache) and not Game.args.has("nocache"):
		var ps = ResourceLoader.load(cache)
		if ps is PackedScene:
			stats.glb_cache = true
			return ps.instantiate()
	var doc = GLTFDocument.new()
	var st = GLTFState.new()
	var err = doc.append_from_file(path, st)
	if err != OK: return null
	var gnames = []
	for gn in st.get_nodes(): gnames.append(str(gn.resource_name))
	var root = doc.generate_scene(st)
	if root == null: return null
	stats.glb_cache = false
	_apply_instances(root, gnames, path.get_base_dir().path_join("instances.json"))
	# cache for the next start (binary scene with embedded textures loads several times faster than re-parsing glTF)
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("user://cache"))
	_own(root, root)
	var ps = PackedScene.new()
	if ps.pack(root) == OK: ResourceSaver.save(ps, cache, ResourceSaver.FLAG_COMPRESS)
	return root

# EXT_mesh_gpu_instancing (decoded by the pipeline into instances.json) -> one MultiMeshInstance3D per instanced node.
func _apply_instances(root: Node, gnames: Array, path: String) -> void:
	var list = Game.load_json(path)
	if not (list is Array): return
	var made = 0; var count = 0
	for e in list:
		var idx = int(e.node)
		var src = root.find_child(gnames[idx], true, false) if idx < gnames.size() and gnames[idx] != "" else null
		if not (src is MeshInstance3D) or src.mesh == null: continue
		var trs: Array = e.trs
		var n: int = int(e.n)
		var mm = MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = src.mesh
		mm.instance_count = n
		for i in n:
			var k = i * 10
			var q = Quaternion(trs[k + 3], trs[k + 4], trs[k + 5], trs[k + 6])
			if q.length_squared() < 1e-6: q = Quaternion.IDENTITY
			var b = Basis(q.normalized()).scaled(Vector3(trs[k + 7], trs[k + 8], trs[k + 9]))
			mm.set_instance_transform(i, Transform3D(b, Vector3(trs[k], trs[k + 1], trs[k + 2])))
		var mmi = MultiMeshInstance3D.new(); mmi.name = str(src.name) + "_inst"; mmi.multimesh = mm
		mmi.transform = src.transform
		for s in src.mesh.get_surface_count():
			var m = src.get_surface_override_material(s)
			if m: mmi.material_override = m
		src.get_parent().add_child(mmi)
		src.visible = false
		src.mesh = null
		made += 1; count += n
	stats.instanced = {"nodes": made, "instances": count}

func _own(n: Node, root: Node) -> void:
	for c in n.get_children():
		c.owner = root
		_own(c, root)

# ---------------------------------------------------------------- native material pass
# The browser bake carries Three.js materials: many are unlit (MeshBasic) or alpha-blended even when opaque.
# Native: lit PBR everywhere (real lighting + shadows), opaque where alpha is ~1, emissive kept for signs/neon, water gets a shader.
func _upgrade(root: Node) -> void:
	var n_mesh = 0; var n_unlit = 0; var n_opaque = 0; var n_water = 0; var tris = 0; var n_vcol = 0; var n_mm = 0
	var seen = {}
	var screen = ShaderMaterial.new(); var ssh = Shader.new(); ssh.code = SCREEN_SHADER; screen.shader = ssh
	var n_screen = 0
	var water = ShaderMaterial.new()
	var sh = Shader.new(); sh.code = WATER_SHADER; water.shader = sh
	water_mats.append(water)
	for mi in root.find_children("*", "GeometryInstance3D", true, false):
		var is_mm = mi is MultiMeshInstance3D
		if not (mi is MeshInstance3D or is_mm): continue
		var mesh: Mesh = mi.multimesh.mesh if is_mm and mi.multimesh else (mi.mesh if not is_mm else null)
		if mesh == null: continue
		n_mesh += 1
		var aabb: AABB = mi.global_transform * mesh.get_aabb() if mi.is_inside_tree() else mesh.get_aabb()
		for s in mesh.get_surface_count():
			var il = mesh.surface_get_array_index_len(s)
			tris += (il if il > 0 else mesh.surface_get_array_len(s)) / 3
			var m = null if is_mm else mi.get_surface_override_material(s)
			if m == null: m = mesh.surface_get_material(s)
			if not (m is StandardMaterial3D): continue
			var sm: StandardMaterial3D = m
			var flat = aabb.size.y < 1.2 and aabb.size.x * aabb.size.z > 30.0
			var c = sm.albedo_color
			if sm.transparency != BaseMaterial3D.TRANSPARENCY_DISABLED and c.a < 0.95 and c.a > 0.2 and c.b > c.r and c.b > 0.35 and flat and sm.albedo_texture == null:
				_set_mat(mi, mesh, s, water); n_water += 1; continue
			var has_vcol = (mesh.surface_get_format(s) & Mesh.ARRAY_FORMAT_COLOR) != 0
			# untextured, (near) black, thin panel of at least ~1 x 1.5 m = a sign / screen whose canvas or video texture is not in the bake
			if sm.albedo_texture == null and sm.emission_texture == null and not has_vcol and not is_mm:
				var lum = maxf(c.get_luminance(), sm.emission.get_luminance() if sm.emission_enabled else 0.0)
				var dims = [aabb.size.x, aabb.size.y, aabb.size.z]; dims.sort()
				if lum < 0.03 and dims[0] < 0.4 and dims[1] > 1.0 and dims[2] > 1.5:
					_set_mat(mi, mesh, s, screen); n_screen += 1; continue
			if has_vcol and not sm.vertex_color_use_as_albedo:
				# per-surface: a vertex-coloured surface gets its own copy so shared materials stay correct
				sm = sm.duplicate(); _set_mat(mi, mesh, s, sm)
			if has_vcol:
				# Three.js r128 vertex colours are sRGB values; glTF says linear -> tell Godot, or every colour washes out
				sm.vertex_color_use_as_albedo = true
				sm.vertex_color_is_srgb = true
				n_vcol += 1
			if seen.has(sm): continue
			seen[sm] = true
			var emissive = sm.emission_enabled and (sm.emission.get_luminance() > 0.02 or sm.emission_texture != null)
			if sm.shading_mode == BaseMaterial3D.SHADING_MODE_UNSHADED:
				n_unlit += 1
				sm.shading_mode = BaseMaterial3D.SHADING_MODE_PER_PIXEL
				var grey_base = absf(c.r - 0.5) < 0.02 and absf(c.g - 0.5) < 0.02 and absf(c.b - 0.5) < 0.02
				if emissive and grey_base:
					# Babylon writes an unlit colour as emissive over a 0.5 grey base: move it back to albedo
					if sm.emission_texture != null and sm.albedo_texture == null: sm.albedo_texture = sm.emission_texture
					sm.albedo_color = Color(sm.emission.r, sm.emission.g, sm.emission.b, c.a) if sm.emission_texture == null else Color(1, 1, 1, c.a)
					# signs / screens / neon keep a gentle self-glow (they read at night, bloom on Medium+)
					sm.emission_energy_multiplier = 0.35 if sm.emission_texture != null else 0.12
				elif emissive:
					sm.emission_energy_multiplier = 0.6
			if sm.transparency == BaseMaterial3D.TRANSPARENCY_ALPHA and c.a >= 0.97:
				var tex_alpha = false
				if sm.albedo_texture:
					var img = sm.albedo_texture.get_image()
					tex_alpha = img != null and img.detect_alpha() != Image.ALPHA_NONE
				if tex_alpha:
					sm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
					sm.alpha_scissor_threshold = 0.5
				else:
					sm.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED
				n_opaque += 1
			# Apeverse look: slightly glossy painted surfaces, rim light for the stylised read, no pure-black metals
			sm.roughness = clampf(sm.roughness, 0.35, 0.95)
			sm.metallic = minf(sm.metallic, 0.6)
			sm.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	for l in root.find_children("*", "Light3D", true, false):
		lamps.append(l)
		l.shadow_enabled = false
		if l is OmniLight3D: l.omni_range = clampf(l.omni_range, 4.0, 14.0)
		l.light_energy = clampf(l.light_energy, 0.2, 3.0)
	stats.merge({"screens": n_screen, "vcol_surfaces": n_vcol, "multimesh": root.find_children("*", "MultiMeshInstance3D", true, false).size(), "meshes": n_mesh, "unlit_fixed": n_unlit, "opaque_fixed": n_opaque, "water": n_water, "lamps": lamps.size(), "tris": tris})

func _shop_lights() -> void:
	var pts = []
	for b in data.get("businesses", []): pts.append(Vector3(b.x, 0, b.z))
	for p in data.get("places", []):
		if not str(p.id).begins_with("lw_in_") and not str(p.id).begins_with("home_"): pts.append(Vector3(p.x, 0, p.z))
	var cols = [Color(1.0, 0.72, 0.42), Color(1.0, 0.45, 0.85), Color(0.45, 0.85, 1.0), Color(1.0, 0.85, 0.5)]
	var i = 0
	for p in pts:
		var l = OmniLight3D.new(); l.light_color = cols[i % cols.size()]; l.omni_range = 11.0; l.omni_attenuation = 1.4; l.light_energy = 0.0
		l.shadow_enabled = false; l.visible = false
		add_child(l); l.global_position = Vector3(p.x, ground_y(p.x, p.z) + 3.2, p.z)
		shop_lights.append(l); i += 1
	stats.shop_lights = shop_lights.size()

func _set_mat(gi, mesh: Mesh, s: int, m: Material) -> void:
	if gi is MultiMeshInstance3D: mesh.surface_set_material(s, m)
	else: gi.set_surface_override_material(s, m)

# ---------------------------------------------------------------- collision: browser colliders + height field
func surface(x: float, z: float):
	if hf.is_empty(): return 0.0
	var fx = (x - hf.x0) / hf.step
	var fz = (z - hf.z0) / hf.step
	var i = int(floor(fx)); var j = int(floor(fz))
	if i < 0 or j < 0 or i >= hf.nx - 1 or j >= hf.nz - 1: return null
	var h: Array = hf.h
	var a = h[j * hf.nx + i]; var b = h[j * hf.nx + i + 1]; var c = h[(j + 1) * hf.nx + i]; var d = h[(j + 1) * hf.nx + i + 1]
	if a == null and b == null and c == null and d == null: return null
	var vals = []
	for v in [a, b, c, d]: if v != null: vals.append(v)
	var avg = 0.0
	for v in vals: avg += v
	avg /= vals.size()
	a = avg if a == null else a; b = avg if b == null else b; c = avg if c == null else c; d = avg if d == null else d
	var u = fx - i; var w = fz - j
	return lerpf(lerpf(a, b, u), lerpf(c, d, u), w)

func walkable(x: float, z: float) -> bool:
	if hf.is_empty(): return true
	var i = int(round((x - hf.x0) / hf.step)); var j = int(round((z - hf.z0) / hf.step))
	if i < 0 or j < 0 or i >= hf.nx or j >= hf.nz: return false
	return hf.h[j * hf.nx + i] != null

func ground_y(x: float, z: float) -> float:
	var y = surface(x, z)
	return 0.0 if y == null else y

func _build_collision() -> void:
	body = StaticBody3D.new(); body.name = "WorldCollision"; add_child(body)
	for c in data.get("cols", []):
		var cx = (c[0] + c[1]) * 0.5; var cz = (c[2] + c[3]) * 0.5
		var sx = maxf(absf(c[1] - c[0]), 0.1); var sz = maxf(absf(c[3] - c[2]), 0.1)
		var sh = CollisionShape3D.new(); var b = BoxShape3D.new(); b.size = Vector3(sx, 6.0, sz); sh.shape = b
		sh.position = Vector3(cx, ground_y(cx, cz) + 2.6, cz); body.add_child(sh)
	for c in data.get("circles", []):
		var sh = CollisionShape3D.new(); var cy = CylinderShape3D.new(); cy.radius = maxf(c[2], 0.1); cy.height = 4.0; sh.shape = cy
		sh.position = Vector3(c[0], ground_y(c[0], c[1]) + 1.7, c[1]); body.add_child(sh)
	# ground
	if not hf.is_empty():
		var hm = HeightMapShape3D.new(); hm.map_width = hf.nx; hm.map_depth = hf.nz
		var arr = PackedFloat32Array(); arr.resize(hf.nx * hf.nz)
		var h: Array = hf.h
		for k in h.size(): arr[k] = h[k] if h[k] != null else -0.5
		hm.map_data = arr
		var sh = CollisionShape3D.new(); sh.shape = hm
		sh.scale = Vector3(hf.step, 1, hf.step)
		sh.position = Vector3(hf.x0 + (hf.nx - 1) * hf.step * 0.5, 0, hf.z0 + (hf.nz - 1) * hf.step * 0.5)
		body.add_child(sh)
	else:
		var sh = CollisionShape3D.new(); var b = BoxShape3D.new(); b.size = Vector3(2000, 1, 2000); sh.shape = b
		sh.position = Vector3(0, -0.5, 0); body.add_child(sh)

# ---------------------------------------------------------------- walk grid (A*) for NPCs, crowds and traffic
func _build_grid() -> void:
	var t0 = Time.get_ticks_msec()
	if not hf.is_empty():
		grid = {"x0": hf.x0, "z0": hf.z0, "step": hf.step, "nx": hf.nx, "nz": hf.nz}
	else:
		var x0 = 1e9; var x1 = -1e9; var z0 = 1e9; var z1 = -1e9
		for p in data.get("places", []): x0 = minf(x0, p.x); x1 = maxf(x1, p.x); z0 = minf(z0, p.z); z1 = maxf(z1, p.z)
		for c in data.get("cols", []): x0 = minf(x0, c[0]); x1 = maxf(x1, c[1]); z0 = minf(z0, c[2]); z1 = maxf(z1, c[3])
		x0 -= 20; z0 -= 20; x1 += 20; z1 += 20
		grid = {"x0": floor(x0), "z0": floor(z0), "step": 1.0, "nx": int(x1 - x0) + 1, "nz": int(z1 - z0) + 1}
	var nx: int = grid.nx; var nz: int = grid.nz
	solid = PackedByteArray(); solid.resize(nx * nz)
	for j in nz:
		for i in nx:
			var walk = true
			if not hf.is_empty(): walk = hf.h[j * nx + i] != null
			solid[j * nx + i] = 0 if walk else 1
	var inflate = 0.45
	for c in data.get("cols", []): _block_rect(c[0] - inflate, c[1] + inflate, c[2] - inflate, c[3] + inflate)
	for c in data.get("circles", []): _block_rect(c[0] - c[2] - inflate, c[0] + c[2] + inflate, c[1] - c[2] - inflate, c[1] + c[2] + inflate)
	astar = _make_astar(0)
	road = _make_astar(2)
	stats.grid = "%dx%d" % [nx, nz]
	stats.grid_ms = Time.get_ticks_msec() - t0

func _block_rect(x0: float, x1: float, z0: float, z1: float) -> void:
	var a = world_to_cell(Vector3(x0, 0, z0)); var b = world_to_cell(Vector3(x1, 0, z1))
	for j in range(maxi(0, a.y), mini(grid.nz, b.y + 1)):
		for i in range(maxi(0, a.x), mini(grid.nx, b.x + 1)):
			solid[j * grid.nx + i] = 1

func _make_astar(clear: int) -> AStarGrid2D:
	var g = AStarGrid2D.new()
	g.region = Rect2i(0, 0, grid.nx, grid.nz)
	g.cell_size = Vector2(1, 1)
	g.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	g.default_compute_heuristic = AStarGrid2D.HEURISTIC_OCTILE
	g.update()
	var nx: int = grid.nx
	for j in grid.nz:
		for i in nx:
			var blocked = solid[j * nx + i] == 1
			if not blocked and clear > 0:
				for dj in range(-clear, clear + 1):
					for di in range(-clear, clear + 1):
						var ii = i + di; var jj = j + dj
						if ii < 0 or jj < 0 or ii >= nx or jj >= grid.nz or solid[jj * nx + ii] == 1:
							blocked = true; break
					if blocked: break
			if blocked: g.set_point_solid(Vector2i(i, j), true)
	return g

func world_to_cell(p: Vector3) -> Vector2i:
	return Vector2i(int(round((p.x - grid.x0) / grid.step)), int(round((p.z - grid.z0) / grid.step)))

func cell_to_world(c: Vector2i) -> Vector3:
	var x: float = grid.x0 + c.x * grid.step; var z: float = grid.z0 + c.y * grid.step
	return Vector3(x, ground_y(x, z), z)

func free_cell(g: AStarGrid2D, c: Vector2i) -> Vector2i:
	for r in range(0, 12):
		for dj in range(-r, r + 1):
			for di in range(-r, r + 1):
				if maxi(absi(di), absi(dj)) != r: continue
				var q = c + Vector2i(di, dj)
				if g.region.has_point(q) and not g.is_point_solid(q): return q
	return c

func find_path(from: Vector3, to: Vector3, vehicles := false) -> PackedVector3Array:
	var g = road if vehicles else astar
	var a = free_cell(g, world_to_cell(from)); var b = free_cell(g, world_to_cell(to))
	var cells = g.get_id_path(a, b)
	var out = PackedVector3Array()
	# keep every 2nd cell: smooth enough, fewer waypoints
	for k in cells.size():
		if k % 2 == 0 or k == cells.size() - 1: out.append(cell_to_world(cells[k]))
	return out

# heading (yaw) with the longest free run on the vehicle grid from p
func open_heading(p: Vector3) -> float:
	var best = 0.0; var best_len = -1
	for k in 16:
		var yaw = TAU * k / 16.0
		var d = Vector3(-sin(yaw), 0, -cos(yaw))
		var run = 0
		for st in range(1, 40):
			var c = world_to_cell(p + d * st)
			if not road.region.has_point(c) or road.is_point_solid(c): break
			run = st
		if run > best_len: best_len = run; best = yaw
	return best

func random_walk_point(g: AStarGrid2D = null) -> Vector3:
	g = g if g else astar
	for k in 60:
		var c = Vector2i(randi() % int(grid.nx), randi() % int(grid.nz))
		if not g.is_point_solid(c): return cell_to_world(c)
	return Vector3.ZERO

func place_pos(pid: String) -> Vector3:
	var p = place_by_id.get(pid)
	if p == null: return Vector3.ZERO
	return Vector3(p.x, ground_y(p.x, p.z), p.z)

func arrival(key := "default") -> Dictionary:
	var a: Dictionary = data.get("arrivals", {})
	return a.get(key, a.get("default", {"x": 0, "z": 0, "yaw": 0}))
