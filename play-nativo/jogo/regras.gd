extends RefCounted
# Regras da partida, sem desenho: porte de site/play/regras.js e poderes.js. Quem desenha entra em `v` (partida.gd); sem ele, é simulação.
# Monstros ficam em listas por característica (mx, mz, ...), para a conta ser rápida. O número 0 é sempre o chefe.
const D := preload("res://jogo/dados.gd")
const MEIO := 3.0
const LADO := 4.75
const SZ := 2.0
const CORRE := 9.0
const MAXN := 999
const MAXT := 700
const MAXU := 60
const MAXM := 1900
const FUSAO_V := [100, 10, 1]
const FUSAO_H := [2.9, 2.0, 1.3]
const VERM := Color("ff3d5a")
const AZUL := Color("2f7bff")
const AMAR := Color("ffd23f")
const BRAN := Color("ffffff")
const MADE := Color("8a5a34")
enum { COMUM, ESCUDO, CORRE_, BOMBA, BARRIL }
enum { A_COMUM, A_ELITE, A_CHEFE, A_OBST }
enum { NADA, QUEIMA, CONGELA }

class Painel extends RefCounted: # portões e prêmios
	var x := 0.0; var y := 0.85; var z := 0.0; var v := 0; var tipo := ""; var alvo := false; var teto := 0; var carga := 0.0; var pop := 0.0; var solto := false; var ali := ""; var txt := ""; var cor := ""; var no = null
class Obstaculo extends RefCounted:
	var x := 0.0; var z := 0.0; var hp := 0.0; var total := 0.0; var pr: Painel = null; var forma := ""; var treme := 0.0; var prazo := 0.0; var cor := Color.WHITE; var no = null
class Aviso extends RefCounted: # golpe do chefe, marcado no chão
	var tipo := "marca"; var xs := []; var x := 0.0; var r := 2.0; var faixa := false; var lado := 0; var t := 0.0; var t0 := 0.0

var v = null
var J := D.jogo()
var PODERES: Dictionary = J.poderes
var COMBOS: Dictionary = J.combos

var estado := "menu"
var modo := "partida"
var dif: Dictionary = D.DIFS[0]
var nd := 0
var novato := false # ainda não venceu o Normal: monstros com menos vida
var cheia := D.CHEIA # vira 1 no "menos efeitos" e em celular que não acompanha
var heroi := "besteiro"
var semente := 0
var plano: D.Plano
var modif: Dictionary = D.MODIF.ouro
var onda := -1
var corre := 0.0
var limpaT := 0.0
var tempo := 0.0
var t := 0.0
var pausado := false
var n := 1
var defesa := D.DEFESA
var squadX := 0.0
var alvoX := 0.0
var faixa := 0
var tiroT := 0.0
var pontos := 0.0
var abates := 0
var maxTropas := 1
var hpOnda := 1.0
var hpDano := 1.0
var sagrado := 0
var fenix := false
var furiaT := 0.0
var raioT := 0.0
var chuvaT := 0.0
var espT := 0.0 # segundos até o próximo especial
var especiais := 0 # quantos já saíram
var espMortes := 0
var danoTudo := 0.0
var perigo := 0.0
var lento := 0.0
var ritmo := 1.0
var comboN := 0
var comboT := 0.0
var maiorCombo := 0
var perdeuOnda := false
var semPerder := true
var perfeitas := 0
var chefesMortos := 0
var quebrados := 0
var portoesPegos := 0
var dano := {}
var aliados := {mago = 0, lanceiro = 0, canhao = 0}
var aliT := {mago = 2.0, lanceiro = 1.0, canhao = 3.0}
var aliF := {mago = 0.0, lanceiro = 0.0, canhao = 0.0}
var estreita := false
var voltas := 0 # quantas vezes esta partida já foi retomada
var retomada := false # a onda retomada não dá de novo os bônus de começo de onda
var resumo := {}

# ---------- monstros ----------
var mx := PackedFloat32Array()
var mz := PackedFloat32Array()
var mhp := PackedFloat64Array()
var mmax := PackedFloat64Array()
var mflash := PackedFloat32Array()
var mfrio := PackedFloat32Array()
var mdesc := PackedFloat32Array()
var mfogo := PackedFloat32Array()
var mv := PackedFloat32Array()
var mk := PackedInt32Array()
var mtipo := PackedInt32Array()
var melite := PackedByteArray()
var mpast := PackedByteArray()
var mfx := PackedByteArray() # tem brilho, gelo ou fogo correndo
var mult := PackedInt32Array() # último tiro que acertou
var lista := PackedInt32Array() # os vivos
var total := 1 # próximo número livre
var elites := PackedInt32Array()
var barris := PackedInt32Array()
var atacam := PackedInt32Array() # perto o bastante para bater
var frenteZ := -99.0 # o monstro mais adiantado que um tiro pode acertar

# ---------- chefe ----------
var chefe := false
var cfinal := false
var ctipo := "orc"
var brasas := [] # fogo do dragão que ficou no chão: [x, meia largura, segundos, até o próximo dano]
var catk := 0.0
var cmorre := 0.0
var cmira := 0.0
var cav: Aviso = null
var cbate := false

var portoes: Array[Painel] = []
var obst: Array[Obstaculo] = []
var premio: Painel = null
var dupla: Array[Painel] = []

func _init() -> void:
	for a in [mx, mz, mhp, mmax, mflash, mfrio, mdesc, mfogo, mv, mk, mtipo, melite, mpast, mfx, mult, prox]: a.resize(MAXM)
	grade.resize(GX * GZ)
	for a in [ux, uz, uh, ug, px, pz]: a.resize(MAXU)
	for a in [tx, ty, tz, tvx, tvz, tvida, tf, tid, tpulos, tleque, talvo, tcor]: a.resize(MAXT)

static func rnd(a: float, b: float) -> float: return randf_range(a, b)
static func inteiro(q: float) -> int: return int(q) + (1 if randf() < fmod(q, 1.0) else 0)
func mult_combo() -> float: return 1 + minf(1, comboN / (250.0 * cheia))
func pontua(q: float) -> void: pontos += q * dif.pts * modif.pts * (1.25 if rp.has("ganancia") else 1.0)
func som(k: String) -> void: if v: v.som(k)
func vibra(ms: int) -> void: if v: v.vibra(ms)
func treme(q: float) -> void: if v: v.shake = maxf(v.shake, q)
func texto(s: String, x: float, y: float, z: float, cor: String, cls := "") -> void: if v: v.texto(s, x, y, z, cor, cls)
func burst(x: float, y: float, z: float, c: Color, k: int, forca := 1.0) -> void: if v: v.burst(x, y, z, c, k, forca)
func sfx(k: String, x: float, y: float, z: float, s := 1.0, vida := 0.35, vy := 0.0, cresce := 0.6) -> void: if v: v.sfx(k, x, y, z, s, vida, vy, cresce)
func altura(i: int) -> float: return D.TIPO_H[mk[i]] * (1.9 if melite[i] else 1.0)
func cara(i: int) -> int: return 7 if melite[i] else mk[i] if mtipo[i] == COMUM else 3 + mtipo[i]

func nova_partida(d: int, sem := -1, m := "partida", h := "besteiro", nov := false) -> void:
	novato = nov and d == 0 and m == "partida"; nd = d; dif = D.DIFS[d]; if novato: dif = dif.duplicate(); dif.vida = D.VIDA_NOVATO
	modo = m; heroi = h; semente = sem if sem >= 0 else randi(); plano = D.Plano.new(semente); modif = D.MODIF[plano.mod]; limpa_cena(); zera_poderes()
	n = 1; defesa = D.DEFESA; squadX = 0; alvoX = 0; faixa = 0; tiroT = 0; pontos = 0; abates = 0; tempo = 0; maxTropas = 1; sagrado = 0; fenix = false; furiaT = 0; lento = 0; raioT = 1; chuvaT = 4; onda = -1; corre = 0.8; limpaT = 0; ritmo = 1; pausado = false; perigo = 0
	espT = D.HEROIS[h].cada; especiais = 0; espMortes = 0; danoTudo = 0; comboN = 0; comboT = 0; maiorCombo = 0; perfeitas = 0; chefesMortos = 0; quebrados = 0; portoesPegos = 0; perdeuOnda = false; semPerder = true; dano = {}; aliados = {mago = 0, lanceiro = 0, canhao = 0}; aliT = {mago = 2.0, lanceiro = 1.0, canhao = 3.0}; aliF = {mago = 0.0, lanceiro = 0.0, canhao = 0.0}; estreita = false; retomada = false; resumo = {}
	uz.fill(SZ); ux.fill(0); uh.fill(0); ug.fill(0)
	if plano.mod == "arsenal": rf.append("e")
	formacao(); estado = "jogo"

# guarda o começo de cada onda, para continuar se o app fechar
const GUARDA := ["novato", "voltas", "nd", "modo", "heroi", "semente", "onda", "n", "defesa", "pontos", "abates", "tempo", "maxTropas", "fenix", "espMortes", "maiorCombo", "semPerder", "perfeitas", "chefesMortos", "quebrados", "portoesPegos", "dano", "aliados", "estreita", "rn", "ra", "rp", "rf", "ro", "rc", "rban", "rtroca", "rbane"]
func guarda_partida() -> void:
	if not v: return
	var m := {dia = D.dia()}
	for k in GUARDA: var x = get(k); m[k] = x.duplicate(true) if x is Dictionary or x is Array else x
	v.guarda(m)
func retoma_partida(m: Dictionary) -> void:
	nova_partida(int(m.nd), int(m.semente), m.modo, m.heroi, m.get("novato", false))
	for k in GUARDA:
		if k in ["novato", "nd", "modo", "heroi", "semente"] or not m.has(k): continue
		var a = get(k); var x = m[k] # o arquivo guarda todo número com vírgula: volta para o tipo de cada um
		if a is int: set(k, int(x))
		elif a is Array: a.assign(x)
		elif a is Dictionary: set(k, x.duplicate(true))
		else: set(k, x)
	for k in rp: rp[k] = int(rp[k])
	for o in ro: o.r = int(o.r)
	for k in aliados: aliados[k] = int(aliados[k])
	onda -= 1; retomada = true; formacao(); corre = 1.6

func solta(p: Painel) -> void:
	if p and p.no: v.larga(p.no); p.no = null
func solta_obst(o: Obstaculo) -> void:
	if o.no: o.no.queue_free(); o.no = null
func limpa_cena() -> void:
	lista.clear(); elites.clear(); barris.clear(); atacam.clear(); total = 1; nt = 0; chefe = false; cav = null; brasas.clear(); mhp[0] = 0; frenteZ = -99; tira_laterais(); _solta_dupla(); grade.fill(-1); largos.clear(); fila.clear()
	for e in espec: if e.no: v.larga_especial(e)
	espec.clear(); if v: v.limpa()
func _solta_dupla() -> void:
	for p in dupla: solta(p)
	dupla.clear()
func tira_laterais() -> void:
	for p in portoes: solta(p)
	for o in obst: solta_obst(o)
	portoes.clear(); obst.clear(); solta(premio); premio = null

func _bicho(x: float, z: float, k: int, hp: float, tipo := COMUM, vel := 1.0, elite := false) -> void:
	if total >= MAXM: return
	var i := total; total += 1; mx[i] = x; mz[i] = z; mk[i] = k; mhp[i] = hp; mmax[i] = hp; mv[i] = vel; mtipo[i] = tipo; melite[i] = 1 if elite else 0
	mflash[i] = 0; mfrio[i] = 0; mdesc[i] = 0; mfogo[i] = 0; mpast[i] = 0; mfx[i] = 0; mult[i] = 0; lista.append(i)
	if elite: elites.append(i)
	if tipo == BARRIL: barris.append(i)

func comeca_onda() -> void:
	onda += 1; limpaT = 0; perdeuOnda = false; plano.garante(onda); var P: Dictionary = plano.ondas[onda]; var ev: String = P.ev; var fv := D.pesa(dif.vida, onda); var hp := D.alem(D.VIDA, onda, 1.4) * fv; hpOnda = hp
	hpDano = hp if onda < D.ONDAS else D.VIDA[-1] * pow(1.15, onda - D.ONDAS + 1) * fv # no infinito, explosões e fogo crescem menos que a vida
	if not retomada:
		sagrado = maxi(sagrado, int(pw("sagrado")))
		if tem("legiao"): ganha_tropas(4)
		if tem("fortaleza"): defesa += 2
	retomada = false; guarda_partida()
	for i in lista: some(i)
	lista.clear(); elites.clear(); barris.clear(); atacam.clear(); total = 1
	for i in range(nt - 1, -1, -1): if talvo[i] >= 0: _tira_tiro(i) # tiros do céu miravam a onda passada
	var qtd := roundi(cheia * D.qtd_de(onda) * D.pesa(dif.qtd, onda) * (0.72 if ev == "corrida" else 0.7 if ev == "elites" else 1.15 if ev == "fartura" else 1.0)); var nE := (1 if onda else 0) + (3 if ev == "elites" else 0) + (1 if onda > 4 else 0) + (1 if onda and plano.mod == "gigantes" else 0)
	var cheio := 0.7 if onda < 1 else 0.88 if onda < 3 else 0.97; var muita := cheia > 1.2; var cols := (12 if onda < 1 else 15) if muita else 10 if onda < 1 else 12; var pc := 0.39 if muita else 0.5; var pl := 0.46 if muita else 0.56; var lx := (cols - 1) / 2.0 * pc; var fundo := qtd / cols / cheio * pl; var z0 := -38.0
	var ez := -INF
	if D.eh_chefe(onda):
		cfinal = D.eh_final(onda); ez = z0 - (9 if cfinal else 6)
	# lugares reservados: elites e a turma da onda. [x, z, raio², tipo, corpo, vida, velocidade]
	var els := []
	for j in nE: els.append([rnd(-1.6, 1.6), z0 - (1 + j * 3.0 if ev == "elites" else fundo * (j + 0.6) / nE), 1.3, -1, 3, 0.0, 1.0])
	var q := 2 + int(onda * 0.7)
	if P.turma == "escudos": for j in mini(q, 6): els.append([rnd(-2.3, 2.3), z0 + 0.7 - j * 2.2, 0.8, ESCUDO, 3, 7.0, 1.0])
	if P.turma == "corredores": for j in q * 2: els.append([rnd(-2.5, 2.5), z0 - 8 - rnd(0, fundo), 0.2, CORRE_, 1, 2.0, 2.3])
	if P.turma == "bombas": for j in q * 2: els.append([rnd(-2.4, 2.4), z0 - rnd(1, fundo), 0.4, BOMBA, 2, 2.2, 1.0])
	if onda > 1: for j in 2 + (1 if onda > 4 else 0): els.append([rnd(-2, 2), z0 - 1.5 - fundo * (j + rnd(0, 0.6)) / 3, 0.7, BARRIL, 0, 4.0, 1.0])
	var feitos := 0; var l := 0; var o := mini(8, onda); var p1 := 0.93 - o * 0.035; var p2 := 0.96 - o * 0.015
	while feitos < qtd:
		var chance := cheio * (0.4 + l * 0.2) if l < 3 and ev != "muralha" else cheio; var zl := z0 - l * pl; var ali := []
		for e in els: if absf(e[1] - zl) < 1.4: ali.append(e) # só os lugares desta fileira
		for c in cols:
			if feitos >= qtd: break
			if randf() > chance: continue
			var x := -lx + c * pc + rnd(-0.1, 0.1); var z := zl + rnd(-0.13, 0.13); var livre := true
			for e in ali: if (e[0] - x) ** 2 + (e[1] - z) ** 2 < e[2]: livre = false; break
			if not livre: continue
			var u := randf(); var k := 3 if ev == "muralha" and l < 3 else 0 if u < 0.5 else 1 if u < p1 else 2 if u < p2 or onda < 2 else 3
			feitos += 1
			if ez > -INF and x * x + (z - ez) ** 2 <= 4: continue # abre espaço para o chefe
			_bicho(x, z, k, hp * D.TIPO_V[k] / cheia)
		l += 1
	for e in els:
		if ez > -INF and e[0] ** 2 + (e[1] - ez) ** 2 <= 4 and e[3] >= 0: continue
		if e[3] < 0: _bicho(e[0], e[1], 3, roundf(30 * hp), COMUM, 1.0, true)
		else: _bicho(e[0], e[1], e[4], hp * e[5], e[3], e[6])
	if D.eh_chefe(onda):
		var vida := roundf(D.vida_chefe(onda) * fv * (1 - pp("destino"))); chefe = true; ctipo = plano.chefes[(onda >> 2) % 3]; brasas.clear(); mx[0] = 0; mz[0] = ez; mhp[0] = vida; mmax[0] = vida; mflash[0] = 0; mfrio[0] = 0; mdesc[0] = 0; mfogo[0] = 0; mult[0] = 0; catk = 0; cmorre = 0; cmira = 3; cav = null; cbate = false
		som("chefe"); if v: v.aviso(D.CHEFES[ctipo].nome + "!", D.CHEFES[ctipo].d, 2.6)
	if v: v.nova_horda()
	_poe_laterais(P, ev, fv); faz_grade()

const CORP := {mais = "1f8fff", ouro = "e89a00", cresce = "0ca678", menos = "d7263d", misterio = "7a2ff0"}
func muda_painel(p: Painel) -> void:
	p.txt = "?" if p.tipo == "misterio" else "−%d" % -p.v if p.v < 0 else "+%d" % p.v
	p.cor = CORP.misterio if p.tipo == "misterio" else CORP.menos if p.v < 0 else CORP.cresce if p.alvo else CORP.ouro if p.v >= 5 else CORP.mais
	if p.no: v.pinta(p)
func _poe_laterais(P: Dictionary, ev: String, fv: float) -> void:
	var lx: float = P.lado * LADO; var valor := 2 if ev == "fartura" else 1; var q := roundi(14 * (1.5 if ev == "tronco" else 1.0) * (0.75 if plano.mod == "escassez" else 1.0)); var passoZ := 3.2 if ev == "tronco" else 4.6; var r := D.Sorteador.new(int(P.sorte * 4294967296.0)); var a := r.ate(3) + 2; var b := r.ate(3) + 6
	for j in q: # alvo: portão que cresce quando leva tiros. Os vermelhos tiram tropas, mas também crescem.
		var mis: bool = P.misterio and j == 9; var neg := onda > 0 and (j == b or j == 11); var cre := not neg and not mis and (j == a or j == 10); var g5 := not neg and not cre and not mis and sorte(pp("dourado"))
		var p := Painel.new(); p.x = lx; p.z = -18 - j * passoZ; p.v = -(3 + 2 * mini(12, onda)) if neg else 1 if cre else 5 if g5 else valor * (2 if sorte(pp("portao")) else 1); p.tipo = "misterio" if mis else ""; p.alvo = neg or cre; p.teto = p.v + 4 + mini(12, onda); muda_painel(p); portoes.append(p)
	if ev == "tronco": _poe_obst("tronco", lx, -13, D.alem(D.OBST, onda, 1.4) * 0.4 * fv, null)
	var pr := monta_premio(P.premio, P.ali); pr.x = -lx; pr.z = -18; pr.y = 4.6
	_poe_obst(P.forma, -lx, -15, D.alem(D.OBST, onda, 1.4) * fv * (0.8 if P.premio == "bau" else 1.0), pr); if P.premio == "bau": obst[-1].prazo = 17
func monta_premio(tipo: String, ali: String) -> Painel:
	var p := Painel.new(); p.tipo = tipo; p.ali = ali; p.v = roundi(D.alem(D.TROPAS, onda, 1.1)) if tipo == "tropas" else 6 + mini(12, onda) if tipo == "escudo" else 1
	p.txt = {tropas = "+%d" % p.v, escudo = "DEFESA", poder = "PODER", bau = "LENDÁRIO", aliado = D.ALIADOS[ali].to_upper()}[tipo]; p.cor = {tropas = "e89a00", escudo = "1fa35a", poder = "7a2ff0", bau = "b8860b", aliado = "0b7285"}[tipo]; return p
func _poe_obst(forma: String, x: float, z: float, hp: float, pr: Painel) -> void:
	var o := Obstaculo.new(); o.x = x; o.z = z; o.hp = hp; o.total = hp; o.pr = pr; o.forma = forma; o.cor = BRAN if forma in ["rocha", "gaiola"] else MADE; obst.append(o); if pr: premio = pr
func recebe(p: Painel) -> void:
	match p.tipo:
		"tropas": ganha_tropas(p.v); texto("+%d" % p.v, squadX, 2.8, SZ, "ffe23f", "g")
		"escudo": defesa += p.v; texto("Defesa +%d" % p.v, squadX, 2.8, SZ, "8dffb8")
		"aliado":
			if aliados[p.ali] < 3: aliados[p.ali] += 1; texto(D.ALIADOS[p.ali] + "!", squadX, 2.8, SZ, "7ff0ff", "g")
			else: ganha_tropas(20); texto("+20", squadX, 2.8, SZ, "ffe23f", "g")
		_: rf.append("l" if p.tipo == "bau" else "p")
	pontua(100); som("premio"); vibra(40); burst(squadX, 1, SZ, AMAR, 30, 1.3)
	if v: for h in 5: sfx("brilho", squadX + rnd(-1.4, 1.4), rnd(0.8, 2.2), SZ, rnd(1.2, 2.2), rnd(0.4, 0.8), 2, 0.6)
func ganha_tropas(q: int) -> void: n = mini(MAXN, n + q); maxTropas = maxi(maxTropas, n); formacao()
func perde_tropas(q: int, quis := false) -> int:
	q = mini(n, q); n -= q
	if q and not quis: perdeuOnda = true; semPerder = false; comboN = 0; som("ai")
	formacao(); return q
func perde_defesa(q: int, x: float) -> void:
	if q <= 0: return
	if sorte(pp("vigia")): texto("Vigia!", x, 1.6, SZ + 1, "bfe0ff"); return
	if sagrado > 0: sagrado -= 1; burst(x, 0.8, SZ, AMAR, 6); return
	defesa = maxi(0, defesa - q); perdeuOnda = true; comboN = 0; if not v: return
	som("ai"); vibra(30); texto("-%d" % q, x, 1.6, SZ + 1.5, "ff5c74"); treme(0.3); v.bateu_defesa()

# ---------- exército em formação ----------
# Até 36 soldados aparecem um a um. Acima disso, grupos de 10 (e de 100) viram um soldado maior.
var ux := PackedFloat32Array()
var uz := PackedFloat32Array()
var uh := PackedFloat32Array()
var ug := PackedFloat32Array() # brilho de quem acabou de entrar
var px := PackedFloat32Array()
var pz := PackedFloat32Array()
var unid := PackedInt32Array()
var raio := 0.35
func fx() -> float: return 0.6 if estreita else 1.12
func fz() -> float: return 1.5 if estreita else 0.95
func lados() -> float: return minf(fx(), 1.5 / raio) if faixa else fx()
func formacao() -> void:
	unid.clear(); if n <= 0: return
	var cem := (n - 260) / 100 if n > 360 else 0; var r := n - cem * 100; var dez := mini(r / 10, maxi(0, ceili((r - 36) / 9.0)))
	for i in cem: unid.append(0)
	for i in dez: unid.append(1)
	for i in r - dez * 10: if unid.size() < MAXU: unid.append(2)
	var area_ := 0.0
	for i in unid.size():
		var w := pow(FUSAO_H[unid[i]] / 1.3, 1.7); var d := 0.47 * sqrt(area_ + (w - 1) / 2) if i else 0.0; px[i] = cos(i * 2.39996) * d; pz[i] = sin(i * 2.39996) * d * 0.85; area_ += w
	raio = 0.4 * sqrt(area_) + 0.3

# ---------- tiros e dano ----------
var nt := 0
var tx := PackedFloat32Array()
var ty := PackedFloat32Array()
var tz := PackedFloat32Array()
var tvx := PackedFloat32Array()
var tvz := PackedFloat32Array()
var tvida := PackedFloat32Array()
var tf := PackedFloat32Array()
var tid := PackedInt32Array()
var tpulos := PackedInt32Array()
var tleque := PackedByteArray()
var talvo := PackedInt32Array() # tiro que cai do céu em cima de alguém (-1: tiro comum)
var tcor := PackedInt32Array() # 0: cor da loja; depois fogo, gelo, raio, ricochete, explosão
var nTiro := 0
var critou := false
func conta(k: String, q: float) -> void: dano[k] = dano.get(k, 0.0) + q
func _cor_tiro() -> int:
	var L := []
	if rp.has("fogo"): L.append(1)
	if rp.has("gelo"): L.append(2)
	if rp.has("tempestade"): L.append(3)
	if rp.has("ricochete"): L.append(4)
	if rp.has("explode"): L.append(5)
	return L.pick_random() if L.size() else 0
func _atira(x: float, z: float, f: float, vx := 0.0) -> void:
	if nt >= MAXT: return
	var i := nt; nt += 1; nTiro += 1; tx[i] = x; ty[i] = 0.6; tz[i] = z; tvx[i] = vx; tvz[i] = -38; tvida[i] = 0.92 * (1 + pp("longo")) * (0.8 if rp.has("colosso") else 1.0); tf[i] = f; tid[i] = nTiro; tpulos[i] = 0; tleque[i] = 1 if vx else 0; talvo[i] = -1; tcor[i] = _cor_tiro()
func _tira_tiro(i: int) -> void:
	nt -= 1; if i == nt: return
	tx[i] = tx[nt]; ty[i] = ty[nt]; tz[i] = tz[nt]; tvx[i] = tvx[nt]; tvz[i] = tvz[nt]; tvida[i] = tvida[nt]; tf[i] = tf[nt]; tid[i] = tid[nt]; tpulos[i] = tpulos[nt]; tleque[i] = tleque[nt]; talvo[i] = talvo[nt]; tcor[i] = tcor[nt]
# por quanto multiplica a força de um tiro neste alvo; o que cada poder somou vai para o resumo final
var _q := 1.0
func _soma(k: String, x: float, f: float) -> void: if x > 0: conta(k, _q * x * f); _q *= 1 + x
func multi(i: int, tipo: int, f: float) -> float:
	_q = 1.0; critou = false; _soma("pontas", pp("pontas"), f)
	_soma("vidro", pp("vidro"), f)
	if tipo == A_OBST: _soma("negocio", pp("negocio"), f)
	else:
		if tipo == A_ELITE: _soma("elites", pp("elites"), f)
		if tipo == A_CHEFE: _soma("chefes", pp("chefes"), f)
		if tipo: _soma("colosso", pp("colosso"), f)
		if mhp[i] >= mmax[i]: _soma("emboscada", pp("emboscada"), f)
		elif mhp[i] < mmax[i] / 2: _soma("golpe", pp("golpe"), f)
		if mfrio[i] > 0: _soma("gelo", 0.5, f)
	if sorte(pp("olho")):
		critou = true; _soma("olho", 1 + 2 * pp("certeiro"), f); if tipo == A_COMUM and mhp[i] < mmax[i] / 2 and tem("execucao"): _q = maxf(_q, (mhp[i] + 0.01) / f)
	return _q
func _efeitos(i: int, forte: bool) -> void:
	if rp.has("fogo"): _queima(i)
	if rp.has("gelo") and mdesc[i] <= 0 and sorte(pp("gelo")): _congela(i, forte)
func _queima(i: int) -> void:
	var a := mfogo[i]; mfogo[i] = 3; mfx[i] = 1; if v and a <= 0: v.tom(i)
func _congela(i: int, forte: bool, dura := 1.5) -> void:
	if mdesc[i] > 0: return
	mfrio[i] = dura; mdesc[i] = maxf(dura + 2, 7.5 if forte else 4.0); mfx[i] = 1; if v: v.tom(i)
func some(i: int) -> void: mhp[i] = 0; if v: v.saiu(i)
# toda morte de monstro passa por aqui
func fere(i: int, q: float, fonte := "", pisca := true) -> void:
	var hp := mhp[i]; if hp <= 0: return
	danoTudo += minf(q, hp); if fonte: conta(fonte, minf(q, hp))
	hp -= q; mhp[i] = hp
	if hp > 0:
		if pisca: var a := mflash[i]; mflash[i] = 0.07; mfx[i] = 1; if v and a <= 0: v.tom(i)
		return
	var x := mx[i]; var z := mz[i]; if i and v: v.saiu(i)
	if mtipo[i] == BARRIL and i: _estoura(i, 2.7, 6, "barril"); quebrados += 1; return
	abates += 1; if fonte == "hab": espMortes += 1
	comboN += 1; comboT = 1.2; maiorCombo = maxi(maiorCombo, comboN); sobe_barra((1 + pp("veterano")) / cheia); var elite := melite[i] and i
	if elite and rp.has("furia"): furiaT = 6
	if sorte(pp("reforcos")): ganha_tropas(1); texto("+1", squadX, 2.4, SZ, "bfe0ff")
	pontua(((3000 if cfinal else 1000) if i == 0 else 150 if elite else (6 + 2 * mini(12, onda)) / cheia) * mult_combo()); if i == 0: _morre_chefe(); return
	if v:
		som("elite" if elite else "abate"); v.voa_morto(i, 1); if randf() < 0.5: burst(x, 0.8, z, BRAN, 2, 0.6)
		if elite: burst(x, 1.4, z, VERM, 26, 1.4); sfx("exG", x, 1.3, z, 3, 0.5); treme(0.4); vibra(25)
	if mtipo[i] == BOMBA: _estoura(i, 2, 3.5, "")
	if sorte(pp("explode")): sfx("exM", x, 0.8, z, 1.9, 0.3, 0, 0.8); var g := tem("inferno"); area(x, z, 2.5 if g else 1.7, 2.5 * hpDano, i, "explode", QUEIMA if g else NADA)
func _estoura(i: int, r: float, q: float, fonte: String) -> void:
	var x := mx[i]; var z := mz[i]; if v: sfx("exG", x, 1, z, r * 1.5, 0.45, 0, 0.7); burst(x, 1, z, AMAR, 16, 1.3); treme(0.25); som("explode")
	area(x, z, r, q * hpDano, i, fonte)
# explosão que mata pode causar outra: em fila, para uma corrente longa não empilhar chamadas
var fila := []
var _na_fila := false
func area(x: float, z: float, r: float, q: float, menos: int, fonte: String, extra := NADA, dura := 1.5) -> void:
	fila.append([x, z, r, q, menos, fonte, extra, dura]); if _na_fila: return
	_na_fila = true; var i := 0
	while i < fila.size(): var a: Array = fila[i]; i += 1; _area(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7])
	fila.clear(); _na_fila = false
func _area(x: float, z: float, r: float, q: float, menos: int, fonte: String, extra: int, dura: float) -> void:
	var r2 := r * r
	for a in range(maxi(0, int(z - r + 100)), mini(GZ - 1, int(z + r + 100)) + 1): for b in range(clampi(int(x - r + 4), 0, GX - 1), clampi(int(x + r + 4), 0, GX - 1) + 1):
		var i := grade[a * GX + b]
		while i >= 0:
			if i != menos and mhp[i] > 0 and not mpast[i] and (mx[i] - x) ** 2 + (mz[i] - z) ** 2 < r2:
				fere(i, q, fonte)
				if mhp[i] > 0:
					if extra == QUEIMA: _queima(i)
					elif extra: _congela(i, melite[i] == 1, dura)
			i = prox[i]
	if chefe and mhp[0] > 0 and (mx[0] - x) ** 2 + (mz[0] - z) ** 2 < (r + 1) ** 2: fere(0, q * 2 if fonte == "hab" else q, fonte)
func _morre_chefe() -> void:
	var x := mx[0]; var z := mz[0]; chefesMortos += 1; lento = 1.6 if cfinal else 0.9; cmorre = 1.6; cav = null
	if v:
		burst(x, 2, z, VERM, 90, 2); burst(x, 2, z, AMAR, 50, 2); v.shake = 1.2; v.vibra_chefe(); som("chefeMorre")
		for i in 6: sfx("exM" if i % 2 else "exG", x + rnd(-2, 2), rnd(1, 4), z, rnd(1.8, 3.4), rnd(0.4, 0.8))
	if cfinal and modo != "infinito":
		for i in lista: if mhp[i] > 0:
			some(i); if mtipo[i] == BARRIL: continue
			abates += 1; pontua(6 / cheia); if v: v.voa_morto(i, 1.3)
func _quebra(o: Obstaculo) -> void:
	quebrados += 1; pontua(100); som("quebra"); vibra(35)
	if v: burst(o.x, 1.6, o.z, o.cor, 45, 1.5); sfx("exG", o.x, 1.8, o.z, 2.6, 0.5); treme(0.5); v.cai(o)
	if o.forma == "tronco": for i in lista: if mhp[i] > 0 and absf(mz[i] - o.z) < 1.8: fere(i, 8 * hpDano) # o tronco tomba para dentro da pista e esmaga quem estiver ali
	if o.pr: o.pr.solto = true

# grade para achar monstros perto sem comparar todos
const GX := 8
const GZ := 110
var grade := PackedInt32Array()
var prox := PackedInt32Array()
var largos := PackedInt32Array()
func faz_grade() -> void:
	grade.fill(-1); largos.clear(); frenteZ = -99
	for i in lista:
		if mhp[i] <= 0: continue
		var z := mz[i]; if not mpast[i] and z > frenteZ: frenteZ = z
		if melite[i] or mtipo[i] == ESCUDO or mtipo[i] == BARRIL: largos.append(i)
		var c := clampi(int(z + 100), 0, GZ - 1) * GX + clampi(int(mx[i] + 4), 0, GX - 1); prox[i] = grade[c]; grade[c] = i
func _acha(x: float, z: float, id: int, larg: float) -> int:
	for i in largos: if mhp[i] > 0 and mult[i] != id and absf(mx[i] - x) < (0.55 if mtipo[i] == BARRIL else 0.8) * larg and absf(mz[i] - z) < 0.7: return i
	var r2 := 0.2 * larg * larg; var c := clampi(int(x + 4), 0, GX - 1); var l := clampi(int(z + 100), 0, GZ - 1)
	for a in range(maxi(0, l - 1), mini(GZ - 1, l + 1) + 1): for b in range(maxi(0, c - 1), mini(GX - 1, c + 1) + 1):
		var i := grade[a * GX + b]
		while i >= 0:
			if mult[i] != id and mhp[i] > 0 and not melite[i]: var dx := mx[i] - x; var dz := mz[i] - z; if dx * dx + dz * dz < r2: return i
			i = prox[i]
	return -1
func _vizinho(e: int) -> int:
	var melhor := -1; var m := 25.0; var x := mx[e]; var z := mz[e]; var l := clampi(int(z + 100), 0, GZ - 1)
	for a in range(maxi(0, l - 3), mini(GZ - 1, l + 3) + 1): for b in GX:
		var i := grade[a * GX + b]
		while i >= 0:
			if i != e and mhp[i] > 0: var d := (mx[i] - x) ** 2 + (mz[i] - z) ** 2; if d < m and d > 0.5: m = d; melhor = i
			i = prox[i]
	return melhor
func _numero(q: float, x: float, y: float, z: float, forte: bool) -> void:
	if not v or v.leve: return
	if critou:
		if forte or randf() < 0.12: texto(D.num(q) + "!", x, y + 0.4, z, "ffd23f", "crit")
	elif forte and randf() < 0.1: texto(D.num(q), x + rnd(-0.5, 0.5), y, z, "ffffff", "p")
# o tiro avança; devolve true quando acaba. Força que sobra de uma morte segue para o próximo monstro.
func _voa(b: int, dt: float, larg: float) -> bool:
	tvida[b] -= dt; if tvida[b] <= 0: return true
	var passos := ceili(38 * dt / 0.6); var d := dt / passos
	for p in passos:
		var x := tx[b] + tvx[b] * d; var z := tz[b] + tvz[b] * d; tx[b] = x; tz[b] = z
		if absf(x) > MEIO:
			for o in obst: if o.hp > 0 and absf(x - o.x) < 1.6 and absf(z - o.z) < 1.3:
				var q := tf[b] * multi(0, A_OBST, tf[b]); o.hp -= q; o.treme = 0.1; _numero(q, x, 2, o.z + 1.3, true)
				if v and randf() < 0.35: burst(x, 1.4, o.z + 1.3, o.cor, 1, 0.5)
				if o.hp <= 0: _quebra(o)
				return true
			for g in portoes: if g.alvo and g.v < g.teto and g.z < SZ - 2 and absf(g.z - z) < 0.5 and absf(x - g.x) < 1.5:
				g.carga += tf[b] * (1 + pp("negocio")); var c := 1.6 * hpOnda
				if g.carga < c: return true
				g.v += mini(g.teto - g.v, int(g.carga / c)); g.carga = 0; if g.v == 0: g.v = 1
				g.pop = 1; muda_painel(g); return true
			continue
		if chefe and mhp[0] > 0 and absf(x - mx[0]) < (1.7 if cfinal else 1.3) * larg and absf(z - mz[0]) < 0.9:
			_efeitos(0, true); if v and randf() < 0.3: burst(x, 1.5, mz[0] + 0.8, AMAR, 1, 0.5)
			var q := tf[b] * multi(0, A_CHEFE, tf[b]); _numero(q, x, 3, mz[0], true); fere(0, q); return true
		if z > frenteZ + 1.2: continue # ninguém por aqui ainda
		var e := _acha(x, z, tid[b], larg); if e < 0: continue
		var el := melite[e] == 1; var f := tf[b]; var m := multi(e, A_ELITE if el else A_COMUM, f); var q := f * m; var hp := mhp[e]; mult[e] = tid[b]; _numero(q, mx[e], altura(e), mz[e], el); _efeitos(e, el); fere(e, q)
		if q > hp: f -= hp / m; tf[b] = f; if f > 0.3: continue
		if tleque[b] and tem("vendaval"):
			tf[b] = maxf(f, 0.5); tpulos[b] += 1; if tpulos[b] < 6: continue
			return true
		if sorte(pp("perfura")): conta("perfura", f); continue
		if tpulos[b] < (3 if tem("enxame") else 1) and sorte(pp("ricochete")):
			var w := _vizinho(e)
			if w >= 0: var dx := mx[w] - mx[e]; var dz := mz[w] - mz[e]; var l := maxf(0.01, sqrt(dx * dx + dz * dz)); tpulos[b] += 1; tf[b] = maxf(f, 0.6); conta("ricochete", tf[b]); tvx[b] = dx / l * 38; tvz[b] = dz / l * 38; tvida[b] = l / 38 + 0.1; continue
		return true
	return false
func frente() -> int: # -1: ninguém; 0: o chefe
	var r := -1
	for i in lista: if mhp[i] > 0 and not mpast[i] and mtipo[i] != BARRIL and (r < 0 or mz[i] > mz[r]): r = i
	return r if r >= 0 else 0 if chefe and mhp[0] > 0 else -1
func _chove(q: int, a: int) -> void:
	var L := []; var E := []; var z := mz[a] - 9
	for i in lista: if mhp[i] > 0 and not mpast[i] and mz[i] > z: L.append(i)
	for i in elites: if mhp[i] > 0: E.append(i)
	for i in q:
		var x: int = E[i % E.size()] if E.size() and i % 6 == 5 else 0 if chefe and i % 4 == 3 and mhp[0] > 0 else L.pick_random() if L.size() else -1
		if x < 0 or nt >= MAXT: continue
		var b := nt; nt += 1; tx[b] = mx[x]; tz[b] = mz[x]; ty[b] = 8 + i * 0.3; tvx[b] = 0; tvz[b] = 0; talvo[b] = x; tcor[b] = _cor_tiro()
func _poderes_no_tempo(dt: float) -> void:
	furiaT -= dt
	if rp.has("tempestade"):
		raioT -= dt
		if raioT <= 0:
			var a := frente()
			if a >= 0 and mz[a] > -42: raioT = 4 - pw("tempestade"); var x := mx[a]; var z := mz[a]; if v: v.raio(x, z); som("raio"); burst(x, 0.8, z, AMAR, 12)
			if raioT > 0: var g := tem("nevasca"); area(mx[a], mz[a], 2.6 if g else 1.8, 6 * hpDano, -1, "tempestade", CONGELA if g else NADA)
	if rp.has("chuva"):
		chuvaT -= dt
		if chuvaT <= 0: var a := frente(); if a >= 0 and mz[a] > -42: chuvaT = 8; _chove(int(pw("chuva")), a)
	# aliados: atacam sozinhos a frente da horda, em qualquer faixa
	var base := 0.5 * n + 2.5 * hpDano
	for k in aliados:
		aliF[k] -= dt; if not aliados[k] or corre: continue
		aliT[k] -= dt * aliados[k]; if aliT[k] > 0: continue
		var a := frente(); if a < 0 or mz[a] < -36: aliT[k] = 0.3; continue
		aliT[k] = {mago = 2.8, lanceiro = 2.2, canhao = 4.6}[k]; aliF[k] = 0.5; var x := mx[a]; var fzz := mz[a]; var z := fzz - (1.5 if k == "canhao" else 0.5)
		if k == "lanceiro":
			for i in lista: if mhp[i] > 0 and not mpast[i] and absf(mx[i] - x) < 0.6 and mz[i] > fzz - 9: fere(i, base * 0.8, "lanceiro")
			if chefe and mhp[0] > 0 and absf(mx[0] - x) < 1.6 and mz[0] > fzz - 9: fere(0, base * 2, "lanceiro")
			if v: for i in 6: sfx("exP", x, 0.7, fzz - i * 1.5, 0.8, 0.25 + i * 0.03)
		else:
			var mago: bool = k == "mago"; var r := 1.8 if mago else 2.7; if v: som("magia" if mago else "explode"); sfx("exM" if mago else "exG", x, 1, z, r * 1.7, 0.4, 0, 0.6); burst(x, 1, z, AZUL if mago else AMAR, 12, 1.2)
			area(x, z, r, base * (1.0 if mago else 1.6), -1, k)

# ---------- ataque especial do herói: sai sozinho ----------
class Especial extends RefCounted:
	var tipo := ""; var x := 0.0; var y := 0.0; var z := 0.0; var t := 0.0; var x0 := 0.0; var z0 := 0.0; var ida := 0; var ja := {}; var no = null
var espec: Array[Especial] = []
var forca := D.ESPECIAL # os testes trocam por outra para comparar
func cartas() -> int: # níveis de cartas do herói
	var q := 0
	for k in rp: if D.CARTAS.has(k): q += rp[k]
	return q
func _forca_esp() -> float: var e: Vector2 = forca[heroi]; return (e.x * hpDano + e.y * n) / cheia * (1 + D.CARTA_DANO * cartas())
func _amontoado(fora := []) -> Vector2: # o meio do lugar com mais monstros, entre os 14 metros da frente; longe dos pontos de `fora`
	var melhor := -1; var onde := Vector2.ZERO; var l := int(frenteZ + 100)
	for a in range(maxi(1, l - 14), mini(GZ - 1, l + 1)): for b in range(1, GX - 1):
		var q := 0; var s := Vector2.ZERO
		for c in 3: for d in 3:
			var i := grade[(a + c - 1) * GX + b + d - 1]
			while i >= 0:
				if mhp[i] > 0 and not mpast[i] and not fora.any(func(f): return absf(f.x - mx[i]) + absf(f.y - mz[i]) < 3.4): var p := 12 if melite[i] else 1; q += p; s += Vector2(mx[i], mz[i]) * p
				i = prox[i]
		if q > melhor and q > 0: melhor = q; onde = s / q
	return onde
func _passo_especial(dt: float) -> void:
	if not corre: espT -= dt
	if espT <= 0 and not corre and n > 0:
		var a := frente()
		if a >= 0 and mz[a] > -32:
			espT = D.HEROIS[heroi].cada - pw("b_veloz"); especiais += 1; var fora := []; som("hab")
			for i in 1 + int(pw({besteiro = "b_dupla", maga = "m_eco", artilheira = "a_gemea", cacador = "c_dois"}[heroi])):
				var e := Especial.new(); e.tipo = heroi; e.x = clampf(mx[a] + [0.0, 1.7, -1.7][i], -2.6, 2.6); e.y = 0.9; e.z = SZ - raio
				if heroi == "maga" or heroi == "artilheira":
					var m := _amontoado(fora) if a or i else Vector2(mx[0], mz[0]); if m == Vector2.ZERO: break
					fora.append(m); e.x0 = m.x; e.z0 = m.y; e.x = squadX; e.t = -0.18 * i
				if heroi == "cacador": e.x = (MEIO + 0.6) * (1 if (especiais + i) % 2 else -1); e.x0 = e.x; e.z0 = mz[a] - 0.6 - 1.5 * i; e.z = e.z0
				espec.append(e)
	var j := 0
	while j < espec.size():
		var e := espec[j]; e.t += dt; if not _anda_especial(e, dt): j += 1; continue
		espec.remove_at(j); if e.no: v.larga_especial(e)
func _anda_especial(e: Especial, dt: float) -> bool: # devolve true quando acaba
	match e.tipo:
		"besteiro": e.z -= 30 * dt; _raspa(e, 0.6 * (1 + pp("b_larga")), 30 * dt * 0.5 + 0.4); return e.z < -48
		"cacador": # vai até o outro lado e volta mais ao fundo
			var k := e.t / 0.75; var q := int(k); if q != e.ida: e.ida = q; e.ja.clear()
			var f := k - q; e.x = lerpf(e.x0, -e.x0, 1 - f if q % 2 else f); var fundo := 2.2 if q % 2 else 0.0; e.z = e.z0 - (fundo if q == 0 else lerpf(2.2 - fundo, fundo, minf(1, f * 4))); _raspa(e, 9.0 * dt + 0.5, 1.15); return k >= 2 + 2 * pw("c_volta")
		_: # voa em arco até o amontoado
			var k := maxf(0, e.t) / (0.45 if e.tipo == "maga" else 0.8); if k < 1: e.x = lerpf(squadX, e.x0, k); e.z = lerpf(SZ - raio, e.z0 + 2 * (1 - k), k); e.y = 1 + sin(k * PI) * (2.0 if e.tipo == "maga" else 5.0); return false
			var gelo := e.tipo == "maga"; var r := 2.4 * (1 + pp("m_area")) if gelo else 2.7 * (1 + pp("a_area")); sfx("exM" if gelo else "exG", e.x0, 1, e.z0, r * 1.9, 0.5, 0, 0.6); burst(e.x0, 1, e.z0, Color("8fe9ff") if gelo else AMAR, 26, 1.4); som("magia" if gelo else "explode"); if not gelo: treme(0.35); vibra(25)
			area(e.x0, e.z0, r, _forca_esp(), -1, "hab", CONGELA if gelo else QUEIMA if rp.has("a_brasa") else NADA, 2 + pw("m_frio")); return true
	return true
func _raspa(e: Especial, dx: float, dz: float) -> void: # fere uma vez quem está no caminho
	var q := _forca_esp()
	for i in lista: if mhp[i] > 0 and not mpast[i] and absf(mz[i] - e.z) < dz and absf(mx[i] - e.x) < dx and not e.ja.has(i): e.ja[i] = 1; fere(i, q * (1 + pp("c_corte")) if melite[i] else q, "hab")
	if chefe and mhp[0] > 0 and absf(mz[0] - e.z) < dz + 0.6 and absf(mx[0] - e.x) < dx + 1 and not e.ja.has(0): e.ja[0] = 1; fere(0, q * 2 * (1 + pp("c_corte")), "hab")

# ---------- um passo do jogo ----------
func passo(dt: float) -> void:
	t += dt; tempo += dt; squadX += (alvoX - squadX) * minf(1, dt * 22); faixa = -1 if squadX < -MEIO else 1 if squadX > MEIO else 0; var la := lados(); var r := raio * la; var nu := unid.size()
	var k9 := minf(1, dt * 9); var k11 := minf(1, dt * 11); var fu := fz() * (sqrt(fx() / la) if faixa else 1.0)
	for i in nu: # cada soldado corre para o seu lugar
		if uh[i] < 0.1: ux[i] = squadX + rnd(-0.6, 0.6); uz[i] = SZ + 0.8; ug[i] = 1
		if ug[i] > 0: ug[i] -= dt * 1.6
		uh[i] += (FUSAO_H[unid[i]] - uh[i]) * k9; ux[i] += (squadX + px[i] * la - ux[i]) * k11; uz[i] += (SZ + pz[i] * fu - uz[i]) * k11
	for i in range(nu, MAXU): uh[i] = 0
	if corre > 0:
		corre -= dt; if corre < 0.2: tira_laterais()
		if corre <= 0: corre = 0; comeca_onda()
	var ws := CORRE if corre > 0 else 0.0
	if comboN and not corre: comboT -= dt; if comboT <= 0: comboN = 0
	# no máximo 30 tiros por salva; com mais tropas, cada um fica mais forte
	if not corre and n > 0 and nu:
		var k := mini(n, 30); var f := float(n) / k; tiroT += k * dt / D.CADENCIA * (1 + pp("maos")) * (1 + pp("pressa")) * (1 + pp("furia") if furiaT > 0 else 1.0); if tiroT >= 1 and v: som(D.HEROIS[heroi].som)
		var lq: int = rp.get("leque", 0); var pl := 0.3 if tem("vendaval") else 0.16; var du := pp("dupla")
		while tiroT >= 1:
			tiroT -= 1; var i := randi() % nu; var x := ux[i] + rnd(-0.12, 0.12); x = clampf(x, faixa * LADO - 1.4, faixa * LADO + 1.4) if faixa else clampf(x, -MEIO + 0.1, MEIO - 0.1); var z := uz[i] - 0.4; _atira(x, z, f)
			if sorte(du): _atira(x + 0.25, z, f); conta("dupla", f)
			if lq and randf() < pl: for q in range(1, lq + 1): for s in [-1, 1]: _atira(x, z, f, s * 5.0 * q); conta("leque", f * 0.6)
	_poderes_no_tempo(dt); _passo_especial(dt); var larg := 1 + pp("larga")
	for i in range(nt - 1, -1, -1):
		var fim: bool
		if talvo[i] >= 0:
			var a := talvo[i]; ty[i] -= 26 * dt; tx[i] = mx[a]; tz[i] = mz[a]; fim = ty[i] < 0.6
			if fim: var q := 2 * hpDano; var x := tx[i]; var z := tz[i]; fere(a, q, "chuva"); if tem("meteoros"): area(x, z, 1, q * 0.6, a, "chuva")
		else: fim = _voa(i, dt, larg)
		if fim: _tira_tiro(i)
	# horda
	var vel := (D.VEL + 0.07 * mini(14, onda)) * D.pesa(dif.vel, onda) * (1.45 if onda >= 0 and plano.ondas[onda].ev == "corrida" else 1.0) * (1.1 if plano.mod == "veloz" else 1.0) * (1.12 if rp.has("pressa") else 1.0) * (1 - pp("lama")); var queima := 0.9 * pw("fogo") * hpDano * dt
	var vivos := 0; var perto := -60.0; var j := 0; var x0 := squadX - r - 0.25; var x1 := squadX + r + 0.25; var zc := SZ - r - 0.2; var za := SZ - r - 2.4; var dz := vel * dt + ws * dt; var tam := lista.size(); grade.fill(-1); largos.clear(); frenteZ = -99; atacam.clear()
	for a in tam:
		var i := lista[a]; if mhp[i] <= 0: continue
		var z := mz[i]
		if mfx[i]:
			if mfogo[i] > 0:
				mfogo[i] -= dt; fere(i, queima * 2 if melite[i] else queima if queima else 0.5 * hpDano * dt, "fogo", false); if mhp[i] <= 0: continue
				if mfogo[i] <= 0 and v: v.tom(i)
			if mfrio[i] > 0: mfrio[i] -= dt; if mfrio[i] <= 0 and v: v.tom(i)
			if mdesc[i] > 0: mdesc[i] -= dt
			if mflash[i] > 0: mflash[i] -= dt; if mflash[i] <= 0 and v: v.tom(i)
			if mflash[i] <= 0 and mfrio[i] <= 0 and mfogo[i] <= 0 and mdesc[i] <= 0: mfx[i] = 0
		if mpast[i]: z += 7 * dt + ws * dt
		elif mfrio[i] > 0: z += vel * mv[i] * 0.35 * dt + ws * dt
		elif mv[i] != 1: z += vel * mv[i] * dt + ws * dt
		else: z += dz
		mz[i] = z; var past := mpast[i]
		if z > za:
			var x := mx[i]
			if not past:
				if n > 0 and z > zc and z < SZ + 1.5 and x > x0 and x < x1: _encosta(i); continue
				if z > SZ + 0.8:
					mpast[i] = 1; past = 1; if mtipo[i] != BARRIL: perde_defesa(4 if melite[i] else inteiro(1 / cheia) if mtipo[i] == COMUM else 1, x)
				elif mtipo[i] != BARRIL: atacam.append(i)
			if z > 11: some(i); continue
		if not past:
			if z > frenteZ: frenteZ = z
			if mtipo[i] != BARRIL: vivos += 1; if z > perto: perto = z
		if melite[i] or mtipo[i] == ESCUDO or mtipo[i] == BARRIL: largos.append(i)
		var c := clampi(int(z + 100), 0, GZ - 1) * GX + clampi(int(mx[i] + 4), 0, GX - 1); prox[i] = grade[c]; grade[c] = i
		lista[j] = i; j += 1
	lista.resize(j); _limpa(elites); _limpa(barris); if chefe and mhp[0] > 0: perto = maxf(perto, mz[0])
	perigo += (clampf((perto + 26) / 24, 0, 1) - perigo) * minf(1, dt * 2); _passo_chefe(dt, vel, queima, r, ws); if chefe and mhp[0] > 0: vivos += 1
	if estado != "jogo": return
	_passo_laterais(dt, ws)
	# fim da onda: horda morta. O que sobrou nas laterais vai embora.
	if onda >= 0 and not corre and not vivos and not (chefe and cfinal and modo != "infinito") and not (premio and premio.solto): limpaT += dt; if limpaT > 0.7: _fecha_onda()
	if estado != "jogo": return
	if n <= 0 and fenix: fenix = false; ganha_tropas(int(pw("fenix"))); texto("Fênix!", squadX, 2.4, SZ, "ffd23f", "g"); burst(squadX, 0.8, SZ, AMAR, 40, 1.5)
	if n <= 0: burst(squadX, 0.5, SZ, AZUL, 30, 1.5); termina(false, "Seu exército caiu")
	elif defesa <= 0: termina(false, "A horda passou")
func _encosta(i: int) -> void: # monstro bate no exército e morre
	some(i); var tipo := mtipo[i]; var el := melite[i] == 1; var x := mx[i]; var z := mz[i]
	var q := inteiro((6 + 2 * mini(12, onda)) * (1 - pp("pesado")) * (0.75 if aliados.lanceiro else 1.0)) if el else 4 if tipo == BOMBA or tipo == BARRIL else 3 if tipo == ESCUDO else 0 if sorte(pp("armadura")) else inteiro(1 / cheia) if tipo == COMUM else 1
	if q and sagrado > 0: sagrado -= 1; q = 0; burst(x, 0.8, z, AMAR, 5)
	q = perde_tropas(q); if not v: return
	if tipo == BARRIL or tipo == BOMBA: sfx("exG", x, 1, z, 3, 0.4)
	else: v.bate_morto(i)
	if q: burst(x, 0.5, z + 0.5, AZUL, 5); treme(0.2); if q > 2: texto("-%d" % q, squadX, 2.2, SZ, "ffb0b8"); vibra(30)
func _limpa(L: PackedInt32Array) -> void: # tira os mortos
	var j := 0
	for a in L.size(): if mhp[L[a]] > 0: L[j] = L[a]; j += 1
	L.resize(j)
func _fecha_onda() -> void:
	for i in lista: if mtipo[i] == BARRIL: some(i)
	_limpa(lista); barris.clear(); pontua(250); if not perdeuOnda: perfeitas += 1; pontua(400)
	if onda >= D.ONDAS - 1 and modo != "infinito": termina(true); return
	plano.garante(onda + 1); var A: Dictionary = plano.ondas[onda]; var P: Dictionary = plano.ondas[onda + 1]; var d: Array = A.dupla; corre = 3.4 if d.size() else 2.4; comboT = 1.6; som("onda")
	for i in d.size(): var p := monta_premio(d[i], A.ali2 if i else A.ali); p.x = 1.6 if i else -1.6; p.z = SZ - 22; p.y = 1; dupla.append(p)
	if not v: return
	var o := onda + 2; var av := []; for s in [D.EVENTOS[P.ev][1], D.TURMAS.get(P.turma, "")]: if s: av.append(s)
	v.aviso("Onda %d%s" % [o, (": chefão" if D.eh_final(o - 1) else ": chefe") if D.eh_chefe(o - 1) else ""], "escolha um lado: você só leva um prêmio" if d.size() else ", ".join(av), corre, "" if perdeuOnda else "Onda perfeita!")
func soco() -> float: return 0.4 if novato else 1.0 # força dos golpes do chefe
# o golpe avisado pega quem está em x?
func atinge(a: Aviso, x: float, r: float) -> bool:
	if a.faixa: return (-1 if x < -MEIO else 1 if x > MEIO else 0) == a.lado
	var g := minf(r, 1.4) * 0.5; return a.xs.any(func(q): return absf(x - q) < a.r + g)
func _mira() -> Aviso: # cada chefe tem o seu golpe
	var a := Aviso.new(); a.t0 = 1.35 if cfinal else 1.5; a.x = squadX
	match ctipo:
		"golem": # três pedras lado a lado, com uma saída
			a.tipo = "pedras"; a.r = 0.95; var s := -1.0 if squadX > 0 else 1.0; if absf(squadX) < 1.2 and randf() < 0.5: s = -s
			a.xs = [squadX, squadX + s * 2.5, squadX - s * 2.5 if cfinal else squadX + s * 4.8]
		"dragao": a.tipo = "fogo"; a.r = 1.5; a.x = faixa * LADO if faixa else 1.5 if squadX > 0 else -1.5; a.xs = [a.x] # metade da pista; o fogo fica no chão
		_:
			a.xs = [squadX]; if cfinal and randf() < 0.45: a.faixa = true; a.lado = faixa; a.x = faixa * LADO
	return a
func _passo_brasas(dt: float, r: float) -> void:
	for b in brasas:
		b[2] -= dt; b[3] -= dt
		if b[3] <= 0:
			b[3] = 0.5
			if absf(squadX - b[0]) < b[1] + minf(r, 1.4) * 0.5 and n > 0: var q := perde_tropas(inteiro(soco() * (1 + n * 0.03) * (1 - pp("pesado")))); if q: texto("-%d" % q, squadX, 2.4, SZ, "ffb26b")
	if brasas.size() and brasas[0][2] <= 0: brasas.pop_front()
func _passo_chefe(dt: float, vel: float, queima: float, r: float, ws: float) -> void:
	if brasas.size(): _passo_brasas(dt, r)
	if not chefe: return
	if mhp[0] <= 0:
		mz[0] += ws * dt; if cmorre <= 0: return
		cmorre -= dt; if cmorre > 0: return
		if cfinal and modo != "infinito": if not perdeuOnda: perfeitas += 1; pontua(400)
		chefe = false; if cfinal and modo != "infinito": termina(true)
		return
	if mfogo[0] > 0: mfogo[0] -= dt; fere(0, queima * 3, "fogo"); if mhp[0] <= 0: return
	if mfrio[0] > 0: mfrio[0] -= dt
	if mdesc[0] > 0: mdesc[0] -= dt
	mflash[0] -= dt
	# golpe avisado: marca o chão onde o exército está; quem sai a tempo não perde nada
	if cav:
		cav.t -= dt
		if cav.t <= 0:
			var a := cav; cav = null; cmira = 4.0 if cfinal else 5.5; var pegou := atinge(a, squadX, r); if a.tipo == "fogo": brasas.append([a.x, a.r, 2.4, 0.5])
			if v: for i in 4: var ax: float = a.xs[i % a.xs.size()] if a.xs.size() else a.x; sfx("exG", ax + (0.0 if a.tipo == "pedras" and i < 3 else rnd(-1.5, 1.5)), 1, SZ + rnd(-1.5, 1.5) * (0.3 if a.tipo == "pedras" else 1.0), 3, 0.45)
			treme(0.8); vibra(70); som("explode")
			if pegou: var q := perde_tropas(inteiro(soco() * (4 + n * (0.1 if a.tipo == "fogo" else 0.16)) * (1 - pp("pesado")))); texto("-%d" % q, squadX, 2.6, SZ, "ff5c74", "g")
			else: texto("Desviou!", squadX, 2.6, SZ, "8dffb8")
	elif mz[0] > -34:
		cmira -= dt
		if cmira <= 0: cav = _mira(); cav.t = cav.t0; som("alerta")
	if mfrio[0] > 0: return
	var para := SZ - (0.6 if faixa else r) - 1.4
	if mz[0] < para: mz[0] = minf(para, mz[0] + vel * 0.95 * dt); cbate = false
	else:
		cbate = true; catk -= dt
		if catk <= 0:
			catk = 0.5
			if faixa: perde_defesa(3 if cfinal else 2, mx[0])
			else: var q := perde_tropas(inteiro(soco() * (9 if cfinal else 5) * (1 - pp("pesado")))); if v: burst(squadX, 0.6, SZ - r, AZUL, 10); v.shake = 0.5; if q: texto("-%d" % q, squadX, 2.4, SZ, "ffb0b8")
	mx[0] += (clampf(squadX, -1.2, 1.2) - mx[0]) * minf(1, dt * 1.2)
func pega_portao(p: Painel) -> void:
	var q := p.v; portoesPegos += 1
	if p.tipo == "misterio":
		var s := randf()
		if s < 0.5: q = 8 + 3 * mini(12, onda)
		elif s < 0.7: rf.append("p"); texto("Poder!", squadX, 2.6, SZ, "d7b8ff", "g"); q = 0
		else: q = -maxi(2, ceili(n * 0.15))
	if q > 0: ganha_tropas(q); pontua(2 * q); texto("+%d" % q, squadX + rnd(-0.8, 0.8), 2, SZ, "ffe23f", "g" if q > 4 else ""); som("portao")
	elif q < 0: q = -perde_tropas(mini(n - 1, -q)); texto("−%d" % -q, squadX, 2.2, SZ, "ff5c74", "g"); som("ruim"); vibra(50)
	sfx("brilho", p.x, 1, SZ, 2, 0.35, 0, 0.7); burst(p.x, 0.6, SZ, VERM if q < 0 else AMAR, 6)
func _passo_laterais(dt: float, ws: float) -> void:
	# portões: param atrás do tronco enquanto ele existir
	var tranca: Obstaculo = null; for o in obst: if not o.pr and o.hp > 0: tranca = o
	var atras := tranca.z - 2.2 if tranca else 99.0; var i := 0
	while i < portoes.size():
		var p := portoes[i]; var z := p.z; p.z = maxf(z, minf(atras, z + 5.6 * dt)) + ws * dt; if tranca: atras = p.z - 1.6
		if p.pop > 0: p.pop -= dt * 5
		if z < SZ and p.z >= SZ and absf(squadX - p.x) < 2: portoes.remove_at(i); pega_portao(p); solta(p); continue
		if p.z > 8: portoes.remove_at(i); solta(p); continue
		i += 1
	var acabou := false
	for o in obst:
		o.z += ws * dt; o.treme -= dt
		if o.prazo > 0 and o.hp > 0 and not corre:
			o.prazo -= dt
			if o.prazo <= 0: o.hp = 0; if o.pr == premio: solta(premio); premio = null
			if o.prazo <= 0: burst(o.x, 1, o.z, BRAN, 20); solta_obst(o); texto("Trancou!", o.x, 2, o.z, "ffb0b8")
		if o.hp <= 0: acabou = true
	if acabou: obst.assign(obst.filter(func(o): return o.hp > 0))
	if premio:
		var p := premio; if p.solto: p.y += (0.9 - p.y) * minf(1, dt * 5); p.z += 8 * dt
		p.z += ws * dt
		if p.solto and p.z >= SZ and absf(squadX - p.x) < 2.1: solta(p); premio = null; recebe(p)
		elif p.z > SZ + 2.5: solta(p); premio = null
	if dupla.size():
		for p in dupla: p.z += ws * dt
		if dupla[0].z >= SZ or not corre: var p := dupla[0 if squadX < 0 else 1]; _solta_dupla(); recebe(p)
func termina(venceu: bool, motivo := "") -> void:
	if estado != "jogo": return
	estado = "venceu" if venceu else "perdeu"; var M: float = dif.pts * modif.pts * (1.25 if rp.has("ganancia") else 1.0); var L := [["Monstros e ondas", pontos]]
	if venceu:
		var a := mini(n, 400) * 8 * M; var b := defesa * 60 * M; var c := maxf(0, 300 - tempo) * 12 * M; L.append_array([["Tropas vivas (%d)" % n, a], ["Defesa (%d)" % defesa, b], ["Rapidez", c]]); pontos += a + b + c
		if semPerder: L.append(["Sem perder tropas", 5000 * M]); pontos += 5000 * M
	pontos = roundf(pontos); var mk_ := ""; for k in dano: if (PODERES.has(k) or D.ALIADOS.has(k) or k == "hab") and dano[k] > dano.get(mk_, 0.0): mk_ = k
	resumo = {venceu = venceu, motivo = motivo, L = L, onda = onda + 1, melhor = [] if mk_ == "" else [D.HEROIS[heroi].hab if mk_ == "hab" else D.ALIADOS.get(mk_, PODERES[mk_].t if PODERES.has(mk_) else ""), roundi(dano[mk_])]}
	if v: v.acabou()

# ---------- poderes e escolhas ----------
var rn := 0 # nível
var ra := 0.0 # abates na barra
var rp := {} # poderes e seus níveis
var rf := [] # escolhas pendentes: n = nível, e = especial, p = prêmio (raro ou melhor), l = baú (lendário)
var ro := [] # opções na mesa: {k, r}
var rc := [] # combinações
var rban := []
var rtroca := 1
var rbane := 2
var escolhendo := false
func zera_poderes() -> void: rn = 0; ra = 0; rp = {}; rf = []; ro = []; rc = []; rban = []; rtroca = 1; rbane = 2; escolhendo = false
func teto(k: String) -> int: return int(PODERES[k].teto)
func val(k: String, l: int) -> float: return PODERES[k].v * l
func pw(k: String) -> float: return PODERES[k].v * rp[k] if rp.has(k) else 0.0
func pp(k: String) -> float: return PODERES[k].v * rp[k] / 100.0 if rp.has(k) else 0.0
func sorte(p: float) -> bool: return p > 0 and randf() < p
func tem(c: String) -> bool: return rc.has(c)
func sobe_barra(q: float) -> void:
	ra += q
	while ra >= D.abates_para(rn + 1): ra -= D.abates_para(rn + 1); rn += 1; rf.append("e" if rn % D.A_CADA == 0 else "n"); som("nivel")
func _opcoes(tipo: String, fora := []) -> Array:
	var L := []
	for k in PODERES:
		var P: Dictionary = PODERES[k]
		if (P.g == "especial") == (tipo == "e") and (P.g != "heroi" or P.heroi == heroi) and rp.get(k, 0) < teto(k) and not rban.has(k) and not fora.has(k) and (P.pede == "" or rp.has(P.pede)) and not (P.g == "risco" and (tipo == "l" or randf() < 0.55)): L.append(k)
	return L
func _tira(L: Array, tipo: String): # uma opção, ou null
	if L.is_empty(): return null
	var k: String = L.pop_at(randi() % L.size()); var g: String = PODERES[k].g; var x := randf()
	var r := 0 if g == "especial" or g == "risco" else 2 if tipo == "l" else (2 if x < 0.2 else 1) if tipo == "p" else 2 if x < 0.06 else 1 if x < 0.28 else 0
	return {k = k, r = mini(r, teto(k) - rp.get(k, 0) - 1)}
func _tres(tipo: String, fora := []) -> Array:
	var L := _opcoes(tipo, fora); var o := []
	var H := L.filter(func(k): return PODERES[k].g == "heroi"); if H.size() and randf() < 0.35: var x = _tira(H, tipo); o.append(x); L.erase(x.k) # as cartas do herói aparecem mais
	while o.size() < 3 and L.size(): o.append(_tira(L, tipo))
	return o
func oferece() -> void:
	if escolhendo: return
	while rf.size() and ro.is_empty(): ro = _tres(rf[0]); if ro.is_empty(): rf.pop_front(); pontua(200)
	if rf.is_empty(): return
	escolhendo = true; if v: v.mostra_escolha()
func parceiro(k: String) -> String: # combinação que este poder completa
	for id in COMBOS: var c: Dictionary = COMBOS[id]; if not tem(id) and ((c.a == k and rp.has(c.b)) or (c.b == k and rp.has(c.a))): return c.t
	return ""
func _na_mesa() -> Array: return ro.map(func(o): return o.k)
func trocar() -> void:
	if not escolhendo or not rtroca: return
	var o := _tres(rf[0], _na_mesa()); if o.is_empty(): return
	rtroca -= 1; ro = o; if v: v.mostra_escolha()
func banir(k: String) -> void:
	var i := _na_mesa().find(k); if i < 0 or not rbane: return
	var novo = _tira(_opcoes(rf[0], _na_mesa()), rf[0]); if not novo and ro.size() == 1: return
	rbane -= 1; rban.append(k); if novo: ro[i] = novo
	else: ro.remove_at(i)
	if v: v.mostra_escolha()
func pega(k: String) -> void:
	if not escolhendo: return
	var i := _na_mesa().find(k); if i < 0: return
	var q: int = D.RARO[ro[i].r].n; rf.pop_front(); ro = []; escolhendo = false; da_poder(k, q); sfx("brilho", squadX, 1.4, SZ - 0.5, 2.4, 0.5, 0, 0.8); som("poder"); ritmo = 0.45; if v: v.fecha_escolha()
	oferece()
func da_poder(k: String, q := 1) -> void:
	var antes: int = rp.get(k, 0); rp[k] = mini(teto(k), antes + q); q = rp[k] - antes; if v: v.viu(k, 2)
	match k:
		"recrutas": ganha_tropas(int(val(k, q)))
		"muralha": defesa += int(val(k, q))
		"sagrado": sagrado += int(val(k, q))
		"fenix": if not antes: fenix = true
		"vidro": defesa = ceili(defesa / 2.0)
		"ganancia": perde_tropas(int(n * 0.2), true)
	for id in COMBOS:
		var c: Dictionary = COMBOS[id]
		if not tem(id) and rp.has(c.a) and rp.has(c.b): rc.append(id); if v: v.viu("c_" + id, 2); v.aviso("Combinação!", "%s: %s" % [c.t, c.d.to_lower()], 3); som("combo")
