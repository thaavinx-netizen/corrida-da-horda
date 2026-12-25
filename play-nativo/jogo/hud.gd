extends CanvasLayer
# Números e botões por cima da partida.
const D := preload("res://jogo/dados.gd")
const Ui := preload("res://jogo/ui.gd")
var J # principal.gd
var raiz := Control.new()
var defesa: Label
var pdefesa: PanelContainer
var pontos: Label
var fps := Ui.rotulo("", 14, Color.WHITE, true)
var combo := Ui.contorno(Ui.rotulo("", 20, Color("ffd23f")))
var ondas: HBoxContainer
var avisos: VBoxContainer
var tropas: PanelContainer
var tropasL: Label
var nivel: Panel
var nivelA := Ui.rotulo("", 16, Color.WHITE)
var nivelB := Ui.rotulo("", 16, Color.WHITE)
var forma: Button
var dica: PanelContainer
var avisoT := 0.0
var alto := 12.0
var rotulos := []
var nRot := 0
var textos := [] # [rótulo, x, y, z, vida]
var livres := []
var _onda := ""

func monta(j) -> void:
	J = j; layer = 1; raiz.set_anchors_preset(Control.PRESET_FULL_RECT); raiz.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(raiz)
	var k := raiz.get_viewport_rect().size.x / maxf(1, get_window().size.x); if OS.has_feature("mobile"): alto = maxf(12, DisplayServer.get_display_safe_area().position.y * k + 6)
	for i in 20: # vida em cima de elites, chefes e obstáculos
		var l := Ui.contorno(Ui.rotulo("", 21, Color.WHITE, false, false, HORIZONTAL_ALIGNMENT_CENTER)); l.visible = false; var f := Ui.fio(1, Color("ff3d3d"), Color("3a4266"), 11); f.add_theme_stylebox_override("panel", Ui.caixa(Color("3a4266"), 4, 0, Ui.TINTA, 2)); f.size.y = 11; l.add_child(f); raiz.add_child(l); rotulos.append({l = l, f = f, v = -1, c = "?"})
	defesa = Ui.rotulo("20", 22); var esc := Ui.desenho('<path fill="#2f7bff" stroke="#1d2440" stroke-width="2" d="M12 2l8 3v6c0 5.500-3.500 9-8 11-4.500-2-8-5.500-8-11V5z"/>', 22); pdefesa = Ui.quadro(Color.WHITE, Ui.pilha([esc, defesa], 5, true)); pdefesa.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	pontos = Ui.rotulo("0", 22, Ui.TINTA, false, false, HORIZONTAL_ALIGNMENT_CENTER); var pp := Ui.quadro(Color.WHITE, pontos)
	var bp := Ui.botao("II", Color.WHITE, 18, 38, func(): J.pausa()); bp.size_flags_horizontal = Control.SIZE_SHRINK_END; bp.custom_minimum_size.x = 50
	var cima := Ui.pilha([pdefesa, pp, bp], 8, true); var l := Ui.margem(12, 0); l.set_anchors_preset(Control.PRESET_TOP_WIDE); l.offset_top = alto; raiz.add_child(l)
	ondas = Ui.pilha([], 4, true); ondas.custom_minimum_size.y = 18; l.add_child(Ui.pilha([cima, ondas], 6))
	raiz.add_child(combo); combo.position = Vector2(14, alto + 74)
	var pf := Ui.quadro(Color("1d2440b3"), fps, 8, 8, 0); raiz.add_child(pf); pf.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT); pf.grow_horizontal = Control.GROW_DIRECTION_BEGIN; pf.offset_right = -12; pf.offset_top = alto + 72
	avisos = Ui.pilha([], 0); avisos.set_anchors_preset(Control.PRESET_TOP_WIDE); avisos.anchor_top = 0.19; avisos.anchor_bottom = 0.19; avisos.offset_left = 14; avisos.offset_right = -14; raiz.add_child(avisos)
	for x in [[24, "8dffb8"], [42, "ffffff"], [21, "ffe08a"]]: avisos.add_child(Ui.contorno(Ui.rotulo("", x[0], Color(x[1]), false, true, HORIZONTAL_ALIGNMENT_CENTER), 9))
	tropasL = Ui.rotulo("1", 22, Color.WHITE, false, false, HORIZONTAL_ALIGNMENT_CENTER); tropas = Ui.quadro(Ui.AZUL, tropasL, 12); tropas.add_theme_stylebox_override("panel", Ui.caixa(Ui.AZUL, 12, 0, Color.WHITE, 3, 12, 0)); raiz.add_child(tropas)
	dica = Ui.quadro(Color("1d2440cc"), Ui.rotulo("Arraste para mudar de faixa.\nPortão azul dá tropas, vermelho tira,\nverde cresce quando você acerta.", 17, Color.WHITE, true, false, HORIZONTAL_ALIGNMENT_CENTER), 14, 18, 8); raiz.add_child(dica); dica.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP); dica.anchor_top = 0.36; dica.anchor_bottom = 0.36; dica.grow_horizontal = Control.GROW_DIRECTION_BOTH
	nivel = Ui.fio(0, Color("7a2ff0"), Color("1d2440cc"), 30); nivel.add_theme_stylebox_override("panel", Ui.caixa(Color("1d2440cc"), 12, 0, Color.WHITE, 2)); raiz.add_child(nivel); nivel.set_anchors_preset(Control.PRESET_BOTTOM_WIDE); nivel.offset_left = 12; nivel.offset_right = -12; nivel.offset_top = -44; nivel.offset_bottom = -14
	var ln := Ui.margem(12, 0); ln.set_anchors_preset(Control.PRESET_FULL_RECT); nivelA.size_flags_horizontal = Control.SIZE_EXPAND_FILL; ln.add_child(Ui.pilha([nivelA, nivelB], 0, true)); nivel.add_child(ln)
	forma = Button.new(); forma.focus_mode = Control.FOCUS_NONE; raiz.add_child(forma); forma.set_anchors_preset(Control.PRESET_BOTTOM_LEFT); forma.offset_left = 14; forma.offset_right = 74; forma.offset_top = -118; forma.offset_bottom = -58; for e in ["normal", "hover", "pressed"]: forma.add_theme_stylebox_override(e, Ui.caixa(Color("1d2440cc"), 30, 0, Color.WHITE, 3))
	forma.add_theme_stylebox_override("focus", StyleBoxEmpty.new()); forma.pressed.connect(func(): J.forma()); for p in ['<path d="M4 12h16M7 8l-4 4 4 4M17 8l4 4-4 4"/>', '<path d="M12 4v16M8 7l4-4 4 4M8 17l4 4 4-4"/>']: var d := Ui.desenho(p, 34); d.position = Vector2(13, 13); d.size = Vector2(34, 34); forma.add_child(d)

func comeca() -> void:
	visible = true; _onda = ""; avisoT = 0; forma_mudou(); dica.visible = J.s.d.jogos < 2; if dica.visible: get_tree().create_timer(7).timeout.connect(func(): dica.visible = false)
func forma_mudou() -> void: forma.get_child(0).visible = not J.r.estreita; forma.get_child(1).visible = J.r.estreita
func aviso(t: String, s := "", dura := 1.9, em := "") -> void:
	var T := [em, t, s]; for i in 3: var l: Label = avisos.get_child(i); l.text = T[i]; l.visible = T[i] != ""
	avisos.get_child(1).add_theme_font_size_override("font_size", 42 if t.length() < 18 else 32); avisoT = dura
func bateu() -> void: pdefesa.add_theme_stylebox_override("panel", Ui.caixa(Color("ffd6dc"))); get_tree().create_timer(0.18).timeout.connect(func(): pdefesa.add_theme_stylebox_override("panel", Ui.caixa(Color.WHITE)))

const TAM := {"" : 26, "g": 40, "crit": 32, "p": 18}
func texto(t: String, x: float, y: float, z: float, cor: String, cls: String) -> void:
	if textos.size() > 14: _solta(0)
	var l: Label = livres.pop_back() if livres.size() else null
	if not l: l = Ui.contorno(Ui.rotulo("", 26, Color.WHITE, false, false, HORIZONTAL_ALIGNMENT_CENTER)); l.size = Vector2(300, 60); l.pivot_offset = Vector2(150, 30); raiz.add_child(l)
	l.text = t; l.add_theme_font_size_override("font_size", TAM[cls]); l.add_theme_color_override("font_color", Color(cor)); l.visible = true; textos.append([l, x, y, z, 1.0])
func _solta(i: int) -> void: textos[i][0].visible = false; livres.append(textos[i][0]); textos.remove_at(i)
func limpa() -> void:
	while textos.size(): _solta(0)

const CLS := {"" : [78, 21, true], "ch": [150, 26, true], "ob": [120, 34, false], "corra": [120, 34, false], "tp": [84, 1, true]}
func rotulo(cls: String, x: float, y: float, z: float, hp: float, total: float) -> void:
	if nRot >= rotulos.size(): return
	var r: Dictionary = rotulos[nRot]; nRot += 1; var l: Label = r.l; var p: Vector2 = J.cam.unproject_position(Vector3(x, y, z)); var C: Array = CLS[cls]
	if r.c != cls: r.c = cls; r.v = -1; l.add_theme_font_size_override("font_size", C[1]); l.add_theme_color_override("font_color", Color("ff8f9b") if cls == "corra" else Color.WHITE); l.size = Vector2(C[0], C[1] * 1.3); r.f.visible = C[2]; r.f.position = Vector2(0, C[1] * 1.25 if cls != "tp" else 0.0); r.f.size.x = C[0]; r.f.get_node("c").color = Color("ffd23f") if cls == "tp" else Color("ff3d3d")
	if cls == "ch": p.y = maxf(p.y, alto + 110)
	l.visible = true; l.position = Vector2(p.x - C[0] / 2.0, p.y - C[1] * 1.3 - (12 if C[2] else 0)); var v := maxi(1, ceili(hp)); if cls == "tp": v = ceili(hp * 10)
	if r.v != v: r.v = v; l.text = "" if cls == "tp" else D.num(v); Ui.enche(r.f, maxf(0.03, hp / total))

func segue(dt: float) -> void:
	var r = J.r; for i in range(nRot, rotulos.size()): rotulos[i].l.visible = false
	nRot = 0; var jogando: bool = r.estado == "jogo"; tropas.visible = jogando and r.n > 0
	if tropas.visible: _poe(tropasL, str(r.n)); tropas.reset_size(); var p: Vector2 = J.cam.unproject_position(Vector3(r.squadX, 0, r.SZ + r.raio * r.lados() * r.fz() + 1)); tropas.position = Vector2(p.x - tropas.size.x / 2, minf(raiz.size.y - 96, p.y + 26) - tropas.size.y)
	_poe(pontos, D.num(r.pontos)); _poe(defesa, str(r.defesa)); avisoT -= dt; avisos.modulate.a = clampf(avisoT / 0.3, 0, 1); combo.visible = r.comboN >= 10; if combo.visible: _poe(combo, "%d abates\npontos ×%s" % [r.comboN, D.dec(r.mult_combo())])
	var q := D.abates_para(r.rn + 1); _poe(nivelA, "Nível %d" % r.rn); _poe(nivelB, "%d/%d" % [int(r.ra), q]); Ui.enche(nivel, r.ra / q); var o := "%s%d" % [r.modo, r.onda]
	if o != _onda:
		_onda = o; for c in ondas.get_children(): c.queue_free()
		if r.modo == "infinito": ondas.add_child(Ui.contorno(Ui.rotulo("Onda %d" % maxi(1, r.onda + 1), 16, Color.WHITE), 6))
		var b := maxi(0, r.onda) / 8 * 8; for i in 8: var f := Ui.fio(1.0 if b + i <= r.onda else 0.0, Ui.LARANJA, Color(1, 1, 1, 0.5)); ondas.add_child(f); if D.eh_chefe(i): f.add_theme_stylebox_override("panel", Ui.caixa(Color(1, 1, 1, 0.5), 5, 0, Color("d7263d"), 2)); f.custom_minimum_size.y = 12
	var i := textos.size() - 1
	while i >= 0:
		var f: Array = textos[i]; f[4] -= dt; f[2] += dt * 1.5; if f[4] <= 0: _solta(i)
		else: var p: Vector2 = J.cam.unproject_position(Vector3(f[1], f[2], f[3])); f[0].position = p - Vector2(150, 30); f[0].modulate.a = minf(1, f[4] * 2); f[0].scale = Vector2.ONE * (1 + maxf(0, f[4] - 0.8) * 2)
		i -= 1
func _poe(l: Label, t: String) -> void: if l.text != t: l.text = t
