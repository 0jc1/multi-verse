# Apeverse Desktop - sky, sun, time of day, weather and the scalable graphics presets (F4).
# Look: physically lit, ACES/AgX tone mapping, but pushed toward Apeverse's saturated, colourful identity (sky gradients,
# warm sunsets, neon glow at night).
extends Node3D

var env: Environment
var we: WorldEnvironment
var sun: DirectionalLight3D
var moon: DirectionalLight3D
var sky_mat: ProceduralSkyMaterial
var rain: GPUParticles3D
var preset = {}
var preset_name = "medium"
var world
var raining = false
var fog_col = Color(0.75, 0.8, 0.95)

const PRESETS := {
	"low":    {"scale": 0.67, "fsr": true, "msaa": 0, "fxaa": true, "taa": false, "shadow": 1024, "shadow_dist": 50.0, "splits": 2, "ssao": false, "ssil": false, "ssr": false, "sdfgi": false, "glow": false, "vol_fog": false, "lod": 4.0, "crowd": 14, "traffic": 3, "lamps": 0, "veg": 0.35, "char_shadows": false, "vis": 0.6},
	"medium": {"scale": 0.85, "fsr": true, "msaa": 0, "fxaa": true, "taa": false, "shadow": 2048, "shadow_dist": 80.0, "splits": 2, "ssao": true, "ssil": false, "ssr": false, "sdfgi": false, "glow": true, "vol_fog": false, "lod": 2.0, "crowd": 28, "traffic": 5, "lamps": 8, "veg": 0.7, "char_shadows": true, "vis": 1.0},
	"high":   {"scale": 1.0, "fsr": false, "msaa": 2, "fxaa": false, "taa": true, "shadow": 4096, "shadow_dist": 140.0, "splits": 4, "ssao": true, "ssil": false, "ssr": true, "sdfgi": false, "glow": true, "vol_fog": true, "lod": 1.0, "crowd": 45, "traffic": 8, "lamps": 24, "veg": 1.0, "char_shadows": true, "vis": 1.5},
	"ultra":  {"scale": 1.0, "fsr": false, "msaa": 4, "fxaa": false, "taa": true, "shadow": 8192, "shadow_dist": 240.0, "splits": 4, "ssao": true, "ssil": true, "ssr": true, "sdfgi": true, "glow": true, "vol_fog": true, "lod": 0.5, "crowd": 80, "traffic": 12, "lamps": 64, "veg": 1.6, "char_shadows": true, "vis": 2.5},
}
const ORDER := ["low", "medium", "high", "ultra"]

func setup(w) -> void:
	world = w
	name = "Environment"
	env = Environment.new()
	sky_mat = ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color(0.1, 0.36, 0.95)
	sky_mat.sky_horizon_color = Color(0.6, 0.8, 1.0)
	sky_mat.ground_horizon_color = Color(0.6, 0.6, 0.7)
	sky_mat.ground_bottom_color = Color(0.2, 0.22, 0.28)
	sky_mat.sun_angle_max = 30.0
	var sky = Sky.new(); sky.sky_material = sky_mat
	env.background_mode = Environment.BG_SKY; env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.ambient_light_sky_contribution = 0.7
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 0.92
	env.tonemap_white = 6.0
	env.adjustment_enabled = true; env.adjustment_saturation = 1.18; env.adjustment_contrast = 1.05
	env.fog_enabled = true; env.fog_density = 0.0016; env.fog_sky_affect = 0.25; env.fog_aerial_perspective = 0.4
	env.glow_bloom = 0.08; env.glow_intensity = 0.7; env.glow_hdr_threshold = 1.1
	we = WorldEnvironment.new(); we.environment = env; add_child(we)
	sun = DirectionalLight3D.new(); sun.name = "Sun"; sun.shadow_enabled = true; sun.light_angular_distance = 0.6
	sun.directional_shadow_blend_splits = true; sun.shadow_blur = 1.2
	add_child(sun)
	moon = DirectionalLight3D.new(); moon.name = "Moon"; moon.light_color = Color(0.55, 0.62, 1.0); moon.light_energy = 0.12; moon.shadow_enabled = false
	add_child(moon)
	if world and world.data.get("sky", {}).get("fog") is Dictionary:
		var f = world.data.sky.fog
		if f.has("color"): fog_col = Color.hex(int(f.color) << 8 | 0xff)
	_rain_setup()

func _rain_setup() -> void:
	rain = GPUParticles3D.new(); rain.amount = 6000; rain.lifetime = 1.2; rain.emitting = false; rain.visibility_aabb = AABB(Vector3(-40, -20, -40), Vector3(80, 40, 80))
	var pm = ParticleProcessMaterial.new(); pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX; pm.emission_box_extents = Vector3(30, 1, 30)
	pm.direction = Vector3(0.1, -1, 0); pm.spread = 3.0; pm.initial_velocity_min = 22; pm.initial_velocity_max = 26; pm.gravity = Vector3(0, -9.8, 0)
	rain.process_material = pm
	var q = QuadMesh.new(); q.size = Vector2(0.02, 0.5)
	var m = StandardMaterial3D.new(); m.albedo_color = Color(0.8, 0.85, 1.0, 0.35); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y; q.material = m
	rain.draw_pass_1 = q
	add_child(rain)

func set_rain(on: bool) -> void:
	raining = on; rain.emitting = on

func apply_preset(n: String) -> Dictionary:
	if not PRESETS.has(n): n = "medium"
	preset_name = n; preset = PRESETS[n]
	var vp = get_viewport()
	vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR if preset.fsr else Viewport.SCALING_3D_MODE_BILINEAR
	vp.scaling_3d_scale = preset.scale
	vp.fsr_sharpness = 0.3
	vp.msaa_3d = [Viewport.MSAA_DISABLED, Viewport.MSAA_2X, Viewport.MSAA_4X][[0, 2, 4].find(preset.msaa)]
	vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA if preset.fxaa else Viewport.SCREEN_SPACE_AA_DISABLED
	vp.use_taa = preset.taa
	vp.mesh_lod_threshold = preset.lod
	RenderingServer.directional_shadow_atlas_set_size(preset.shadow, true)
	sun.directional_shadow_max_distance = preset.shadow_dist
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS if preset.splits == 4 else DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	env.ssao_enabled = preset.ssao; env.ssao_radius = 1.2; env.ssao_intensity = 1.6
	env.ssil_enabled = preset.ssil
	env.ssr_enabled = preset.ssr; env.ssr_max_steps = 48
	env.sdfgi_enabled = preset.sdfgi
	env.glow_enabled = preset.glow
	env.volumetric_fog_enabled = preset.vol_fog; env.volumetric_fog_density = 0.006; env.volumetric_fog_length = 80.0
	if world:
		var i = 0
		for l in world.lamps:
			l.visible = i < preset.lamps
			i += 1
		var k = 0
		for l in world.shop_lights:
			l.set_meta("on", k < maxi(preset.lamps, 6)); k += 1
		for mi in world.static_root.find_children("*", "GeometryInstance3D", true, false):
			if mi is MultiMeshInstance3D: continue
			var ab: AABB = mi.get_aabb()
			var big = maxf(ab.size.x, maxf(ab.size.y, ab.size.z))
			mi.visibility_range_end = 0.0 if big > 12.0 else (60.0 + big * 25.0) * preset.vis
			mi.visibility_range_end_margin = 6.0
			mi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF if n != "low" else GeometryInstance3D.VISIBILITY_RANGE_FADE_DISABLED
	return preset

func cycle_preset() -> String:
	var n: String = ORDER[(ORDER.find(preset_name) + 1) % ORDER.size()]
	apply_preset(n)
	return n

# time of day: sun arc, colours, night lights
func update_time(hour: float) -> void:
	var day_t = (hour - 6.3) / 13.2                     # 0 sunrise (06:18) .. 1 sunset (19:30)
	var elev = sin(clampf(day_t, -0.2, 1.2) * PI)       # -..1
	var az = lerpf(-1.9, 1.9, clampf(day_t, 0, 1))
	sun.rotation = Vector3(-maxf(elev, 0.02) * 1.25 - 0.05, az, 0)
	var dusk = clampf(1.0 - absf(elev) * 3.0, 0.0, 1.0)  # golden hour factor
	var night = clampf(-elev * 3.0 + 0.1, 0.0, 1.0) if (hour < 7.0 or hour > 18.5) else 0.0
	sun.light_energy = maxf(0.0, elev) * 1.35 + 0.05
	sun.light_color = Color(1.0, 0.96, 0.9).lerp(Color(1.0, 0.55, 0.32), dusk)
	sun.visible = elev > -0.05
	sun.shadow_enabled = elev > 0.04
	moon.visible = night > 0.2
	moon.rotation = Vector3(-0.9, az + PI, 0)
	moon.light_energy = 0.32 * night
	var top = Color(0.1, 0.36, 0.95).lerp(Color(0.32, 0.22, 0.6), dusk).lerp(Color(0.05, 0.06, 0.2), night)
	var hor = Color(0.6, 0.8, 1.0).lerp(Color(1.0, 0.5, 0.45), dusk).lerp(Color(0.2, 0.12, 0.38), night)
	if raining:
		top = top.lerp(Color(0.4, 0.42, 0.48), 0.6); hor = hor.lerp(Color(0.55, 0.56, 0.6), 0.6)
		sun.light_energy *= 0.35
	sky_mat.sky_top_color = top; sky_mat.sky_horizon_color = hor; sky_mat.ground_horizon_color = hor.darkened(0.2)
	env.fog_light_color = hor.lerp(fog_col, 0.3)
	env.fog_density = 0.0016 + (0.004 if raining else 0.0) + night * 0.001
	env.ambient_light_energy = lerpf(1.0, 0.6, night)
	env.background_energy_multiplier = lerpf(1.0, 0.55, night)
	if world:
		for l in world.lamps: l.light_energy = lerpf(0.4, 2.2, night)
		for l in world.shop_lights: l.light_energy = lerpf(0.0, 1.8, night); l.visible = night > 0.05 and l.get_meta("on", true)
	if rain.emitting:
		var cam = get_viewport().get_camera_3d()
		if cam: rain.global_position = cam.global_position + Vector3(0, 12, 0)

func is_night(hour: float) -> bool:
	return hour < 6.5 or hour > 19.0
