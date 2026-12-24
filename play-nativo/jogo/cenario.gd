extends Node3D
# Cenário dos Campos: céu, horizonte, nuvens, pista de pedra e mato, iguais aos do jogo atual.
const MEIO := 3.0
const LADO := 4.75
const BORDA := 6.5
const SOL := Color(1.47, 1.44, 1.365) # o quanto o sol clareia o chão
const DECO := [["c_arvore_verde", 4.2, 6], ["c_arvore_outono", 4.0, 3], ["c_pinheiro", 4.8, 6], ["c_arbusto", 1.4, 4], ["c_arbusto_flores", 1.4, 3], ["c_arbusto_frutas", 1.4, 2], ["c_rocha_grande", 2.2, 3], ["c_pedra_media", 1.2, 2], ["c_toco", 1.0, 2], ["c_barril", 1.1, 1], ["c_caixa", 1.0, 1], ["c_placa", 1.6, 1], ["c_cerca", 1.0, 3]]
var pista: ShaderMaterial
var nuvens := []
var matas := []
var camadas := {}
var sombras: MultiMesh
var ultimoX := INF
var ceu := ShaderMaterial.new()
var mchao: ShaderMaterial
var horiz: ShaderMaterial
var andou := 0.0

static func img(k: String) -> Texture2D: return load("res://jogo/img/%s.webp" % k)
static func img_tiro(h: String) -> Texture2D: return load("res://jogo/img/tiro_%s.png" % h)
static func aspecto(k: String) -> float: var t := img(k); return float(t.get_width()) / t.get_height()

func chapado(cor: Color, tex: Texture2D = null, recorta := 0.0, claro := 1.0) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://jogo/sombreadores/chapado.gdshader")
	m.set_shader_parameter("cor", Vector3(cor.r, cor.g, cor.b)); m.set_shader_parameter("recorta", recorta); m.set_shader_parameter("claro", claro)
	if tex: m.set_shader_parameter("tex", tex)
	return m

func poe(malha: Mesh, mat: Material, pos: Vector3) -> MeshInstance3D:
	var o := MeshInstance3D.new(); o.mesh = malha; o.material_override = mat; o.position = pos
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(o); return o

func plano(w: float, h: float) -> QuadMesh: var q := QuadMesh.new(); q.size = Vector2(w, h); return q

func placa(k: String, h: float, pos: Vector3, ordem: int, w := 0.0) -> MeshInstance3D: # figura do céu, sem neblina
	var m := ShaderMaterial.new(); m.shader = load("res://jogo/sombreadores/figura.gdshader"); m.set_shader_parameter("tex", img(k)); m.render_priority = ordem
	return poe(plano(w if w > 0 else h * aspecto(k), h), m, pos)

func _ready() -> void:
	ceu.shader = load("res://jogo/sombreadores/ceu.gdshader")
	var c := poe(plano(1, 1), ceu, Vector3.ZERO); c.custom_aabb = AABB(Vector3(-500, -500, -500), Vector3(1000, 1000, 1000))
	var chao := plano(300, 300); chao.orientation = PlaneMesh.FACE_Y; mchao = chapado(SOL * Color("7cd36b")); poe(chao, mchao, Vector3(0, -0.03, -80))
	var p := plano(BORDA * 2, 200); p.orientation = PlaneMesh.FACE_Y
	pista = chapado(SOL, _pedras()); pista.set_shader_parameter("repete", Vector2(1, 200.0 / 13)); poe(p, pista, Vector3(0, 0, -80))
	for b in [[-BORDA - 0.25, 0.5, 0.55, "a89d8e"], [BORDA + 0.25, 0.5, 0.55, "a89d8e"], [-MEIO - 0.1, 0.22, 0.3, "7f766a"], [MEIO + 0.1, 0.22, 0.3, "7f766a"]]:
		var x := BoxMesh.new(); x.size = Vector3(b[1], b[2], 200); poe(x, chapado(Color(b[3])), Vector3(b[0], b[2] / 2, -80))
	var w := 120.0; var h := w / aspecto("horiz"); horiz = placa("horiz", h, Vector3(0, h * 0.28, -150), -2, w).material_override
	var i := 0
	for k in [["n1", 12], ["n2", 9], ["n3", 7], ["n4", 5], ["n5", 6], ["n6", 4], ["n2", 8], ["n3", 6]]:
		nuvens.append([placa(k[0], k[1], Vector3(randf_range(-70, 70), 18 + (i * 37 % 40), -158 - i), -3), randf_range(0.4, 1.3)]); i += 1
	_mato()

func _pedras() -> Texture2D: # blocos desencontrados, mais claros nas faixas laterais
	var im := Image.create(512, 512, false, Image.FORMAT_RGB8); im.fill(Color("7d7468"))
	var px := func(x: float) -> float: return (x + BORDA) / (2 * BORDA) * 512
	for f in [[-BORDA, -MEIO, "b9a888", 2], [-MEIO, MEIO, "a39a90", 4], [MEIO, BORDA, "b9a888", 2]]:
		var a: float = px.call(f[0]); var b: float = px.call(f[1]); var w: float = (b - a) / f[3]
		for l in 8: for i in range(-1, f[3] + 1):
			var x0 := maxf(a, a + (i + (l % 2) / 2.0) * w) + 2; var x1 := minf(b, a + (i + 1 + (l % 2) / 2.0) * w) - 2
			if x1 - x0 < 6: continue
			var d := ((l * 7 + i * 5 + 9) % 6 - 2.5) * 0.012; var c := Color(f[2]); c = Color(c.r + d, c.g + d, c.b + d)
			im.fill_rect(Rect2i(int(x0), l * 64 + 2, int(x1 - x0), 60), c); im.fill_rect(Rect2i(int(x0), l * 64 + 2, int(x1 - x0), 4), c.lerp(Color.WHITE, 0.13))
	im.generate_mipmaps(); return ImageTexture.create_from_image(im)

func _multi(malha: Mesh, q: int) -> MultiMesh:
	var m := MultiMesh.new(); m.transform_format = MultiMesh.TRANSFORM_3D; m.mesh = malha; m.instance_count = q; m.custom_aabb = AABB(Vector3(-500, -500, -500), Vector3(1000, 1000, 1000))
	var o := MultiMeshInstance3D.new(); o.multimesh = m; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(o); return m

func _mato() -> void: # um desenho por figura e um para todas as sombras
	var lista := []; for d in DECO: for q in d[2]: lista.append(d)
	for i in 74:
		var d: Array = lista[i % lista.size()]; var k: String = d[0]; var h: float = d[1]; var l := h * aspecto(k)
		if not camadas.has(k):
			var g := plano(l, h); g.center_offset = Vector3(0, h / 2, 0); g.material = chapado(Color.WHITE, img(k), 0.5, 1.05); camadas[k] = [g, 0]
		matas.append({k = k, i = camadas[k][1], x = (1 if i % 2 else -1) * randf_range(9.2 if h > 3 else 7.7, 21), z = randf_range(-115, 14), e = randf_range(0.85, 1.35), l = l * 0.9, f = h * 0.4}); camadas[k][1] += 1
	for k in camadas: camadas[k] = _multi(camadas[k][0], camadas[k][1])
	var s := QuadMesh.new(); s.orientation = PlaneMesh.FACE_Y; s.material = ShaderMaterial.new(); s.material.shader = load("res://jogo/sombreadores/sombra.gdshader"); s.material.set_shader_parameter("tamanho", Vector2(1, 1)); sombras = _multi(s, matas.size())

func anda(dt: float, dz: float, cam: Vector3) -> void:
	for n in nuvens: n[0].position.x += n[1] * dt; if n[0].position.x > 90: n[0].position.x = -90
	if dz: andou = fmod(andou + dz / 13.0, 1.0); pista.set_shader_parameter("anda", -andou)
	if dz == 0 and absf(cam.x - ultimoX) < 0.02: return
	ultimoX = cam.x; var j := 0
	for m in matas:
		m.z += dz; if m.z > 16: m.z -= 131
		camadas[m.k].set_instance_transform(m.i, Transform3D(Basis(Vector3.UP, atan2(cam.x - m.x, cam.z - m.z) * 0.85).scaled(Vector3.ONE * m.e), Vector3(m.x, 0, m.z)))
		sombras.set_instance_transform(j, Transform3D(Basis.from_scale(Vector3(m.l * m.e, 1, m.f * m.e)), Vector3(m.x, 0, m.z))); j += 1

func veste(C: Dictionary, neblina: bool) -> void:
	var N := Color(C.nevoa); RenderingServer.global_shader_parameter_set("nevoa", Vector3(N.r, N.g, N.b)); RenderingServer.global_shader_parameter_set("longe", Vector2(30, 92) if neblina else Vector2(55, 130))
	for i in 3: var x := Color(C.ceu[i]); ceu.set_shader_parameter(["a", "b", "c"][i], Vector3(x.r, x.g, x.b))
	var c := SOL * Color(C.chao); mchao.set_shader_parameter("cor", Vector3(c.r, c.g, c.b)); c = SOL * Color(C.pista); pista.set_shader_parameter("cor", Vector3(c.r, c.g, c.b))
	horiz.set_shader_parameter("tom", C.tom); for k in camadas: camadas[k].mesh.material.set_shader_parameter("tom", C.tom)
