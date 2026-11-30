# Apeverse Desktop - the player: third-person ape on a CharacterBody3D, orbit camera on a SpringArm3D, walking / running / jumping,
# interaction (E) with NPCs, shops, doors and mission spots, and getting in / out of vehicles (F).
extends CharacterBody3D

const WALK := 2.2
const RUN := 5.2
const JUMP := 4.2
const GRAVITY := 14.0

var rig: ApeRig
var pivot: Node3D
var arm: SpringArm3D
var cam: Camera3D
var yaw = 0.0
var pitch = -0.25
var driving = null            # vehicle node
var world
var focus = null              # current interaction target {kind, node/data, label}
var frozen = false

func setup(w) -> void:
	world = w
	name = "Player"
	var shape = CollisionShape3D.new(); var cap = CapsuleShape3D.new(); cap.radius = 0.32; cap.height = 1.6
	shape.shape = cap; shape.position = Vector3(0, 0.8, 0); add_child(shape)
	rig = ApeRig.new(); rig.name = "Rig"; add_child(rig); rig.build(Game.S.look)
	pivot = Node3D.new(); pivot.name = "CamPivot"; pivot.top_level = true; add_child(pivot)
	arm = SpringArm3D.new(); arm.spring_length = 4.6; arm.margin = 0.2; arm.collision_mask = 1; pivot.add_child(arm)
	arm.add_excluded_object(get_rid())
	cam = Camera3D.new(); cam.name = "Camera"; cam.fov = 70; cam.far = 1500; arm.add_child(cam)
	cam.current = true
	floor_snap_length = 0.4
	floor_max_angle = deg_to_rad(50)

func _unhandled_input(e: InputEvent) -> void:
	if Game.paused_ui: return
	if e is InputEventMouseButton and e.pressed:
		if Input.mouse_mode != Input.MOUSE_MODE_CAPTURED and e.button_index == MOUSE_BUTTON_LEFT:
			Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
		if e.button_index == MOUSE_BUTTON_WHEEL_UP: arm.spring_length = maxf(1.8, arm.spring_length - 0.4)
		if e.button_index == MOUSE_BUTTON_WHEEL_DOWN: arm.spring_length = minf(12.0, arm.spring_length + 0.4)
	if e is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		var s: float = Game.settings.mouse
		yaw -= e.relative.x * s
		pitch = clampf(pitch - e.relative.y * s, -1.2, 0.5)

func _physics_process(delta: float) -> void:
	if driving:
		global_position = driving.global_position + Vector3(0, 0.4, 0)
		_cam_follow(driving.global_position + Vector3(0, 1.2, 0), delta)
		return
	var input = Vector2.ZERO
	if not Game.paused_ui and not frozen:
		input = Input.get_vector("left", "right", "fwd", "back")
	var run = Input.is_action_pressed("run")
	var basis_y = Basis(Vector3.UP, yaw)
	var dir = (basis_y * Vector3(input.x, 0, input.y))
	var spd = (RUN if run else WALK) * minf(dir.length(), 1.0)
	if dir.length() > 0.01: dir = dir.normalized()
	var hv = dir * spd
	# the browser rule: you can't walk off the walkable surface (water, cliffs, outside the town)
	var nxt = global_position + hv * delta * 4.0
	if world and not world.walkable(nxt.x, nxt.z):
		if world.walkable(nxt.x, global_position.z): hv.z = 0
		elif world.walkable(global_position.x, nxt.z): hv.x = 0
		else: hv = Vector3.ZERO
	velocity.x = hv.x; velocity.z = hv.z
	if is_on_floor():
		if Input.is_action_just_pressed("jump") and not Game.paused_ui: velocity.y = JUMP
	else:
		velocity.y -= GRAVITY * delta
	move_and_slide()
	# never fall through the world
	if world:
		var gy: float = world.ground_y(global_position.x, global_position.z)
		if global_position.y < gy - 1.5: global_position.y = gy + 0.2; velocity.y = 0
	var flat = Vector2(velocity.x, velocity.z)
	rig.speed = flat.length()
	if flat.length() > 0.2:
		var target = atan2(-flat.x, -flat.y)
		rig.rotation.y = lerp_angle(rig.rotation.y, target, clampf(delta * 10.0, 0, 1))
	_cam_follow(global_position + Vector3(0, 1.5, 0), delta)

func _cam_follow(target: Vector3, delta: float) -> void:
	pivot.global_position = pivot.global_position.lerp(target, clampf(delta * 12.0, 0, 1)) if pivot.global_position.distance_to(target) < 8 else target
	pivot.rotation = Vector3(pitch, yaw, 0)

func facing() -> float:
	return rig.rotation.y

func teleport(p: Vector3, y_rot := 0.0) -> void:
	global_position = p + Vector3(0, 0.1, 0)
	velocity = Vector3.ZERO
	rig.rotation.y = y_rot
	yaw = y_rot
	pivot.global_position = p + Vector3(0, 1.5, 0)

func enter_vehicle(v) -> void:
	driving = v
	v.driver = self
	visible = false
	for c in get_children(): if c is CollisionShape3D: c.disabled = true
	arm.spring_length = 7.0
	arm.add_excluded_object(v.get_rid())

func exit_vehicle() -> void:
	if not driving: return
	var v = driving
	v.driver = null
	driving = null
	var side: Vector3 = v.global_transform.basis.x * 1.8
	var p: Vector3 = v.global_position + side
	if world and not world.walkable(p.x, p.z): p = v.global_position - side
	p.y = (world.ground_y(p.x, p.z) if world else p.y) + 0.2
	visible = true
	for c in get_children(): if c is CollisionShape3D: c.disabled = false
	teleport(p, yaw)
	arm.spring_length = 4.6
