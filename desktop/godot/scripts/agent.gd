# Apeverse Desktop - a walking character driven by the simulation (named NPCs and crowd walkers).
# Follows A* paths on the world walk grid, avoids the player and other agents, plays the matching skeletal pose,
# and shows speech bubbles. Named NPCs get a daily routine from sim.gd (home -> breakfast -> work -> lunch -> social -> evening -> sleep).
extends Node3D
class_name Agent

var world
var npc_id = ""              # "" = crowd walker
var display = ""
var rig: ApeRig
var tag: Label3D
var bubble: Label3D
var path = PackedVector3Array()
var pidx = 0
var speed = 1.3
var act = "idle"             # what to do on arrival: idle | work | sit | talk | dance | sleep
var goal_name = ""
var busy_until = 0.0         # talking to the player etc.
var bubble_until = 0.0
var post = Vector3.ZERO      # work spot (where the browser had them standing)
var home = Vector3.ZERO
var routine: Array = []       # [[hour_from, where(Vector3), act, label]]
var cur_slot = -1
var friend = ""
var yaw_target = 0.0
var face_target = null        # Vector3 to face while talking
var hidden_sleep = false
var sim_ms = 0.0
var body: AnimatableBody3D

func setup(w, id: String, label: String, look: Dictionary, scale_f := 1.0) -> void:
	world = w; npc_id = id; display = label
	name = ("NPC_" + id) if id != "" else "Walker"
	rig = ApeRig.new(); add_child(rig); rig.build(look, scale_f)
	if id != "":
		tag = Label3D.new(); tag.text = label; tag.position = Vector3(0, 2.25 * scale_f, 0); tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		tag.font_size = 40; tag.pixel_size = 0.005; tag.outline_size = 10; tag.modulate = Color(1, 0.95, 0.7); tag.no_depth_test = false
		tag.visibility_range_end = 30.0
		add_child(tag)
		body = AnimatableBody3D.new(); var cs = CollisionShape3D.new(); var cap = CapsuleShape3D.new(); cap.radius = 0.3; cap.height = 1.6
		cs.shape = cap; cs.position = Vector3(0, 0.8, 0); body.add_child(cs); body.sync_to_physics = false; add_child(body)
	bubble = Label3D.new(); bubble.position = Vector3(0, 2.55 * scale_f, 0); bubble.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	bubble.font_size = 34; bubble.pixel_size = 0.005; bubble.outline_size = 12; bubble.width = 520; bubble.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	bubble.modulate = Color(1, 1, 1); bubble.outline_modulate = Color(0.1, 0.05, 0.2); bubble.visible = false
	add_child(bubble)

func say_bubble(txt: String, secs := 4.0) -> void:
	if txt == "": return
	bubble.text = txt; bubble.visible = true
	bubble_until = Time.get_ticks_msec() / 1000.0 + secs

func go_to(p: Vector3, what := "idle", label := "") -> void:
	act = what; goal_name = label
	path = world.find_path(global_position, p)
	pidx = 0
	if path.size() == 0: path = PackedVector3Array([p])

func arrived() -> bool:
	return pidx >= path.size()

func tick(delta: float, player_pos: Vector3, near: bool) -> void:
	var now = Time.get_ticks_msec() / 1000.0
	if bubble.visible and now > bubble_until: bubble.visible = false
	if hidden_sleep: return
	if now < busy_until:
		rig.speed = 0.0; rig.mode = "talk"
		if face_target != null: _face(face_target, delta)
		return
	if pidx < path.size():
		var tgt = path[pidx]
		var to = tgt - global_position; to.y = 0
		var d = to.length()
		if d < 0.45:
			pidx += 1
		else:
			var v = to / d * speed
			# politeness: slow down / step aside near the player
			var pp = player_pos - global_position; pp.y = 0
			if pp.length() < 1.2 and pp.dot(v) > 0: v = v.rotated(Vector3.UP, 0.9) * 0.5
			global_position += v * delta
			global_position.y = lerpf(global_position.y, world.ground_y(global_position.x, global_position.z), clampf(delta * 10, 0, 1))
			yaw_target = atan2(-v.x, -v.z)
			rig.speed = v.length(); rig.mode = "idle"
		rig.rotation.y = lerp_angle(rig.rotation.y, yaw_target, clampf(delta * 8, 0, 1))
	else:
		rig.speed = 0.0
		rig.mode = act if act in ["work", "sit", "dance", "talk"] else "idle"
		if face_target != null: _face(face_target, delta)
	if body: body.global_position = global_position

func _face(p: Vector3, delta: float) -> void:
	var to = p - global_position
	if to.length() > 0.1:
		rig.rotation.y = lerp_angle(rig.rotation.y, atan2(-to.x, -to.z), clampf(delta * 6, 0, 1))
