extends SceneTree
var troca := {}
# Joga sozinho, sem desenhar, para medir o equilíbrio e conferir as regras contra o jogo atual (site/play).
# Uso: godot --headless --path . -s ferramentas/testes/robo.gd -- partidas dificuldades robos [modo] [heroi]     ex.: 80 0,1,2,3 0,1,2
# Para experimentar números sem mexer no jogo, no fim da linha: vida=0.95 (vida dos monstros), esp=2,0.3 (força do especial), novato=0 (quantas vitórias já tem no Normal), cheia=1 (horda menor), arquivo=/tmp/x.jsonl (uma linha por partida, com as cartas e o dano de cada uma)
#      godot --headless --path . -s ferramentas/testes/robo.gd -- planos      mostra o que sai em cada semente
const Regras := preload("res://jogo/regras.gd")
const D := preload("res://jogo/dados.gd")
const NOTAS := {pontas = 9, maos = 9, dupla = 8, portao = 7, recrutas = 4, perfura = 7, olho = 7, certeiro = 6, emboscada = 6, golpe = 6, larga = 5, reforcos = 7, lama = 4, chefes = 5, elites = 4, negocio = 5, longo = 4, pressa = 8, colosso = 5, vidro = 5, explode = 9, fogo = 9, ricochete = 7, leque = 7, tempestade = 7, chuva = 7, gelo = 6, dourado = 6, furia = 4, fenix = 4, sagrado = 4, destino = 4, b_dupla = 8, b_larga = 6, b_veloz = 7, m_area = 6, m_frio = 5, m_eco = 7, a_gemea = 8, a_area = 6, a_brasa = 5, c_dois = 8, c_volta = 7, c_corte = 6}

func _init() -> void:
	var A: Array = Array(OS.get_cmdline_user_args()); randomize()
	for a in A: if "=" in a: troca[a.get_slice("=", 0)] = a.get_slice("=", 1)
	A = A.filter(func(a): return not "=" in a)
	if A.size() and A[0] == "planos":
		var L := []
		for i in 60: var p := D.Plano.new(i * 7919 + 13); p.garante(19); L.append({mod = p.mod, cen = p.cen, ondas = p.ondas})
		print("PLANOS ", JSON.stringify(L)); quit(); return
	var N := int(A[0]); var modo: String = A[3] if A.size() > 3 else "partida"; var g := Regras.new()
	for d in A[1].split(","): for h in A[2].split(","):
		var R := []; var t0 := Time.get_ticks_msec()
		for i in N: R.append(joga(g, int(d), int(h), modo, A[4] if A.size() > 4 else D.HEROIS.keys().pick_random()))
		var m := func(k: String): var a := R.map(func(r): return r[k]); a.sort(); return a[a.size() / 2]
		var V := R.filter(func(r): return r.v).size()
		print(A[4] if A.size() > 4 else "", " ", troca, " dif%s robo%s vitorias %d/%d | onda %s t %ds pts %d tropas %s nivel %s abates %s defesa %s combo %s especial %.1f%% | %.1f s" % [d, h, V, N, m.call("onda"), m.call("tempo"), m.call("pontos"), m.call("tropas"), m.call("nivel"), m.call("abates"), m.call("defesa"), m.call("combo"), m.call("esp"), (Time.get_ticks_msec() - t0) / 1000.0])
		var F := {}; for x in R: if not x.v: F[x.fim] = F.get(x.fim, 0) + 1
		print("   derrotas (S: exército caiu, A: defesa zerou; onda; chefe): ", F)
	quit()

func salvo(g, pega: Callable) -> float: # o lugar seguro mais perto
	var m := 0.0; var d := 99.0
	for q in [-4.75, -2.4, 0.0, 2.4, 4.75]: if not pega.call(q) and absf(q - g.squadX) < d: d = absf(q - g.squadX); m = q
	return m
func nota(g, c: Dictionary) -> float: return (8 if c.k == "recrutas" and g.onda < 3 else NOTAS.get(c.k, 2)) + c.r * 3 + (3 if g.parceiro(c.k) else 0)

func joga(g, d: int, h: int, modo: String, heroi: String) -> Dictionary: # h: 0 iniciante, 1 regular, 2 bom
	g.nova_partida(d, -1, modo, heroi, int(troca.novato) if troca.has("novato") else 99); g.cheia = float(troca.get("cheia", D.CHEIA))
	if troca.has("semcartas"): g.rban.append_array(D.CARTAS.keys())
	if troca.has("vida"): g.dif = g.dif.duplicate(); g.dif.vida = float(troca.vida)
	if troca.has("esp"): g.forca = {heroi: Vector2(float(troca.esp.get_slice(",", 0)), float(troca.esp.get_slice(",", 1)))}
	var dt := 1.0 / 30; var prox := 0.0; var reac: float = [0.9, 0.5, 0.25][h]; var erro: float = [0.25, 0.1, 0.02][h]; var folga: float = [7.0, 6.5, 5.0][h]; var vista: float = [1.2, 0.7, 0.35][h]; var atento: float = [0.5, 0.8, 0.97][h]
	var cartas := []; var avT := 0.0; var vi = null; var desvia := false; var it := 0
	while g.estado == "jogo" and it < 36000:
		it += 1
		if g.rf.size():
			g.oferece()
			while g.escolhendo:
				var c: Dictionary = g.ro.pick_random()
				if h == 2 or (h == 1 and randf() < 0.6): for o in g.ro: if nota(g, o) > nota(g, c): c = o
				cartas.append([c.k, c.r, g.onda + 1]); g.pega(c.k)
		var av = g.cav; if av != vi: vi = av; avT = g.tempo; desvia = randf() < atento
		if g.tempo >= prox or (av and desvia and g.tempo - avT > vista):
			prox = g.tempo + reac * (0.7 + randf() * 0.6); var z := -99.0; var v := 0.0; var primeiro := -1
			for i in g.lista:
				if g.mpast[i] or g.mhp[i] <= 0 or g.mtipo[i] == 4: continue
				v += g.mhp[i]; if g.mz[i] > z: z = g.mz[i]; primeiro = i
			if g.chefe and g.mhp[0] > 0: z = maxf(z, g.mz[0] + 2); v += g.mhp[0]
			var vel: float = (2.1 + 0.07 * g.onda) * g.dif.vel; var resta: float = (g.SZ - g.raio - z) / vel; var x := 0.0; var lado: float = g.plano.ondas[g.onda].lado * g.LADO if g.onda >= 0 else 0.0
			var ob = null; var tr = null
			for o in g.obst: if o.pr: ob = o
			for o in g.obst: if not o.pr: tr = o
			var dps: float = g.n / 0.42 * (1 + g.pp("maos")) * (1 + g.pp("pontas")); var limpa := v / dps; var calma: bool = resta > folga + minf(6, limpa * 0.35)
			var seguro = g.portoes.filter(func(p): return p.v > 0); var port: bool = seguro.any(func(p): return p.z > -16); var ruim: bool = g.portoes.any(func(p): return p.v < 0 and p.z > g.SZ - 3 and p.z < g.SZ)
			if g.premio and g.premio.solto and g.premio.z < g.SZ and resta > 1.2: x = g.premio.x
			elif calma:
				var tO: float = ob.hp / (dps * (1 + g.pp("negocio"))) if ob else 99.0
				if ob and tO < minf(minf(9, resta - 2), ob.prazo if ob.prazo else 99.0) and (h > 0 or randf() < 0.6) and not (g.n < 6 and port): x = ob.x
				elif tr and g.portoes.size() and tr.hp / dps < 8: x = tr.x
				elif port: x = lado
				elif ob and tO < resta: x = ob.x
			elif resta > 3.5 and seguro.any(func(p): return p.z > -6) and limpa < resta: x = lado
			if x == lado and x and ruim and h > 0 and g.portoes.size() and not (g.premio and g.premio.solto): x = 2.4 if lado > 0 else -2.4
			if x == 0 and z > -90 and primeiro >= 0 and g.raio < 2: x = clampf(g.mx[primeiro], -2, 2)
			if g.dupla.size(): x = -1.6 if randf() < 0.5 else 1.6
			if av and desvia and g.tempo - avT > vista: x = salvo(g, func(q): return g.atinge(av, q, g.raio))
			elif g.brasas.size() and desvia: x = salvo(g, func(q): return g.brasas.any(func(b): return absf(q - b[0]) < b[1] + 0.7))
			if randf() < erro: x = [-g.LADO, 0, g.LADO].pick_random()
			g.alvoX = clampf(x, -g.LADO, g.LADO)
		g.passo(dt)
	if troca.has("arquivo"):
		var a := FileAccess.open(troca.arquivo, FileAccess.READ_WRITE) if FileAccess.file_exists(troca.arquivo) else FileAccess.open(troca.arquivo, FileAccess.WRITE); a.seek_end()
		a.store_line(JSON.stringify({heroi = heroi, d = d, robo = h, modo = modo, novato = troca.has("novato"), v = g.estado == "venceu", vivo = g.estado == "jogo", onda = g.onda + 1, tempo = g.tempo, pontos = g.pontos, tropas = g.maxTropas, defesa = g.defesa, motivo = g.resumo.get("motivo", ""), chefe = g.ctipo if g.chefe else "", mod = g.plano.mod, cen = g.plano.cen, cartas = cartas, dano = g.dano, tudo = g.danoTudo, aliados = g.aliados})); a.close()
	return {v = g.estado == "venceu", onda = g.onda + 1, tempo = g.tempo, pontos = g.pontos, tropas = g.maxTropas, nivel = g.rn, abates = g.abates, defesa = g.defesa, combo = g.maiorCombo, fim = "%s%d%s" % [g.resumo.motivo.left(1), g.onda + 1, g.ctipo[0] if g.chefe else ""], esp = 100.0 * g.dano.get("hab", 0.0) / maxf(1, g.danoTudo)}
