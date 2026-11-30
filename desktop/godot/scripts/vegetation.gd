# Apeverse Desktop - natural vegetation: wind-animated grass, psychedelic flowers and bushes (MultiMesh, one draw call each)
# on walkable ground away from buildings and footpaths, plus a jungle tree ring outside the town edge. Density follows the preset.
extends Node3D

const WIND := """
shader_type spatial;
render_mode cull_disabled;
uniform float sway = 0.18;
varying vec3 col;
void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	float h = clamp(VERTEX.y, 0.0, 3.0);
	float w = sin(TIME * 1.8 + wp.x * 0.35 + wp.z * 0.27) + 0.5 * sin(TIME * 3.1 + wp.x * 0.9);
	VERTEX.x += w * sway * h * h;
	VERTEX.z += w * sway * 0.6 * h * h;
	col = COLOR.rgb * (INSTANCE_CUSTOM.rgb);
}
void fragment() {
	ALBEDO = col;
	ROUGHNESS = 0.7;
	BACKLIGHT = col * 0.35;
}
"""

var world
var stats = {}

func setup(w, density: float) -> void:
	world = w; name = "Vegetation"
	if world.grid.is_empty(): return
	var rng = RandomNumberGenerator.new(); rng.seed = world.id.hash()
	# footpaths: the A* routes between places stay clear
	var path_cells = {}
	var pids: Array = world.place_by_id.keys()
	for i in pids.size():
		var a: Vector3 = world.place_pos(pids[i]); var b: Vector3 = world.place_pos(pids[(i + 3) % pids.size()])
		for p in world.find_path(a, b):
			var c: Vector2i = world.world_to_cell(p)
			for dj in range(-2, 3): for di in range(-2, 3): path_cells[c + Vector2i(di, dj)] = true
	var busy = {}
	for t in world.data.get("interactables", []):
		var c: Vector2i = world.world_to_cell(Vector3(t.x, 0, t.z))
		for dj in range(-3, 4): for di in range(-3, 4): busy[c + Vector2i(di, dj)] = true
	var grass = []; var flowers = []; var bushes = []; var trees = []
	var nx: int = world.grid.nx; var nz: int = world.grid.nz
	var solid: PackedByteArray = world.solid
	var hf_ok: bool = not world.hf.is_empty()
	for j in range(1, nz - 1):
		for i in range(1, nx - 1):
			var k = j * nx + i
			var c = Vector2i(i, j)
			var walk: bool = world.hf.is_empty() or world.hf.h[k] != null
			if walk:
				if solid[k] == 1 or path_cells.has(c) or busy.has(c): continue
				# open ground next to buildings / water edges gets plants
				var edge = solid[k - 1] + solid[k + 1] + solid[k - nx] + solid[k + nx]
				var p: Vector3 = world.cell_to_world(c)
				var r = rng.randf()
				if r < 0.5 * density: grass.append(p + Vector3(rng.randf_range(-.5, .5), 0, rng.randf_range(-.5, .5)))
				if r < 0.07 * density + edge * 0.04: flowers.append(p + Vector3(rng.randf_range(-.5, .5), 0, rng.randf_range(-.5, .5)))
				if edge > 0 and r < 0.12 * density: bushes.append(p)
			elif hf_ok and (i % 3 == 0) and (j % 3 == 0):
				# outside the walkable town: jungle ring (only near the edge, not deep inside buildings / water in town)
				var near = false
				for d in [6, 10]:
					for o in [Vector2i(d, 0), Vector2i(-d, 0), Vector2i(0, d), Vector2i(0, -d)]:
						var q = c + o
						if q.x > 0 and q.y > 0 and q.x < nx and q.y < nz and world.hf.h[q.y * nx + q.x] != null: near = true
				var inside_col = solid[k] == 1 and _in_collider(world.cell_to_world(c))
				if near and not inside_col and rng.randf() < 0.55 * density:
					trees.append(world.cell_to_world(c) + Vector3(rng.randf_range(-1, 1), 0, rng.randf_range(-1, 1)))
	var sh = Shader.new(); sh.code = WIND
	_mm(grass, _grass_mesh(), sh, [Color(0.35, 0.75, 0.25), Color(0.2, 0.65, 0.35), Color(0.5, 0.8, 0.2)], 0.25, rng, 0.8, 1.4)
	_mm(flowers, _flower_mesh(), sh, [Color(1, 0.3, 0.85), Color(0.3, 0.9, 1), Color(1, 0.85, 0.2), Color(0.7, 0.45, 1), Color(1, 0.5, 0.3)], 0.12, rng, 0.8, 1.3)
	_mm(bushes, _bush_mesh(), sh, [Color(0.25, 0.55, 0.25), Color(0.2, 0.5, 0.35), Color(0.4, 0.6, 0.2)], 0.05, rng, 0.8, 1.6)
	_mm(trees, _tree_mesh(), sh, [Color(0.25, 0.6, 0.3), Color(0.2, 0.5, 0.25), Color(0.35, 0.65, 0.2), Color(0.55, 0.35, 0.7)], 0.03, rng, 0.8, 1.5)
	stats = {"grass": grass.size(), "flowers": flowers.size(), "bushes": bushes.size(), "trees": trees.size()}

func _in_collider(p: Vector3) -> bool:
	for c in world.data.get("cols", []):
		if p.x > c[0] and p.x < c[1] and p.z > c[2] and p.z < c[3]: return true
	return false

func _mm(pts: Array, mesh: Mesh, sh: Shader, cols: Array, sway: float, rng: RandomNumberGenerator, smin: float, smax: float) -> void:
	if pts.is_empty(): return
	var mm = MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = mesh
	mm.instance_count = pts.size()
	for i in pts.size():
		var s = rng.randf_range(smin, smax)
		mm.set_instance_transform(i, Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, s, s)), pts[i]))
		var c: Color = cols[rng.randi() % cols.size()]
		mm.set_instance_custom_data(i, c.lightened(rng.randf_range(-0.1, 0.15)))
	var mi = MultiMeshInstance3D.new(); mi.multimesh = mm
	var m = ShaderMaterial.new(); m.shader = sh; m.set_shader_parameter("sway", sway); mi.material_override = m
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if sway > 0.1 else GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	mi.visibility_range_end = 90.0 if sway > 0.1 else 0.0
	add_child(mi)

func _blades(st: SurfaceTool, base: Vector3, n: int, h: float, w: float, col: Color) -> void:
	for b in n:
		var a = TAU * b / n + 0.3
		var d = Vector3(cos(a), 0, sin(a)) * w
		var tip = base + Vector3(cos(a) * w * 1.5, h, sin(a) * w * 1.5)
		st.set_color(col * 0.6); st.add_vertex(base - d.rotated(Vector3.UP, PI / 2))
		st.set_color(col * 0.6); st.add_vertex(base + d.rotated(Vector3.UP, PI / 2))
		st.set_color(col); st.add_vertex(tip)

func _grass_mesh() -> Mesh:
	var st = SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_blades(st, Vector3.ZERO, 7, 0.45, 0.05, Color(1, 1, 1))
	st.generate_normals(); return st.commit()

func _flower_mesh() -> Mesh:
	var st = SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_blades(st, Vector3.ZERO, 4, 0.35, 0.02, Color(0.3, 0.7, 0.3))
	for k in 6:
		var a = TAU * k / 6.0
		var c = Vector3(0, 0.38, 0)
		st.set_color(Color(1, 1, 1)); st.add_vertex(c)
		st.set_color(Color(1, 1, 1)); st.add_vertex(c + Vector3(cos(a), 0.05, sin(a)) * 0.12)
		st.set_color(Color(1, 1, 1)); st.add_vertex(c + Vector3(cos(a + 0.6), 0.05, sin(a + 0.6)) * 0.12)
	st.generate_normals(); return st.commit()

func _bush_mesh() -> Mesh:
	var st = SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for k in 5:
		var s = SphereMesh.new(); s.radius = 0.45; s.height = 0.8; s.radial_segments = 8; s.rings = 4
		var arr = s.get_mesh_arrays(); var v: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]; var idx: PackedInt32Array = arr[Mesh.ARRAY_INDEX]
		var o = Vector3(cos(k * 1.3) * 0.35, 0.4 + (k % 2) * 0.2, sin(k * 1.3) * 0.35)
		for i in idx: st.set_color(Color(1, 1, 1) * (0.8 + 0.2 * (v[i].y + 0.4))); st.add_vertex(v[i] + o)
	st.generate_normals(); return st.commit()

func _tree_mesh() -> Mesh:
	var st = SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var cy = CylinderMesh.new(); cy.top_radius = 0.18; cy.bottom_radius = 0.3; cy.height = 4.0; cy.radial_segments = 7
	var arr = cy.get_mesh_arrays(); var v: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]; var idx: PackedInt32Array = arr[Mesh.ARRAY_INDEX]
	for i in idx: st.set_color(Color(0.55, 0.35, 0.2) * 0.6); st.add_vertex(v[i] + Vector3(0, 2.0, 0))
	for k in 4:
		var s = SphereMesh.new(); s.radius = 1.6 - k * 0.2; s.height = 2.4 - k * 0.3; s.radial_segments = 9; s.rings = 5
		var a2 = s.get_mesh_arrays(); var v2: PackedVector3Array = a2[Mesh.ARRAY_VERTEX]; var i2: PackedInt32Array = a2[Mesh.ARRAY_INDEX]
		var o = Vector3(cos(k * 2.1) * 0.7, 4.2 + k * 0.6, sin(k * 2.1) * 0.7)
		for i in i2: st.set_color(Color(1, 1, 1) * (0.75 + 0.25 * (v2[i].y / 1.2 + 0.5))); st.add_vertex(v2[i] + o)
	st.generate_normals(); return st.commit()
