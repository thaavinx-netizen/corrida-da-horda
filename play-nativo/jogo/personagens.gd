extends RefCounted
# Personagens: lê dados/<nome>.bin.gz (feito por ferramentas/exporta.cjs) e desenha multidões.
# Cada personagem é uma malha com a animação em textura; todos os iguais saem num desenho só, mais o contorno.

const LARG := 1024
const PASSO := 16 # números por instância: 12 da posição e 4 da animação
static var _info := {}
static var _molde := {}

static func molde(id: String) -> Dictionary:
	if _molde.has(id): return _molde[id]
	if _info.is_empty(): _info = JSON.parse_string(FileAccess.get_file_as_string("res://jogo/dados/elenco.json"))
	var I: Dictionary = _info[id]; var n := int(I.n); var alto := int(I.alto); var t := LARG * alto
	var d := FileAccess.get_file_as_bytes("res://jogo/dados/%s.bin.gz" % id).decompress(int(I.bytes), FileAccess.COMPRESSION_GZIP)
	var p := 0
	var pos := d.slice(p, p + t * 8); p += t * 8
	var nor := d.slice(p, p + t * 4); p += t * 4
	var liso := d.slice(p, p + t * 4); p += t * 4
	var cor := d.slice(p, p + n * 4); p += n * 4
	var roupa := d.slice(p, p + n); p += n
	var perto := d.slice(p, p + int(I.perto) * 4).to_int32_array(); p += int(I.perto) * 4
	var longe := d.slice(p, p + int(I.longe) * 4).to_int32_array()
	var vat := ImageTexture.create_from_image(Image.create_from_data(LARG, alto, false, Image.FORMAT_RGBAH, pos))
	var cm := _material("cor", vat, nor, alto, n)
	cm.next_pass = _material("traco", vat, liso, alto, n)
	var r := {perto = _malha(n, cor, roupa, perto, cm), longe = _malha(n, cor, roupa, longe, cm), clipes = I.clipes, mat = cm, n = n, cor = cor, roupa = roupa, idx = perto, veste = ""}
	_molde[id] = r
	return r

# troca a cor da roupa: [matiz, saturação x, brilho x], ou vazio para a original
static func veste(id: String, c: Array) -> void:
	var M := molde(id); if M.veste == str(c): return
	M.veste = str(c); var cor: PackedByteArray = M.cor.duplicate()
	if c.size():
		for i in M.n:
			if not M.roupa[i] & 1: continue
			var o: int = i * 4; var x := Color8(cor[o], cor[o + 1], cor[o + 2]); var a := maxf(x.r, maxf(x.g, x.b)); var b := minf(x.r, minf(x.g, x.b)); var l := (a + b) / 2; var s := 0.0 if a == b else (a - b) / (2 - a - b) if l > 0.5 else (a - b) / (a + b)
			s = minf(1, s * c[1]); l = minf(0.93, l * c[2]); var v := l + s * minf(l, 1 - l); x = Color.from_hsv(c[0] / 360.0, 0.0 if v == 0 else 2 * (1 - l / v), v) # HSL para HSV
			cor[o] = x.r8; cor[o + 1] = x.g8; cor[o + 2] = x.b8
	var A: Array = M.perto.surface_get_arrays(0); var k := PackedColorArray(); k.resize(M.n)
	for i in M.n: k[i] = Color8(cor[i * 4], cor[i * 4 + 1], cor[i * 4 + 2], cor[i * 4 + 3])
	A[Mesh.ARRAY_COLOR] = k; M.perto.clear_surfaces(); M.perto.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A); M.perto.surface_set_material(0, M.mat)

# farda do exército: 0 nenhuma, 1 capa, 2 armadura, 3 dourada
static func farda(id: String, nivel: int) -> void:
	var m: ShaderMaterial = molde(id).mat; m.set_shader_parameter("nivel", float(nivel)); m.next_pass.set_shader_parameter("nivel", float(nivel))

static func _material(tipo: String, vat: Texture2D, nor: PackedByteArray, alto: int, n: int) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://jogo/sombreadores/boneco_%s.gdshader" % tipo)
	m.set_shader_parameter("vat", vat); m.set_shader_parameter("vertices", n)
	m.set_shader_parameter("vat_n", ImageTexture.create_from_image(Image.create_from_data(LARG, alto, false, Image.FORMAT_RGBA8, nor)))
	return m

static func _malha(n: int, cor: PackedByteArray, roupa: PackedByteArray, idx: PackedInt32Array, mat: Material) -> ArrayMesh:
	var v := PackedVector3Array(); v.resize(n); var c := PackedColorArray(); c.resize(n); var u := PackedVector2Array(); u.resize(n)
	for i in n: c[i] = Color8(cor[i * 4], cor[i * 4 + 1], cor[i * 4 + 2], cor[i * 4 + 3]); u[i] = Vector2(roupa[i] >> 1, 0)
	for i in range(0, idx.size(), 3): # no Godot a frente da face gira ao contrário
		var a := idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = a
	var A := []; A.resize(Mesh.ARRAY_MAX); A[Mesh.ARRAY_VERTEX] = v; A[Mesh.ARRAY_COLOR] = c; A[Mesh.ARRAY_TEX_UV] = u; A[Mesh.ARRAY_INDEX] = idx
	var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A); m.surface_set_material(0, mat)
	return m

# Lista de bonecos iguais. Dois usos: fixa (entra/tira/avanca, cada um guarda o lugar, para a horda)
# ou refeita a cada quadro (poe/fim, para exército, mortos e chefe).
class Multidao extends RefCounted:
	const TUDO := AABB(Vector3(-500, -500, -500), Vector3(1000, 1000, 1000))
	var buf := PackedFloat32Array(); var dono := PackedInt32Array(); var n := 0; var cabe := 0
	var mm := MultiMesh.new(); var mms: MultiMesh = null; var clipes: Dictionary
	static var _chao: QuadMesh = null

	func _init(pai: Node, id: String, longe := false, sombra := true, q := 32) -> void:
		var M = load("res://jogo/personagens.gd").molde(id); clipes = M.clipes
		mm = _nova(pai, M.longe if longe else M.perto)
		if sombra:
			if _chao == null:
				_chao = QuadMesh.new(); _chao.orientation = PlaneMesh.FACE_Y
				var s := ShaderMaterial.new(); s.shader = load("res://jogo/sombreadores/sombra.gdshader"); _chao.material = s
			mms = _nova(pai, _chao)
		_cresce(q)

	func _nova(pai: Node, malha: Mesh) -> MultiMesh:
		var m := MultiMesh.new(); m.transform_format = MultiMesh.TRANSFORM_3D; m.use_custom_data = true; m.mesh = malha; m.custom_aabb = TUDO
		var o := MultiMeshInstance3D.new(); o.multimesh = m; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; pai.add_child(o)
		return m

	func _cresce(q: int) -> void:
		cabe = q; buf.resize(q * PASSO); dono.resize(q); mm.instance_count = q
		if mms: mms.instance_count = q

	func entra(id: int, x: float, z: float, h: float, clipe: String, ph: float, ritmo: float) -> int:
		if n >= cabe: _cresce(cabe * 2)
		var o := n * PASSO; var C: Dictionary = clipes[clipe]
		buf[o] = h; buf[o + 1] = 0; buf[o + 2] = 0; buf[o + 3] = x
		buf[o + 4] = 0; buf[o + 5] = h; buf[o + 6] = 0; buf[o + 7] = 0
		buf[o + 8] = 0; buf[o + 9] = 0; buf[o + 10] = h; buf[o + 11] = z
		buf[o + 12] = ph; buf[o + 13] = C.f0; buf[o + 14] = C.n; buf[o + 15] = ritmo
		dono[n] = id; n += 1
		return n - 1

	# tira e põe o último no lugar; devolve quem mudou de lugar (ou -1)
	func tira(s: int) -> int:
		n -= 1
		if s == n: return -1
		var a := s * PASSO; var b := n * PASSO
		for i in PASSO: buf[a + i] = buf[b + i]
		dono[s] = dono[n]
		return dono[s]

	func avanca(z: PackedFloat32Array) -> void:
		var o := 11
		for s in n:
			buf[o] = z[dono[s]]; o += PASSO

	# igual ao de cima, mas devolve quem já chegou perto e precisa da malha completa
	func avanca_ate(z: PackedFloat32Array, limite: float) -> PackedInt32Array:
		var r := PackedInt32Array(); var o := 11
		for s in n:
			var i := dono[s]; var a := z[i]; buf[o] = a; o += PASSO; if a > limite: r.append(i)
		return r

	# ritmo: voltas por segundo (o passo não pula quando muda); tom: brilho de 0 a 15 ou um dos tons do sombreador
	func anima(s: int, ritmo: float, tom: float, tempo: float) -> void:
		var o := s * PASSO; var antes := fmod(buf[o + 15], 16.0); if antes != ritmo: buf[o + 12] = fposmod(buf[o + 12] + tempo * (antes - ritmo), 1.0)
		buf[o + 15] = ritmo + 16.0 * tom

	func clipe(s: int, nome: String, fase: float, ritmo: float) -> void:
		var o := s * PASSO; var C: Dictionary = clipes[nome]; buf[o + 12] = fase; buf[o + 13] = C.f0; buf[o + 14] = -C.n if C.fica else C.n; buf[o + 15] = floorf(buf[o + 15] / 16.0) * 16.0 + ritmo

	func poe(x: float, y: float, z: float, h: float, clipe: String, fase: float, giro := 0.0, luz := 0.0, rx := 0.0) -> void:
		if n >= cabe: _cresce(cabe * 2)
		var o := n * PASSO; var C: Dictionary = clipes[clipe]; var c := cos(giro) * h; var s := sin(giro) * h; var a := cos(rx); var b := sin(rx)
		buf[o] = c; buf[o + 1] = 0.0; buf[o + 2] = s; buf[o + 3] = x
		buf[o + 4] = b * s; buf[o + 5] = a * h; buf[o + 6] = -b * c; buf[o + 7] = y
		buf[o + 8] = -a * s; buf[o + 9] = b * h; buf[o + 10] = a * c; buf[o + 11] = z
		buf[o + 12] = fase; buf[o + 13] = C.f0; buf[o + 14] = -C.n if C.fica else C.n; buf[o + 15] = 16.0 * luz
		n += 1

	func manda() -> void:
		mm.visible_instance_count = n
		if mms: mms.visible_instance_count = n
		if n == 0: return
		mm.buffer = buf
		if mms: mms.buffer = buf

	func fim() -> void:
		manda(); n = 0
