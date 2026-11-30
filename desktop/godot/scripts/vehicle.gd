# Apeverse Desktop - drivable vehicles: VehicleBody3D with four VehicleWheel3D (suspension, grip, steering, braking),
# clear-coat car paint, glass, emissive head / tail lights with real spotlights at night. Kinds: car, tuktuk, van (browser kinds).
extends VehicleBody3D

var kind = "car"
var driver = null
var paint = Color(0.95, 0.3, 0.55)
var wheels: Array = []
var lights: Array = []
var steer = 0.0
var radio = ""

const KINDS := {
	"car":    {"size": Vector3(1.9, 0.62, 4.2), "cab": Vector3(1.66, 0.55, 2.1), "mass": 1150.0, "power": 2600.0, "wheel": 0.36, "top": 19.0},
	"tuktuk": {"size": Vector3(1.4, 0.55, 2.7), "cab": Vector3(1.36, 0.95, 1.6), "mass": 520.0, "power": 1100.0, "wheel": 0.28, "top": 12.0},
	"van":    {"size": Vector3(2.0, 0.8, 4.6), "cab": Vector3(1.95, 1.0, 3.2), "mass": 1600.0, "power": 3000.0, "wheel": 0.38, "top": 16.0},
}

static func paint_material(c: Color) -> StandardMaterial3D:
	var m = StandardMaterial3D.new()
	m.albedo_color = c
	m.metallic = 0.55; m.roughness = 0.28
	m.clearcoat_enabled = true; m.clearcoat = 1.0; m.clearcoat_roughness = 0.08
	return m

static func glass_material() -> StandardMaterial3D:
	var m = StandardMaterial3D.new()
	m.albedo_color = Color(0.12, 0.18, 0.24, 0.55)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.metallic = 0.9; m.roughness = 0.05
	return m

static func flat_material(c: Color, rough := 0.8, emit := 0.0) -> StandardMaterial3D:
	var m = StandardMaterial3D.new()
	m.albedo_color = c; m.roughness = rough
	if emit > 0: m.emission_enabled = true; m.emission = c; m.emission_energy_multiplier = emit
	return m

static func box(parent: Node3D, size: Vector3, pos: Vector3, mat: Material) -> MeshInstance3D:
	var mi = MeshInstance3D.new(); var b = BoxMesh.new(); b.size = size; mi.mesh = b; mi.position = pos
	mi.material_override = mat; parent.add_child(mi); return mi

# Body meshes are shared by the drivable vehicle and the AI traffic (traffic.gd).
static func build_body(parent: Node3D, k: String, c: Color) -> Array:
	var spec: Dictionary = KINDS.get(k, KINDS.car)
	var s: Vector3 = spec.size; var cab: Vector3 = spec.cab
	var paint_m = paint_material(c)
	var lamps = []
	box(parent, s, Vector3(0, s.y * 0.5 + 0.28, 0), paint_m)
	if k == "tuktuk":
		box(parent, Vector3(cab.x, 0.08, cab.z), Vector3(0, s.y + 0.28 + cab.y, 0.25), flat_material(c.lightened(0.3), 0.6))     # canopy
		for sx in [-1, 1]: for sz in [-1, 1]:
			box(parent, Vector3(0.05, cab.y, 0.05), Vector3(sx * cab.x * 0.46, s.y + 0.28 + cab.y * 0.5, 0.25 + sz * cab.z * 0.45), flat_material(Color(0.15, 0.15, 0.15), 0.4))
		box(parent, Vector3(0.9, 0.5, 0.05), Vector3(0, s.y + 0.6, -0.55), glass_material())
	else:
		box(parent, cab, Vector3(0, s.y + 0.28 + cab.y * 0.5, 0.15 if k == "car" else 0.4), glass_material())
		box(parent, Vector3(cab.x * 1.01, 0.06, cab.z * 0.92), Vector3(0, s.y + 0.28 + cab.y, 0.15 if k == "car" else 0.4), paint_m)
	box(parent, Vector3(s.x * 1.02, 0.16, 0.22), Vector3(0, 0.42, -s.z * 0.5), flat_material(Color(0.12, 0.12, 0.13), 0.5))
	box(parent, Vector3(s.x * 1.02, 0.16, 0.22), Vector3(0, 0.42, s.z * 0.5), flat_material(Color(0.12, 0.12, 0.13), 0.5))
	for sx in [-1, 1]:
		lamps.append(box(parent, Vector3(0.32, 0.12, 0.05), Vector3(sx * s.x * 0.33, s.y * 0.55 + 0.32, -s.z * 0.5 - 0.02), flat_material(Color(1, 0.95, 0.8), 0.2, 2.0)))
		lamps.append(box(parent, Vector3(0.3, 0.1, 0.05), Vector3(sx * s.x * 0.36, s.y * 0.55 + 0.32, s.z * 0.5 + 0.02), flat_material(Color(1, 0.1, 0.12), 0.3, 1.5)))
	return lamps

static func wheel_mesh(r: float) -> MeshInstance3D:
	var mi = MeshInstance3D.new(); var cy = CylinderMesh.new(); cy.top_radius = r; cy.bottom_radius = r; cy.height = 0.24; cy.radial_segments = 16
	mi.mesh = cy; mi.rotation = Vector3(0, 0, PI / 2); mi.material_override = flat_material(Color(0.07, 0.07, 0.08), 0.9)
	var hub = MeshInstance3D.new(); var h = CylinderMesh.new(); h.top_radius = r * 0.55; h.bottom_radius = r * 0.55; h.height = 0.25; h.radial_segments = 12
	hub.mesh = h; hub.material_override = flat_material(Color(0.8, 0.8, 0.85), 0.25); mi.add_child(hub)
	return mi

func setup(k: String, c: Color) -> void:
	kind = k; paint = c
	name = "Vehicle_" + k
	var spec: Dictionary = KINDS.get(k, KINDS.car)
	mass = spec.mass
	can_sleep = false          # a sleeping RigidBody ignores engine_force
	center_of_mass_mode = RigidBody3D.CENTER_OF_MASS_MODE_CUSTOM
	center_of_mass = Vector3(0, 0.25, 0)
	var cs = CollisionShape3D.new(); var bs = BoxShape3D.new(); bs.size = spec.size + Vector3(0, 0.2, 0); cs.shape = bs
	cs.position = Vector3(0, spec.size.y * 0.5 + 0.35, 0); add_child(cs)
	var lamps = build_body(self, k, c)
	var r: float = spec.wheel
	var s: Vector3 = spec.size
	for sz in [-1, 1]:
		for sx in [-1, 1]:
			var w = VehicleWheel3D.new()
			w.position = Vector3(sx * (s.x * 0.5 - 0.12), r + 0.05, sz * s.z * 0.34)
			w.wheel_radius = r
			w.wheel_rest_length = 0.22; w.suspension_travel = 0.18; w.suspension_stiffness = 45.0; w.suspension_max_force = mass * 12.0
			w.damping_compression = 0.9; w.damping_relaxation = 1.2; w.wheel_friction_slip = 2.6; w.wheel_roll_influence = 0.15
			w.use_as_steering = sz < 0
			w.use_as_traction = true
			w.add_child(wheel_mesh(r))
			add_child(w); wheels.append(w)
	for i in [0, 2]:
		var sp = SpotLight3D.new(); sp.spot_range = 28.0; sp.spot_angle = 32.0; sp.light_energy = 2.5; sp.light_color = Color(1, 0.95, 0.85)
		sp.position = lamps[i].position; sp.rotation = Vector3(-0.08, 0, 0); sp.visible = false; add_child(sp); lights.append(sp)

func set_night(on: bool) -> void:
	for l in lights: l.visible = on

func _physics_process(delta: float) -> void:
	var spec: Dictionary = KINDS.get(kind, KINDS.car)
	var spd = linear_velocity.length()
	if driver and not Game.paused_ui:
		var thr = Input.get_axis("back", "fwd")
		var st = Input.get_axis("right", "left")
		var fwd_speed = -linear_velocity.dot(global_transform.basis.z)
		var limit = 0.55 * clampf(1.0 - spd / 30.0, 0.35, 1.0)
		steer = move_toward(steer, st * limit, delta * 2.2)
		steering = steer
		if thr < 0 and fwd_speed > 1.0:
			engine_force = 0; brake = 40.0
		else:
			brake = 0.0
			engine_force = (thr * spec.power) if spd < spec.top or thr * fwd_speed < 0 else 0.0
			engine_force = -engine_force      # VehicleBody3D drives along +Z; our vehicles face -Z
		if Input.is_action_pressed("jump"): brake = 60.0; engine_force = 0
	else:
		engine_force = 0; steering = move_toward(steering, 0, delta); brake = 8.0 if spd > 0.3 else 2.0
	# flipped? set back on its wheels
	if global_transform.basis.y.y < 0.2 and spd < 1.0:
		var r = rotation; rotation = Vector3(0, r.y, 0); global_position.y += 1.0
