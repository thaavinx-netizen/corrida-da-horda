extends RefCounted
# O que fica guardado no aparelho: recordes, gold, visuais, missões, conquistas, ajustes e a partida em andamento.
const D := preload("res://jogo/dados.gd")
const ARQ := "user://progresso.json"
const PAGA_MIS := [80, 120, 160]
const DIF_DIA := 1
var J := D.jogo()
var d := {}
var MISSOES: Dictionary = J.missoes.duplicate()

func _init() -> void:
	MISSOES.habs = ["Elimine {} monstros com o ataque especial", 150, 300] # o botão de habilidade saiu
	var x = JSON.parse_string(FileAccess.get_file_as_string(ARQ)) if FileAccess.file_exists(ARQ) else null
	if not x is Dictionary and FileAccess.file_exists(ARQ + ".bak"): x = JSON.parse_string(FileAccess.get_file_as_string(ARQ + ".bak"))
	d = x if x is Dictionary else {}
	var base := {rec = [0, 0, 0, 0], venceu = [0, 0, 0, 0], jogos = 0, dif = 0, modo = "partida", gold = 0, tem = ["verde", "fAzul"], usa = {cor = "verde", flecha = "fAzul"}, visto = {}, heroi = "besteiro", aj = {}, mis = {}, conq = [], st = {}, top = [], recInf = 0, dia = {}, meio = {}, id = "", nome = "", nomes = {}}
	for k in base: if not d.has(k) or typeof(d[k]) != typeof(base[k]) and not (d[k] is float and base[k] is int): d[k] = base[k]
	for k in ["som", "musica", "vibra"]: if not d.aj.has(k): d.aj[k] = true
	if not d.aj.has("leve"): d.aj.leve = false
	if not D.HEROIS.has(d.heroi): d.heroi = "besteiro"
	if d.id == "": var h := Crypto.new().generate_random_bytes(16).hex_encode(); d.id = "%s-%s-4%s-8%s-%s" % [h.substr(0, 8), h.substr(8, 4), h.substr(13, 3), h.substr(17, 3), h.substr(20, 12)]

func grava() -> void: # escreve ao lado e troca, para nunca ficar pela metade
	var a := FileAccess.open(ARQ + ".novo", FileAccess.WRITE); if not a: return
	a.store_string(JSON.stringify(d)); a.close(); if FileAccess.file_exists(ARQ): DirAccess.rename_absolute(ARQ, ARQ + ".bak")
	DirAccess.rename_absolute(ARQ + ".novo", ARQ)

func nome_de(h: String) -> String: return d.nomes[h] if d.nomes.get(h, "") else D.HEROIS[h].nome if D.HEROIS.has(h) else "" # o que o jogador escolheu, ou o tipo
func aberta(i: int) -> bool: return i == 0 or d.venceu[i - 1] > 0
func maior() -> float: return d.rec.max()
static func sem_dia(dia: String) -> int:
	var h := 2166136261
	for c in ("playhordex" + dia).to_utf8_buffer(): h = ((h ^ c) * 16777619) & 0xFFFFFFFF
	return h
func do_dia() -> Dictionary: var s := sem_dia(D.dia()); var P := D.Plano.new(s); return {s = s, heroi = D.HEROIS.keys()[D.Sorteador.new(s ^ 77).ate(4)], mod = D.MODIF[P.mod], cen = D.CENARIOS[P.cen]}
func missoes() -> Array:
	var h := D.dia(); if d.mis.get("d", "") == h: return d.mis.L
	var r := D.Sorteador.new(sem_dia(h) ^ 0x51ab); var ks := MISSOES.keys(); var L := []
	while L.size() < 3: var k: String = ks.pop_at(r.ate(ks.size())); var M: Array = MISSOES[k]; L.append({k = k, m = M[1 + r.ate(M.size() - 1)], v = 0, ok = false})
	d.mis = {d = h, L = L}; grava(); return L
func valor_conq(k: String) -> float:
	match k:
		"primeira", "massacre": return d.st.get("abates", 0)
		"vencedor": return d.st.get("vitorias", 0)
		"chefes25": return d.st.get("chefes", 0)
		"combo1000": return d.st.get("combo", 0)
		"intocavel": return d.st.get("semPerder", 0)
		"pesadelo": return d.venceu[2]
		"inferno": return d.venceu[3]
		"infinito15": return d.st.get("ondaInf", 0)
		"combos": return J.combos.keys().filter(func(c): return d.visto.has("c_" + c)).size()
		"diarios": return d.st.get("dias", 0)
		"herois": return d.st.get("venceuCom", {}).keys().filter(func(h): return D.HEROIS.has(h)).size()
	return 0
func _confere_conq() -> Array:
	var L := []
	for k in J.conquistas:
		var C: Dictionary = J.conquistas[k]; if d.conq.has(k) or valor_conq(k) < C.m: continue
		d.conq.append(k); L.append(k); if C.x: d.tem.append(C.x)
		else: d.gold += C.g
	return L

func fim_da_partida(r) -> void: # soma tudo e completa o resumo da partida
	var R: Dictionary = r.resumo; var S: Dictionary = d.st; var hoje := D.dia(); var ondas: int = D.ONDAS if R.venceu else maxi(0, r.onda); d.meio = {}; r.rf = []; r.ro = []; d.jogos += 1
	var soma := func(k: String, v: float) -> void: S[k] = S.get(k, 0) + v
	var maximo := func(k: String, v: float) -> void: S[k] = maxf(S.get(k, 0), v)
	var p0 := D.patente(maior()); var antes := 0.0; var abriu := ""
	if r.modo == "partida":
		antes = d.rec[r.nd]; d.rec[r.nd] = maxf(antes, r.pontos)
		if R.venceu: if not d.venceu[r.nd] and r.nd < 3: abriu = D.DIFS[r.nd + 1].nome
		if R.venceu: d.venceu[r.nd] += 1
	elif r.modo == "infinito": antes = d.recInf; d.recInf = maxf(antes, r.pontos); maximo.call("ondaInf", r.onda + 1)
	else:
		var jogou: bool = d.dia.get("d", "") == hoje; antes = d.dia.p if jogou else 0.0; if not jogou: soma.call("dias", 1)
		d.dia = {d = hoje, p = maxf(antes, r.pontos)}
	soma.call("abates", r.abates); soma.call("chefes", r.chefesMortos); maximo.call("combo", r.maiorCombo)
	if R.venceu: soma.call("vitorias", 1); if r.semPerder: soma.call("semPerder", 1)
	if R.venceu: var c: Dictionary = S.get("venceuCom", {}); c[r.heroi] = 1; S.venceuCom = c
	var gold := int(r.pontos / (1000 if r.modo == "infinito" else 600)) * (2 if r.plano.mod == "ouro" else 1); d.gold += gold; var novas := []
	var fez := {abates = r.abates, vitorias = int(R.venceu), chefes = r.chefesMortos, quebrados = r.quebrados, portoes = r.portoesPegos, perfeitas = r.perfeitas, habs = r.espMortes, diario = int(r.modo == "diario"), ondas = ondas}
	var L := missoes()
	for i in L.size():
		var q: Dictionary = L[i]; if q.ok: continue
		q.v = maxf(q.v, r.maiorCombo) if q.k == "combo" else q.v + fez.get(q.k, 0); if q.v >= q.m: q.ok = true; d.gold += PAGA_MIS[i]; novas.append("Missão cumprida: +%d de gold" % PAGA_MIS[i])
	for k in _confere_conq(): var C: Dictionary = J.conquistas[k]; novas.append("Conquista: %s (%s)" % [C.t, J.visuais[C.x].t + " liberado" if C.x else "+%d de gold" % C.g])
	if r.pontos > 0: d.top.append({p = r.pontos, m = r.modo, d = r.nd, h = r.heroi, o = 0 if R.venceu else r.onda + 1, t = hoje}); d.top.sort_custom(func(a, b): return a.p > b.p); d.top.resize(mini(10, d.top.size()))
	var p1 := D.patente(maior()); if abriu: novas.push_front(abriu + " liberado")
	if p0 != p1: novas.push_front("Você agora é " + p1)
	R.merge({pontos = r.pontos, gold = gold, recorde = r.pontos > antes, antes = antes, patente = p1, novas = novas}, true); grava()
