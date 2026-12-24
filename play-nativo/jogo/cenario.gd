extends Node3D
# Cenário da partida: céu, horizonte, pista e mata. As formas vêm de dados/cen_<nome>.bin.gz (ferramentas/exporta_cenarios.cjs).
const BORDA := 6.5
var pista: ShaderMaterial
var mchao: ShaderMaterial
var horiz: ShaderMaterial
var ceu := ShaderMaterial.new()
var cor := ShaderMaterial.new()
var cor_traco := ShaderMaterial.new() # a mesma cor, seguida do contorno
var traco := ShaderMaterial.new()
var flocos: MultiMeshInstance3D
var mata := {} # cenário -> peças dele, prontas desde a abertura para não engasgar
var andou := 0.0
var andou_pista := 0.0

static func img(k: String) -> Texture2D: return load("res://jogo/img/%s.webp" % k)
static func img_tiro(h: String) -> Texture2D: return load("res://jogo/img/tiro_%s.png" % h)
static func sombreador(k: String) -> Shader: return load("res://jogo/sombreadores/%s.gdshader" % k)
static func vec(c: String) -> Vector3: var x := Color(c); return Vector3(x.r, x.g, x.b)

func poe(malha: Mesh, mat: Material, pos: Vector3) -> MeshInstance3D:
	var o := MeshInstance3D.new(); o.mesh = malha; o.material_override = mat; o.position = pos
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(o); return o

func plano(w: float, h: float) -> QuadMesh: var q := QuadMesh.new(); q.size = Vector2(w, h); return q

func _ready() -> void:
	ceu.shader = sombreador("ceu"); var c := poe(plano(1, 1), ceu, Vector3.ZERO); c.custom_aabb = AABB(Vector3(-500, -500, -500), Vector3(1000, 1000, 1000))
	mchao = ShaderMaterial.new(); mchao.shader = sombreador("chapado"); var chao := plano(300, 300); chao.orientation = PlaneMesh.FACE_Y; poe(chao, mchao, Vector3(0, -0.06, -80))
	pista = ShaderMaterial.new(); pista.shader = sombreador("chapado"); pista.set_shader_parameter("repete", Vector2(1, 200.0 / 13)); var p := plano(BORDA * 2, 200); p.orientation = PlaneMesh.FACE_Y; poe(p, pista, Vector3(0, 0, -80))
	horiz = ShaderMaterial.new(); horiz.shader = sombreador("figura"); horiz.render_priority = -2; var h := 120 * 344.0 / 900; poe(plano(120, h), horiz, Vector3(0, h * 0.28, -150))
	cor.shader = sombreador("mata_cor"); cor_traco.shader = cor.shader; traco.shader = sombreador("mata_traco"); cor_traco.next_pass = traco
	var J: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://jogo/dados/cenarios.json")); for k in J: mata[k] = _mata(k, J[k])
	var disco := ArrayMesh.new(); var A := []; A.resize(Mesh.ARRAY_MAX); A[Mesh.ARRAY_VERTEX] = PackedVector3Array(range(6).map(func(i): return Vector3(cos(i * PI / 3), sin(i * PI / 3), 0) * 0.075)); A[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5])
	var mf := ShaderMaterial.new(); mf.shader = sombreador("flocos"); disco.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A); disco.surface_set_material(0, mf)
	flocos = _multi(disco, 150); add_child(flocos); for i in 150: flocos.multimesh.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * randf_range(0.5, 1.3)), Vector3(randf_range(-13, 13), randf_range(0, 10), randf_range(-40, 6))))
	mata.campo.visible = true # entra no aquecimento da abertura, com os flocos

func _multi(malha: Mesh, q: int) -> MultiMeshInstance3D:
	var m := MultiMesh.new(); m.transform_format = MultiMesh.TRANSFORM_3D; m.mesh = malha; m.instance_count = q; m.custom_aabb = AABB(Vector3(-500, -500, -500), Vector3(1000, 1000, 1000))
	var o := MultiMeshInstance3D.new(); o.multimesh = m; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; return o

func _mata(k: String, J: Dictionary) -> Node3D: # um desenho por peça, mais um do contorno
	var d := FileAccess.get_file_as_bytes("res://jogo/dados/cen_%s.bin.gz" % k).decompress(int(J.bytes), FileAccess.COMPRESSION_GZIP); var g := Node3D.new(); g.visible = false; add_child(g); var o := [0]
	var le := func(q: int) -> PackedByteArray: var b := d.slice(o[0], o[0] + q * 4); o[0] += q * 4; return b
	for P in J.pecas:
		var n := int(P.n); var A := []; A.resize(Mesh.ARRAY_MAX); A[Mesh.ARRAY_VERTEX] = le.call(n * 3).to_vector3_array(); A[Mesh.ARRAY_NORMAL] = le.call(n * 3).to_vector3_array(); A[Mesh.ARRAY_COLOR] = le.call(n * 4).to_color_array(); A[Mesh.ARRAY_CUSTOM0] = le.call(n * 4).to_float32_array(); A[Mesh.ARRAY_INDEX] = le.call(int(P.idx)).to_int32_array()
		var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A, [], {}, Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT); m.surface_set_material(0, cor_traco if P.traco else cor)
		var q := int(P.q); var L: PackedFloat32Array = le.call(q * 6).to_float32_array(); var M := _multi(m, q); g.add_child(M)
		for i in q: var a := i * 6; M.multimesh.set_instance_transform(i, Transform3D(Basis(Vector3.UP, L[a + 5]) * Basis.from_scale(Vector3(L[a + 2], L[a + 3], L[a + 4])), Vector3(L[a], 0, L[a + 1])))
	return g

func anda(dz: float) -> void:
	if dz == 0: return
	andou_pista = fmod(andou_pista + dz / 13.0, 1.0); pista.set_shader_parameter("anda", -andou_pista)
	andou = fmod(andou + dz, 132.0); for m in [cor, cor_traco, traco]: m.set_shader_parameter("andou", andou)

func veste(k: String, C: Dictionary, neblina: bool, leve: bool) -> void:
	RenderingServer.global_shader_parameter_set("nevoa", vec(C.nevoa)); RenderingServer.global_shader_parameter_set("longe", Vector2(30, 92) if neblina else Vector2(60, 130))
	for i in 3: ceu.set_shader_parameter(["a", "b", "c"][i], vec(C.ceu[i]))
	mchao.set_shader_parameter("cor", vec(C.chao)); pista.set_shader_parameter("tex", img("pista_" + k)); horiz.set_shader_parameter("tex", img("fundo_" + k))
	for q in mata: mata[q].visible = q == k
	flocos.visible = C.has("flocos") and not leve
	if C.has("flocos"): var m: ShaderMaterial = flocos.multimesh.mesh.surface_get_material(0); m.set_shader_parameter("cor", vec(C.flocos[0])); m.set_shader_parameter("sobe", C.flocos[1])
