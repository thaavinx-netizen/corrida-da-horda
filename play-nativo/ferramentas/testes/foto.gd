extends SceneTree
# Abre o jogo de verdade, monta uma situação e tira fotos, para olhar o desenho sem celular.
# Uso (com tela, por exemplo xvfb): godot --path . -s ferramentas/testes/foto.gd -- pasta cena [cena...]     cenas: ver o match abaixo
var J
func _init() -> void: _roda.call_deferred()
func anda(q: int, dt := 0.033) -> void:
	for i in q: if J.r.estado == "jogo" and not J.r.escolhendo and not J.r.pausado: J.r.ra = 0; J.r.rf = []; J.quadro(dt); J.r.lento = 0
func foto(pasta: String, nome: String) -> void:
	for i in 4: await process_frame
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png("%s/%s.png" % [pasta, nome]); print("FOTO ", nome)
func onda(on: int, n: int, h := "besteiro", mod := "ouro", cen := "campo", ev := "", turma := "") -> void:
	J.s.d.modo = "partida"; J.s.d.heroi = h; J.joga(); var r = J.r; r.plano.mod = mod; r.modif = r.D.MODIF[mod]; r.plano.cen = cen; r.plano.garante(on); if ev: r.plano.ondas[on - 1].ev = ev
	if turma: r.plano.ondas[on - 1].turma = turma
	J._entra(); r.onda = on - 2; r.corre = 0.01; r.n = n; r.formacao(); r.defesa = 99; r.rf = []; anda(2)
func _roda() -> void:
	var A := OS.get_cmdline_user_args(); J = load("res://jogo/principal.tscn").instantiate(); root.add_child(J); J.set_process(false)
	while not J.telas.aberto: await process_frame
	var r = J.r; J.s.d.jogos = 5
	for c in A.slice(1):
		match c:
			"menu": J.s.d.rec = [54321, 0, 0, 0]; J.s.d.venceu = [1, 0, 0, 0]; J.inicio()
			"diario": J.s.d.modo = "diario"; J.inicio()
			"comeco": onda(1, 1); r.n = 3; r.formacao(); anda(140)
			"campo", "neve", "deserto", "vulcao": onda(3, 60, ["besteiro", "maga", "cacador", "artilheira"][r.D.CENARIOS.keys().find(c)], "ouro", c, "", "bombas"); anda(110)
			"meio": onda(3, 60, "maga", "ouro", "neve", "", "bombas"); anda(150)
			"cheia": onda(7, 260, "artilheira", "ouro", "deserto", "", "corredores"); r.rp = {fogo = 1, gelo = 3, leque = 2, dupla = 3}; r.aliados = {mago = 1, lanceiro = 1, canhao = 2}; anda(230)
			"chefe": onda(4, 120, "cacador", "ouro", "vulcao"); r.lista.clear(); J.limpa(); r.mz[0] = -9; r.cmira = 0.5; anda(30)
			"golem", "dragao", "orc":
				for q in 2: onda(4, 230, "maga" if c == "dragao" else "besteiro", "ouro", "campo"); r.plano.chefes = [c, c, c]; r.onda = 2; r.corre = 0.01; anda(2); r.lista.clear(); J.limpa(); r.mz[0] = -10; r.alvoX = 0.8; r.cmira = 0.4; anda(50 if q == 0 else 68); await foto(A[0], "%s%d" % [c, q])
				continue
			"farda": for n in [30, 60, 130, 260]: onda(5, n, ["besteiro", "maga", "artilheira", "cacador"][[30, 60, 130, 260].find(n)]); anda(40); await foto(A[0], "farda%d" % n)
			"mil": onda(7, 260, "besteiro"); r.plano.ondas[6].ev = "fartura"; r.nd = 3; r.dif = r.D.DIFS[3]; r.onda = 5; r.corre = 0.01; anda(4); r.alvoX = -4.75; anda(200); print("HORDA ", r.lista.size())
			"nome": J.s.d.nomes = {besteiro = "Zé da Mira", cacador = "Bumba"}; J.inicio(); await foto(A[0], "menu2"); J.telas._renomeia = "cacador"; J.telas.abre("nome"); await create_timer(0.3).timeout
			"cartas": onda(2, 20, "maga"); r.rp = {m_area = 1}; r.rf = ["n"]; r.oferece(); r.ro = [{k = "m_area", r = 1}, {k = "m_eco", r = 0}, {k = "m_frio", r = 2}]; J.telas.escolha()
			"evoluido": onda(5, 100, "artilheira"); r.rp = {a_gemea = 2, a_area = 3, a_brasa = 1}; r.espT = 0.2; anda(130); r.espT = 0; anda(22); await foto(A[0], "ev_art"); onda(5, 100, "besteiro"); r.rp = {b_dupla = 2, b_larga = 2}; anda(130); r.espT = 0; anda(12)
			"especiais":
				for h in r.D.HEROIS: onda(3, 60, h); r.espT = 0.2; anda(118); r.espT = 0; anda({besteiro = 18, maga = 9, artilheira = 14, cacador = 17}[h]); await foto(A[0], "esp_" + h)
				continue
			"lateral": onda(3, 60, "besteiro", "ouro", "campo", "tronco"); r.alvoX = r.plano.ondas[2].lado * 4.75; r.obst[0].hp *= 0.4; r.obst[-1].hp *= 0.4; anda(60)
			"escolha": onda(2, 20); r.rp = {fogo = 1}; r.rf = ["n"]; r.oferece(); r.ro = [{k = "explode", r = 0}, {k = "pontas", r = 2}, {k = "vidro", r = 0}]; J.telas.escolha()
			"escolhae": onda(2, 20); r.rf = ["e"]; r.oferece()
			"pausa": onda(2, 20); r.rp = {fogo = 1, pontas = 3, explode = 1}; r.rc = ["inferno"]; anda(30); J.pausa()
			"fim": onda(8, 200); r.pontos = 84321; r.abates = 2800; r.maiorCombo = 812; r.dano = {pontas = 5000.0}; r.rp = {pontas = 3}; r.termina(true); await create_timer(1).timeout
			"partilha": var im = await load("res://jogo/partilha.gd").imagem(J.telas); im.save_png(A[0] + "/partilha.png"); continue
			"loja", "missoes", "album", "ranking", "ajustes": J.inicio(); J.telas.abre(c); await create_timer(0.3).timeout
		await create_timer(0.2).timeout; await foto(A[0], c)
	quit()
