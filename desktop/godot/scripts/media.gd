# Apeverse Desktop - media surfaces from the browser build: living-painting frames and open-air cinema screens, placed exactly
# where the browser puts them (media.json from the pipeline) and showing images captured from the browser (painting posters,
# frames grabbed from the films). Cinema screens cycle their programme. (Godot plays only Ogg Theora video, so the MP4 films
# themselves stay browser-only: documented limitation.)
extends Node3D

var world
var screens: Array = []         # [{mat, textures, i}]
var t = 0.0
var stats = {}
var frames: Array = []        # [{pos, title}] for "study a painting" (E)

func setup(w) -> void:
	world = w; name = "Media"
	var dir: String = Game.content_dir.path_join("worlds").path_join(w.id)
	var m = Game.load_json(dir.path_join("media.json"))
	if not (m is Dictionary): return
	var nf = 0; var ns = 0
	for f in m.get("frames", []):
		if f.get("image") == null: continue
		var tex = _tex(dir.path_join("media").path_join(f.image))
		if tex == null: continue
		_quad(f, tex, 0.09, 0.55)
		frames.append({"pos": Vector3(f.x, f.y, f.z) + Vector3(sin(f.yaw), 0, cos(f.yaw)) * 1.6, "title": str(f.get("title", "Living painting"))})
		nf += 1
	for s in m.get("screens", []):
		var texs = []
		for im in s.get("images", []):
			var tx = _tex(dir.path_join("media").path_join(im.file))
			if tx: texs.append(tx)
		if texs.is_empty(): continue
		var mat = _quad(s, texs[0], 0.07, 1.0)
		screens.append({"mat": mat, "tex": texs, "i": 0})
		ns += 1
	# canvas-textured sign planes (shop names, boards): exact browser world matrix + local bounds, image captured from the canvas
	var texc = {}
	var nsg = 0
	var imgs: Array = m.get("signImages", [])
	for sg in m.get("signs", []):
		var id = int(sg.img)
		if id >= imgs.size() or imgs[id] == null: continue
		if not texc.has(id):
			texc[id] = _tex(dir.path_join("media").path_join(imgs[id]))
			if texc[id] != null: texc[id] = {"tex": texc[id], "mat": {}}
		if texc[id] == null: continue
		var e: Array = sg.m
		var b = Basis(Vector3(e[0], e[1], e[2]), Vector3(e[4], e[5], e[6]), Vector3(e[8], e[9], e[10]))
		var n = Node3D.new(); add_child(n)
		n.global_transform = Transform3D(b, Vector3(e[12], e[13], e[14]))
		var mi = MeshInstance3D.new(); var q = QuadMesh.new()
		q.size = Vector2(sg.max[0] - sg.min[0], sg.max[1] - sg.min[1]); mi.mesh = q
		mi.position = Vector3((sg.min[0] + sg.max[0]) * 0.5, (sg.min[1] + sg.max[1]) * 0.5, 0.012)
		var key = str(sg.transparent) + str(sg.side) + str(b.determinant() < 0)
		if not texc[id].mat.has(key):
			var mat = StandardMaterial3D.new()
			mat.albedo_texture = texc[id].tex; mat.roughness = 0.6
			mat.emission_enabled = true; mat.emission_texture = texc[id].tex; mat.emission_energy_multiplier = 0.45
			mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
			if sg.transparent:
				mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR; mat.alpha_scissor_threshold = 0.35
				mat.alpha_antialiasing_mode = BaseMaterial3D.ALPHA_ANTIALIASING_ALPHA_TO_COVERAGE
			if int(sg.side) == 2 or b.determinant() < 0: mat.cull_mode = BaseMaterial3D.CULL_DISABLED
			elif int(sg.side) == 1: mat.cull_mode = BaseMaterial3D.CULL_FRONT
			texc[id].mat[key] = mat
		mi.material_override = texc[id].mat[key]
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visibility_range_end = 120.0
		n.add_child(mi)
		nsg += 1
	stats = {"frames": nf, "screens": ns, "signs": nsg, "sign_images": texc.size()}

func _tex(path: String):
	if not FileAccess.file_exists(path): return null
	var img = Image.new()
	if img.load(path) != OK: return null
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)

func _quad(p: Dictionary, tex: Texture2D, dz: float, glow: float) -> StandardMaterial3D:
	var n = Node3D.new()
	add_child(n)
	n.global_position = Vector3(p.x, p.y, p.z)
	n.rotation.y = p.yaw
	var mi = MeshInstance3D.new(); var q = QuadMesh.new(); q.size = Vector2(p.w, p.h); mi.mesh = q
	mi.position = Vector3(0, 0, dz)
	var m = StandardMaterial3D.new()
	m.albedo_texture = tex; m.roughness = 0.35
	m.emission_enabled = true; m.emission_texture = tex; m.emission_energy_multiplier = glow
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	mi.material_override = m
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	n.add_child(mi)
	return m

func _process(delta: float) -> void:
	t += delta
	if t < 8.0: return
	t = 0.0
	for s in screens:
		if s.tex.size() < 2: continue
		s.i = (s.i + 1) % s.tex.size()
		s.mat.albedo_texture = s.tex[s.i]; s.mat.emission_texture = s.tex[s.i]
