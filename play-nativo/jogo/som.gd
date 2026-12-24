extends Node
# Sons e música, gravados do jogo atual por ferramentas/exporta_dados.cjs. A música tem três versões: ela acelera quando a horda chega perto.
const D := preload("res://jogo/dados.gd")
const VARIA := {abate = 4, tiro_maga = 3, tiro_besteiro = 2, tiro_cavaleiro = 2, tiro_barbaro = 2, quebra = 2, explode = 2}
const BPM := [104.0, 135.0, 166.0]
var ligado := true
var musica_ligada := true
var espera: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://jogo/dados/sons.json"))
var sons := {}
var ult := {}
var canais: Array[AudioStreamPlayer] = []
var vez := 0
var mus: Array[AudioStreamPlayer] = []
var atual := -1
var barra := -1

func _ready() -> void:
	for k in espera:
		var L := []
		if VARIA.has(k): for i in VARIA[k]: L.append(load("res://jogo/sons/%s_%d.wav" % [k, i]))
		else: L.append(load("res://jogo/sons/%s.wav" % k))
		sons[k] = L
	for i in 14: var p := AudioStreamPlayer.new(); p.volume_db = -5; add_child(p); canais.append(p)
	for i in 3:
		var s: AudioStreamWAV = load("res://jogo/sons/musica_%d.wav" % i); s.loop_mode = AudioStreamWAV.LOOP_FORWARD; s.loop_end = int(s.mix_rate * 960.0 / BPM[i])
		var p := AudioStreamPlayer.new(); p.stream = s; p.volume_db = -8; add_child(p); mus.append(p)

func toca(k: String) -> void:
	if not ligado: return
	var a := Time.get_ticks_msec(); if a - ult.get(k, -9999) < espera[k]: return
	ult[k] = a; vez = (vez + 1) % canais.size(); var p := canais[vez]; p.stream = sons[k].pick_random(); p.pitch_scale = randf_range(0.94, 1.06) if VARIA.has(k) else 1.0; p.play()

func musica(q: bool) -> void:
	if q and musica_ligada: if atual < 0: atual = 0; barra = 0; mus[0].play()
	if not q or not musica_ligada: for p in mus: p.stop()
	if not q or not musica_ligada: atual = -1

func ritmo(perigo: float) -> void: # troca de versão só na virada do compasso
	if atual < 0: return
	var b := int(mus[atual].get_playback_position() / (240.0 / BPM[atual])) % 4; if b == barra: return
	barra = b; var quer := 2 if perigo > (0.6 if atual == 2 else 0.72) else 1 if perigo > (0.25 if atual else 0.35) else 0
	if quer != atual: mus[atual].stop(); atual = quer; mus[atual].play(b * 240.0 / BPM[atual])
