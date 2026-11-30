# Apeverse Desktop - minimap (M = big map): colliders from the world data, places, NPCs, vehicles, mission target, player arrow.
extends Control

var main
var big = false

func _draw() -> void:
	if main == null or main.world == null or main.player == null: return
	var w = main.world
	var r = Rect2(Vector2.ZERO, size)
	draw_rect(r, Color(0.08, 0.05, 0.14, 0.78))
	var pp: Vector3 = main.player.global_position
	var scale_f = (size.x / 140.0) if not big else (size.x / 360.0)
	var c = size * 0.5
	var to_map = func(x: float, z: float) -> Vector2: return c + Vector2(x - pp.x, z - pp.z) * scale_f
	for col in w.data.get("cols", []):
		var a: Vector2 = to_map.call(col[0], col[2]); var b: Vector2 = to_map.call(col[1], col[3])
		var rr = Rect2(a, b - a).abs()
		if r.intersects(rr): draw_rect(rr.intersection(r), Color(0.55, 0.45, 0.7, 0.9))
	for p in w.data.get("places", []):
		if str(p.id).begins_with("lw_in_"): continue
		var q: Vector2 = to_map.call(p.x, p.z)
		if r.has_point(q): draw_circle(q, 3.0, Color(1, 0.85, 0.3))
	for id in w.npcs:
		var a = w.npcs[id]
		if not a.visible: continue
		var q: Vector2 = to_map.call(a.global_position.x, a.global_position.z)
		if r.has_point(q): draw_circle(q, 2.6, Color(0.3, 1, 0.6))
	for v in main.vehicles:
		var q: Vector2 = to_map.call(v.global_position.x, v.global_position.z)
		if r.has_point(q): draw_rect(Rect2(q - Vector2(3, 3), Vector2(6, 6)), Color(0.3, 0.8, 1))
	var t = main.missions.where(main.missions.tracked) if main.missions and main.missions.tracked != "" else null
	if t != null:
		var q: Vector2 = to_map.call(t.x, t.z)
		if not r.has_point(q): q = c + (q - c).limit_length(size.x * 0.46)
		draw_circle(q, 5.0, Color(1, 0.3, 0.85))
	var yaw: float = main.player.driving.rotation.y if main.player.driving else main.player.facing()
	var fwd = Vector2(-sin(yaw), -cos(yaw))
	var side = Vector2(fwd.y, -fwd.x)
	draw_colored_polygon(PackedVector2Array([c + fwd * 9, c - fwd * 5 + side * 5, c - fwd * 5 - side * 5]), Color(1, 1, 1))
	draw_rect(r, Color(1, 0.31, 0.85), false, 2.0)
