# Apeverse Desktop - HUD (money, clock, objective, prompt, FPS, toasts, minimap) and modal panels (conversation, menus, loading).
extends CanvasLayer

var main
var root: Control
var top_l: Label
var top_r: Label
var objective: Label
var prompt: Label
var toasts: VBoxContainer
var minimap: Control
var panel: PanelContainer
var panel_title: Label
var panel_body: RichTextLabel
var panel_opts: VBoxContainer
var panel_cb = {}              # index -> Callable
var loading: Control
var load_label: Label
var load_bar: ProgressBar
var big_map = false
var font_col = Color(1, 0.97, 0.9)

const ACCENT := Color(1.0, 0.31, 0.85)
const ACCENT2 := Color(0.24, 0.9, 1.0)

func setup(m) -> void:
	main = m; name = "UI"; layer = 10
	root = Control.new(); root.set_anchors_preset(Control.PRESET_FULL_RECT); root.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(root)
	top_l = _label(Vector2(18, 12), 20); root.add_child(top_l)
	top_r = _label(Vector2(0, 12), 15); top_r.set_anchors_preset(Control.PRESET_TOP_RIGHT); top_r.position = Vector2(-330, 12); top_r.size = Vector2(316, 80)
	top_r.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; root.add_child(top_r)
	objective = _label(Vector2(0, 14), 19); objective.set_anchors_preset(Control.PRESET_CENTER_TOP); objective.position = Vector2(-400, 14); objective.size = Vector2(800, 30)
	objective.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; objective.add_theme_color_override("font_color", Color(1, 0.87, 0.3)); root.add_child(objective)
	prompt = _label(Vector2(0, 0), 20); prompt.set_anchors_preset(Control.PRESET_CENTER_BOTTOM); prompt.position = Vector2(-400, -110); prompt.size = Vector2(800, 30)
	prompt.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; root.add_child(prompt)
	toasts = VBoxContainer.new(); toasts.position = Vector2(18, 90); toasts.size = Vector2(520, 300); toasts.mouse_filter = Control.MOUSE_FILTER_IGNORE; root.add_child(toasts)
	minimap = preload("res://scripts/minimap.gd").new(); minimap.main = main
	minimap.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT); minimap.position = Vector2(-236, -236); minimap.size = Vector2(220, 220); root.add_child(minimap)
	_build_panel()
	_build_loading()
	Game.toast.connect(_toast)

func _label(pos: Vector2, size: int) -> Label:
	var l = Label.new(); l.position = pos; l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", font_col); l.add_theme_color_override("font_outline_color", Color(0.08, 0.02, 0.12)); l.add_theme_constant_override("outline_size", 6)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _style(bg: Color, border: Color) -> StyleBoxFlat:
	var s = StyleBoxFlat.new(); s.bg_color = bg; s.border_color = border; s.set_border_width_all(2); s.set_corner_radius_all(14)
	s.content_margin_left = 18; s.content_margin_right = 18; s.content_margin_top = 14; s.content_margin_bottom = 14
	s.shadow_color = Color(0, 0, 0, 0.4); s.shadow_size = 10
	return s

func _build_panel() -> void:
	panel = PanelContainer.new(); panel.add_theme_stylebox_override("panel", _style(Color(0.09, 0.05, 0.16, 0.92), ACCENT))
	panel.set_anchors_preset(Control.PRESET_CENTER); panel.custom_minimum_size = Vector2(760, 300); panel.position = Vector2(-380, -120)
	panel.visible = false; root.add_child(panel)
	var v = VBoxContainer.new(); v.add_theme_constant_override("separation", 10); panel.add_child(v)
	panel_title = Label.new(); panel_title.add_theme_font_size_override("font_size", 24); panel_title.add_theme_color_override("font_color", ACCENT2); v.add_child(panel_title)
	panel_body = RichTextLabel.new(); panel_body.bbcode_enabled = true; panel_body.fit_content = true; panel_body.scroll_following = true
	panel_body.custom_minimum_size = Vector2(720, 60); panel_body.add_theme_font_size_override("normal_font_size", 18); v.add_child(panel_body)
	panel_opts = VBoxContainer.new(); panel_opts.add_theme_constant_override("separation", 4); v.add_child(panel_opts)

func _build_loading() -> void:
	loading = ColorRect.new(); loading.color = Color(0.07, 0.03, 0.13); loading.set_anchors_preset(Control.PRESET_FULL_RECT); root.add_child(loading)
	var t = _label(Vector2(0, 0), 64); t.text = "APEVERSE"; t.set_anchors_preset(Control.PRESET_CENTER); t.position = Vector2(-300, -140); t.size = Vector2(600, 90)
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; t.add_theme_color_override("font_color", ACCENT); loading.add_child(t)
	var st = _label(Vector2(0, 0), 20); st.text = "DESKTOP  ·  native prototype"; st.set_anchors_preset(Control.PRESET_CENTER); st.position = Vector2(-300, -50); st.size = Vector2(600, 30)
	st.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; st.add_theme_color_override("font_color", ACCENT2); loading.add_child(st)
	load_label = _label(Vector2(0, 0), 18); load_label.set_anchors_preset(Control.PRESET_CENTER); load_label.position = Vector2(-300, 20); load_label.size = Vector2(600, 30)
	load_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; loading.add_child(load_label)
	load_bar = ProgressBar.new(); load_bar.set_anchors_preset(Control.PRESET_CENTER); load_bar.position = Vector2(-250, 60); load_bar.size = Vector2(500, 16); load_bar.max_value = 1.0; load_bar.show_percentage = false
	loading.add_child(load_bar)

func set_loading(txt: String, frac: float) -> void:
	loading.visible = true; load_label.text = txt; load_bar.value = frac

func hide_loading() -> void:
	loading.visible = false

func _toast(msg: String) -> void:
	var l = _label(Vector2.ZERO, 17); l.text = msg
	var bg = PanelContainer.new(); var s = _style(Color(0.1, 0.05, 0.18, 0.78), ACCENT2); s.content_margin_top = 6; s.content_margin_bottom = 6; s.set_border_width_all(1)
	bg.add_theme_stylebox_override("panel", s); bg.add_child(l); bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	toasts.add_child(bg)
	while toasts.get_child_count() > 5: toasts.get_child(0).queue_free(); toasts.remove_child(toasts.get_child(0))
	get_tree().create_timer(5.0).timeout.connect(func(): if is_instance_valid(bg): bg.queue_free())

# ---------------------------------------------------------------- HUD refresh (cheap, called ~5x per second)
func refresh(obj: String, prm: String, fps_line: String) -> void:
	top_l.text = "%s     ¢ %s     ★ %d" % [Game.clock_text(), _money(Game.S.money), int(Game.S.rep)]
	objective.text = obj
	prompt.text = prm
	top_r.text = fps_line
	minimap.queue_redraw()

func _money(n) -> String:
	var s = str(int(n)); var out = ""
	while s.length() > 3: out = "," + s.substr(s.length() - 3) + out; s = s.substr(0, s.length() - 3)
	return s + out

# ---------------------------------------------------------------- modal panel: conversations, shops, menus
func open_panel(title: String, body: String, opts: Array) -> void:
	# opts: [[label, Callable], ...]   (keys 1-9 or click)
	panel.visible = true; Game.paused_ui = true
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	panel_title.text = title
	panel_body.text = body
	set_options(opts)

func append_body(txt: String) -> void:
	panel_body.append_text("\n" + txt)

func set_options(opts: Array) -> void:
	for c in panel_opts.get_children(): c.queue_free()
	panel_cb.clear()
	var i = 1
	for o in opts:
		var b = Button.new(); b.text = "%d.  %s" % [i, o[0]]; b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.add_theme_font_size_override("font_size", 17)
		var cb: Callable = o[1]
		b.pressed.connect(func(): cb.call())
		panel_opts.add_child(b)
		panel_cb[i] = cb
		i += 1

func close_panel() -> void:
	panel.visible = false; Game.paused_ui = false
	if not main.in_menu: Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func panel_open() -> bool:
	return panel.visible

func _unhandled_input(e: InputEvent) -> void:
	if not panel.visible: return
	for i in range(1, 10):
		if e.is_action_pressed("opt%d" % i) and panel_cb.has(i):
			panel_cb[i].call(); get_viewport().set_input_as_handled(); return
