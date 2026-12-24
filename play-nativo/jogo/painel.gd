extends CanvasLayer
# Botões e números por cima da partida de teste.
signal troca_horda(q: int)
signal medir
const TINTA := Color("1d2440")
var raiz := Control.new()
var fps := Label.new()
var topo := Label.new()
var botoes := {}
var bmede: Button
var bnovo: Button
var aviso := Label.new()
var tela: Control
var vidas := []

func caixa(cor: Color, raio := 14, borda := 0) -> StyleBoxFlat:
	var s := StyleBoxFlat.new(); s.bg_color = cor; s.set_corner_radius_all(raio); s.content_margin_left = 12; s.content_margin_right = 12; s.content_margin_top = 4; s.content_margin_bottom = 4
	if borda: s.border_width_bottom = borda; s.border_color = cor.darkened(0.28)
	return s

func botao(t: String, cor: Color, tam := 17) -> Button:
	var b := Button.new(); b.text = t; b.focus_mode = Control.FOCUS_NONE; b.add_theme_font_size_override("font_size", tam); _pinta(b, cor); return b

func _pinta(b: Button, cor: Color) -> void:
	for e in ["normal", "hover", "pressed", "disabled"]: b.add_theme_stylebox_override(e, caixa(cor.darkened(0.12) if e == "pressed" else cor, 14, 5))
	var c := TINTA if cor.get_luminance() > 0.7 else Color.WHITE
	for e in ["font_color", "font_hover_color", "font_pressed_color", "font_disabled_color"]: b.add_theme_color_override(e, c)

func _ready() -> void:
	raiz.set_anchors_preset(Control.PRESET_FULL_RECT); raiz.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(raiz)
	var k := raiz.get_viewport_rect().size.x / maxf(1, get_window().size.x); var alto := maxf(12, DisplayServer.get_display_safe_area().position.y * k + 6) if OS.has_feature("mobile") else 12.0
	for i in 7:
		var v := Label.new(); v.add_theme_font_size_override("font_size", 20); v.add_theme_color_override("font_outline_color", TINTA); v.add_theme_constant_override("outline_size", 8); v.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.size.x = 90
		var b := ColorRect.new(); b.color = TINTA; b.position = Vector2(4, 27); b.size = Vector2(82, 11); v.add_child(b); var c := ColorRect.new(); c.color = Color("ff3d3d"); c.position = Vector2(2, 2); c.size = Vector2(78, 7); b.add_child(c); raiz.add_child(v); vidas.append([v, c])
	var cima := VBoxContainer.new(); cima.set_anchors_preset(Control.PRESET_TOP_WIDE); cima.offset_left = 12; cima.offset_right = -12; cima.offset_top = alto; cima.mouse_filter = Control.MOUSE_FILTER_IGNORE; cima.add_theme_constant_override("separation", 6); raiz.add_child(cima)
	topo.add_theme_stylebox_override("normal", caixa(Color.WHITE)); topo.add_theme_color_override("font_color", TINTA); topo.add_theme_font_size_override("font_size", 18); topo.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; cima.add_child(topo)
	fps.add_theme_stylebox_override("normal", caixa(Color("1d2440cc"), 10)); fps.add_theme_font_size_override("font_size", 16); fps.text = "medindo..."; cima.add_child(fps)
	bnovo = botao("", Color("1fa35a")); bnovo.visible = false; cima.add_child(bnovo)
	aviso.add_theme_font_size_override("font_size", 26); aviso.add_theme_constant_override("outline_size", 10); aviso.add_theme_color_override("font_outline_color", TINTA); aviso.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; aviso.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; aviso.text = "Arraste para mover o exército"; cima.add_child(aviso)
	get_tree().create_timer(4).timeout.connect(func(): if aviso.text.begins_with("Arraste"): aviso.text = "")
	var baixo := VBoxContainer.new(); baixo.set_anchors_preset(Control.PRESET_BOTTOM_WIDE); baixo.grow_vertical = Control.GROW_DIRECTION_BEGIN; baixo.offset_left = 12; baixo.offset_right = -12; baixo.offset_bottom = -18; baixo.offset_top = -18; baixo.add_theme_constant_override("separation", 8); baixo.mouse_filter = Control.MOUSE_FILTER_IGNORE; raiz.add_child(baixo)
	var l := HBoxContainer.new(); l.add_theme_constant_override("separation", 5); baixo.add_child(l)
	for q in [300, 600, 900, 1500, 2500, 4000]:
		var b := botao(str(q), Color.WHITE, 16); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; b.custom_minimum_size.y = 44; b.pressed.connect(func(): troca_horda.emit(q)); l.add_child(b); botoes[q] = b
		for e in ["normal", "hover", "pressed", "disabled"]: b.get_theme_stylebox(e).content_margin_left = 2; b.get_theme_stylebox(e).content_margin_right = 2
	bmede = botao("Medir meu celular (45 s)", Color("ff9f1c"), 20); bmede.custom_minimum_size.y = 52; bmede.pressed.connect(func(): medir.emit()); baixo.add_child(bmede)
	var At := get_node_or_null("/root/Atualiza")
	if At:
		At.novidade.connect(func(tipo: String): _novo(At, tipo)); if At.versao: topo.set_meta("v", At.versao)
		if At.pendente: _novo(At, At.pendente)

func _novo(At: Node, tipo: String) -> void:
	if bnovo.visible: return
	bnovo.text = "Versão nova pronta: toque para atualizar" if tipo == "pacote" else "Há um app novo: toque para instalar"
	bnovo.visible = true; bnovo.pressed.connect(At.reabre if tipo == "pacote" else At.instala)

func escolheu(q: int) -> void:
	for k in botoes: _pinta(botoes[k], Color("ffd23f") if k == q else Color.WHITE)
	for k in botoes: for e in ["normal", "hover", "pressed", "disabled"]: botoes[k].get_theme_stylebox(e).content_margin_left = 2; botoes[k].get_theme_stylebox(e).content_margin_right = 2

func quadros(q: float, pior: float, contas: float, _video: float, total: int) -> void:
	fps.text = "%d quadros/s   pior %d ms\ncontas %.1f ms   %d na horda" % [roundi(q), roundi(pior), contas, total]

func segue(j: Node, _dt: float) -> void:
	topo.text = "Teste nativo, versão %s   Abates %d" % [topo.get_meta("v", "do APK"), j.abates]
	var i := 0; var cam: Camera3D = j.cam
	for v in vidas:
		var ok := false; var p: Vector3; var f := 0.0; var hp := 0.0
		if i == 0: ok = j.chp > 0 and j.cz > -45; p = Vector3(j.cx, 5.2, j.cz); hp = j.chp; f = hp / j.CHEFE
		elif i <= j.elites.size(): var e: int = j.elites[i - 1]; ok = j.mz[e] > -40 and j.mz[e] < j.SZ + 1; p = Vector3(j.mx[e], 3.0, j.mz[e]); hp = j.mhp[e]; f = hp / j.mmax[e]
		v[0].visible = ok; i += 1
		if ok: v[0].position = cam.unproject_position(p) - Vector2(45, 38); v[1].size.x = 78 * f; v[0].text = str(ceili(hp))

func medindo(i: int, de: int) -> void:
	bmede.disabled = true; bmede.text = "Medindo %d de %d, não toque" % [i + 1, de]; aviso.text = ""

func resultado(tab: Array) -> void:
	bmede.disabled = false; bmede.text = "Medir de novo"
	if tela: tela.queue_free()
	tela = PanelContainer.new(); var s := caixa(Color.WHITE, 24); s.set_content_margin_all(18); tela.add_theme_stylebox_override("panel", s); tela.set_anchors_preset(Control.PRESET_CENTER); tela.grow_horizontal = Control.GROW_DIRECTION_BOTH; tela.grow_vertical = Control.GROW_DIRECTION_BOTH; raiz.add_child(tela)
	var c := VBoxContainer.new(); tela.add_child(c); var g := GridContainer.new(); g.columns = 5; g.add_theme_constant_override("h_separation", 14)
	var r := func(t: String, tam: int, cor := TINTA) -> Label: var l := Label.new(); l.text = t; l.add_theme_font_size_override("font_size", tam); l.add_theme_color_override("font_color", cor); return l
	c.add_child(r.call("Resultado neste celular", 24)); c.add_child(r.call("%s, tela de %d Hz" % [OS.get_model_name(), roundi(DisplayServer.screen_get_refresh_rate())], 15, Color("5c6176"))); c.add_child(g)
	for t in ["Horda", "Quadros/s", "Pior ms", "Contas", "Vídeo"]: g.add_child(r.call(t, 14, Color("5c6176")))
	for x in tab: g.add_child(r.call(str(x.horda), 19)); g.add_child(r.call(str(roundi(x.fps)), 19, Color("1fa35a") if x.fps > 55 else Color("d7263d"))); g.add_child(r.call(str(roundi(x.pior)), 19)); g.add_child(r.call("%.1f" % x.contas, 19)); g.add_child(r.call("%.1f" % x.video, 19))
	c.add_child(r.call("Mande um print desta tela.", 16)); var b := botao("Fechar", Color("ff9f1c"), 20); b.pressed.connect(func(): tela.queue_free(); tela = null); c.add_child(b)
	print("MEDIDA ", JSON.stringify(tab))
