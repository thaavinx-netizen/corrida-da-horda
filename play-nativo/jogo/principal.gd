extends Node3D
# Etapa 1 do Play Hordex nativo: horda sem fim para medir a fluidez no celular.
# A horda, o exército em formação e os tiros seguem as regras do jogo atual (site/play/regras.js); quem cai volta para o fim da fila.
const Personagens := preload("res://jogo/personagens.gd")
const Cenario := preload("res://jogo/cenario.gd")
const Painel := preload("res://jogo/painel.gd")

const MEIO := 3.0
const LADO := 4.75
const SZ := 2.0
const VEL := 2.6
const CADENCIA := 0.42
const CARAS := ["goblin", "esqueleto", "xama", "ciclope", "escudeiro", "corredor", "bombardeiro", "elite"]
const ALTURA := [1.2, 1.25, 1.35, 1.45, 1.74, 1.25, 1.48, 2.75]
const VIDA := [1.0, 1.0, 1.6, 2.4, 7.0, 2.0, 2.2, 30.0]
const LONGE := -20.0 # daqui para trás, malha simplificada
const TAMANHOS := [300, 600, 900, 1500, 2500, 4000]

var cen: Node3D
var cam := Camera3D.new()
var painel: CanvasLayer
var t := 0.0
var squadX := 0.0
var alvoX := 0.0
var faixa := 0
var abates := 0
var shake := 0.0

# ---------- horda: uma lista por característica, para a conta ser rápida ----------
var total := 0
var mx := PackedFloat32Array()
var mz := PackedFloat32Array()
var mhp := PackedFloat32Array()
var mmax := PackedFloat32Array()
var mflash := PackedFloat32Array()
var mk := PackedInt32Array()
var mslot := PackedInt32Array()
var mlonge := PackedByteArray()
var mult := PackedInt32Array() # último tiro que acertou
var perto := []
var longe := []
var fundo := -38.0
var coluna := 0
var elites: Array[int] = []

# ---------- grade para achar monstros perto ----------
const GX := 8
const GZ := 110
var grade := PackedInt32Array()
var prox := PackedInt32Array()
var largos: Array[int] = []

func _ready() -> void:
	randomize(); grade.resize(GX * GZ)
	cen = Cenario.new(); add_child(cen)
	cam.keep_aspect = Camera3D.KEEP_HEIGHT; cam.fov = 62; cam.near = 0.5; cam.far = 220; add_child(cam); cam.make_current()
	get_viewport().size_changed.connect(_tela); _tela()
	for k in CARAS.size():
		perto.append(Personagens.Multidao.new(self, CARAS[k])); longe.append(Personagens.Multidao.new(self, CARAS[k], true)); soltos.append(Personagens.Multidao.new(self, CARAS[k], false, false))
	exercito = Personagens.Multidao.new(self, "besteiro", false, true, 64); orc = Personagens.Multidao.new(self, "orc", false, true, 1)
	_efeitos(); formacao()
	painel = Painel.new(); add_child(painel); painel.troca_horda.connect(horda); painel.medir.connect(comeca_medida)
	horda(300 if OS.has_feature("teste") else 900) # o emulador não tem placa de vídeo

func _tela() -> void:
	var s := get_viewport().get_visible_rect().size; var r := Vector2(get_window().size)
	RenderingServer.global_shader_parameter_set("grossura", 1.3 * r.x / 390.0 if s.x < s.y else 1.3 * r.y / 390.0)

func horda(q: int) -> void:
	for k in 8: perto[k].n = 0; longe[k].n = 0
	total = q; elites.clear(); fundo = -20.0; coluna = 0
	for a in [mx, mz, mhp, mmax, mflash]: a.resize(q)
	for a in [mk, mslot, mult, prox]: a.resize(q)
	mlonge.resize(q); var cada := maxi(1, q / 5)
	for i in q:
		var u := randf(); var k := 0 if u < 0.5 else 1 if u < 0.83 else 2 if u < 0.92 else 3
		if i % cada == cada / 2: k = 7
		elif u > 0.985: k = 4
		elif u > 0.97: k = 5
		elif u > 0.955: k = 6
		mk[i] = k; mslot[i] = -1; if k == 7: elites.append(i)
		nasce(i)
	painel.escolheu(q)

func nasce(i: int) -> void: # no fim da fila, na próxima coluna; acima de 900 a fila aperta, para todos caberem na vista
	var cols := 12; var k := mk[i]; var aperto := 0.56 if total <= 900 else 0.4 if total <= 1500 else 0.28 if total <= 2500 else 0.2
	coluna += 1; if coluna >= cols: coluna = 0; fundo -= aperto
	mx[i] = (coluna - 5.5) * 0.5 + randf_range(-0.1, 0.1); mz[i] = fundo + randf_range(-0.13, 0.13)
	if k == 7: mx[i] = randf_range(-1.6, 1.6)
	mhp[i] = 14.0 * VIDA[k]; mmax[i] = mhp[i]; mflash[i] = 0; mult[i] = 0
	_guarda(i, mz[i] < LONGE)

func _guarda(i: int, l: bool) -> void: # põe o monstro na lista de perto ou de longe
	_sai(i); var k := mk[i]; mlonge[i] = 1 if l else 0
	mslot[i] = (longe if l else perto)[k].entra(i, mx[i], mz[i], ALTURA[k], "anda", fposmod(i * 0.618, 1.0), 2.3 if k == 5 else 1.35)

func _sai(i: int) -> void:
	if mslot[i] < 0: return
	var m = (longe if mlonge[i] else perto)[mk[i]]; var outro: int = m.tira(mslot[i])
	if outro >= 0: mslot[outro] = mslot[i]
	mslot[i] = -1

func brilha(i: int, v: float) -> void: (longe if mlonge[i] else perto)[mk[i]].anima(mslot[i], (2.3 if mk[i] == 5 else 1.35) + 16.0 * v)

func passo_horda(dt: float) -> void:
	var d := VEL * dt; fundo = minf(fundo + d, -40.0); var r := raio * lados(); grade.fill(-1); largos.clear()
	var x0 := squadX - r - 0.25; var x1 := squadX + r + 0.25; var zc := SZ - r - 0.2
	for i in total:
		var z := mz[i] + (d * 1.5 if mk[i] == 5 else d); mz[i] = z
		if z > zc:
			if z < SZ + 1.5 and mx[i] > x0 and mx[i] < x1:
				mortos.append([mx[i], 0.0, z, 0.0, 0.0, 0.0, 0.35, mk[i], 0.0, 0.0, 0.0, true]); lascas(mx[i], 0.5, z + 0.5, AZUL, 4); nasce(i); continue
			if z > 11: nasce(i); continue
		elif mlonge[i] and z > LONGE: _guarda(i, false)
		if mflash[i] > 0:
			mflash[i] -= dt; if mflash[i] <= 0: brilha(i, 0)
		var k := mk[i]; if k == 7 or k == 4: largos.append(i)
		var c := clampi(int(z + 100), 0, GZ - 1) * GX + clampi(int(mx[i] + 4), 0, GX - 1); prox[i] = grade[c]; grade[c] = i

func fere(i: int, q: float) -> void:
	mhp[i] -= q
	if mhp[i] > 0:
		if mflash[i] <= 0: brilha(i, 3 if mk[i] == 7 else 7)
		mflash[i] = 0.07; return
	abates += 1; var k := mk[i]; var x := mx[i]; var z := mz[i]
	if z > -44 and mortos.size() < 100: mortos.append([x, 0.0, z, randf_range(-3, 3), randf_range(4, 8), randf_range(-7, -2), 0.0, k, randf_range(-1, 1), 0.0, randf_range(-9, -4), false])
	if randf() < 0.5: lascas(x, 0.8, z, Color.WHITE, 2, 0.6)
	if k == 7: lascas(x, 1.4, z, VERM, 26, 1.4); solta("exG", x, 1.3, z, 3, 0.5); shake = maxf(shake, 0.4)
	elif k == 6: solta("exG", x, 1, z, 3, 0.45); lascas(x, 1, z, AMAR, 16, 1.3); shake = maxf(shake, 0.25)
	nasce(i)
	if k == 6: # bombardeiro explode e leva os vizinhos
		for j in total: if j != i and mz[j] > z - 2 and mz[j] < z + 2 and (mx[j] - x) ** 2 + (mz[j] - z) ** 2 < 4 and mk[j] != 6: fere(j, 49.0)

# ---------- exército em formação ----------
const MAXU := 60
const FUSAO_V := [100, 10, 1]
const FUSAO_H := [2.9, 2.0, 1.3]
var n := 160
var unid := PackedInt32Array()
var raio := 0.35
var px := PackedFloat32Array()
var pz := PackedFloat32Array()
var ux := PackedFloat32Array()
var uz := PackedFloat32Array()
var exercito

func lados() -> float: return minf(1.12, 1.5 / raio) if faixa else 1.12

func formacao() -> void:
	var cem := (n - 260) / 100 if n > 360 else 0; var r := n - cem * 100; var dez := mini(r / 10, maxi(0, ceili((r - 36) / 9.0))); unid.clear()
	for i in cem: unid.append(0)
	for i in dez: unid.append(1)
	for i in r - dez * 10: if unid.size() < MAXU: unid.append(2)
	for a in [px, pz, ux, uz]: a.resize(unid.size())
	var area := 0.0
	for i in unid.size():
		var w := pow(FUSAO_H[unid[i]] / 1.3, 1.7); var d := 0.47 * sqrt(area + (w - 1) / 2) if i else 0.0
		px[i] = cos(i * 2.39996) * d; pz[i] = sin(i * 2.39996) * d * 0.85; ux[i] = px[i]; uz[i] = SZ + pz[i]; area += w
	raio = 0.4 * sqrt(area) + 0.3

func passo_exercito(dt: float) -> void:
	squadX += (alvoX - squadX) * minf(1, dt * 22); faixa = -1 if squadX < -MEIO else 1 if squadX > MEIO else 0
	var l := lados(); var f := 0.95 * (sqrt(1.12 / l) if faixa else 1.0); var k := minf(1, dt * 11); var anda := absf(alvoX - squadX) > 0.25
	for i in unid.size():
		ux[i] += (squadX + px[i] * l - ux[i]) * k; uz[i] += (SZ + pz[i] * f - uz[i]) * k
		var h: float = FUSAO_H[unid[i]] * (1.0 if i else 1.3); var g := i * 0.37
		exercito.poe(ux[i], 0, uz[i], h, "anda" if anda else "bate", t * 1.4 + g if anda else fposmod(t * 1.3 + g, 1.0), PI - 0.2)
	exercito.fim()

# ---------- tiros ----------
const MAXT := 700
var nt := 0
var tx := PackedFloat32Array()
var tz := PackedFloat32Array()
var tf := PackedFloat32Array()
var tv := PackedFloat32Array()
var tid := PackedInt32Array()
var tiroT := 0.0
var conta := 0
var tiros: MultiMesh
var rastros: MultiMesh
var tbuf := PackedFloat32Array()

func passo_tiros(dt: float) -> void:
	var k := mini(n, 30); tiroT += k * dt / CADENCIA * 1.15
	while tiroT >= 1:
		tiroT -= 1; if nt >= MAXT: continue
		var i := randi() % unid.size(); var x := ux[i] + randf_range(-0.12, 0.12); conta += 1
		tx[nt] = clampf(x, faixa * LADO - 1.4, faixa * LADO + 1.4) if faixa else clampf(x, -MEIO + 0.1, MEIO - 0.1); tz[nt] = uz[i] - 0.4; tf[nt] = float(n) / k; tv[nt] = 0.92; tid[nt] = conta; nt += 1
	var passos := ceili(38 * dt / 0.6); var d := -38 * dt / passos; var i := 0
	while i < nt:
		tv[i] -= dt; var fim := tv[i] <= 0
		if not fim:
			for p in passos:
				tz[i] += d
				if absf(tx[i]) > MEIO: continue
				if cz > -90 and chp > 0 and absf(tx[i] - cx) < 1.7 and absf(tz[i] - cz) < 0.9: fere_chefe(tf[i]); fim = true; break
				var e := acha(tx[i], tz[i], tid[i]); if e < 0: continue
				var hp := mhp[e]; mult[e] = tid[i]; fere(e, tf[i])
				if tf[i] > hp: tf[i] -= hp; if tf[i] > 0.3: continue
				fim = true; break
		if fim: nt -= 1; tx[i] = tx[nt]; tz[i] = tz[nt]; tf[i] = tf[nt]; tv[i] = tv[nt]; tid[i] = tid[nt]
		else: i += 1
	tiros.visible_instance_count = nt; rastros.visible_instance_count = nt
	if nt == 0: return
	for j in nt: var o := j * 16; tbuf[o + 3] = tx[j]; tbuf[o + 11] = tz[j]
	tiros.buffer = tbuf; rastros.buffer = tbuf

func acha(x: float, z: float, id: int) -> int:
	for e in largos: if mult[e] != id and absf(mx[e] - x) < 0.8 and absf(mz[e] - z) < 0.7: return e
	var c := clampi(int(x + 4), 0, GX - 1); var l := clampi(int(z + 100), 0, GZ - 1)
	for a in range(maxi(0, l - 1), mini(GZ - 1, l + 1) + 1): for b in range(maxi(0, c - 1), mini(GX - 1, c + 1) + 1):
		var i := grade[a * GX + b]
		while i >= 0:
			if mult[i] != id and mk[i] != 7:
				var dx := mx[i] - x; var dz := mz[i] - z; if dx * dx + dz * dz < 0.2: return i
			i = prox[i]
	return -1

# ---------- chefe ----------
const CHEFE := 14000.0
var orc
var cx := 0.0
var cz := -34.0
var chp := CHEFE
var ct := 0.0
var cflash := 0.0

func fere_chefe(q: float) -> void:
	chp -= q; cflash = 0.07
	if chp <= 0: ct = 0; shake = 1.2; lascas(cx, 2, cz, VERM, 90, 2); lascas(cx, 2, cz, AMAR, 50, 2); for i in 6: solta("exM" if i % 2 else "exG", cx + randf_range(-2, 2), randf_range(1, 4), cz, randf_range(1.8, 3.4), randf_range(0.4, 0.8))

func passo_chefe(dt: float) -> void:
	var para := SZ - raio * lados() - 1.4; cflash -= dt; var l := 3 if cflash > 0 else 0
	if chp <= 0:
		ct += dt / 1.6; orc.poe(cx, 0, cz, 3.6, "morrer", minf(1, ct)); if ct > 1.4: chp = CHEFE; cz = -55
	elif cz < para: cz = minf(para, cz + VEL * dt); orc.poe(cx, 0, cz, 3.6, "anda", t * 0.95, 0, l)
	else:
		var a := fposmod(t / 1.1, 1.0); if a < ct: lascas(squadX, 0.6, SZ - raio, AZUL, 10); shake = 0.5
		ct = a; orc.poe(cx, 0, cz, 3.6, "bate", a, 0, l)
	if chp > 0: cx += (clampf(squadX, -1.2, 1.2) - cx) * minf(1, dt * 1.2)
	orc.fim()

# ---------- mortos voando, lascas e explosões ----------
const VERM := Color("ff3d5a")
const AZUL := Color("2f7bff")
const AMAR := Color("ffd23f")
var soltos := []
var mortos := [] # x, y, z, vx, vy, vz, tempo, tipo, giro, rx, vr, bate
var lasc := []
var lmm: MultiMesh
var lbuf := PackedFloat32Array()
var fx := []

func _lista(malha: Mesh, q: int) -> MultiMesh:
	var m := MultiMesh.new(); m.transform_format = MultiMesh.TRANSFORM_3D; m.use_colors = true; m.mesh = malha; m.instance_count = q; m.visible_instance_count = 0; m.custom_aabb = AABB(Vector3(-500, -500, -500), Vector3(1000, 1000, 1000))
	var o := MultiMeshInstance3D.new(); o.multimesh = m; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(o); return m

func _efeitos() -> void:
	for a in [tx, tz, tf, tv]: a.resize(MAXT)
	tid.resize(MAXT); tbuf.resize(MAXT * 16); var cor := Color("6fb8ff")
	for i in MAXT: var o := i * 16; tbuf[o] = 1; tbuf[o + 5] = 1; tbuf[o + 10] = 1; tbuf[o + 7] = 0.6; tbuf[o + 12] = cor.r; tbuf[o + 13] = cor.g; tbuf[o + 14] = cor.b; tbuf[o + 15] = 1
	var f := Cenario.img("flecha"); tiros = _lista(_placa(0.85, 0.85 / Cenario.aspecto("flecha"), Basis(Vector3.RIGHT, -PI / 2 + 0.5) * Basis(Vector3.BACK, PI / 2), Vector3.ZERO), MAXT)
	var m := ShaderMaterial.new(); m.shader = load("res://jogo/sombreadores/tiro.gdshader"); m.set_shader_parameter("tex", f); tiros.mesh.surface_set_material(0, m)
	rastros = _lista(_placa(0.09, 2.2, Basis(Vector3.RIGHT, -PI / 2), Vector3(0, 0, 1.3)), MAXT)
	var r := StandardMaterial3D.new(); r.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; r.vertex_color_use_as_albedo = true; r.vertex_color_is_srgb = true; r.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; r.albedo_color.a = 0.55; r.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED; rastros.mesh.surface_set_material(0, r)
	var b := BoxMesh.new(); b.size = Vector3.ONE * 0.16; var l := StandardMaterial3D.new(); l.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; l.vertex_color_use_as_albedo = true; l.vertex_color_is_srgb = true; b.material = l; lmm = _lista(b, 400); lbuf.resize(400 * 16)
	for i in 40:
		var s := Sprite3D.new(); s.billboard = BaseMaterial3D.BILLBOARD_ENABLED; s.render_priority = 5; s.shaded = false; s.visible = false; add_child(s); fx.append([s, 0.0, 1.0, 1.0])
	for k in ["exP", "exM", "exG", "brilho"]: Cenario.img(k)

func _placa(w: float, h: float, b: Basis, p: Vector3) -> ArrayMesh:
	var q := QuadMesh.new(); q.size = Vector2(w, h); var A := q.surface_get_arrays(0); var v: PackedVector3Array = A[Mesh.ARRAY_VERTEX]
	for i in v.size(): v[i] = b * v[i] + p
	A[Mesh.ARRAY_VERTEX] = v; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A); return m

func lascas(x: float, y: float, z: float, c: Color, q: int, forca := 1.0) -> void:
	for i in q: if lasc.size() < 400: lasc.append([x, y, z, randf_range(-4, 4) * forca, randf_range(3, 8) * forca, randf_range(-4, 4) * forca, randf_range(0.4, 0.8), c])

func solta(k: String, x: float, y: float, z: float, s: float, vida: float) -> void:
	for f in fx:
		if f[1] > 0: continue
		var o: Sprite3D = f[0]; o.texture = Cenario.img(k); o.position = Vector3(x, y, z); o.visible = true; f[1] = vida; f[2] = vida; f[3] = s / o.texture.get_height(); return

func passo_efeitos(dt: float) -> void:
	var i := mortos.size() - 1
	while i >= 0:
		var c: Array = mortos[i]; var bate: bool = c[11]; c[6] += dt / (0.45 if bate else 0.75)
		if c[6] > 1:
			if bate: solta("exP", c[0], 0.7, c[2], 1, 0.25)
			mortos[i] = mortos[-1]; mortos.pop_back(); i -= 1; continue
		c[2] += c[5] * dt
		if not bate:
			c[0] += c[3] * dt; c[1] = maxf(0, c[1] + c[4] * dt); c[4] -= 19 * dt; c[9] += c[10] * dt
			if c[1] <= 0 and c[6] > 0.3: c[10] = 0.0; c[9] = -1.5; c[5] *= 0.8; c[3] *= 0.8
		var some := 0.0 if bate else clampf((c[6] - 0.6) / 0.4, 0, 1)
		soltos[c[7]].poe(c[0], c[1], c[2], ALTURA[c[7]] * (1 - some * 0.85), "bate" if bate else "voa", c[6], c[8], 10 if not bate and c[6] < 0.14 else roundf(some * 6), c[9]); i -= 1
	for s in soltos: s.fim()
	i = lasc.size() - 1; var q := 0
	while i >= 0:
		var p: Array = lasc[i]; p[6] -= dt
		if p[6] <= 0: lasc[i] = lasc[-1]; lasc.pop_back(); i -= 1; continue
		p[4] -= 20 * dt; p[0] += p[3] * dt; p[1] = maxf(0.08, p[1] + p[4] * dt); p[2] += p[5] * dt; i -= 1
	for p in lasc:
		var b := Basis.from_euler(Vector3(p[6] * 9, p[6] * 7, 0)).scaled(Vector3.ONE * (p[6] / 0.8)); var o := q * 16; q += 1; var c: Color = p[7]
		lbuf[o] = b.x.x; lbuf[o + 1] = b.y.x; lbuf[o + 2] = b.z.x; lbuf[o + 3] = p[0]; lbuf[o + 4] = b.x.y; lbuf[o + 5] = b.y.y; lbuf[o + 6] = b.z.y; lbuf[o + 7] = p[1]; lbuf[o + 8] = b.x.z; lbuf[o + 9] = b.y.z; lbuf[o + 10] = b.z.z; lbuf[o + 11] = p[2]; lbuf[o + 12] = c.r; lbuf[o + 13] = c.g; lbuf[o + 14] = c.b; lbuf[o + 15] = 1
	lmm.visible_instance_count = q; if q: lmm.buffer = lbuf
	for f in fx:
		if f[1] <= 0: continue
		f[1] -= dt; var o: Sprite3D = f[0]; if f[1] <= 0: o.visible = false; continue
		o.pixel_size = f[3] * (1 + 0.6 * (1 - f[1] / f[2])); o.modulate.a = minf(1, f[1] / f[2] * 2.2)

# ---------- quadro ----------
var ultimo := 0
var contas := 0.0 # ms gastos nas contas deste quadro

func _process(_d: float) -> void:
	var agora := Time.get_ticks_usec(); var ms := (agora - ultimo) / 1000.0; ultimo = agora
	if ms > 0 and ms < 1000: mede(ms)
	var dt := minf(0.05, ms / 1000.0); t += dt; RenderingServer.global_shader_parameter_set("tempo", t)
	passo_exercito(dt); passo_horda(dt); passo_chefe(dt); passo_tiros(dt); passo_efeitos(dt)
	for m in perto: m.avanca(mz); m.manda()
	for m in longe: m.avanca(mz); m.manda()
	shake = maxf(0, shake - dt * 2.5); var s := shake * 0.6
	cam.position = Vector3(squadX * 0.55 + (randf() - 0.5) * s, 12.5 + (randf() - 0.5) * s, 13.5); cam.look_at(Vector3(squadX * 0.5, 0, -5.5))
	cen.anda(dt, 0, cam.position); painel.segue(self, dt)
	contas = (Time.get_ticks_usec() - agora) / 1000.0

func _unhandled_input(e: InputEvent) -> void:
	var x := 0.0
	if e is InputEventScreenDrag and e.index == 0: x = e.relative.x
	elif e is InputEventMouseMotion and e.button_mask & 1: x = e.relative.x
	if x: alvoX = clampf(alvoX + x / minf(get_viewport().get_visible_rect().size.x, 520) * 14, -LADO, LADO)

# ---------- medida ----------
var janela := [] # [ms do quadro, ms das contas]
var janT := 0.0
var medida := -1 # tamanho que está sendo medido
var medT := 0.0
var medQ := PackedFloat32Array()
var medC := 0.0
var medG := 0.0
var tabela := []

func placa_video() -> float: return RenderingServer.viewport_get_measured_render_time_gpu(get_viewport().get_viewport_rid())

func mede(ms: float) -> void:
	janela.append(ms); janT += ms
	if janT >= 1000:
		painel.quadros(janela.size() * 1000.0 / janT, janela.max(), contas, placa_video(), total); janela.clear(); janT = 0
	if medida < 0: return
	medT += ms / 1000.0; if medT < 1.5: return # espera a horda nova assentar
	medQ.append(ms); medC += contas; medG += placa_video()
	if medT < 7.5: return
	medQ.sort(); var q := medQ.size(); var soma := 0.0; for v in medQ: soma += v
	tabela.append({horda = TAMANHOS[medida], fps = q * 1000.0 / soma, pior = medQ[int(q * 0.99)], contas = medC / q, video = medG / q}); proxima()

func comeca_medida() -> void:
	tabela.clear(); medida = -1; squadX = 0; alvoX = 0; RenderingServer.viewport_set_measure_render_time(get_viewport().get_viewport_rid(), true); proxima()

func proxima() -> void:
	medida += 1; medT = 0; medQ.clear(); medC = 0; medG = 0
	if medida >= TAMANHOS.size() or (tabela.size() and tabela[-1].fps < 20): medida = -1; horda(900); painel.resultado(tabela); return
	horda(TAMANHOS[medida]); painel.medindo(medida, TAMANHOS.size())
