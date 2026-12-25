extends SceneTree
# Confere se o número escrito em cada poder é o que o jogo faz.
# Uso: godot --headless --path . -s ferramentas/testes/promete.gd
var g = load("res://jogo/regras.gd").new()
var mal := 0
func T(nome: String, v: float, e: float, tol := 0.12) -> void:
	var ok := absf(v - e) <= absf(e) * tol + 1e-6; if not ok: mal += 1
	print("%s %s: faz %.3f, diz %s" % ["ok" if ok else "ERRADO", nome, v, e])
func pula(on: int, n := 50, h := "besteiro", ev := "", turma := "", premio := "", forma := "") -> void:
	g.nova_partida(0, -1, "partida", h); g.limpa_cena(); g.plano.garante(on); var P: Dictionary = g.plano.ondas[on - 1]
	if ev: P.ev = ev
	if turma: P.turma = turma
	if premio: P.premio = premio; P.forma = forma if forma else P.forma
	g.onda = on - 2; g.corre = 0; g.n = n; g.formacao(); g.comeca_onda()
func vazia() -> void: g.lista.clear(); g.elites.clear(); g.barris.clear(); g.total = 1; g.chefe = false; g.faz_grade()
func liga(p: Dictionary, h := "besteiro") -> void: pula(5, 30, h, "nada"); vazia(); g.rp = p; g.rc = []
func alvo(x := 0.0, z := -10.0, hp := 1e9, mx := 1e9) -> int: g._bicho(x, z, 0, hp); var i: int = g.total - 1; g.mmax[i] = mx; g.faz_grade(); return i
func med(p: Dictionary, tipo: int, hp := 6e8, frio := 0.0) -> float:
	liga(p); var i := alvo(0, -10, hp); g.mfrio[i] = frio; var s := 0.0
	for k in 40000: s += g.multi(i, tipo, 1.0)
	return s / 40000
func tiros(p: Dictionary, h := "besteiro", furia := false) -> float:
	liga(p, h); var q: int = g.nTiro; alvo(2.9, -90); g.portoes.clear(); g.obst.clear()
	for k in 600: g.mz[1] = -90; g.nt = 0; g.furiaT = 9.0 if furia else 0.0; g.passo(1 / 60.0)
	return g.nTiro - q
func anda(p: Dictionary) -> float:
	liga(p); var i := alvo(2.9, -60)
	for k in 60: g.nt = 0; g.tiroT = -99; g.passo(1 / 60.0)
	return g.mz[i] + 60
func media(p: Dictionary, f: Callable, q := 4000) -> float:
	liga(p); var s := 0.0
	for i in q: s += f.call()
	return s / q
func _explode(h: String): var e = g.Especial.new(); e.tipo = h; e.z0 = -10.0; e.t = 9; return e # já no ponto da explosão
func _init() -> void:
	T("Projétil Forte 1", med({pontas = 1}, 0), 1.2); T("Olho de Águia 2", med({olho = 2}, 0), 1.2); T("Olho+Certeiro", med({olho = 5, certeiro = 1}, 0), 1.9); T("Elites", med({elites = 1}, 1), 1.55); T("Chefes", med({chefes = 1}, 2), 1.3); T("Emboscada", med({emboscada = 1}, 0, 1e9), 1.45); T("Golpe Final", med({golpe = 1}, 0, 1e8), 1.28); T("Quebra Tudo", med({negocio = 1}, 3), 1.35); T("Vidro", med({vidro = 1}, 0), 1.6); T("Colosso", med({colosso = 1}, 2), 1.8); T("Gelo dano", med({gelo = 1}, 0, 6e8, 9), 1.5)
	var base := tiros({}); for h in g.D.HEROIS: T("Mesmo ritmo: " + h, tiros({}, h) / base, 1.0, 0.03)
	T("Mãos Rápidas", tiros({maos = 1}) / base, 1.15); T("Projétil Duplo", tiros({dupla = 3}) / base, 1.42); T("Pressa", tiros({pressa = 1}) / base, 1.4); T("Fúria", tiros({furia = 1}, "besteiro", true) / base, 1.4); T("Leque chance", (tiros({leque = 1}) / base - 1) / 2, 0.16, 0.2)
	var v0 := anda({}); T("Lama 2", anda({lama = 2}) / v0, 0.9); T("Pressa horda", anda({pressa = 1}) / v0, 1.12)
	liga({chuva = 1}); alvo(); g.nt = 0; g.chuvaT = 0; g._poderes_no_tempo(0.01); T("Chuva", g.nt, 24)
	for l in [1, 2, 3]: liga({tempestade = l}); alvo(); g.raioT = 0; g._poderes_no_tempo(0.001); T("Tempestade %d" % l, g.raioT, 4 - l)
	T("Vigia", 1 - media({vigia = 2}, func(): g.defesa = 50; g.sagrado = 0; g.perde_defesa(1, 0); return 50 - g.defesa), 0.24)
	T("Reforços", media({reforcos = 5}, func(): g.n = 50; g.rf = []; g.total = 1; g._bicho(0, -10, 0, 1); g.fere(1, 2); return g.n - 50, 20000), 0.025, 0.2)
	liga({veterano = 3}); g.ra = 0; g.rn = 50; g.fere(alvo(0, -10, 1), 2); T("Veterano", g.ra * g.cheia, 1.3)
	var q := 0.0; var tt := 0.0
	for i in 150:
		liga({dourado = 3}); g.onda = 0; g.tira_laterais(); g.plano.ondas[0].ev = "nada"; g._poe_laterais(g.plano.ondas[0], "nada", 1.0)
		for p in g.portoes: if not p.alvo: tt += 1; q += 1 if p.v == 5 else 0
	T("Portão dourado", q / tt, 0.6)
	var ch := func(p: Dictionary) -> float: pula(3, 30); vazia(); g.rp = p; g.onda = 2; g.comeca_onda(); return g.mmax[0]
	T("Destino", ch.call({destino = 1}) / ch.call({}), 0.85); liga({sagrado = 1}); g.sagrado = 0; g.onda = 1; g.comeca_onda(); T("Sagrado", g.sagrado, 8)
	# cartas dos heróis: quantos saem, tamanho, tempo e dano
	var esp := func(h: String, p: Dictionary) -> int: liga(p, h); alvo(-2.4, -10); alvo(0, -15); alvo(2.4, -20); g.nt = 0; g.tiroT = -99; g.espT = 0; g.passo(0.001); return g.espec.size()
	for x in [["besteiro", "b_dupla"], ["maga", "m_eco"], ["artilheira", "a_gemea"], ["cacador", "c_dois"]]: T("especial " + x[0], esp.call(x[0], {}), 1, 0); T(x[1] + " 2", esp.call(x[0], {x[1]: 2}), 3, 0)
	esp.call("besteiro", {b_veloz = 2}); T("Mola Nova 2", g.espT, 4, 0.01); var f0: float = 0; liga({}); f0 = g._forca_esp(); liga({b_larga = 2, b_dupla = 1}); T("dano das cartas, 3 níveis", g._forca_esp() / f0, 2.5, 0.01)
	liga({m_frio = 3}, "maga"); var fr := alvo(); g._anda_especial(_explode("maga"), 0); T("Frio Profundo 3", g.mfrio[fr], 5, 0.05); liga({a_brasa = 1}, "artilheira"); fr = alvo(); g._anda_especial(_explode("artilheira"), 0); T("Chão em Brasa", g.mfogo[fr], 3, 0.05)
	var acerta := func(h: String, p: Dictionary, x: float) -> float: liga(p, h); var i := alvo(x); g._anda_especial(_explode(h), 0); return float(g.mhp[i] < 1e9)
	for x in [["maga", {}, 2.4, 1], ["maga", {m_area = 3}, 2.4, 1.6], ["artilheira", {}, 2.7, 1], ["artilheira", {a_area = 2}, 2.7, 1.3]]: T("área %s %s dentro" % [x[0], x[1]], acerta.call(x[0], x[1], x[2] * x[3] * 0.97), 1); T("área %s %s fora" % [x[0], x[1]], acerta.call(x[0], x[1], x[2] * x[3] * 1.03), 0)
	for k in g.D.CARTAS: liga({}, "besteiro"); T("carta %s só para o herói" % k, float(g._opcoes("n").has(k)), float(g.D.CARTAS[k].heroi == "besteiro"))
	# cartas reforçadas: Muralha dá defesa e tropas, Armadura também segura o chefe encostado
	liga({}); g.n = 50; var df: int = g.defesa; g.da_poder("muralha", 2); T("Muralha 2, tropas", g.n - 50, 16, 0); T("Muralha 2, defesa", g.defesa - df, 10, 0)
	var bate := func(p: Dictionary) -> float:
		var tot := 0
		for i in 300: pula(8, 300); g.rp = p; g.lista.clear(); g.mz[0] = g.SZ - g.raio - 1.3; g.catk = 0; g.cmira = 99; var antes: int = g.n; g._passo_chefe(0.01, 1, 0, g.raio, 0); tot += antes - g.n
		return tot / 300.0
	T("Armadura 5, chefe encostado", bate.call({armadura = 5}) / bate.call({}), 0.55, 0.05)
	# chefes: cada golpe tem saída, e o novato encara monstros mais fracos
	for c in g.D.CHEFES:
		for x in [-4.75, -2.0, 0.0, 2.0, 4.75]: for vez in 20: pula(8, 300); g.ctipo = c; g.squadX = x; g.faixa = -1 if x < -3 else 1 if x > 3 else 0; var a = g._mira(); if not g.atinge(a, x, g.raio) or not [-4.75, -2.4, 0.0, 2.4, 4.75].any(func(y): return not g.atinge(a, y, g.raio)): mal += 1; print("ERRADO golpe sem saída ou que não mira: ", c, " ", x)
	g.nova_partida(0, 1, "partida", "besteiro", 0); T("novato", g.dif.vida, g.D.VIDA_NOVATO[0]); g.nova_partida(0, 1, "partida", "besteiro", 3); T("Normal cheio depois de 3 vitórias", g.dif.vida, g.D.DIFS[0].vida); g.nova_partida(1, 1, "partida", "besteiro", 0); T("novato só no Normal", g.dif.vida, g.D.DIFS[1].vida)
	# regras, uma a uma
	for x in [["escudos", 1], ["corredores", 2], ["bombas", 3], ["bombas", 4]]: pula(5, 50, "besteiro", "", x[0]); T("turma %s tem especiais" % x[0], float(Array(g.lista).any(func(i): return g.mtipo[i] == x[1])), 1)
	pula(5, 50, "besteiro", "", "bombas"); var b: int = g.barris[0]; var viz := []; for i in g.lista: if i != b and (g.mx[i] - g.mx[b]) ** 2 + (g.mz[i] - g.mz[b]) ** 2 < 2.7 ** 2: viz.append([i, g.mhp[i]])
	g.fere(b, 99999); T("barril fere em volta", viz.filter(func(a): return g.mhp[a[0]] < a[1]).size(), viz.size(), 0)
	for ct in g.D.CHEFES: for des in [false, true]:
		pula(4, 100); g.ctipo = ct; g.lista.clear(); g.mz[0] = -10; g.cmira = 0; g.passo(1 / 60.0); var a: int = g.n
		if des: g.alvoX = [-4.75, -2.4, 0.0, 2.4, 4.75].filter(func(y): return not g.atinge(g.cav, y, g.raio + 0.2))[0]
		for i in 95: if g.chefe: g.mhp[0] = g.mmax[0]; g.mz[0] = -10; g.passo(1 / 60.0)
		T("golpe avisado %s %s" % [ct, "desviado" if des else "acerta"], float(a - g.n > 5), 0 if des else 1)
	pula(3, 60); var c = g.portoes.filter(func(p): return p.alvo and p.v > 0)[0]; var v: int = c.v; g.alvoX = c.x; for i in g.lista: g.mz[i] = -80
	for i in 300: if c.v == v: g.passo(1 / 60.0)
	T("portão verde cresce com tiro", float(c.v > v), 1)
	pula(3, 2, "besteiro", "", "", "bau", "bau"); var o = g.obst.filter(func(x): return x.pr)[0]; var s := 0; g.alvoX = 0
	while g.obst.has(o) and s < 1200:
		s += 1; g.rf = []; g.n = 2; g.sagrado = 99; g.defesa = 50; for i in g.lista: g.mz[i] = -80
		g.nt = 0; g.tiroT = -99; g.passo(1 / 60.0)
	T("baú tranca em 17 s", s / 60.0, 17); T("baú trancado some", float(g.premio == null), 1)
	for x in [-1.6, 1.6]:
		pula(2, 50); vazia(); g.plano.ondas[1].dupla = ["tropas", "escudo"]; g._fecha_onda(); var d0: int = g.defesa; var n0: int = g.n; g.alvoX = x
		for i in 400: if g.dupla.size(): g.passo(1 / 60.0)
		T("dois prêmios, lado %s" % x, float(g.n > n0) * 10 + float(g.defesa > d0), 10 if x < 0 else 1)
	pula(8, 900); g.modo = "infinito"; vazia(); g.premio = null
	for i in 400: if g.onda < 8: g.rf = []; g.passo(1 / 60.0)
	T("infinito passa da onda 8", g.onda, 8); g.comboN = int(250 * g.cheia); T("combo", g.mult_combo(), 2); g.n = 50; g.perde_tropas(1); T("combo zera", g.comboN, 0)
	pula(4, 77); g.pontos = 5555; g.rp = {fogo = 1}; var m := {}; for k in g.GUARDA: m[k] = g.get(k)
	m = JSON.parse_string(JSON.stringify(m)); g.retoma_partida(m); for i in 120: if g.corre: g.passo(1 / 60.0)
	T("retoma onda, tropas e pontos", g.onda * 1e6 + g.n * 1e4 + g.pontos, 3e6 + 77e4 + 5555, 0); T("retoma poder", g.rp.fogo, 1)
	print("ERROS ", mal); quit()
