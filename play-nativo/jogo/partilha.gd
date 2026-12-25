extends RefCounted
# Imagem do resultado e o "compartilhar" do Android, sem plugin.
const D := preload("res://jogo/dados.gd")
const Ui := preload("res://jogo/ui.gd")

static func imagem(T) -> Image: # T: telas.gd
	var r = T.r; var R: Dictionary = r.resumo; var v := SubViewport.new(); v.size = Vector2i(1080, 1350); v.render_target_update_mode = SubViewport.UPDATE_ALWAYS; T.add_child(v)
	var f := TextureRect.new(); f.texture = load("res://jogo/img/fundo.webp"); f.size = v.size; f.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; f.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; v.add_child(f); var h: TextureRect = T.foto(r.heroi, 400); h.position = Vector2(364, 300); v.add_child(h)
	var esc := func(t: String, y: float, tam: int, cor: String, borda := 0) -> void:
		var l := Ui.rotulo(t, tam, Color(cor), false, false, HORIZONTAL_ALIGNMENT_CENTER); l.position = Vector2(0, y - tam); l.size = Vector2(1080, tam * 1.4); if borda: Ui.contorno(l, borda); l.add_theme_color_override("font_outline_color", Color("14306b"))
		v.add_child(l)
	esc.call("PLAY", 120, 74, "ffd23f", 24); esc.call("HORDEX", 260, 150, "ffffff", 34)
	var p := Panel.new(); p.add_theme_stylebox_override("panel", Ui.caixa(Color.WHITE, 50)); p.position = Vector2(80, 700); p.size = Vector2(920, 570); v.add_child(p)
	esc.call(D.num(R.pontos) + " pontos", 820, 100, "2f7bff"); esc.call("Venci%s: %s em %s" % [" com " + T.s.nome_de(r.heroi) if T.s.d.nomes.get(r.heroi, "") else "", T.nome_modo(), D.relogio(r.tempo)] if R.venceu else "%s, onda %d" % [T.nome_modo(), R.onda], 905, 46, "1d2440")
	var y := 960
	for x in [["Abates", D.num(r.abates)], ["Maior combo", D.num(r.maiorCombo)], ["Melhor poder", R.melhor[0] if R.melhor.size() else "nenhum"], ["Patente", R.patente]]:
		var c := Ui.pilha([Ui.rotulo(x[0], 46, Ui.CINZA, true, true), Ui.rotulo(x[1], 46, Ui.TINTA, false, false, HORIZONTAL_ALIGNMENT_RIGHT)], 10, true); c.position = Vector2(140, y); c.size = Vector2(800, 70); v.add_child(c); y += 72
	for i in 3: await T.get_tree().process_frame
	await RenderingServer.frame_post_draw; var im := v.get_texture().get_image(); v.queue_free(); return im

static func manda(im: Image, texto: String) -> bool:
	if not Engine.has_singleton("AndroidRuntime"): return false
	var act = Engine.get_singleton("AndroidRuntime").getActivity(); var W := JavaClassWrapper
	var CV = W.wrap("android.content.ContentValues"); var v = CV.ContentValues(); v.put("_display_name", "play-hordex-%d.png" % Time.get_unix_time_from_system()); v.put("mime_type", "image/png"); v.put("relative_path", "Pictures/Play Hordex")
	var uri = act.getContentResolver().insert(W.wrap("android.provider.MediaStore$Images$Media").getContentUri("external_primary"), v); if not uri: print("PARTILHA sem uri ", W.get_exception()); return false
	var saida = act.getContentResolver().openOutputStream(uri); if not saida: print("PARTILHA sem arquivo"); return false
	saida.write(im.save_png_to_buffer()); saida.close()
	var I = W.wrap("android.content.Intent"); var i = I.Intent("android.intent.action.SEND"); i.setType("image/png"); i.putExtra("android.intent.extra.TEXT", texto); i.putExtra("android.intent.extra.STREAM", uri); i.addFlags(1)
	i.setClipData(W.wrap("android.content.ClipData").newRawUri("", uri)); act.startActivity(I.createChooser(i, "Compartilhar resultado")); var e = W.get_exception(); if e: print("PARTILHA erro ", e.toString()); return false
	print("PARTILHA aberta"); return true
