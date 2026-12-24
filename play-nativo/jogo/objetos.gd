extends RefCounted
# Obstáculos, canhão, barril e painéis dos portões. As formas vêm de dados/objetos.json.gz (ferramentas/exporta_dados.cjs).
const Cenario := preload("res://jogo/cenario.gd")
static var _malhas := {}
static var _pintura := {}
static var _fonte: Font

static func malha(id: String) -> ArrayMesh:
	if _malhas.is_empty():
		var d := FileAccess.get_file_as_bytes("res://jogo/dados/objetos.json.gz").decompress_dynamic(-1, FileAccess.COMPRESSION_GZIP); var J: Dictionary = JSON.parse_string(d.get_string_from_utf8())
		var cm := ShaderMaterial.new(); cm.shader = load("res://jogo/sombreadores/objeto_cor.gdshader"); var tm := ShaderMaterial.new(); tm.shader = load("res://jogo/sombreadores/objeto_traco.gdshader"); cm.next_pass = tm
		for k in J:
			var O: Dictionary = J[k]; var n: int = O.pos.size() / 3; var v := PackedVector3Array(); var nn := PackedVector3Array(); var c := PackedColorArray(); var l := PackedFloat32Array(); var x := PackedInt32Array()
			for i in n: var a := i * 3; v.append(Vector3(O.pos[a], O.pos[a + 1], O.pos[a + 2])); nn.append(Vector3(O.nor[a], O.nor[a + 1], O.nor[a + 2])); c.append(Color(O.cor[a], O.cor[a + 1], O.cor[a + 2], minf(1, O.traco[i]))); l.append_array([O.liso[a], O.liso[a + 1], O.liso[a + 2], 0.0])
			for i in range(0, O.idx.size(), 3): x.append_array([int(O.idx[i]), int(O.idx[i + 2]), int(O.idx[i + 1])])
			var A := []; A.resize(Mesh.ARRAY_MAX); A[Mesh.ARRAY_VERTEX] = v; A[Mesh.ARRAY_NORMAL] = nn; A[Mesh.ARRAY_COLOR] = c; A[Mesh.ARRAY_CUSTOM0] = l; A[Mesh.ARRAY_INDEX] = x
			var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A, [], {}, Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT); m.surface_set_material(0, cm); _malhas[k] = m
	return _malhas[id]

static func peca(m: Mesh, mat: Material = null) -> MeshInstance3D:
	var o := MeshInstance3D.new(); o.mesh = m; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; if mat: o.material_override = mat
	return o

static func marca(cor: Color, dentro := 0.0, cima := false) -> MeshInstance3D: # no chão
	var q := QuadMesh.new(); q.orientation = PlaneMesh.FACE_Y; q.size = Vector2(2, 2); var m := ShaderMaterial.new(); m.shader = load("res://jogo/sombreadores/marca%s.gdshader" % ("_cima" if cima else "")); m.set_shader_parameter("cor", cor); m.set_shader_parameter("dentro", dentro); return peca(q, m)

static func obstaculo(forma: String) -> Node3D: # com três rachaduras escondidas
	var g := Node3D.new(); g.add_child(peca(malha(forma))); var s := marca(Color(0.11, 0.06, 0.29, 0.3)); s.scale = Vector3(2.1, 1, 1.7); s.position.y = 0.02; g.add_child(s); if forma == "gaiola": return g
	var z: float = {tronco = 1.36, rocha = 1.75, barricada = 0.5, bau = 1.02}[forma]
	if not _pintura.has("racha"): var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color("1a0f08"); m.cull_mode = BaseMaterial3D.CULL_DISABLED; _pintura.racha = m
	for q in 3:
		var r := Node3D.new(); r.name = "racha%d" % q; r.visible = false; var x := -0.7 + q * 0.6; var y := 0.5 + (q % 2) * 0.5
		for i in 4: var t := QuadMesh.new(); t.size = Vector2(0.13, 0.62); var a := (0.7 if i % 2 else -0.6) + q * 0.2; var p := peca(t, _pintura.racha); p.position = Vector3(x, y, z); p.rotation.z = a; r.add_child(p); x -= sin(a) * 0.5; y += cos(a) * 0.48
		g.add_child(r)
	return g

static func painel() -> MeshInstance3D: # portão ou prêmio: placa colorida com texto
	var q := QuadMesh.new(); q.size = Vector2(2.7, 1.25); var o := peca(q); var l := Label3D.new(); l.name = "txt"; l.pixel_size = 0.01; l.position = Vector3(0, -0.07, 0.03); l.shaded = false; l.double_sided = true; l.render_priority = 2; l.outline_render_priority = 1; l.outline_modulate = Color("1d2440"); l.outline_size = 16
	if not _fonte: _fonte = load("res://jogo/fonte/baloo-2-latin-800-normal.woff2")
	l.font = _fonte; o.add_child(l); return o

static func pinta(o: MeshInstance3D, txt: String, cor: String) -> void:
	if not _pintura.has(cor):
		var im := Image.create(270, 125, false, Image.FORMAT_RGB8); var c := Color(cor); im.fill(Color.WHITE); im.fill_rect(Rect2i(10, 10, 250, 105), c); im.fill_rect(Rect2i(10, 10, 250, 30), c.lerp(Color.WHITE, 0.19)); im.generate_mipmaps()
		var m := ShaderMaterial.new(); m.shader = load("res://jogo/sombreadores/chapado.gdshader"); m.set_shader_parameter("tex", ImageTexture.create_from_image(im)); _pintura[cor] = m
	o.material_override = _pintura[cor]; var l: Label3D = o.get_node("txt"); l.font_size = 38 if txt.length() > 7 else 50 if txt.length() > 4 else 82; l.text = txt
