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
var seg = -1                  # road mode: current mapRoads segment
var seg_dir = 1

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
	var roads: Array = world.data.get("mapRoads", [])
	if roads.size() > 0:
		seg = randi() % roads.size(); seg_dir = 1 if randf() < 0.5 else -1
		var r = roads[seg]
		var t0 = randf()
		global_position = Vector3(lerpf(r[0], r[2], t0), 0, lerpf(r[1], r[3], t0))
		_road_route(global_position)
	else:
		global_position = world.random_walk_point(world.road)
		_new_route()

# road mode (the browser's map road segments [x0, z0, x1, z1, width]): drive the right-hand lane to the segment end,
# then turn onto a segment that touches that end (junction), never straight back unless it is a dead end
func _lane(r: Array, dir: int) -> Array:
	var a = Vector3(r[0], 0, r[1]); var b = Vector3(r[2], 0, r[3])
	if dir < 0: var t = a; a = b; b = t
	var d = (b - a).normalized(); var right = Vector3(-d.z, 0, d.x)
	var off = right * maxf(1.2, float(r[4] if r.size() > 4 else 6.0) * 0.25)
	return [a + off, b + off]

func _road_route(from: Vector3) -> void:
	var roads: Array = world.data.get("mapRoads", [])
	var lane = _lane(roads[seg], seg_dir)
	var a: Vector3 = lane[0]; var b: Vector3 = lane[1]
	var ab = b - a; var t = clampf((from - a).dot(ab) / maxf(ab.length_squared(), 0.01), 0.0, 1.0)
	path = PackedVector3Array([a + ab * t, b]); pidx = 0
	for k in path.size(): path[k].y = world.ground_y(path[k].x, path[k].z)

func _next_segment() -> void:
	var roads: Array = world.data.get("mapRoads", [])
	var r = roads[seg]
	var end = Vector2(r[2], r[3]) if seg_dir > 0 else Vector2(r[0], r[1])
	var opts = []
	for i in roads.size():
		if i == seg: continue
		var q = roads[i]; var p0 = Vector2(q[0], q[1]); var p1 = Vector2(q[2], q[3])
		var closest = Geometry2D.get_closest_point_to_segment(end, p0, p1)
		if closest.distance_to(end) < float(q[4] if q.size() > 4 else 6.0) * 0.6 + 2.0:
			# drive away from the junction: toward whichever end is farther, both ways if it crosses
			if p1.distance_to(closest) > 8.0: opts.append([i, 1])
			if p0.distance_to(closest) > 8.0: opts.append([i, -1])
	if opts.is_empty(): seg_dir = -seg_dir
	else:
		var o = opts[randi() % opts.size()]; seg = o[0]; seg_dir = o[1]
	_road_route(global_position)

func _new_route() -> void:
	if seg >= 0:
		_next_segment(); return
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
