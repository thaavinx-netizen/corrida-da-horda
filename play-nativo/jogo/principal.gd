extends Node3D
# Laço principal e desenho da partida. As regras ficam em regras.gd, que chama daqui os efeitos, sons e textos.
const D := preload("res://jogo/dados.gd")
const Regras := preload("res://jogo/regras.gd")
const Personagens := preload("res://jogo/personagens.gd")
const Cenario := preload("res://jogo/cenario.gd")
const Objetos := preload("res://jogo/objetos.gd")
const Salvo := preload("res://jogo/salvo.gd")
const Som := preload("res://jogo/som.gd")
const Hud := preload("res://jogo/hud.gd")
const Telas := preload("res://jogo/telas.gd")
const SZ := 2.0
const CARAS := ["goblin", "esqueleto", "xama", "ciclope", "escudeiro", "corredor", "bombardeiro", "elite"]
const TODO := AABB(Vector3(-500, -500, -500), Vector3(1000, 1000, 1000))

var r := Regras.new()
var s := Salvo.new()
var som_: Som
var hud: Hud
var telas: Telas
var cen: Node3D
var cam := Camera3D.new()
var leve := false
var shake := 0.0
var longe_z := -20.0 # daqui para trás, malha simplificada

func _ready() -> void:
	randomize(); get_tree().quit_on_go_back = false; r.v = self
	cen = Cenario.new(); add_child(cen); cam.keep_aspect = Camera3D.KEEP_HEIGHT; cam.fov = 62; cam.near = 0.5; cam.far = 220; add_child(cam); cam.make_current(); get_viewport().size_changed.connect(_tela); _tela(); _camera()
	for i in CARAS.size(): var k: String = CARAS[i]; perto.append(Personagens.Multidao.new(self, k, false, true, [380, 300, 180, 180, 32, 32, 32, 32][i])); longe.append(Personagens.Multidao.new(self, k, true, true, [760, 560, 300, 300, 32, 32, 32, 32][i])); soltos.append(Personagens.Multidao.new(self, k, false, false))
	for k in D.CHEFES: chefoes[k] = Personagens.Multidao.new(self, k, false, true, 1)
	mslot.resize(Regras.MAXM); mslot.fill(-1); mlonge.resize(Regras.MAXM); mbate.resize(Regras.MAXM)
	_monta_objetos(); _monta_efeitos()
	som_ = Som.new(); add_child(som_); hud = Hud.new(); add_child(hud); hud.monta(self); telas = Telas.new(); add_child(telas); telas.monta(self); ajusta()
	await _aquece(); telas.pronto(); print("PLAY pronto em ", Time.get_ticks_msec(), " ms")
	if OS.has_feature("teste") and ResourceLoader.exists("res://jogo/provas.gd"): add_child(load("res://jogo/provas.gd").new())

func _tela() -> void:
	var q := get_viewport().get_visible_rect().size; var t := Vector2(get_window().size); RenderingServer.global_shader_parameter_set("grossura", 1.3 * (t.x / 390.0 if q.x < q.y else t.y / 390.0) * get_viewport().scaling_3d_scale)

func _novato() -> bool: return s.d.venceu[0] == 0
func ajusta() -> void: # "menos efeitos": menos nitidez e malha simplificada mais cedo
	leve = s.d.aj.leve; r.cheia = 1.0 if leve else D.CHEIA; longe_z = -9.0 if leve else -20.0; var V := get_viewport(); V.scaling_3d_scale = 0.7 if leve else 1.0; if leve or OS.has_feature("teste"): V.msaa_3d = Viewport.MSAA_DISABLED
	else: V.msaa_3d = Viewport.MSAA_4X
	som_.ligado = s.d.aj.som; som_.musica_ligada = s.d.aj.musica; _tela()

# Desenha uma vez tudo que pode aparecer, atrás da tela de abertura. Sem isso, a primeira explosão ou o primeiro chefe engasga.
func _aquece() -> void:
	for k in D.HEROIS: _tropa(k)
	_tropa("lanceiro"); var nos := []
	for q in 3:
		for M in perto + soltos + tropas.values() + chefoes.values(): M.poe(0, 0, -10, 1, "anda", 0); M.fim()
		for M in longe: M.poe(0, 0, -20, 1, "anda", 0); M.fim()
		if q == 0:
			for f in ["tronco", "rocha", "barricada", "bau", "gaiola"]:
				var o := Objetos.obstaculo(f); o.position = Vector3(3, 0, -12); add_child(o); nos.append(o)
				for c in o.get_children(): c.visible = true
			for t in ["PODER", "LENDÁRIO", "DEFESA", "+0123456789−?", "ARTILHEIRA"]: var p := Objetos.painel(); Objetos.pinta(p, t, "1f8fff"); p.position = Vector3(-3, 1, -9); add_child(p); nos.append(p)
			for k in ["exP", "exM", "exG", "brilho"]: sfx(k, 0, 1, -8, 2, 0.4)
			burst(0, 1, -8, Color.WHITE, 5); raio(0, -10)
		for o in [marcaF, canhoes[0], aura] + marcas + pedras + fogos + aneis: o.visible = true
		tiros.visible_instance_count = 1; rastros.visible_instance_count = 1; barris.visible_instance_count = 1; _efeitos(0.016, 0)
		await get_tree().process_frame
	for o in nos: o.queue_free()
	limpa(); _some_marcas(); for c in canhoes: c.visible = false
	tiros.visible_instance_count = 0; rastros.visible_instance_count = 0; barris.visible_instance_count = 0

# ---------- pedidos das regras ----------
func som(k: String) -> void: som_.toca(k)
func vibra(ms: int) -> void: if s.d.aj.vibra: Input.vibrate_handheld(ms)
func vibra_chefe() -> void: vibra(80); get_tree().create_timer(0.12).timeout.connect(func(): vibra(160))
func texto(t: String, x: float, y: float, z: float, cor: String, cls: String) -> void: hud.texto(t, x, y, z, cor, cls)
func aviso(t: String, sub := "", dura := 1.9, em := "") -> void: hud.aviso(t, sub, dura, em)
func bateu_defesa() -> void: hud.bateu()
func mostra_escolha() -> void:
	for o in r.ro: if not s.d.visto.has(o.k): s.d.visto[o.k] = 1
	telas.escolha()
func fecha_escolha() -> void: telas.fecha_escolha()
func viu(k: String, q: int) -> void: s.d.visto[k] = q
func guarda(m: Dictionary) -> void: s.d.meio = m; s.grava()
func acabou() -> void:
	s.fim_da_partida(r); som_.musica(false); som_.toca("vitoria" if r.resumo.venceu else "derrota")
	await get_tree().create_timer(0.5 if r.resumo.venceu else 0.9).timeout; if r.estado in ["venceu", "perdeu"]: telas.fim()

# ---------- partida ----------
func joga() -> void:
	r.voltas = 0
	if s.d.modo == "diario": var o := s.do_dia(); r.nova_partida(s.DIF_DIA, o.s, "diario", o.heroi)
	else: r.nova_partida(int(s.d.dif), -1, s.d.modo, s.d.heroi, _novato())
	_entra()
func continua() -> void: var m: Dictionary = s.d.meio; m.voltas = int(m.voltas) + 1; s.grava(); r.retoma_partida(m.duplicate(true)); _entra()
func _entra() -> void:
	telas.fecha(); get_viewport().disable_3d = false; var C: Dictionary = D.CENARIOS[r.plano.cen]; cen.veste(r.plano.cen, C, r.plano.mod == "neblina", leve); veste(r.heroi)
	for M in perto + longe + soltos: M.mm.mesh.surface_get_material(0).set_shader_parameter("tom", r.dif.luz)
	nivel = 0; nivelMax = 0; Personagens.farda(r.heroi, 0); golpe = 0
	mtiro.set_shader_parameter("tex", Cenario.img_tiro(r.heroi)); mtiro.set_shader_parameter("gira", 16.0 if r.heroi == "cacador" else 0.0); hud.comeca(); hud.aviso(r.modif.t, r.modif.d.to_lower(), 2.4); som_.musica(true)
func veste(h: String) -> void: Personagens.veste(h, s.J.visuais[s.d.usa.cor].cor); corBase = Color(s.J.visuais[s.d.usa.flecha].c)
func inicio() -> void: Personagens.farda(r.heroi, 0); r.estado = "menu"; r.limpa_cena(); hud.visible = false; som_.musica(false); get_viewport().disable_3d = true; telas.inicio()
func pausa() -> void:
	if r.estado != "jogo" or r.escolhendo or r.pausado: return
	r.pausado = true; som_.musica(false); telas.pausa()
func segue() -> void: r.pausado = false; telas.fecha(); som_.musica(true)
func desiste() -> void: r.pausado = false; telas.fecha(); r.termina(false, "Você desistiu")
func forma() -> void: r.estreita = not r.estreita; hud.forma_mudou(); som("botao")

func _notification(o: int) -> void:
	if o == NOTIFICATION_WM_GO_BACK_REQUEST:
		if telas and not telas.volta():
			if r.estado == "jogo": pausa()
			elif r.estado == "menu": get_tree().quit()
	elif (o == NOTIFICATION_APPLICATION_PAUSED or o == NOTIFICATION_APPLICATION_FOCUS_OUT) and telas: pausa()

func _unhandled_input(e: InputEvent) -> void:
	var x := 0.0
	if e is InputEventScreenDrag and e.index == 0: x = e.relative.x
	elif e is InputEventMouseMotion and e.button_mask & 1 and not OS.has_feature("mobile"): x = e.relative.x
	if x and r.estado == "jogo" and not r.pausado and not r.escolhendo: r.alvoX = clampf(r.alvoX + x / minf(get_viewport().get_visible_rect().size.x, 520) * 14, -r.LADO, r.LADO)

# ---------- horda ----------
var perto := []
var longe := []
var soltos := []
var mslot := PackedInt32Array()
var mlonge := PackedByteArray()
var mbate := PackedByteArray()
var fila := PackedInt32Array() # monstros da onda nova, que entram no desenho aos poucos
var naFila := 0
var batendo := PackedInt32Array()

func nova_horda() -> void: fila = r.lista.duplicate(); naFila = 0
func _ritmo(i: int) -> float: return (2.3 if r.mtipo[i] == Regras.CORRE_ else 1.35) * (0.35 if r.mfrio[i] > 0 else 1.0)
func _tom(i: int) -> float: return (3.0 if r.melite[i] else 7.0) if r.mflash[i] > 0 else 17.0 if r.mfrio[i] > 0 else 16.0 if r.mfogo[i] > 0 else 18.0 if r.mtipo[i] == Regras.BOMBA else 0.0
func _alto(i: int) -> float: return r.altura(i) * (1.2 if r.mtipo[i] == Regras.ESCUDO else 1.1 if r.mtipo[i] == Regras.BOMBA else 1.0)
func tom(i: int) -> void:
	if i == 0 or mslot[i] < 0: return
	(longe if mlonge[i] else perto)[r.cara(i)].anima(mslot[i], 0.0 if mbate[i] else _ritmo(i), _tom(i), r.t)
func _poe(i: int, l: bool, fase: float) -> void:
	var c: int = r.cara(i); mlonge[i] = 1 if l else 0; mbate[i] = 0; var M = (longe if l else perto)[c]; mslot[i] = M.entra(i, r.mx[i], r.mz[i], _alto(i), "anda", fase, _ritmo(i) + 16.0 * _tom(i))
func saiu(i: int) -> void:
	if mslot[i] < 0: return
	var outro: int = (longe if mlonge[i] else perto)[r.cara(i)].tira(mslot[i]); if outro >= 0: mslot[outro] = mslot[i]
	mslot[i] = -1
func limpa() -> void:
	for M in perto + longe + soltos + tropas.values() + chefoes.values(): M.n = 0; M.manda()
	mslot.fill(-1); fila.clear(); naFila = 0; mortos.clear(); batendo.clear(); for c in caindo: c[0].queue_free()
	caindo.clear(); if hud: hud.limpa()

func _desenha_horda(dt: float, ws: float) -> void:
	var corte := longe_z if leve else lerpf(-20, -12, clampf((r.lista.size() - 600) / 700.0, 0, 1)) # com a horda cheia, a malha completa fica só para quem está perto
	var ate := mini(fila.size(), naFila + 220)
	while naFila < ate: var i := fila[naFila]; naFila += 1; if r.mhp[i] > 0 and r.mtipo[i] != Regras.BARRIL: _poe(i, r.mz[i] < corte, randf())
	for M in longe:
		for i in M.avanca_ate(r.mz, corte): var fase: float = M.buf[mslot[i] * 16 + 12]; saiu(i); _poe(i, false, fase)
		M.manda()
	# quem está para encostar no exército arma o golpe
	var raio: float = r.raio * r.lados(); var za := SZ - raio - 2.4; var agora := PackedInt32Array()
	for i in r.atacam:
		if mslot[i] < 0 or mlonge[i] or absf(r.mx[i] - r.squadX) >= raio + 0.8: continue
		var a := clampf((r.mz[i] - za) / 2.4, 0, 1) * 0.35; if a <= 0.03: continue
		var M = perto[r.cara(i)]; if mbate[i]: M.buf[mslot[i] * 16 + 12] = a
		else: mbate[i] = 1; M.clipe(mslot[i], "bate", a, 0)
		agora.append(i)
	for i in batendo: if mbate[i] and mslot[i] >= 0 and not agora.has(i): mbate[i] = 0; perto[r.cara(i)].clipe(mslot[i], "anda", 0, _ritmo(i))
	batendo = agora
	for M in perto: M.avanca(r.mz); M.manda()
	var nb := 0
	for i in r.barris: if nb < 40 and r.mhp[i] > 0: var e := 1.15 if r.mflash[i] > 0 else 1.0; barris.set_instance_transform(nb, Transform3D(Basis.from_scale(Vector3(e, e, e)), Vector3(r.mx[i], 0.53, r.mz[i]))); nb += 1
	barris.visible_instance_count = nb
	# mortos: jogados para o alto, giram e se desfazem
	var i := mortos.size() - 1
	while i >= 0:
		var c: Array = mortos[i]; var bate: bool = c[11]; c[6] += dt / (0.45 if bate else 0.75); c[2] += (ws + c[5]) * dt
		if c[6] > 1:
			if bate: sfx("exP", c[0], 0.7, c[2], 1, 0.25)
			elif randf() < 0.35: burst(c[0], c[1] + 0.4, c[2], Color.WHITE, 3, 0.5)
			mortos[i] = mortos[-1]; mortos.pop_back(); i -= 1; continue
		if not bate:
			c[0] += c[3] * dt; c[1] = maxf(0, c[1] + c[4] * dt); c[4] -= 19 * dt; c[9] += c[10] * dt; if c[1] <= 0 and c[6] > 0.3: c[10] = 0.0; c[9] = -1.5; c[5] *= 0.8; c[3] *= 0.8
		var some := 0.0 if bate else clampf((c[6] - 0.6) / 0.4, 0, 1); soltos[c[7]].poe(c[0], c[1], c[2], c[12] * (1 - some * 0.85), "bate" if bate else "voa", c[6], c[8], 10.0 if not bate and c[6] < 0.14 else roundf(some * 6), c[9]); i -= 1
	for M in soltos: M.fim()
	# elites: anel no chão e vida em cima
	for a in aneis.size(): aneis[a].visible = false
	var q := 0
	for e in r.elites:
		if r.mhp[e] <= 0: continue
		if q < aneis.size(): var a: Node3D = aneis[q]; q += 1; a.visible = true; a.position = Vector3(r.mx[e], 0.05, r.mz[e]); a.scale = Vector3.ONE * (1 + sin(r.t * 6) * 0.08)
		if r.mz[e] > -42 and not r.mpast[e] and not (r.chefe and absf(r.mz[e] - r.mz[0]) < 4): hud.rotulo("", r.mx[e], r.altura(e) + 0.25, r.mz[e], r.mhp[e], r.mmax[e])
var mortos := [] # x, y, z, vx, vy, vz, tempo, cara, giro, rx, vr, bate, altura
func voa_morto(i: int, f: float) -> void:
	if r.mz[i] < -44 or mortos.size() > (30 if leve else 100): return
	mortos.append([r.mx[i], 0.0, r.mz[i], randf_range(-3, 3) * f, randf_range(4, 8) * f * (1.2 if r.melite[i] else 1.0), randf_range(-7, -2) * f, 0.0, r.cara(i), randf_range(-1, 1), 0.0, randf_range(-9, -4), false, r.altura(i)])
func bate_morto(i: int) -> void: mortos.append([r.mx[i], 0.0, r.mz[i], 0.0, 0.0, 0.0, 0.35, r.cara(i), 0.0, 0.0, 0.0, true, r.altura(i)])

# ---------- chefe ----------
var chefoes := {}
var golpe := 0.0 # fim do movimento de ataque do golem e do dragão
var marcas := []
var pedras := []
var fogos := []
var marcaF: MeshInstance3D
var aneis := []
func _some_marcas() -> void: for a in [marcaF, aura] + marcas + pedras + fogos + aneis: a.visible = false
func _desenha_chefe(dt: float) -> void:
	var orc = chefoes[r.ctipo]; golpe -= dt
	if r.chefe:
		var h: float = (3.6 if r.cfinal else 2.6) * D.CHEFES[r.ctipo].h; var arma: bool = r.ctipo != "orc" and r.cav != null; if arma: golpe = 0.4
		var ataca: bool = r.cbate or golpe > 0; var fase: float = (1 - r.cav.t / r.cav.t0) * 0.42 if arma else 1 - golpe / 0.4 * 0.56 if golpe > 0 else fposmod(r.t / 1.1, 1.0)
		var vivo: bool = r.mhp[0] > 0; var l := 2.0 if r.mflash[0] > 0 else 16.0 if r.cav or r.mfogo[0] > 0 else 17.0 if r.mfrio[0] > 0 else 0.0
		if vivo: orc.poe(r.mx[0], 0, r.mz[0], h, "bate" if ataca else "anda", fase if ataca else r.t * (0.33 if r.mfrio[0] > 0 else 0.95), 0, l); hud.rotulo("ch", r.mx[0], h * 1.55, r.mz[0], r.mhp[0], r.mmax[0])
		else: orc.poe(r.mx[0], (r.cmorre - 0.4) * 4 if r.cmorre < 0.4 else 0.0, r.mz[0], h, "morrer", clampf((1.6 - r.cmorre) / 1.2, 0, 1))
	orc.fim(); var av = r.cav; var emF: bool = av != null and (av.faixa or av.tipo == "fogo"); marcaF.visible = emF
	for i in 3: marcas[i].visible = av != null and not emF and i < av.xs.size(); pedras[i].visible = av != null and av.tipo == "pedras" and av.t < 0.55
	for i in fogos.size():
		fogos[i].visible = i < r.brasas.size(); if not fogos[i].visible: continue
		var b: Array = r.brasas[i]; fogos[i].position = Vector3(b[0], 0.055, SZ - 1); fogos[i].scale = Vector3(b[1], 1, 4.5); fogos[i].material_override.set_shader_parameter("cor", Color(1, 0.42, 0.08, minf(0.6, b[2]) * (0.8 + sin(r.t * 22) * 0.2)))
		if randf() < dt * 22: sfx("exM" if randf() < 0.5 else "exP", b[0] + randf_range(-1, 1) * b[1] * 0.9, 0.5, SZ + randf_range(-4, 3), randf_range(1.0, 1.7), 0.4, 1.5)
	if av:
		var k: float = 1 - av.t / av.t0; var c := Color(1, 0.12, 0.12, 0.22 + 0.25 * k + (sin(r.t * 40) * 0.15 if av.t < 0.4 else 0.0)); if av.tipo == "fogo": c = Color(1, 0.45, 0.05, c.a)
		if emF: marcaF.material_override.set_shader_parameter("cor", c)
		if av.faixa: marcaF.position = Vector3(av.lado * r.LADO, 0.06, SZ - 1); marcaF.scale = Vector3(1.7 if av.lado else 3.0, 1, 4.5)
		elif emF:
			marcaF.position = Vector3(av.x, 0.06, SZ - 1); marcaF.scale = Vector3(av.r, 1, 4.5)
			if av.t < 0.35: for i in 2: var f := randf(); sfx("exM", lerpf(r.mx[0], av.x, f), lerpf(2.6, 0.6, f), lerpf(r.mz[0] + 1.5, SZ - 1, f), randf_range(1.2, 2.2), 0.25)
		else:
			for i in av.xs.size():
				marcas[i].material_override.set_shader_parameter("cor", c); marcas[i].position = Vector3(av.xs[i], 0.06, SZ); marcas[i].scale = Vector3.ONE * av.r * (0.7 + 0.3 * k)
				if pedras[i].visible: pedras[i].position = Vector3(av.xs[i], av.t * 24, SZ + 0.3); pedras[i].rotation = Vector3(av.t * 5, i, av.t * 3)

# ---------- exército ----------
var tropas := {}
var canhoes := []
func _tropa(k: String): 
	if not tropas.has(k): tropas[k] = Personagens.Multidao.new(self, k, false, true, 70)
	return tropas[k]
var aura: MeshInstance3D
var nivel := 0
var nivelMax := 0
func _farda() -> void: # o visual acompanha o tamanho da tropa, com folga para não ficar piscando no limite
	var a := nivel
	while nivel < 3 and r.n >= D.FARDAS[nivel][0]: nivel += 1
	while nivel > 0 and r.n < D.FARDAS[nivel - 1][0] * 0.75: nivel -= 1
	if nivel != a: Personagens.farda(r.heroi, nivel)
	if nivel > a: burst(r.squadX, 1.2, SZ, Color("ffd23f"), 24, 1.2)
	if nivel > nivelMax: nivelMax = nivel; hud.texto(D.FARDAS[nivel - 1][1], r.squadX, 3.4, SZ, "ffd23f", "g"); som("nivel")
func _desenha_exercito(ws: float) -> void:
	if r.estado == "jogo": _farda()
	aura.visible = nivel == 3 and r.estado == "jogo"
	if aura.visible: var q: float = r.raio * r.lados() + 0.7 + sin(r.t * 4) * 0.08; aura.position = Vector3(r.squadX, 0.05, SZ); aura.scale = Vector3(q, 1, q * r.fz() / r.fx())
	var G = _tropa(r.heroi); var anda: bool = ws > 0 or absf(r.alvoX - r.squadX) > 0.25; var furia: bool = r.furiaT > 0; var raio: float = r.raio * r.lados()
	for i in r.unid.size(): # o primeiro é o herói, maior; as tropas são do tipo dele
		var h: float = r.uh[i]; var f := i * 0.37; var g := maxf(0, r.ug[i]) * 8; G.poe(r.ux[i], 0, r.uz[i], h if i else h * 1.3, "anda" if anda else "bate", r.t * 1.4 + f if anda else fposmod(r.t * 1.3 + f, 1.0), PI - 0.2, 19.0 if furia and g < 1 else floorf(g))
	if r.estado == "jogo": # aliados ao lado e atrás do exército
		var zA := SZ + raio * 0.5 + 0.9; var dir := -1 if r.squadX > 0 else 1; var q := 0; var fx: bool = r.faixa != 0
		for x in [["mago", "maga"], ["lanceiro", "lanceiro"]]: for i in r.aliados[x[0]]:
			var af: float = r.aliF[x[0]]; var px: float = r.squadX + dir * (minf(raio, 1.9) + 0.75) * (1 if fx or q % 2 == 0 else -1); var pz := zA + (q if fx else q / 2) * 1.1; q += 1
			_tropa(x[1]).poe(px, 0, pz, 1.55, "anda" if ws else "bate" if af > 0 else "para", r.t * 1.4 if ws else 1 - af / 0.5 if af > 0 else r.t * 0.5 + i * 0.3, PI)
	for i in 3:
		var c: Node3D = canhoes[i]; c.visible = r.estado == "jogo" and i < r.aliados.canhao
		if c.visible: c.position = Vector3(r.squadX + (i - (r.aliados.canhao - 1) / 2.0) * 1.4, 0, minf(SZ + raio + 1.5, SZ + 3.3) + maxf(0, r.aliF.canhao) * 0.8)
	for k in tropas: tropas[k].fim()

# ---------- tiros ----------
var tiros: MultiMesh
var rastros: MultiMesh
var mtiro: ShaderMaterial
var tbuf := PackedFloat32Array()
var corBase := Color("6fb8ff")
const COR_TIRO := [Color.WHITE, Color("ff7a1f"), Color("8fe9ff"), Color("fff27a"), Color("7dff8a"), Color("ff5c74")]
func _desenha_tiros() -> void:
	var n: int = r.nt; tiros.visible_instance_count = n; rastros.visible_instance_count = n; if n == 0: return
	var o := 0; var cc := cos(-1.2); var ss := sin(-1.2)
	for i in n:
		var ceu: bool = r.talvo[i] >= 0; var c := 1.0; var q := 0.0; if not ceu and r.tvx[i]: var a := atan2(-r.tvx[i], -r.tvz[i]); c = cos(a); q = sin(a)
		tbuf[o] = c; tbuf[o + 2] = q; tbuf[o + 3] = r.tx[i]; tbuf[o + 5] = cc if ceu else 1.0; tbuf[o + 6] = -ss if ceu else 0.0; tbuf[o + 7] = r.ty[i] if ceu else 0.6; tbuf[o + 8] = -q; tbuf[o + 9] = ss if ceu else 0.0; tbuf[o + 10] = cc if ceu else c; tbuf[o + 11] = r.tz[i]
		var k: Color = COR_TIRO[r.tcor[i]] if r.tcor[i] else corBase; tbuf[o + 12] = k.r; tbuf[o + 13] = k.g; tbuf[o + 14] = k.b; o += 16
	tiros.buffer = tbuf; rastros.buffer = tbuf

# ataque especial do herói
func _desenha_especiais() -> void:
	for e in r.espec:
		if not e.no:
			var F: Array = {besteiro = [Vector2(3.4, 1.1), "ffe14a", 0.0], maga = [Vector2(2.0, 1.0), "8fe9ff", 0.0], artilheira = [Vector2(1.9, 1.3), "5b6390", 0.0], cacador = [Vector2(2.5, 2.5), "ff9a3d", 14.0]}[e.tipo]
			var m := ShaderMaterial.new(); m.shader = load("res://jogo/sombreadores/tiro.gdshader"); m.set_shader_parameter("tex", Cenario.img_tiro(e.tipo)); var c := Color(F[1]); m.set_shader_parameter("cor", Vector3(c.r, c.g, c.b)); m.set_shader_parameter("gira", F[2]); e.no = Objetos.peca(_placa(F[0].x, F[0].y, Basis(Vector3.RIGHT, -PI / 2 + 0.6) * Basis(Vector3.BACK, PI / 2), Vector3.ZERO), m); add_child(e.no)
		e.no.visible = e.t >= 0; if e.tipo == "besteiro": e.no.scale.x = 1 + r.pp("b_larga")
		e.no.position = Vector3(e.x, e.y, e.z); if e.tipo == "maga" or e.tipo == "artilheira": e.no.rotation.y = atan2(-(e.x0 - r.squadX), 25)
		if e.tipo == "besteiro" and randf() < 0.7: burst(e.x + randf_range(-0.3, 0.3), 0.8, e.z + 1.5, Color("ffe14a"), 1, 0.4)
func larga_especial(e) -> void: e.no.queue_free(); e.no = null

# ---------- portões, prêmios e obstáculos ----------
var livres := []
var caindo := [] # nó, tempo, lado, forma, x, já bateu
var barris: MultiMesh
var raioM: MeshInstance3D
func larga(no: Node3D) -> void: no.visible = false; livres.append(no)
func pinta(p) -> void: Objetos.pinta(p.no, p.txt, p.cor)
func _placa_de(p) -> Node3D:
	if not p.no: p.no = livres.pop_back() if livres.size() else null
	if not p.no: p.no = Objetos.painel(); add_child(p.no); Objetos.pinta(p.no, p.txt, p.cor)
	elif not p.no.visible: p.no.visible = true; Objetos.pinta(p.no, p.txt, p.cor)
	return p.no
func cai(o) -> void: if o.no: caindo.append([o.no, 0.0, signf(o.x), o.forma, o.x, false]); o.no = null
func _desenha_laterais(dt: float, ws: float) -> void:
	for p in r.portoes: if p.z > -60: var o := _placa_de(p); o.position = Vector3(p.x, 0.85, p.z); o.scale = Vector3.ONE * (1 + maxf(0, p.pop) * 0.2)
	if r.premio: var p = r.premio; var o := _placa_de(p); o.position = Vector3(p.x, p.y + (0.0 if p.solto else sin(r.t * 3) * 0.12), p.z); o.scale = Vector3.ONE * 1.1
	for p in r.dupla: var o := _placa_de(p); o.position = Vector3(p.x, 1 + sin(r.t * 5 + p.x) * 0.08, p.z); o.scale = Vector3.ONE * 1.05
	for o in r.obst:
		if o.hp <= 0: continue
		if not o.no: o.no = Objetos.obstaculo(o.forma); add_child(o.no)
		o.no.position = Vector3(o.x + (randf_range(-0.05, 0.05) if o.treme > 0 else 0.0), 0, o.z); var k: float = o.hp / o.total
		if o.forma != "gaiola": for q in 3: o.no.get_node("racha%d" % q).visible = k < 0.75 - q * 0.25
		hud.rotulo("corra" if o.prazo > 0 and o.prazo < 6 else "ob", o.x, 1.1, o.z + 1.6, o.hp, o.total); if o.prazo > 0: hud.rotulo("tp", o.x, 2.9, o.z + 1.2, o.prazo, 17)
	var i := caindo.size() - 1
	while i >= 0:
		var c: Array = caindo[i]; var m: Node3D = c[0]; c[1] += dt * 1.6; m.position.z += ws * dt; var fim: bool = c[1] >= 1.5
		if c[3] == "tronco":
			m.rotation.z = c[2] * minf(1, c[1] * c[1] * 1.6) * 1.5; m.position.y = -(c[1] - 1.1) * 5 if c[1] > 1.1 else 0.3
			if c[1] > 0.79 and not c[5]: c[5] = true; shake = maxf(shake, 0.6); burst(c[4] - c[2] * 2.5, 0.5, m.position.z, r.MADE, 20, 1.2)
		else: var k := minf(1, c[1] * 1.6); m.scale = Vector3(1 + k * 0.25, 1 - k * 0.95, 1 + k * 0.25); fim = k >= 1
		if fim: m.queue_free(); caindo.remove_at(i)
		i -= 1

# ---------- montagem ----------
func _lista(malha: Mesh, q: int) -> MultiMesh:
	var m := MultiMesh.new(); m.transform_format = MultiMesh.TRANSFORM_3D; m.use_colors = true; m.mesh = malha; m.instance_count = q; m.visible_instance_count = 0; m.custom_aabb = TODO
	var o := MultiMeshInstance3D.new(); o.multimesh = m; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(o); return m
func _liso(cor := Color.WHITE, instancia := false) -> StandardMaterial3D:
	var l := StandardMaterial3D.new(); l.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; l.albedo_color = cor; l.vertex_color_use_as_albedo = instancia; l.vertex_color_is_srgb = instancia; l.cull_mode = BaseMaterial3D.CULL_DISABLED
	if cor.a < 1: l.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; l.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	return l
func _placa(w: float, h: float, b: Basis, p: Vector3) -> ArrayMesh:
	var q := QuadMesh.new(); q.size = Vector2(w, h); var A := q.surface_get_arrays(0); var v: PackedVector3Array = A[Mesh.ARRAY_VERTEX]
	for i in v.size(): v[i] = b * v[i] + p
	A[Mesh.ARRAY_VERTEX] = v; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A); return m
func _monta_objetos() -> void:
	barris = _lista(Objetos.malha("barril"), 40); for i in 40: barris.set_instance_color(i, Color.WHITE)
	for i in 3: var c := Objetos.peca(Objetos.malha("canhao")); c.scale = Vector3.ONE * 0.72; c.visible = false; add_child(c); canhoes.append(c)
	marcaF = Objetos.marca(Color.RED, -1, true); aura = Objetos.marca(Color(1, 0.8, 0.2, 0.5), 0.86); add_child(marcaF); add_child(aura)
	for i in 3: marcas.append(Objetos.marca(Color.RED, 0, true)); add_child(marcas[i]); pedras.append(Objetos.peca(Objetos.malha("rocha"))); pedras[i].scale = Vector3.ONE * 0.42; add_child(pedras[i])
	for i in 2: fogos.append(Objetos.marca(Color.ORANGE, -1)); add_child(fogos[i])
	for i in 10: var a := Objetos.marca(Color(1, 0.24, 0.24, 0.85), 0.75); add_child(a); aneis.append(a)
	_some_marcas(); var P := [[-0.3, 0], [0.5, 3.4], [-0.1, 3.4], [0.7, 7], [-0.5, 7], [-1, 2.7], [-0.35, 2.7]]; var v := PackedVector2Array(); for p in P: v.append(Vector2(p[0], p[1]))
	var A := []; A.resize(Mesh.ARRAY_MAX); var v3 := PackedVector3Array(); for p in v: v3.append(Vector3(p.x, p.y, 0))
	A[Mesh.ARRAY_VERTEX] = v3; A[Mesh.ARRAY_INDEX] = Geometry2D.triangulate_polygon(v); var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A); raioM = Objetos.peca(m, _liso(Color(1, 0.95, 0.48, 0.99))); raioM.visible = false; add_child(raioM)
func raio(x: float, z: float) -> void: raioM.position = Vector3(x, 0, z); raioM.visible = true; raioM.material_override.albedo_color.a = 0.99

var lasc := []
var lmm: MultiMesh
var lbuf := PackedFloat32Array()
var fx := [] # figura, vida, vida total, tamanho, sobe, cresce
func _monta_efeitos() -> void:
	tbuf.resize(Regras.MAXT * 16); for i in Regras.MAXT: tbuf[i * 16 + 15] = 1
	var b := Basis(Vector3.RIGHT, -PI / 2 + 0.5) * Basis(Vector3.BACK, PI / 2); tiros = _lista(_placa(0.85, 0.42, b, Vector3.ZERO), Regras.MAXT); mtiro = ShaderMaterial.new(); mtiro.shader = load("res://jogo/sombreadores/tiro.gdshader"); mtiro.set_shader_parameter("tex", Cenario.img_tiro("besteiro")); tiros.mesh.surface_set_material(0, mtiro)
	rastros = _lista(_placa(0.09, 2.2, Basis(Vector3.RIGHT, -PI / 2), Vector3(0, 0, 1.3)), Regras.MAXT); rastros.mesh.surface_set_material(0, _liso(Color(1, 1, 1, 0.55), true))
	var c := BoxMesh.new(); c.size = Vector3.ONE * 0.16; c.material = _liso(Color.WHITE, true); lmm = _lista(c, 400); lbuf.resize(400 * 16)
	for i in 50: var o := Sprite3D.new(); o.billboard = BaseMaterial3D.BILLBOARD_ENABLED; o.render_priority = 5; o.shaded = false; o.visible = false; add_child(o); fx.append([o, 0.0, 1.0, 1.0, 0.0, 0.6])
func burst(x: float, y: float, z: float, c: Color, q: int, f := 1.0) -> void:
	if leve: q = ceili(q / 3.0)
	for i in q: if lasc.size() < 400: lasc.append([x, y, z, randf_range(-4, 4) * f, randf_range(3, 8) * f, randf_range(-4, 4) * f, randf_range(0.4, 0.8), c])
func sfx(k: String, x: float, y: float, z: float, t := 1.0, vida := 0.35, vy := 0.0, cresce := 0.6) -> void:
	for f in fx:
		if f[1] > 0: continue
		var o: Sprite3D = f[0]; o.texture = Cenario.img(k); o.position = Vector3(x, y, z); o.visible = true; f[1] = vida; f[2] = vida; f[3] = t / o.texture.get_height(); f[4] = vy; f[5] = cresce; o.pixel_size = f[3]; return
func _efeitos(dt: float, ws: float) -> void:
	var i := lasc.size() - 1; var q := 0
	while i >= 0:
		var p: Array = lasc[i]; p[6] -= dt; if p[6] <= 0: lasc[i] = lasc[-1]; lasc.pop_back(); i -= 1; continue
		p[4] -= 20 * dt; p[0] += p[3] * dt; p[1] = maxf(0.08, p[1] + p[4] * dt); p[2] += (p[5] + ws) * dt; i -= 1
	for p in lasc:
		var b := Basis.from_euler(Vector3(p[6] * 9, p[6] * 7, 0)).scaled(Vector3.ONE * (p[6] / 0.8)); var o := q * 16; q += 1; var c: Color = p[7]
		lbuf[o] = b.x.x; lbuf[o + 1] = b.y.x; lbuf[o + 2] = b.z.x; lbuf[o + 3] = p[0]; lbuf[o + 4] = b.x.y; lbuf[o + 5] = b.y.y; lbuf[o + 6] = b.z.y; lbuf[o + 7] = p[1]; lbuf[o + 8] = b.x.z; lbuf[o + 9] = b.y.z; lbuf[o + 10] = b.z.z; lbuf[o + 11] = p[2]; lbuf[o + 12] = c.r; lbuf[o + 13] = c.g; lbuf[o + 14] = c.b; lbuf[o + 15] = 1
	lmm.visible_instance_count = q; if q: lmm.buffer = lbuf
	for f in fx:
		if f[1] <= 0: continue
		f[1] -= dt; var o: Sprite3D = f[0]; if f[1] <= 0: o.visible = false; continue
		o.pixel_size = f[3] * (1 + f[5] * (1 - f[1] / f[2])); o.modulate.a = minf(1, f[1] / f[2] * 2.2); o.position.y += f[4] * dt; o.position.z += ws * dt
	if raioM.visible: var a: float = raioM.material_override.albedo_color.a - dt * 4; raioM.material_override.albedo_color.a = a; raioM.visible = a > 0

# ---------- quadro ----------
var ultimo := 0
func _camera() -> void: var k := 0.0 if leve else shake * 0.6; cam.position = Vector3(r.squadX * 0.55 + (randf() - 0.5) * k, 12.5 + (randf() - 0.5) * k, 13.5); cam.look_at_from_position(cam.position, Vector3(r.squadX * 0.5, 0, -5.5))
func _process(_d: float) -> void:
	var agora := Time.get_ticks_usec(); var ms := (agora - ultimo) / 1000.0; ultimo = agora; if not telas or not telas.aberto or r.estado == "menu" or r.pausado or r.escolhendo: return
	if OS.has_feature("movie"): ms = 50
	_mede(ms); quadro(minf(0.066, ms / 1000))
func quadro(real: float) -> void:
	if r.lento > 0: r.lento -= real; r.ritmo = 0.22
	var dt: float = real * r.ritmo; r.ritmo = minf(1, r.ritmo + real * 2.5)
	if r.estado == "jogo":
		var p := ceili(dt / 0.034); for i in p: if r.estado == "jogo": r.passo(dt / p)
	else: r.t += dt
	desenha(dt); som_.ritmo(r.perigo); if r.estado == "jogo" and r.lento <= 0: r.oferece()
func desenha(dt: float) -> void:
	RenderingServer.global_shader_parameter_set("tempo", r.t); var ws: float = r.CORRE if r.corre > 0 and r.estado == "jogo" else 0.0
	shake = maxf(0, shake - dt * 2.5); _camera(); cen.anda(ws * dt); _desenha_exercito(ws); _desenha_horda(dt, ws); _desenha_chefe(dt); _desenha_laterais(dt, ws); _desenha_tiros(); _desenha_especiais(); _efeitos(dt, ws); hud.segue(dt)

# Mostra os quadros por segundo e, se o celular não acompanha, baixa a nitidez um degrau por vez.
var mq := 0
var msoma := 0.0
var mpior := 0.0
var ruins := 0
func _mede(ms: float) -> void:
	if ms > 500: return
	mq += 1; msoma += ms; mpior = maxf(mpior, ms); if msoma < 1500: return
	var m := msoma / mq; hud.fps.text = "%d quadros/s, pior %d ms" % [roundi(1000 / m), roundi(mpior)]; mq = 0; msoma = 0; mpior = 0; ruins = ruins + 1 if m > 20 else 0; var V := get_viewport()
	if ruins > 1 and V.scaling_3d_scale > 0.6: ruins = 0; V.scaling_3d_scale -= 0.15; _tela()
	elif ruins > 2 and r.cheia > 1: ruins = 0; r.cheia = 1.0 # nem assim: a próxima onda vem com menos monstros, mais fortes
