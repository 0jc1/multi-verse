# Apeverse Desktop - procedural ape character: a real Skeleton3D (17 bones), ONE skinned mesh (GPU skinning) and
# blended skeletal poses (idle, walk, run, talk, dance, sit, work). Colours come from the browser NPC "look" ({fur, shirt, hat}).
# Built in code so every NPC can differ without art files; a Blender/Mixamo-style rig can replace build() later (same bone names).
extends Node3D
class_name ApeRig

const BONES := [
	# name, parent, rest offset from parent
	["hips", -1, Vector3(0, 0.80, 0)],
	["spine", 0, Vector3(0, 0.14, 0)],
	["chest", 1, Vector3(0, 0.24, 0)],
	["neck", 2, Vector3(0, 0.26, 0)],
	["head", 3, Vector3(0, 0.10, 0)],
	["l_arm", 2, Vector3(0.25, 0.18, 0)],
	["l_fore", 5, Vector3(0, -0.31, 0)],
	["l_hand", 6, Vector3(0, -0.30, 0)],
	["r_arm", 2, Vector3(-0.25, 0.18, 0)],
	["r_fore", 8, Vector3(0, -0.31, 0)],
	["r_hand", 9, Vector3(0, -0.30, 0)],
	["l_thigh", 0, Vector3(0.12, -0.04, 0)],
	["l_shin", 11, Vector3(0, -0.36, 0)],
	["l_foot", 12, Vector3(0, -0.34, 0)],
	["r_thigh", 0, Vector3(-0.12, -0.04, 0)],
	["r_shin", 14, Vector3(0, -0.36, 0)],
	["r_foot", 15, Vector3(0, -0.34, 0)],
]

var skel: Skeleton3D
var mesh_inst: MeshInstance3D
var look = {}
var speed = 0.0          # m/s, drives walk / run blend
var mode = "idle"        # idle | talk | dance | sit | work | sleep
var phase = 0.0
var w_walk = 0.0; var w_run = 0.0; var w_talk = 0.0; var w_dance = 0.0; var w_sit = 0.0; var w_work = 0.0
var lod_skip = 0         # update every (lod_skip + 1) frames when far
var _frame = 0
var _gpos = {}
var bpm = 100.0

static var _mat_cache = {}

func build(lk: Dictionary, scale_f := 1.0) -> void:
	look = lk
	skel = Skeleton3D.new(); skel.name = "Skeleton"; add_child(skel)
	for b in BONES:
		var i = skel.add_bone(b[0])
		if b[1] >= 0: skel.set_bone_parent(i, b[1])
		skel.set_bone_rest(i, Transform3D(Basis(), b[2]))
	skel.reset_bone_poses()
	for i in skel.get_bone_count(): _gpos[i] = skel.get_bone_global_rest(i).origin
	var fur = _col(lk.get("fur", 0x7a4a2a))
	var shirt = _col(lk.get("shirt", 0x18b5a4))
	var pants = _col(lk.get("pants", _darker(lk.get("shirt", 0x2c2c48))))
	var face = fur.lerp(Color(0.93, 0.78, 0.62), 0.6)
	var st = SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var parts = [
		# bone, shape, size, offset (in bone space), colour
		[0, "cap", Vector3(0.20, 0.34, 0), Vector3(0, 0.02, 0), pants],
		[1, "cap", Vector3(0.22, 0.36, 0), Vector3(0, 0.12, 0), shirt],
		[2, "cap", Vector3(0.26, 0.40, 0), Vector3(0, 0.12, 0.01), shirt],
		[3, "cyl", Vector3(0.08, 0.12, 0), Vector3(0, 0.04, 0), fur],
		[4, "sph", Vector3(0.19, 0.20, 0.18), Vector3(0, 0.12, 0), fur],
		[4, "sph", Vector3(0.12, 0.09, 0.08), Vector3(0, 0.08, -0.14), face],        # muzzle
		[4, "sph", Vector3(0.05, 0.06, 0.03), Vector3(0.19, 0.15, 0), face],          # ears
		[4, "sph", Vector3(0.05, 0.06, 0.03), Vector3(-0.19, 0.15, 0), face],
		[4, "sph", Vector3(0.042, 0.045, 0.022), Vector3(0.066, 0.17, -0.158), Color(0.97, 0.96, 0.93)],   # eyes: sclera
		[4, "sph", Vector3(0.042, 0.045, 0.022), Vector3(-0.066, 0.17, -0.158), Color(0.97, 0.96, 0.93)],
		[4, "sph", Vector3(0.022, 0.026, 0.012), Vector3(0.066, 0.168, -0.176), Color(0.06, 0.04, 0.03)],   # pupils
		[4, "sph", Vector3(0.022, 0.026, 0.012), Vector3(-0.066, 0.168, -0.176), Color(0.06, 0.04, 0.03)],
		[4, "sph", Vector3(0.014, 0.01, 0.01), Vector3(0.022, 0.105, -0.218), Color(0.15, 0.09, 0.07)],     # nostrils
		[4, "sph", Vector3(0.014, 0.01, 0.01), Vector3(-0.022, 0.105, -0.218), Color(0.15, 0.09, 0.07)],
		[4, "box", Vector3(0.07, 0.008, 0.012), Vector3(0, 0.06, -0.214), Color(0.25, 0.12, 0.1)],          # mouth
		[4, "sph", Vector3(0.16, 0.05, 0.15), Vector3(0, 0.22, 0.02), fur.darkened(0.25)],    # brow / crown
		[5, "cap", Vector3(0.085, 0.34, 0), Vector3(0, -0.15, 0), shirt],
		[6, "cap", Vector3(0.075, 0.33, 0), Vector3(0, -0.15, 0), fur],
		[7, "sph", Vector3(0.08, 0.09, 0.06), Vector3(0, -0.06, 0), face],
		[8, "cap", Vector3(0.085, 0.34, 0), Vector3(0, -0.15, 0), shirt],
		[9, "cap", Vector3(0.075, 0.33, 0), Vector3(0, -0.15, 0), fur],
		[10, "sph", Vector3(0.08, 0.09, 0.06), Vector3(0, -0.06, 0), face],
		[11, "cap", Vector3(0.10, 0.38, 0), Vector3(0, -0.17, 0), pants],
		[12, "cap", Vector3(0.085, 0.36, 0), Vector3(0, -0.17, 0), pants],
		[13, "box", Vector3(0.12, 0.07, 0.24), Vector3(0, -0.03, -0.05), fur.darkened(0.35)],
		[14, "cap", Vector3(0.10, 0.38, 0), Vector3(0, -0.17, 0), pants],
		[15, "cap", Vector3(0.085, 0.36, 0), Vector3(0, -0.17, 0), pants],
		[16, "box", Vector3(0.12, 0.07, 0.24), Vector3(0, -0.03, -0.05), fur.darkened(0.35)],
	]
	if _num(lk.get("hat", 0)) != 0:
		parts.append([4, "cyl", Vector3(0.24, 0.03, 0), Vector3(0, 0.27, -0.02), _col(lk.hat).darkened(0.15)])   # brim
		parts.append([4, "cyl", Vector3(0.15, 0.12, 0), Vector3(0, 0.33, 0), _col(lk.hat)])
	var base = 0
	for p in parts: base = _add_part(st, base, p[0], p[1], p[2], p[3], p[4])
	var mesh = st.commit()
	var skin = Skin.new()
	for i in skel.get_bone_count(): skin.add_bind(i, skel.get_bone_global_rest(i).affine_inverse())
	mesh_inst = MeshInstance3D.new(); mesh_inst.name = "Body"; mesh_inst.mesh = mesh
	mesh_inst.material_override = _material()
	skel.add_child(mesh_inst)
	mesh_inst.skin = skin
	mesh_inst.skeleton = NodePath("..")
	scale = Vector3.ONE * scale_f

static func _material() -> StandardMaterial3D:
	if _mat_cache.has("fur"): return _mat_cache.fur
	var m = StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true
	m.roughness = 0.78
	m.rim_enabled = true; m.rim = 0.35; m.rim_tint = 0.6       # soft fur sheen, keeps the colourful stylised read
	m.specular_mode = BaseMaterial3D.SPECULAR_SCHLICK_GGX
	_mat_cache.fur = m
	return m

static func _num(v) -> int:
	if v == null: return 0
	if v is String:
		if v.begins_with("#"): return v.substr(1).hex_to_int()
		return v.to_int()
	return int(v)

static func _col(v) -> Color:
	var n = _num(v)
	return Color8((n >> 16) & 255, (n >> 8) & 255, n & 255)

static func _darker(v) -> int:
	var c = _col(v).darkened(0.45)
	return (int(c.r8) << 16) | (int(c.g8) << 8) | int(c.b8)

func _add_part(st: SurfaceTool, base: int, bone: int, shape: String, size: Vector3, off: Vector3, col: Color) -> int:
	var pm: PrimitiveMesh
	match shape:
		"cap":
			var c = CapsuleMesh.new(); c.radius = size.x; c.height = maxf(size.y, size.x * 2.0); c.radial_segments = 10; c.rings = 3; pm = c
		"sph":
			var s = SphereMesh.new(); s.radius = 0.5; s.height = 1.0; s.radial_segments = 12; s.rings = 7; pm = s
		"cyl":
			var c = CylinderMesh.new(); c.top_radius = size.x; c.bottom_radius = size.x; c.height = size.y; c.radial_segments = 10; pm = c
		_:
			var b = BoxMesh.new(); b.size = size; pm = b
	var arr = pm.get_mesh_arrays()
	var verts: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
	var norms: PackedVector3Array = arr[Mesh.ARRAY_NORMAL]
	var idx: PackedInt32Array = arr[Mesh.ARRAY_INDEX]
	var sc = Vector3.ONE
	if shape == "sph": sc = size * 2.0
	var origin: Vector3 = _gpos[bone] + off
	for k in verts.size():
		st.set_color(col)
		st.set_normal((norms[k] / sc).normalized() if shape == "sph" else norms[k])
		st.set_bones(PackedInt32Array([bone, 0, 0, 0]))
		st.set_weights(PackedFloat32Array([1.0, 0.0, 0.0, 0.0]))
		st.add_vertex(origin + verts[k] * sc)
	for k in idx: st.add_index(base + k)
	return base + verts.size()

# ---------------------------------------------------------------- animation (blended procedural skeletal poses)
func _process(delta: float) -> void:
	if skel == null or not visible: return
	_frame += 1
	if lod_skip > 0 and (_frame % (lod_skip + 1)) != 0: return
	delta *= (lod_skip + 1)
	var target_walk = clampf(speed / 1.6, 0.0, 1.0)
	var target_run = clampf((speed - 2.4) / 2.5, 0.0, 1.0)
	var k = clampf(delta * 8.0, 0.0, 1.0)
	w_walk = lerpf(w_walk, target_walk, k); w_run = lerpf(w_run, target_run, k)
	w_talk = lerpf(w_talk, 1.0 if mode == "talk" else 0.0, k)
	w_dance = lerpf(w_dance, 1.0 if mode == "dance" else 0.0, k)
	w_sit = lerpf(w_sit, 1.0 if mode == "sit" else 0.0, k)
	w_work = lerpf(w_work, 1.0 if mode == "work" else 0.0, k)
	var cadence = lerpf(1.6, 2.6, w_run) * maxf(speed, 0.6) / maxf(lerpf(1.4, 4.5, w_run), 0.1)
	phase += delta * TAU * (cadence if w_walk > 0.05 else 1.0)
	var t = Time.get_ticks_msec() / 1000.0
	var s = sin(phase); var c = cos(phase)
	var gait = w_walk * (1.0 - w_run) + w_run * 1.6
	var breathe = sin(t * 1.7) * 0.03
	var beat = t * TAU * bpm / 60.0
	var dance = w_dance
	# hips / spine
	var hips_y = -absf(s) * 0.03 * gait - w_sit * 0.38 + absf(sin(beat)) * 0.05 * dance
	skel.set_bone_pose_position(0, BONES[0][2] + Vector3(sin(beat * 0.5) * 0.05 * dance, hips_y, 0))
	_rot(0, Vector3(-0.04 * w_run, s * 0.12 * gait + sin(beat * 0.5) * 0.25 * dance, 0))
	# +X rotation swings a limb FORWARD (characters face -Z); spine/neck: negative = lean forward
	_rot(1, Vector3(-0.14 * w_run + breathe - w_work * 0.25, -s * 0.08 * gait, sin(beat) * 0.08 * dance))
	_rot(2, Vector3(breathe * 0.5 - w_work * 0.1, -s * 0.1 * gait, 0))
	_rot(3, Vector3(0.12 * w_run + w_work * 0.1, 0, 0))
	_rot(4, Vector3(sin(t * 2.3) * 0.12 * w_talk + sin(beat) * 0.15 * dance + w_work * 0.15, sin(t * 0.7) * 0.25 * w_talk, sin(t * 1.9) * 0.05 * w_talk))
	# arms swing opposite the legs (apes: long, loose arms)
	var arm = 0.55 * gait
	var talk_l = (0.35 + sin(t * 3.1) * 0.3) * w_talk
	_rot(5, Vector3(-s * arm + talk_l + 1.1 * w_work * (0.7 + 0.3 * sin(t * 4.0)) + absf(sin(beat)) * 0.6 * dance + 0.5 * w_sit, 0, 0.12 + 1.2 * dance * absf(sin(beat * 0.5))))
	_rot(6, Vector3(0.25 + 0.6 * w_run + 0.5 * w_talk * absf(sin(t * 2.0)) + 0.7 * w_work + 0.3 * w_sit + 0.4 * dance, 0, 0))
	_rot(8, Vector3(s * arm + talk_l * 0.4 + 1.1 * w_work * (0.7 + 0.3 * sin(t * 4.0 + 1.5)) + absf(sin(beat + PI)) * 0.6 * dance + 0.5 * w_sit, 0, -0.12 - 1.2 * dance * absf(sin(beat * 0.5))))
	_rot(9, Vector3(0.25 + 0.6 * w_run + 0.7 * w_work + 0.3 * w_sit + 0.4 * dance, 0, 0))
	# legs: thigh +X = step forward, shin -X = knee bend
	var leg = 0.6 * gait
	_rot(11, Vector3(s * leg + 1.5 * w_sit + absf(sin(beat)) * 0.3 * dance, 0, 0))
	_rot(12, Vector3(-maxf(0.0, -c) * 1.0 * gait - 1.5 * w_sit - absf(sin(beat)) * 0.5 * dance, 0, 0))
	_rot(13, Vector3(0.25 * gait * maxf(0.0, c), 0, 0))
	_rot(14, Vector3(-s * leg + 1.5 * w_sit + absf(sin(beat + PI)) * 0.3 * dance, 0, 0))
	_rot(15, Vector3(-maxf(0.0, c) * 1.0 * gait - 1.5 * w_sit - absf(sin(beat + PI)) * 0.5 * dance, 0, 0))
	_rot(16, Vector3(0.25 * gait * maxf(0.0, -c), 0, 0))

func _rot(i: int, e: Vector3) -> void:
	skel.set_bone_pose_rotation(i, Quaternion.from_euler(e))
