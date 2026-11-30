# Apeverse Desktop - AI traffic: kinematic vehicles that drive A* lanes on the wide-clearance vehicle grid between distant places,
# keep their distance, brake for the player / walkers / other cars, and light up at night.
extends AnimatableBody3D

const Veh := preload("res://scripts/vehicle.gd")
const COLORS := [Color(0.95, 0.3, 0.55), Color(0.2, 0.8, 0.9), Color(1.0, 0.82, 0.2), Color(0.45, 0.9, 0.35), Color(0.6, 0.4, 1.0), Color(0.95, 0.95, 0.95), Color(0.95, 0.5, 0.2)]

var world
var path = PackedVector3Array()
var pidx = 0
var speed = 0.0
var top = 7.0
var kind = "car"
var wheels: Array = []
var stuck = 0.0

func setup(w, i: int) -> void:
	world = w
	kind = ["car", "tuktuk", "car", "van"][i % 4]
	name = "Traffic_%d" % i
	sync_to_physics = false
	var spec: Dictionary = Veh.KINDS[kind]
	var cs = CollisionShape3D.new(); var bs = BoxShape3D.new(); bs.size = spec.size; cs.shape = bs; cs.position = Vector3(0, spec.size.y * 0.5 + 0.3, 0); add_child(cs)
	Veh.build_body(self, kind, COLORS[i % COLORS.size()])
	for sz in [-1, 1]: for sx in [-1, 1]:
		var wm = Veh.wheel_mesh(spec.wheel); wm.position = Vector3(sx * (spec.size.x * 0.5 - 0.1), spec.wheel, sz * spec.size.z * 0.34); add_child(wm); wheels.append(wm)
	top = 6.0 if kind == "tuktuk" else 8.0
	global_position = world.random_walk_point(world.road)
	_new_route()

func _new_route() -> void:
	var to: Vector3 = world.random_walk_point(world.road)
	path = world.find_path(global_position, to, true)
	pidx = 0

func _physics_process(delta: float) -> void:
	if path.size() == 0 or pidx >= path.size():
		_new_route(); return
	var tgt = path[pidx]
	var to = tgt - global_position; to.y = 0
	if to.length() < 1.2:
		pidx += 1; return
	var dir = to.normalized()
	# look ahead for obstacles: player, agents, other cars
	var want = top
	var ahead = global_position + dir * 4.0
	var space = get_world_3d().direct_space_state
	var q = PhysicsShapeQueryParameters3D.new(); var sph = SphereShape3D.new(); sph.radius = 2.2; q.shape = sph
	q.transform = Transform3D(Basis(), ahead + Vector3(0, 1, 0)); q.exclude = [get_rid()]
	var hits = space.intersect_shape(q, 4)
	for h in hits:
		if h.collider != world.body: want = 0.0
	speed = move_toward(speed, want, delta * (6.0 if want < speed else 2.5))
	if speed < 0.05 and want == 0.0:
		stuck += delta
		if stuck > 8.0: stuck = 0; _new_route()
	else: stuck = 0
	var yaw = atan2(-dir.x, -dir.z)
	rotation.y = lerp_angle(rotation.y, yaw, clampf(delta * 3.0, 0, 1))
	var fwd = -global_transform.basis.z
	global_position += fwd * speed * delta
	global_position.y = world.ground_y(global_position.x, global_position.z)
	for w in wheels: w.rotate_object_local(Vector3.UP, speed * delta / 0.35)
