extends Node
# Só no APK de teste do emulador: quando a partida começa pelo toque no botão, joga um pouco sozinho, confere e abre o compartilhar.
var J
var ini := 0.0
var alvo := 0.0
var mexeu := false
var quadros := 0

func _ready() -> void: J = get_parent(); print("PROVA pronta")
func _process(dt: float) -> void:
	var r = J.r
	if ini == 0:
		if r.estado != "jogo": return
		if r.escolhendo: # o Arsenal abre com uma carta, e com ela na tela o dedo não move o exército
			if r.ro.size(): r.pega(r.ro[0].k)
			return
		ini = 0.001; print("PROVA comecou"); r.n = 80; r.formacao(); alvo = r.alvoX
	if ini < 0: return
	ini += dt; quadros += 1; r.defesa = 30
	if absf(r.alvoX - alvo) > 0.3 and not mexeu: mexeu = true; print("PROVA dedo move ", r.alvoX)
	if r.escolhendo:
		if fmod(ini, 6.0) > 5.0 and r.ro.size(): r.pega(r.ro[0].k)
	if ini > 60:
		ini = -1; print("PROVA fim onda ", r.onda + 1, " abates ", r.abates, " especiais ", r.especiais, " som ", J.som_.ligado, " quadros ", quadros); r.termina(true)
		await get_tree().create_timer(8).timeout; print("PROVA resultado"); await get_tree().create_timer(8).timeout; J.telas._compartilha()
