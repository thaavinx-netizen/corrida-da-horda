extends CanvasLayer
# Menu e janelas: escolha de poder, pausa, fim, loja, missões, álbum, ranking e ajustes.
const D := preload("res://jogo/dados.gd")
const Ui := preload("res://jogo/ui.gd")
const Personagens := preload("res://jogo/personagens.gd")
const Ranking := preload("res://jogo/ranking.gd")
const Partilha := preload("res://jogo/partilha.gd")
var J # principal.gd
var s # salvo.gd
var r # regras.gd
var raiz := Control.new()
var menu: Control
var janela: Control # pausa, escolha ou fim
var tela: Control # loja, missões... por cima do menu
var qual := ""
var banindo := false
var aberto := false
var escolhaEm := 0
var carrega: Control
var aba := "meus"
var fotos := {}
var rolo: ScrollContainer
var rank: Ranking
const CENTRO := HORIZONTAL_ALIGNMENT_CENTER

func monta(j) -> void:
	J = j; s = j.s; r = j.r; layer = 2; raiz.set_anchors_preset(Control.PRESET_FULL_RECT); raiz.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(raiz); rank = Ranking.new(); add_child(rank)
	carrega = ColorRect.new(); carrega.color = Color("2f8ffc"); carrega.set_anchors_preset(Control.PRESET_FULL_RECT); var l := Ui.rotulo("Preparando a horda...", 22, Color.WHITE, false, false, CENTRO); l.set_anchors_preset(Control.PRESET_FULL_RECT); carrega.add_child(l); raiz.add_child(carrega); _fotografa()
	var At := get_node_or_null("/root/Atualiza"); if At: At.novidade.connect(func(_t): if menu: inicio())
func pronto() -> void: aberto = true; carrega.queue_free(); J.inicio()

const RETRATO := {besteiro = Vector3(-0.072, -0.123, 0.657), maga = Vector3(-0.021, 0.098, 0.820), artilheira = Vector3(-0.049, -0.049, 0.841), cacador = Vector3(-0.087, -0.057, 0.789)} # recorte de cada herói (centro x, centro y e altura do quadro), para todos ficarem com os pés e o topo na mesma linha
func _fotografa() -> void: # retrato de cada herói para os cartões
	for h in D.HEROIS:
		var v := SubViewport.new(); v.size = Vector2i(270, 306); v.transparent_bg = true; v.own_world_3d = true; v.msaa_3d = Viewport.MSAA_4X; v.render_target_update_mode = SubViewport.UPDATE_ALWAYS; add_child(v)
		var c := Camera3D.new(); v.add_child(c); c.look_at_from_position(Vector3(0, 1.05, 3.8), Vector3(0, 0.74, 0)); var q: Vector3 = RETRATO[h] * 2 * tan(deg_to_rad(13)); c.set_frustum(q.z, Vector2(q.x, q.y), 1, 20); var m := Personagens.Multidao.new(v, h, false, false, 1); m.poe(0, 0, 0, 1, "para", 0.2, -0.35); m.manda(); fotos[h] = v
func _retrato() -> void: # depois de trocar a roupa
	for h in fotos: Personagens.veste(h, s.J.visuais[s.d.usa.cor].cor); fotos[h].render_target_update_mode = SubViewport.UPDATE_ONCE
func foto(h: String, alto: float) -> TextureRect:
	var t := TextureRect.new(); t.texture = fotos[h].get_texture(); t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; t.custom_minimum_size = Vector2(alto * 0.88, alto); t.mouse_filter = Control.MOUSE_FILTER_IGNORE; t.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS; return t

# ---------- janelas ----------
func _janela(miolo: Array, por_cima := false) -> Control:
	var f := ColorRect.new(); f.color = Color("1d244066"); f.set_anchors_preset(Control.PRESET_FULL_RECT); var m := Ui.margem(14, 0); m.set_anchors_preset(Control.PRESET_FULL_RECT); m.add_theme_constant_override("margin_top", int(J.hud.alto) + 4); m.add_theme_constant_override("margin_bottom", 20); f.add_child(m)
	var c := CenterContainer.new(); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; m.add_child(c); var p := Ui.quadro(Color.WHITE, Ui.pilha(miolo, 10), 28, 16, 18); p.custom_minimum_size.x = minf(420, raiz.size.x - 28); c.add_child(p); raiz.add_child(f)
	for x in miolo: if x is ScrollContainer: _ajusta_rolo.call_deferred(x, p)
	if por_cima: tela = f
	else: fecha_janela(); janela = f
	return f
func _ajusta_rolo(x: ScrollContainer, p: Control) -> void: # a lista ocupa só o que precisa, até encher a tela
	if not is_instance_valid(x): return
	x.custom_minimum_size.y = 0; await get_tree().process_frame; if not is_instance_valid(x): return
	var sobra: float = raiz.size.y - J.hud.alto - 34 - p.get_combined_minimum_size().y; x.custom_minimum_size.y = clampf(x.get_child(0).get_combined_minimum_size().y, 40, maxf(80, sobra)); if x == rolo: await get_tree().process_frame; if is_instance_valid(x): x.scroll_vertical = _rolado
func fecha_janela() -> void: if janela: janela.queue_free(); janela = null
func fecha_tela() -> void: if tela: tela.queue_free(); tela = null; qual = ""
func fecha() -> void: fecha_janela(); fecha_tela(); if menu: menu.queue_free(); menu = null
func volta() -> bool: # botão voltar do Android: true quando já tratou
	if tela: _sai_tela(); return true
	if r.pausado: J.segue(); return true
	if r.escolhendo: return true
	if janela: J.inicio(); return true
	return false
func titulo(t: String, tam := 32, cor := Ui.TINTA) -> Label: return Ui.rotulo(t, tam, cor, false, true, CENTRO)
func sub(t: String) -> Label: return Ui.rotulo(t, 17, Ui.CINZA, true, true, CENTRO)
func toque(f: Callable) -> Callable: return func(): J.som("botao"); f.call()

# ---------- escolha de poder ----------
func escolha() -> void:
	var tipo: String = r.rf[0]; var esp := tipo == "e"; var cartas := Ui.pilha([], 12); var niveis: int = r.rf.filter(func(f): return f == "n" or f == "e").size()
	for o in r.ro:
		var P: Dictionary = r.PODERES[o.k]; var l: int = r.rp.get(o.k, 0); var q: int = D.RARO[o.r].n; var c: String = r.parceiro(o.k); var risco: bool = P.g == "risco"; var tinta := Color.WHITE if esp else Ui.TINTA; var fraca := Color("eadcff") if esp else Ui.CINZA
		var fundo: Color = Color("7a2ff0") if esp else Color("fff0e8") if risco else [Ui.CLARO, Color("e6f0ff"), Color("fff3cf")][o.r]; var borda: Color = Color("d7263d") if banindo else Color("c2410c") if risco else [Color.TRANSPARENT, Ui.AZUL, Color("e89a00")][o.r]
		var nome := Ui.pilha([Ui.rotulo(P.t, 20, tinta, false, true)], 6, true); if o.r: nome.add_child(Ui.selo(D.RARO[o.r].t, Ui.AZUL if o.r == 1 else Color("b97a00")))
		if risco: nome.add_child(Ui.selo("Risco", Color("c2410c")))
		if P.g == "heroi" and not o.r: nome.add_child(Ui.selo("Herói", Color(s.J.cores.heroi)))
		nome.add_child(Ui.selo("%d/%d" % [l + q, r.teto(o.k)], Ui.TINTA, 14)); var txt: String = P.txt[(q if P.ja else l + q) - 1]
		var linhas := Ui.pilha([nome, Ui.rotulo(P.d if txt == "" else "%s: %s%s" % [P.d, P.txt[l - 1] + " para " if l and not P.ja else "", txt], 15, fraca, true, true)], 2); linhas.alignment = BoxContainer.ALIGNMENT_CENTER; if c: linhas.add_child(Ui.rotulo("Combina: " + c, 15, Color("9ff3ff") if esp else Color("0b7285"), false, true))
		var b := Ui.cartao(fundo, borda, func(): _toca(o.k), 9, 12); b[1].add_child(Ui.pilha([Ui.icone(P.ic, Color("4a129e") if esp else Color(s.J.cores[P.g])), linhas], 12, true)); b[1].custom_minimum_size.y = 100; cartas.add_child(b[0])
	var t := Ui.botao("Trocar as 3 (%d)" % r.rtroca, Ui.SECO, 17, 46, func(): r.trocar()); t.disabled = r.rtroca == 0; var x := Ui.botao("Cancelar" if banindo else "Banir um (%d)" % r.rbane, Ui.SECO, 17, 46, func(): banindo = not banindo; escolha()); x.disabled = r.rbane == 0
	_janela([titulo("Prêmio!" if tipo == "p" else "Baú lendário!" if tipo == "l" else "Nível %d!" % (r.rn - niveis + 1), 32, Color("7a2ff0") if esp else Ui.TINTA), sub("Toque no poder que não quer mais ver" if banindo else "Escolha um poder especial" if esp else "Escolha um poder"), cartas, Ui.pilha([t, x], 12, true)])
	if escolhaEm == 0: escolhaEm = Time.get_ticks_msec()
func _toca(k: String) -> void:
	if Time.get_ticks_msec() - escolhaEm < 350: return # quem estava arrastando não escolhe sem querer
	if banindo: banindo = false; r.banir(k)
	else: r.pega(k)
func fecha_escolha() -> void: banindo = false; escolhaEm = 0; fecha_janela()

func lista_poderes(pai: Control) -> void:
	for id in r.rc: pai.add_child(_linha_poder("combo", Color("0b7285"), r.COMBOS[id].t, r.COMBOS[id].d, ""))
	for k in r.rp: var P: Dictionary = r.PODERES[k]; var f: String = P.txt[r.rp[k] - 1]; pai.add_child(_linha_poder(P.ic, Color(s.J.cores[P.g]), P.t, P.d + (": " + f if f else ""), "%d/%d" % [r.rp[k], r.teto(k)]))
func _linha_poder(ic: String, cor: Color, t: String, d: String, selo: String) -> Control:
	var n := Ui.pilha([Ui.rotulo(t, 17, Ui.TINTA, false, true)], 6, true); if selo: n.add_child(Ui.selo(selo, Ui.TINTA, 14))
	return Ui.quadro(Ui.CLARO, Ui.pilha([Ui.icone(ic, cor, 42), Ui.pilha([n, Ui.rotulo(d, 14, Ui.CINZA, true, true)], 0)], 10, true), 14, 10, 6)

func pausa() -> void:
	var L := Ui.pilha([], 6); lista_poderes(L); if L.get_child_count() == 0: L.add_child(sub("Nenhum poder ainda."))
	_janela([titulo("Pausado"), sub("%s, onda %d. %s: %s" % [nome_modo(), maxi(1, r.onda + 1), r.modif.t, r.modif.d.to_lower()]), Ui.rolagem(L), Ui.botao("Continuar", Ui.LARANJA, 22, 52, func(): J.segue()), Ui.botao("Desistir da partida", Ui.SECO, 20, 50, func(): J.desiste())])
func nome_modo() -> String: return "Desafio do dia" if r.modo == "diario" else ("Infinito " if r.modo == "infinito" else "") + r.dif.nome

func fim() -> void:
	var R: Dictionary = r.resumo; var L := Ui.pilha([], 5); var linhas := [["Abates", D.num(r.abates)], ["Melhor poder", "%s (%s de dano)" % [R.melhor[0], D.num(R.melhor[1])] if R.melhor.size() else "nenhum"], ["Maior combo", D.num(r.maiorCombo)], ["Ondas perfeitas", str(r.perfeitas)], ["Maior exército", D.num(r.maxTropas)], ["Nível", str(r.rn)]]
	if R.L.size() > 1: for x in R.L: linhas.append([x[0], D.num(x[1]) + " pts"])
	for x in linhas: L.add_child(Ui.quadro(Ui.CLARO, Ui.pilha([Ui.rotulo(x[0], 16, Ui.TINTA, true), Ui.rotulo(x[1], 16, Ui.TINTA, false, true, HORIZONTAL_ALIGNMENT_RIGHT)], 10, true), 12, 14, 4))
	lista_poderes(L); var novas := Ui.pilha([], 5); for x in R.novas: novas.add_child(Ui.quadro(Color("fff3cf"), Ui.rotulo(x, 15, Ui.OURO, false, true, CENTRO), 10, 10, 4))
	var rec := Ui.pilha([Ui.rotulo("Novo recorde!" if R.recorde else ("Seu melhor hoje: " if r.modo == "diario" else "Seu recorde: ") + D.num(R.antes), 18, Color("8a5b00")), Ui.moeda("+" + D.num(R.gold), 18)], 10, true); rec.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	var bs := GridContainer.new(); bs.columns = 2; bs.add_theme_constant_override("h_separation", 12); bs.add_child(Ui.botao("Compartilhar", Ui.SECO, 18, 48, _compartilha)); bs.add_child(Ui.botao("Início", Ui.SECO, 18, 48, func(): J.inicio()))
	_janela([titulo(("Vitória de %s!" % s.nome_de(r.heroi) if s.d.nomes.get(r.heroi, "") else "Vitória!") if R.venceu else "Fim da linha" if r.modo == "infinito" else "Fim de jogo"), sub("%s em %s" % [nome_modo(), D.relogio(r.tempo)] if R.venceu else "%s na onda %d%s (%s)" % [R.motivo, R.onda, "" if r.modo == "infinito" else " de 8", nome_modo()]), titulo(D.num(R.pontos), 54, Ui.AZUL), rec, novas if novas.get_child_count() else null, Ui.rolagem(L), Ui.botao("Jogar de novo", Ui.LARANJA, 22, 52, func(): J.joga()), bs].filter(func(x): return x != null))
	if rank.ligado() and r.pontos > 0: rank.envia(s, r)
func _compartilha() -> void:
	var im: Image = await Partilha.imagem(self); if not Partilha.manda(im, "Fiz %s pontos no Play Hordex. Consegue mais?" % D.num(r.resumo.pontos)): var t := TextureRect.new(); t.texture = ImageTexture.create_from_image(im); t.expand_mode = TextureRect.EXPAND_FIT_HEIGHT_PROPORTIONAL; t.custom_minimum_size.y = 420; t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; fecha_tela(); _janela([titulo("Seu resultado"), t, sub("Não deu para abrir o compartilhamento. Tire um print desta tela."), Ui.botao("Voltar", Ui.SECO, 20, 50, fecha_tela)], true)

# ---------- menu ----------
func inicio() -> void:
	fecha(); if not s.aberta(int(s.d.dif)): s.d.dif = 0
	menu = Control.new(); menu.set_anchors_preset(Control.PRESET_FULL_RECT); raiz.add_child(menu); var f := TextureRect.new(); f.texture = load("res://jogo/img/fundo.webp"); f.set_anchors_preset(Control.PRESET_FULL_RECT); f.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; f.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; menu.add_child(f)
	var d: Dictionary = s.d; var m: float = s.maior(); var prox := ["", ""]; for x in D.PATENTES: if x[0] > m and prox[1] == "": prox = [D.num(x[0] - m), x[1]]
	var escuro := Color("14306bd9"); var pat := Ui.pilha([Ui.rotulo("Patente", 16, Color.WHITE, true), Ui.rotulo(D.patente(m), 16, Color("ffd23f")), Ui.rotulo("faltam %s para %s" % prox if prox[1] else "a mais alta", 16, Color.WHITE, true)], 6, true); var pp := Ui.quadro(escuro, pat, 14, 16, 3); pp.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	var n1 := Ui.contorno(Ui.rotulo("PLAY", 34, Color("ffd23f"), false, false, CENTRO), 12); var n2 := Ui.contorno(Ui.rotulo("HORDEX", 64, Color.WHITE, false, false, CENTRO), 16); for l in [n1, n2]: l.add_theme_color_override("font_outline_color", Color("14306b"))
	var cima := Ui.pilha([Ui.pilha([n1, n2], -34), pp], 4); var baixo := Ui.pilha([], 8); var modos := Ui.pilha([], 6, true); baixo.add_child(modos)
	for x in [["partida", "Partida"], ["diario", "Diário"], ["infinito", "Infinito"]]:
		var b := Ui.botao(x[1], escuro if d.modo == x[0] else Color("ffffffd9"), 16, 44, toque(func(): d.modo = x[0]; s.grava(); inicio())); b.add_theme_color_override("font_color", Color.WHITE if d.modo == x[0] else Ui.TINTA)
		modos.add_child(b)
	var o := {}
	if d.modo == "diario":
		o = s.do_dia(); var feito: float = d.dia.p if d.dia.get("d", "") == D.dia() else 0.0
		baixo.add_child(Ui.quadro(Color("ffffffeb"), Ui.pilha([Ui.rotulo("%s: %s" % [o.mod.t, o.mod.d.to_lower()], 18, Ui.TINTA, false, true, CENTRO), Ui.rotulo("%s, %s, %s. A mesma partida para todo mundo, até meia-noite.\n%s" % [s.nome_de(o.heroi), D.DIFS[s.DIF_DIA].nome, o.cen.t, "Seu melhor hoje: " + D.num(feito) if feito else "Você ainda não jogou hoje."], 15, Color("454b63"), true, true, CENTRO)], 2), 14, 12, 8))
	else:
		if d.modo == "infinito": baixo.add_child(Ui.quadro(Color("ffffffeb"), Ui.rotulo("Ondas sem fim, cada vez mais fortes.%s" % (" Recorde: " + D.num(d.recInf) if d.recInf else ""), 15, Ui.TINTA, true, true, CENTRO)))
		var g := GridContainer.new(); g.columns = 2; g.add_theme_constant_override("h_separation", 8); g.add_theme_constant_override("v_separation", 8); baixo.add_child(g)
		for i in 4:
			var X: Dictionary = D.DIFS[i]; var ab: bool = s.aberta(i); var cor := Color(X.cor); var sel: bool = ab and int(d.dif) == i
			var b := Ui.cartao(Color("fffbe9") if sel else Color.WHITE if ab else Color("dfe4f0"), cor if sel else Color.TRANSPARENT, toque(func(): if ab: d.dif = i; s.grava(); inicio()), 5, 12); b[1].custom_minimum_size.y = 58
			b[1].add_child(Ui.pilha([Ui.pilha([Ui.bola(cor, 13, cor), Ui.rotulo(X.nome, 20, Ui.TINTA if ab else Ui.CINZA)], 6, true), Ui.rotulo("Vença o " + D.DIFS[i - 1].nome if not ab else "Recorde " + D.num(d.rec[i]) if d.modo == "partida" and d.rec[i] else "%s, pontos ×%s" % [X.d, D.dec(X.pts).replace(",0", "")], 13, Ui.CINZA, true)], -4)); g.add_child(b[0])
	var h: String = o.heroi if o.size() else d.heroi; var hs := Ui.pilha([], 8, true); baixo.add_child(hs); _retrato()
	var letra := 14 if D.HEROIS.keys().all(func(k): return s.nome_de(k).length() < 11) else 12 # a mesma nos quatro, para os nomes ficarem na mesma linha
	for k in D.HEROIS:
		var b := Ui.cartao(Color("fffbe9") if k == h else Color("ffffffd9"), Ui.LARANJA if k == h else Color.TRANSPARENT, toque(func(): if o.is_empty(): d.heroi = k; s.grava(); inicio()), 2, 0); b[0].disabled = o.size() > 0 and k != h; b[0].size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b[1].add_child(Ui.pilha([foto(k, 78), Ui.rotulo(s.nome_de(k), letra, Ui.TINTA, false, false, CENTRO)], -2)); hs.add_child(b[0])
	var H: Dictionary = D.HEROIS[h]; var lapis := Ui.botao("Dar nome", Color("ffffff"), 14, 36, toque(func(): _renomeia = h; abre("nome"))); lapis.size_flags_horizontal = Control.SIZE_SHRINK_END; lapis.size_flags_vertical = Control.SIZE_SHRINK_CENTER; lapis.custom_minimum_size.x = 82
	baixo.add_child(Ui.quadro(escuro, Ui.pilha([Ui.pilha([Ui.rotulo("%s, a cada %d s" % [H.hab, H.cada], 16, Color("ffd23f"), false, true, CENTRO), Ui.rotulo(H.d, 14, Color.WHITE, true, true, CENTRO)], -2), lapis], 6, true), 12, 10, 3))
	var M: Dictionary = d.meio; if M.size() and M.onda > 0 and M.get("voltas", 0) < 3 and D.HEROIS.has(M.heroi) and (M.modo != "diario" or M.dia == D.dia()): baixo.add_child(Ui.botao("Continuar da onda %d (%s pontos)" % [M.onda + 1, D.num(M.pontos)], Color("2b8a3e"), 18, 46, func(): J.som("botao"); J.continua()))
	baixo.add_child(Ui.botao("Jogar", Ui.LARANJA, 28, 62, func(): J.som("botao"); J.joga())); var nav := Ui.pilha([], 6, true); baixo.add_child(nav)
	for x in [["loja", "Loja"], ["missoes", "Missões"], ["album", "Álbum"], ["ranking", "Ranking"], ["ajustes", "Ajustes"]]:
		var b := Ui.botao(x[1], Color.WHITE, 14, 46, toque(func(): _rolado = 0; abre(x[0]))); for e in ["normal", "hover", "pressed"]: b.get_theme_stylebox(e).content_margin_left = 2; b.get_theme_stylebox(e).content_margin_right = 2
		if x[0] == "missoes" and s.missoes().any(func(q): return not q.ok): var p := Ui.bola(Color("d7263d"), 14, Color.WHITE); b.add_child(p); p.set_anchors_preset(Control.PRESET_TOP_RIGHT); p.offset_left = -13; p.offset_top = -3; p.offset_right = 1; p.offset_bottom = 11
		nav.add_child(b)
	var At := get_node_or_null("/root/Atualiza"); if At and At.pendente: var pac: bool = At.pendente == "pacote"; var b := Ui.botao("Versão nova pronta: toque para atualizar" if pac else "Há um app novo: toque para instalar", Color("1fa35a"), 16, 44, At.reabre if pac else At.instala); cima.add_child(b); cima.move_child(b, 0)
	var meio := Control.new(); meio.size_flags_vertical = Control.SIZE_EXPAND_FILL; meio.mouse_filter = Control.MOUSE_FILTER_IGNORE; var tudo := Ui.pilha([cima, meio, baixo], 6); tudo.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var ro := Ui.rolagem(tudo); ro.set_anchors_preset(Control.PRESET_FULL_RECT); ro.offset_left = 14; ro.offset_right = -14; ro.offset_top = J.hud.alto + 6; ro.offset_bottom = -18; menu.add_child(ro)
	var ouro := Ui.quadro(Color.WHITE, Ui.moeda(D.num(d.gold), 18), 12, 12, 1); menu.add_child(ouro); ouro.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT); ouro.grow_horizontal = Control.GROW_DIRECTION_BEGIN; ouro.offset_right = -12; ouro.offset_top = J.hud.alto + (54 if At and At.pendente else 2)
	var ver := Ui.rotulo("versão %s" % (At.versao if At else "local"), 11, Color(1, 1, 1, 0.8), true); menu.add_child(ver); ver.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT); ver.grow_horizontal = Control.GROW_DIRECTION_BEGIN; ver.grow_vertical = Control.GROW_DIRECTION_BEGIN; ver.offset_right = -14; ver.offset_bottom = 0

# ---------- loja, missões, álbum, ranking e ajustes ----------
var _rolado := 0
func _sai_tela() -> void: fecha_tela(); if r.estado == "menu": inicio()
func abre(k: String) -> void:
	if qual == k and rolo and is_instance_valid(rolo): _rolado = rolo.scroll_vertical
	var antes := tela; tela = null; qual = k; var L := Ui.pilha([], 8); var t: String = call("_" + k, L); rolo = Ui.rolagem(L); _janela([titulo(t), rolo, Ui.botao("Voltar", Ui.SECO, 20, 50, toque(_sai_tela))], true); if antes: antes.queue_free()
	if k == "nome": tela.get_child(0).add_theme_constant_override("margin_bottom", int(raiz.size.y * 0.42)) # deixa lugar para o teclado
var _renomeia := "besteiro"
func _nome(L: Control) -> String: # o jogador dá o nome que quiser ao herói
	var k := _renomeia; var f := foto(k, 130); f.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; L.add_child(f)
	var e := LineEdit.new(); e.max_length = 12; e.placeholder_text = D.HEROIS[k].nome; e.text = s.d.nomes.get(k, ""); e.alignment = CENTRO; e.custom_minimum_size.y = 52; e.add_theme_font_size_override("font_size", 24); e.add_theme_color_override("font_color", Ui.TINTA); e.add_theme_color_override("font_placeholder_color", Color(Ui.CINZA, 0.6)); e.add_theme_color_override("caret_color", Ui.TINTA)
	for x in ["normal", "focus"]: e.add_theme_stylebox_override(x, Ui.caixa(Ui.CLARO, 14, 0, Ui.AZUL if x == "focus" else Ui.SECO, 3, 12, 6))
	e.text_changed.connect(func(t: String): s.d.nomes[k] = t.strip_edges(); s.grava()); e.text_submitted.connect(func(_t): _sai_tela()); L.add_child(e)
	L.add_child(Ui.rotulo("Até 12 letras. Deixe vazio para voltar a ser %s." % D.HEROIS[k].nome, 14, Ui.CINZA, true, true, CENTRO)); return "Nome do herói"
func h3(t: String) -> Label: return Ui.rotulo(t, 20)
func _loja(L: Control) -> String:
	var d: Dictionary = s.d; var topo := Ui.pilha([Ui.rotulo("Só muda a aparência.", 17, Ui.CINZA, true), Ui.moeda(D.num(d.gold))], 8, true); topo.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; L.add_child(topo)
	for x in [["cor", "Cor do exército"], ["flecha", "Cor do projétil"]]:
		L.add_child(h3(x[1])); var g := GridContainer.new(); g.columns = 3; g.add_theme_constant_override("h_separation", 10); g.add_theme_constant_override("v_separation", 10); L.add_child(g)
		for k in s.J.visuais:
			var V: Dictionary = s.J.visuais[k]; if V.tipo != x[0]: continue
			var meu: bool = d.tem.has(k); var uso: bool = d.usa[x[0]] == k; var pode: bool = meu or (V.q == "" and d.gold >= V.p); var cor := Color({besteiro = "35b45c", maga = "7b4be0", artilheira = "ffb920", cacador = "17b9a8"}[d.heroi]) if k == "verde" else Color(V.c)
			var b := Ui.cartao(Color("e6f0ff") if uso else Ui.CLARO if pode else Color("f3f4f8"), Ui.AZUL if uso else Color.TRANSPARENT, _compra.bind(k), 8, 4); b[0].disabled = not pode; var pe: Control = Ui.rotulo("Em uso" if uso else "Usar" if meu else "Conquista: " + s.J.conquistas[V.q].t, 13, Ui.CINZA, true, true, CENTRO) if uso or meu or V.q else Ui.moeda(D.num(V.p), 14)
			b[1].add_child(Ui.pilha([Ui.bola(cor if pode else Color(cor, 0.55), 40, Ui.TINTA, 3), Ui.rotulo(V.t, 15, Ui.TINTA, false, true, CENTRO), pe], 2)); g.add_child(b[0])
	return "Loja"
func _compra(k: String) -> void:
	var d: Dictionary = s.d; var V: Dictionary = s.J.visuais[k]
	if d.tem.has(k): J.som("botao")
	elif V.q or d.gold < V.p: return
	else: d.gold -= V.p; d.tem.append(k); J.som("premio")
	d.usa[V.tipo] = k; s.grava(); _retrato(); abre("loja")
func _barra(t: String, v: float, m: float, premio: Control, ok: bool, det := "") -> Control:
	var c := Ui.pilha([Ui.pilha([Ui.rotulo(t, 16, Ui.TINTA, false, true), Ui.rotulo("Feito", 16, Color("1f6b2f")) if ok else premio], 8, true)], 1); if det: c.add_child(Ui.rotulo(det, 14, Ui.CINZA, true, true))
	c.add_child(Ui.fio(1.0 if ok else v / m, Color("2b8a3e") if ok else Ui.AZUL, Color("cfd6e8"))); c.add_child(Ui.rotulo("%s de %s" % [D.num(m if ok else minf(v, m)), D.num(m)], 14, Ui.CINZA, true)); return Ui.quadro(Color("e2f6e8") if ok else Ui.CLARO, c, 14, 12, 7)
func _missoes(L: Control) -> String:
	L.add_child(h3("Hoje")); var M: Array = s.missoes(); for i in 3: var q: Dictionary = M[i]; L.add_child(_barra(s.MISSOES[q.k][0].replace("{}", D.num(q.m)), q.v, q.m, Ui.moeda(str(s.PAGA_MIS[i])), q.ok))
	L.add_child(h3("Conquistas"))
	for k in s.J.conquistas: var C: Dictionary = s.J.conquistas[k]; L.add_child(_barra(C.t, s.valor_conq(k), C.m, Ui.pilha([Ui.bola(Color(s.J.visuais[C.x].c), 16), Ui.rotulo(s.J.visuais[C.x].t, 16)], 5, true) if C.x else Ui.moeda(str(int(C.g))), s.d.conq.has(k), C.d))
	return "Missões"
func _album(L: Control) -> String:
	var v: Dictionary = s.d.visto; var P: Dictionary = r.PODERES; var C: Dictionary = r.COMBOS; var q: int = P.keys().filter(func(k): return v.has(k)).size() + C.keys().filter(func(k): return v.has("c_" + k)).size(); L.add_child(sub("%d de %d descobertos" % [q, P.size() + C.size()])); L.add_child(h3("Combinações")); var cinza := Color("c3c9da")
	for k in C:
		if v.has("c_" + k): L.add_child(_linha_poder("combo", Color("0b7285"), C[k].t, C[k].d, ""))
		else: L.add_child(Ui.quadro(Ui.CLARO, Ui.pilha([Ui.icone("combo", cinza, 42), Ui.rotulo("%s + %s" % [P[C[k].a].t if v.has(C[k].a) else "?", P[C[k].b].t if v.has(C[k].b) else "?"], 17, Ui.CINZA, true, true)], 10, true), 14, 10, 6))
	for g in [["ataque", "Ataque"], ["exercito", "Exército"], ["defesa", "Defesa"], ["sorte", "Sorte"], ["risco", "Risco"], ["especial", "Especiais"], ["heroi", "Cartas dos heróis"]]:
		L.add_child(h3(g[1]))
		for k in P:
			if P[k].g != g[0]: continue
			L.add_child(_linha_poder(P[k].ic, Color(s.J.cores[g[0]]), P[k].t, P[k].d, "nunca usado" if v[k] == 1 else "") if v.has(k) else Ui.quadro(Ui.CLARO, Ui.pilha([Ui.icone('<path d="M8 8a4 4 0 1 1 5.500 3.700c-1 .5-1.500 1.200-1.500 2.300M12 18v.1"/>', cinza, 42), Ui.rotulo("Não descoberto", 17, Ui.CINZA, true, true)], 10, true), 14, 10, 6))
	return "Álbum"
func _linha_rank(i: int, nome: String, det: String, p: float) -> Control: return Ui.quadro(Ui.CLARO, Ui.pilha([Ui.rotulo(str(i + 1), 16, Ui.CINZA), Ui.pilha([Ui.rotulo(nome, 16, Ui.TINTA, false, true), Ui.rotulo(det, 13, Ui.CINZA, true, true)], -3), Ui.rotulo(D.num(p), 16)], 10, true), 12, 14, 4)
func _ranking(L: Control) -> String:
	var abas := Ui.pilha([], 6, true); L.add_child(abas); for x in [["meus", "Meus"], ["partida", "Geral"], ["diario", "Hoje"], ["infinito", "Infinito"]]: abas.add_child(Ui.botao(x[1], Ui.TINTA if aba == x[0] else Ui.SECO, 16, 42, toque(func(): aba = x[0]; abre("ranking"))))
	if aba == "meus":
		for i in s.d.top.size(): var x: Dictionary = s.d.top[i]; L.add_child(_linha_rank(i, "Desafio do dia" if x.m == "diario" else ("Infinito " if x.m == "infinito" else "") + D.DIFS[x.d].nome, "%s, %s, %s/%s" % [s.nome_de(x.h), "onda %d" % x.o if x.o else "vitória", x.t.substr(8), x.t.substr(5, 2)], x.p))
		if s.d.top.is_empty(): L.add_child(sub("Jogue uma partida para aparecer aqui."))
	elif not rank.ligado(): L.add_child(sub("O ranking entre jogadores ainda não está ligado. Seus recordes já ficam guardados em Meus."))
	else:
		var e := LineEdit.new(); e.max_length = 14; e.placeholder_text = "Seu apelido"; e.text = s.d.nome; e.add_theme_font_size_override("font_size", 17); e.text_changed.connect(func(t): s.d.nome = t.strip_edges(); s.grava()); L.add_child(e); var lista := Ui.pilha([sub("Buscando...")], 5); L.add_child(lista); _busca(lista, aba)
	return "Ranking"
func _busca(lista: Control, a: String) -> void:
	var R = await rank.topo(a); if not is_instance_valid(lista): return
	for c in lista.get_children(): c.queue_free()
	if not R is Array: lista.add_child(sub("Sem conexão com o ranking. Tente de novo daqui a pouco.")); return
	if R.is_empty(): lista.add_child(sub("Ninguém pontuou ainda. Seja o primeiro."))
	for i in R.size(): var x: Dictionary = R[i]; lista.add_child(_linha_rank(i, str(x.apelido), "%s, %s, onda %d" % [D.HEROIS.get(x.heroi, {nome = ""}).nome, D.DIFS[clampi(int(x.dif), 0, 3)].nome, int(x.onda)], float(x.pontos)))
	_ajusta_rolo(rolo, rolo.get_parent().get_parent())
func _ajustes(L: Control) -> String:
	for x in [["som", "Sons", ""], ["musica", "Música", "Acelera quando a horda chega perto"], ["vibra", "Vibração", ""], ["leve", "Menos efeitos", "Para celular mais simples ou se o jogo travar"]]:
		var k: String = x[0]; var on: bool = s.d.aj[k]; var b := Ui.cartao(Ui.CLARO, Color.TRANSPARENT, func(): s.d.aj[k] = not s.d.aj[k]; s.grava(); J.ajusta(); J.vibra(60 if k == "vibra" else 0); J.som("botao"); abre("ajustes"), 8, 16); b[1].custom_minimum_size.y = 56
		var chave := Ui.quadro(Color("2b8a3e") if on else Color("9aa2b8"), Ui.pilha([Ui.bola(Color.WHITE, 24, Color.WHITE)], 0), 16, 4, 4); chave.custom_minimum_size = Vector2(56, 32); chave.size_flags_horizontal = Control.SIZE_SHRINK_END; chave.size_flags_vertical = Control.SIZE_SHRINK_CENTER; chave.get_child(0).get_child(0).size_flags_horizontal = Control.SIZE_SHRINK_END if on else Control.SIZE_SHRINK_BEGIN
		var n := Ui.pilha([Ui.rotulo(x[1], 19)], -2); n.alignment = BoxContainer.ALIGNMENT_CENTER; if x[2]: n.add_child(Ui.rotulo(x[2], 14, Ui.CINZA, true, true))
		b[1].add_child(Ui.pilha([n, chave], 12, true)); L.add_child(b[0])
	return "Ajustes"
