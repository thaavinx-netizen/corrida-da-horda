extends RefCounted
# Números do equilíbrio, copiados de site/play/regras.js. Poderes, visuais e conquistas vêm de dados/jogo.json (ferramentas/exporta_dados.cjs).
const ONDAS := 8
const DEFESA := 20
const CADENCIA := 0.42
const VEL := 2.1
const QTD := [80.0, 170.0, 260.0, 300.0, 430.0, 540.0, 660.0, 520.0]
const VIDA := [1.0, 1.4, 2.8, 5.4, 9.5, 16.0, 25.0, 36.0]
const OBST := [26.0, 75.0, 190.0, 400.0, 800.0, 1400.0, 2300.0, 3800.0]
const TROPAS := [8.0, 10.0, 14.0, 18.0, 22.0, 28.0, 34.0, 40.0]
const CHEFE := [1200.0, 23000.0]
const RAMPA := [0.0, 0.3, 0.5, 0.65, 0.8, 0.9, 1.0, 1.0]
const DIFS := [
	{nome = "Normal", d = "Para aprender", cor = "2b8a3e", vida = 0.95, qtd = 1.0, vel = 1.0, pts = 1.0, luz = Vector3(0, 0, 0)},
	{nome = "Difícil", d = "Mais forte", cor = "2f7bff", vida = 1.07, qtd = 1.1, vel = 1.05, pts = 1.5, luz = Vector3(0.02, 0.05, 0.2)},
	{nome = "Pesadelo", d = "Erro custa caro", cor = "7a2ff0", vida = 1.72, qtd = 1.2, vel = 1.1, pts = 2.2, luz = Vector3(0.14, 0.02, 0.26)},
	{nome = "Inferno", d = "Só os melhores", cor = "d7263d", vida = 2.05, qtd = 1.3, vel = 1.15, pts = 3.0, luz = Vector3(0.32, 0.02, 0.02)},
]
const PATENTES := [[0, "Recruta"], [20000, "Bronze"], [70000, "Prata"], [120000, "Ouro"], [180000, "Platina"], [260000, "Diamante"], [360000, "Lenda"]]
# Aprovado por Gustavo (24/12): tiro básico igual para todos; a diferença é um ataque especial, pequeno, que sai sozinho a cada `cada` segundos.
const HEROIS := {
	besteiro = {nome = "Besteiro", hab = "Flecha perfurante", d = "Uma flecha gigante atravessa a fila inteira", cada = 6.0, som = "tiro_besteiro"},
	maga = {nome = "Mago", hab = "Explosão de gelo", d = "Deixa um grupo lento por 2 segundos", cada = 8.0, som = "tiro_maga"},
	artilheira = {nome = "Artilheira", hab = "Bomba de morteiro", d = "Explode onde há mais monstros", cada = 9.0, som = "tiro_barbaro"},
	cacador = {nome = "Caçador", hab = "Bumerangue gigante", d = "Varre a pista na ida e na volta", cada = 7.0, som = "tiro_cavaleiro"},
}
# força do especial: vidas de monstro comum da onda + parte do exército
const ESPECIAL := {besteiro = Vector2(1.5, 0.3), maga = Vector2(2.8, 0.56), artilheira = Vector2(5.2, 1.3), cacador = Vector2(0.94, 0.16)}
# cartas de cada herói, que mudam o ataque especial dele. Cada nível também soma CARTA_DANO de dano ao especial. Só aparecem para quem está jogando com ele.
const CARTA_DANO := 0.5
const CARTAS := {
	b_dupla = {heroi = "besteiro", t = "Flecha Dupla", d = "Flechas gigantes a mais em cada disparo", v = 1, ic = "dupla", txt = ["+1, dano +50%", "+2, dano +100%"]},
	b_larga = {heroi = "besteiro", t = "Flecha Larga", d = "Largura da flecha gigante", v = 40, ic = "larga", txt = ["+40%, dano +50%", "+80%, dano +100%", "+120%, dano +150%"]},
	b_veloz = {heroi = "besteiro", t = "Mola Nova", d = "Tempo entre as flechas gigantes", v = 1, ic = "maos", txt = ["−1 s, dano +50%", "−2 s, dano +100%", "−3 s, dano +150%"]},
	m_area = {heroi = "maga", t = "Gelo Maior", d = "Tamanho da explosão de gelo", v = 20, ic = "gelo", txt = ["+20%, dano +50%", "+40%, dano +100%", "+60%, dano +150%"]},
	m_frio = {heroi = "maga", t = "Frio Profundo", d = "Tempo que o grupo fica lento", v = 1, ic = "lama", txt = ["+1 s, dano +50%", "+2 s, dano +100%", "+3 s, dano +150%"]},
	m_eco = {heroi = "maga", t = "Eco de Gelo", d = "Explosões de gelo a mais, em outros grupos", v = 1, ic = "explode", txt = ["+1, dano +50%", "+2, dano +100%"]},
	a_gemea = {heroi = "artilheira", t = "Bomba Gêmea", d = "Bombas a mais em cada disparo", v = 1, ic = "dupla", txt = ["+1, dano +50%", "+2, dano +100%"]},
	a_area = {heroi = "artilheira", t = "Pólvora Extra", d = "Tamanho da explosão da bomba", v = 15, ic = "explode", txt = ["+15%, dano +50%", "+30%, dano +100%", "+45%, dano +150%"]},
	a_brasa = {heroi = "artilheira", t = "Chão em Brasa", d = "Quem sobrevive à bomba pega fogo por 3 s", v = 1, ic = "fogo", txt = ["dano +50%"]},
	c_dois = {heroi = "cacador", t = "Dois Bumerangues", d = "Bumerangues a mais, vindos do outro lado", v = 1, ic = "dupla", txt = ["+1, dano +50%", "+2, dano +100%"]},
	c_volta = {heroi = "cacador", t = "Volta Extra", d = "Idas e voltas a mais", v = 1, ic = "ricochete", txt = ["+1, dano +50%", "+2, dano +100%"]},
	c_corte = {heroi = "cacador", t = "Lâmina Afiada", d = "Dano extra do bumerangue em elites e chefes", v = 60, ic = "elites", txt = ["+60%, dano +50%", "+120%, dano +100%", "+180%, dano +150%"]},
}
const CHEFES := {
	orc = {nome = "Orc chefão", d = "saia da marca vermelha", h = 1.0}, golem = {nome = "Golem de pedra", d = "fuja das pedras que caem", h = 0.95}, dragao = {nome = "Dragão", d = "saia do fogo", h = 1.08},
}
const FARDAS := [[40, "Capas!"], [100, "Armaduras!"], [200, "Tropa dourada!"]] # a partir de quantos soldados o visual do exército muda. Não muda a força.
const CHEIA := 1.5 # a horda tem 1,5 vez mais monstros, cada um com menos vida e valendo menos
const VIDA_NOVATO := [0.6, 0.7, 0.82] # vida dos monstros no Normal conforme as vitórias nele: a dificuldade cheia chega depois da terceira
const SOCO_NOVATO := [0.4, 0.55, 0.8] # força dos golpes do chefe nas mesmas partidas
const ALIADOS := {mago = "Mago", canhao = "Canhão"}
const MODIF := {
	neblina = {t = "Neblina", d = "Você enxerga menos longe", pts = 1.1}, veloz = {t = "Horda veloz", d = "Todos andam 10% mais rápido", pts = 1.2}, gigantes = {t = "Gigantes", d = "Uma elite a mais por onda", pts = 1.2},
	ouro = {t = "Febre do ouro", d = "Gold em dobro", pts = 1.0}, arsenal = {t = "Arsenal", d = "Você começa com um poder especial", pts = 0.9}, escassez = {t = "Escassez", d = "Menos portões de tropas", pts = 1.25},
}
const EVENTOS := {nada = ["", ""], corrida = ["Corrida!", "eles vêm mais rápido"], elites = ["Elites!", "a linha de frente é dura"], muralha = ["Muralha!", "guerreiros na frente"], fartura = ["Fartura!", "portões valem +2"], tronco = ["Caminho fechado!", "quebre o tronco dos portões"]}
const TURMAS := {escudos = "escudeiros protegem os de trás", corredores = "corredores furam a horda", bombas = "bombardeiros explodem ao morrer"}
# tons: [saturação x, brilho x, matiz], só nos verdes das figuras
const CENARIOS := { # a ordem entra no sorteio da partida; flocos: cor e metros por segundo para cima
	campo = {t = "Floresta", chao = "86cf4c", nevoa = "a5dc7a", ceu = ["1f86ff", "5cc2ff", "c9f2ff"]},
	neve = {t = "Neve", chao = "f1f6ff", nevoa = "dcecff", ceu = ["3f8fe8", "8cc8f8", "e8f7ff"], flocos = ["ffffff", -1.6]},
	deserto = {t = "Deserto", chao = "f6cf7e", nevoa = "ffd894", ceu = ["ff9a4a", "ffc46e", "ffe9b0"]},
	vulcao = {t = "Vulcão", chao = "4a3a52", nevoa = "7a3242", ceu = ["2b1238", "7a1f3c", "ff7a3a"], flocos = ["ffb04a", 1.3]},
}
const TIPO_V := [1.0, 1.0, 1.6, 2.4] # vida do goblin, esqueleto, xamã e ciclope em relação à onda
const TIPO_H := [1.2, 1.25, 1.35, 1.45]
const RARO := [{t = "", n = 1}, {t = "Raro", n = 2}, {t = "Lendário", n = 3}]
const A_CADA := 4 # a cada 4 níveis, a escolha é entre especiais

# cartas que os robôs mostraram fracas demais: valor por nível no lugar do que está em jogo.json
const MURALHA_TROPAS := 8
const FORTES := {
	emboscada = {v = 45, txt = ["+45%", "+90%", "+135%", "+180%", "+225%"]},
	elites = {v = 55, txt = ["+55%", "+110%", "+165%", "+220%", "+275%"]},
	perfura = {v = 20, txt = ["+20%", "+40%", "+60%", "+80%", "+100%"]},
	dourado = {v = 20, txt = ["+20%", "+40%", "+60%"]},
	fenix = {v = 45, txt = ["45", "90", "135"]},
	armadura = {v = 18, d = "Chance de não perder tropa ao encostar. Com o chefe, vale a metade", txt = ["+18%", "+36%", "+54%", "+72%", "+90%"]},
	muralha = {d = "Defesa e tropas na hora", txt = ["+5 e 8 tropas", "+10 e 16 tropas", "+15 e 24 tropas", "+20 e 32 tropas", "+25 e 40 tropas"]},
}
static var _j := {}
static func jogo() -> Dictionary:
	if _j.is_empty():
		_j = JSON.parse_string(FileAccess.get_file_as_string("res://jogo/dados/jogo.json")); _j.cores.heroi = "#b3247a"
		var R: Dictionary = _j.poderes.reforcos; R.v = 0.5; R.txt = ["+0,5%", "+1%", "+1,5%", "+2%", "+2,5%"] # com a horda maior há mais abates
		for k in FORTES: _j.poderes[k].merge(FORTES[k], true)
		for k in CARTAS: var C: Dictionary = CARTAS[k].duplicate(); C.merge({g = "heroi", ja = false, pede = "", teto = C.txt.size()}); _j.poderes[k] = C
	return _j
static func alem(L: Array, o: int, x: float) -> float: return L[o] if o < ONDAS else L[ONDAS - 1] * pow(x, o - ONDAS + 1) # modo infinito: continua crescendo
static func qtd_de(o: int) -> float: return minf(720, alem(QTD, o, 1.07) + (100 if o >= ONDAS else 0))
static func eh_chefe(o: int) -> bool: return o % 4 == 3
static func eh_final(o: int) -> bool: return o % 8 == 7
static func vida_chefe(o: int) -> float: return CHEFE[o >> 2] if o < ONDAS else CHEFE[1] * pow(1.28, o - ONDAS + 1)
static func pesa(v: float, o: int) -> float: return 1 + (v - 1) * RAMPA[clampi(o, 0, 7)] # a dificuldade entra aos poucos
static func abates_para(n: int) -> int: return 28 + 27 * n
static func patente(p: float) -> String:
	var r := ""
	for x in PATENTES: if p >= x[0]: r = x[1]
	return r
static func num(v: float) -> String: # 12345 vira 12.345
	var s := str(absi(roundi(v))); var r := ""
	while s.length() > 3: r = "." + s.right(3) + r; s = s.left(-3)
	return ("-" if v <= -0.5 else "") + s + r
static func dec(v: float, casas := 1) -> String: return String.num(v, casas).replace(".", ",")
static func relogio(s: float) -> String: return "%d:%02d" % [int(s / 60), int(fmod(s, 60))]
static func dia() -> String: return Time.get_datetime_string_from_unix_time(int(Time.get_unix_time_from_system()) - 3 * 3600).left(10) # vira à meia-noite de Brasília

# ---------- sorteio com semente: igual ao do jogo atual, número por número ----------
class Sorteador extends RefCounted:
	var s: int
	func _init(semente: int) -> void: s = semente & 0xFFFFFFFF
	func r() -> float:
		s = (s + 0x6D2B79F5) & 0xFFFFFFFF
		var x := ((s ^ (s >> 15)) * (1 | s)) & 0xFFFFFFFF
		x = ((x + (((x ^ (x >> 7)) * (61 | x)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ x
		return float(x ^ (x >> 14)) / 4294967296.0
	func ate(n: int) -> int: return int(r() * n)
	func mix(L: Array) -> Array:
		for i in range(L.size() - 1, 0, -1): var j := ate(i + 1); var a = L[i]; L[i] = L[j]; L[j] = a
		return L

# Tudo que muda o equilíbrio sai de um saco com o mesmo conteúdo em toda partida: só a ordem é sorteada.
class Plano extends RefCounted:
	var sorte: Sorteador; var mod: String; var cen: String; var ondas := []; var chefes: Array
	func _init(sem: int) -> void:
		sorte = Sorteador.new(sem); mod = sorte.mix(MODIF.keys())[0]; cen = sorte.mix(CENARIOS.keys())[0]; chefes = Sorteador.new(sem ^ 0x7c4e).mix(CHEFES.keys()); garante(0)
	func garante(i: int) -> void: while ondas.size() <= i: _bloco()
	func _bloco() -> void: # 8 ondas por bloco; no infinito, os blocos se repetem com outra ordem
		var m := sorte.mix; var ev: Array = m.call(["corrida", "elites", "muralha", "fartura", "tronco"]); var pr: Array = m.call(["poder", "bau", "escudo", "aliado", "tropas", "bau"]); var formas: Array = m.call(["tronco", "rocha", "barricada"])
		var lados: Array = m.call([1, 1, 1, -1, -1, -1, -1]); var tu: Array = m.call(["escudos", "escudos", "corredores", "corredores", "bombas", "bombas"]); var al: Array = m.call(ALIADOS.keys()); var mi: Array = m.call([1, 1, 1, 0, 0, 0, 0]); var du: Array = m.call([["tropas", "poder"], ["aliado", "escudo"], ["tropas", "aliado"]])
		for i in ONDAS:
			var p: String = "tropas" if i == 0 or i == 7 else pr.pop_back()
			var o := {ev = "nada" if i in [0, 3, 7] else ev.pop_back(), premio = p, lado = lados.pop_back() if i else -1, forma = "bau" if p == "bau" else "gaiola" if p == "aliado" else formas[i % 3], ali = al[i % 2]}
			o.turma = "" if i == 0 else tu.pop_back() if tu.size() else "escudos"; o.misterio = mi.pop_back() if i else 0; o.sorte = sorte.r(); o.dupla = du.pop_back() if i in [1, 3, 5] else []; o.ali2 = al[(i + 1) % 2]; ondas.append(o)
