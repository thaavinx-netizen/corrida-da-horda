extends RefCounted
# Peças das telas: caixas, botões, textos e ícones, com as cores do jogo.
const D := preload("res://jogo/dados.gd")
const TINTA := Color("1d2440")
const CINZA := Color("5c6176")
const AZUL := Color("2f7bff")
const LARANJA := Color("ff9f1c")
const CLARO := Color("eef2fb")
const SECO := Color("e3e7f3")
const OURO := Color("7a5000")
static var _svg := {}
static var _fina: Font
static func fina() -> Font: # peso 600
	if not _fina: _fina = load("res://jogo/fonte/baloo-2-latin-600-normal.woff2")
	return _fina

static func caixa(cor: Color, raio := 14, sombra := 0, borda := Color.TRANSPARENT, larga := 3, mx := 12, my := 4) -> StyleBoxFlat:
	var s := StyleBoxFlat.new(); s.bg_color = cor; s.set_corner_radius_all(raio); s.content_margin_left = mx; s.content_margin_right = mx; s.content_margin_top = my; s.content_margin_bottom = my; s.anti_aliasing_size = 0.6
	if borda.a > 0: s.set_border_width_all(larga); s.border_color = borda
	if sombra: s.shadow_color = cor.darkened(0.25) if cor.a > 0.95 else Color(0, 0, 0, 0.25); s.shadow_size = 1; s.shadow_offset = Vector2(0, sombra)
	return s

static func rotulo(t: String, tam := 17, cor := TINTA, leve := false, quebra := false, alinha := HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var l := Label.new(); l.text = t; l.add_theme_font_size_override("font_size", tam); l.add_theme_color_override("font_color", cor); l.horizontal_alignment = alinha; l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; l.add_theme_constant_override("line_spacing", -int(tam * 0.32)); l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if leve: l.add_theme_font_override("font", fina())
	if quebra: l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return l
static func contorno(l: Label, px := 8) -> Label: l.add_theme_color_override("font_outline_color", TINTA); l.add_theme_constant_override("outline_size", px); return l

static func pinta(b: Button, cor: Color, raio := 16, borda := Color.TRANSPARENT, sombra := 5) -> void:
	for e in ["normal", "hover", "pressed", "disabled"]:
		var s := caixa(cor.darkened(0.08) if e == "pressed" else cor, raio, 1 if e == "pressed" else sombra, borda, 3, 8, 2)
		if e == "pressed": s.expand_margin_top = -3; s.expand_margin_bottom = 3
		b.add_theme_stylebox_override(e, s)
	b.add_theme_stylebox_override("focus", StyleBoxEmpty.new()); var c := TINTA if cor.get_luminance() > 0.55 else Color.WHITE
	for e in ["font_color", "font_hover_color", "font_pressed_color", "font_hover_pressed_color"]: b.add_theme_color_override(e, c)
	b.add_theme_color_override("font_disabled_color", Color(c, 0.5))
static func botao(t: String, cor: Color, tam := 20, alto := 50, faz = null) -> Button:
	var b := Button.new(); b.text = t; b.focus_mode = Control.FOCUS_NONE; b.add_theme_font_size_override("font_size", tam); b.custom_minimum_size.y = alto; b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; b.clip_text = false; b.mouse_filter = Control.MOUSE_FILTER_PASS; pinta(b, cor); if faz: b.pressed.connect(faz)
	return b
# botão com conteúdo próprio dentro (cartas, dificuldades, loja)
static func cartao(cor: Color, borda: Color, faz, my := 6, mx := 10) -> Array:
	var b := botao("", cor, 17, 0, faz); pinta(b, cor, 16, borda); var m := margem(mx, my); m.set_anchors_preset(Control.PRESET_FULL_RECT); m.mouse_filter = Control.MOUSE_FILTER_IGNORE; b.add_child(m); m.minimum_size_changed.connect(func(): b.custom_minimum_size.y = m.get_combined_minimum_size().y)
	return [b, m]

static func margem(x: int, y: int) -> MarginContainer:
	var m := MarginContainer.new(); for k in ["left", "right"]: m.add_theme_constant_override("margin_" + k, x)
	for k in ["top", "bottom"]: m.add_theme_constant_override("margin_" + k, y)
	m.mouse_filter = Control.MOUSE_FILTER_IGNORE; return m
static func pilha(filhos := [], vao := 8, deitada := false) -> BoxContainer:
	var c: BoxContainer = HBoxContainer.new() if deitada else VBoxContainer.new(); c.add_theme_constant_override("separation", vao); c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for f in filhos: if f: c.add_child(f)
	return c
static func quadro(cor: Color, filho: Control, raio := 14, mx := 12, my := 5) -> PanelContainer:
	var p := PanelContainer.new(); p.add_theme_stylebox_override("panel", caixa(cor, raio, 0, Color.TRANSPARENT, 0, mx, my)); p.size_flags_horizontal = Control.SIZE_EXPAND_FILL; p.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(filho); return p

static func svg(k: String) -> Texture2D:
	if not _svg.has(k):
		var im := Image.new(); im.load_svg_from_string('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">%s</svg>' % D.jogo().icones.get(k, k), 6.0); im.generate_mipmaps(); _svg[k] = ImageTexture.create_from_image(im)
	return _svg[k]
static func desenho(k: String, tam: float) -> TextureRect:
	var t := TextureRect.new(); t.texture = svg(k); t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; t.custom_minimum_size = Vector2(tam, tam); t.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS; t.mouse_filter = Control.MOUSE_FILTER_IGNORE; return t
static func icone(k: String, cor: Color, tam := 60) -> PanelContainer:
	var p := PanelContainer.new(); p.add_theme_stylebox_override("panel", caixa(cor, tam / 4, 0, Color.TRANSPARENT, 0, tam / 6, tam / 6)); p.size_flags_vertical = Control.SIZE_SHRINK_CENTER; p.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(desenho(k, tam * 2 / 3.0)); return p
static func bola(cor: Color, tam: int, borda := TINTA, larga := 2) -> Panel:
	var p := Panel.new(); p.custom_minimum_size = Vector2(tam, tam); p.add_theme_stylebox_override("panel", caixa(cor, tam, 0, borda, larga)); p.size_flags_vertical = Control.SIZE_SHRINK_CENTER; p.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; p.mouse_filter = Control.MOUSE_FILTER_IGNORE; return p
static func moeda(q: String, tam := 17) -> HBoxContainer: var c := pilha([bola(Color("ffc928"), 16, Color("a86f00")), rotulo(q, tam, OURO)], 5, true); c.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; return c
static func selo(t: String, cor: Color, tam := 13) -> PanelContainer: var p := quadro(cor, rotulo(t, tam, Color.WHITE), 7, 7, 0); p.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN; p.size_flags_vertical = Control.SIZE_SHRINK_CENTER; return p
static func rolagem(filho: Control) -> ScrollContainer:
	var s := ScrollContainer.new(); s.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; s.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER; s.scroll_deadzone = 10; s.size_flags_horizontal = Control.SIZE_EXPAND_FILL; filho.size_flags_horizontal = Control.SIZE_EXPAND_FILL; s.add_child(filho); return s
static func fio(parte: float, cor: Color, fundo: Color, alto := 9) -> Panel: # barra de progresso
	var p := Panel.new(); p.custom_minimum_size.y = alto; p.add_theme_stylebox_override("panel", caixa(fundo, 5)); p.clip_children = CanvasItem.CLIP_CHILDREN_AND_DRAW; p.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.size_flags_horizontal = Control.SIZE_EXPAND_FILL; p.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	var c := ColorRect.new(); c.name = "c"; c.color = cor; c.set_anchors_preset(Control.PRESET_FULL_RECT); c.anchor_right = clampf(parte, 0, 1); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(c); return p
static func enche(p: Panel, parte: float) -> void: p.get_node("c").anchor_right = clampf(parte, 0, 1)
