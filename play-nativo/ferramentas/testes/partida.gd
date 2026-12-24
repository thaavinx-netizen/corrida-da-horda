extends SceneTree
# O jogo de verdade (desenho, sons, telas), jogado sozinho e sem tela, à procura de erro de script.
# Uso: godot --headless --path . -s ferramentas/testes/partida.gd -- heroi dificuldade [modo]     procure por "SCRIPT ERROR" na saída
func _init() -> void: _roda.call_deferred()
func _roda() -> void:
	var A := OS.get_cmdline_user_args(); var J = load("res://jogo/principal.tscn").instantiate(); root.add_child(J); J.set_process(false)
	while not J.telas.aberto: await process_frame
	var r = J.r; J.s.d.heroi = A[0]; J.s.d.dif = int(A[1]); J.s.d.modo = A[2] if A.size() > 2 else "partida"; J.joga(); var q := 0; var pior := 0
	while r.estado == "jogo" and q < 14000 and r.onda < 17:
		q += 1; r.defesa = 30
		if r.n < 150: r.n = 150; r.formacao()
		if r.escolhendo and q % 20 == 0: r.pega(r.ro.pick_random().k)
		elif r.escolhendo and q % 50 == 7: r.trocar()
		if q % 40 == 0: r.alvoX = [-r.LADO, 0.0, 0.0, r.LADO].pick_random()
		if q % 900 == 0: J.pausa(); await process_frame; J.segue()
		var t0 := Time.get_ticks_usec(); J.quadro(0.033); pior = maxi(pior, Time.get_ticks_usec() - t0)
		if q % 5 == 0: await process_frame
	print("PARTIDA ", A, " ", r.estado, " onda ", r.onda + 1, " abates ", r.abates, " quadros ", q, " pior ", pior / 1000, " ms, poderes ", r.rp.size(), " aliados ", r.aliados); await create_timer(1).timeout
	if r.estado == "jogo": r.termina(false); await create_timer(1).timeout
	for t in ["loja", "missoes", "album", "ranking", "ajustes"]: J.inicio(); J.telas.abre(t); await process_frame; J.telas.fecha_tela()
	quit()
