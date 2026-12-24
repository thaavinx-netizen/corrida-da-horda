extends Node
# Atualização pelo próprio app. Fica no APK ("casca") e quase nunca muda: tudo que está em jogo/ chega num pacote .pck.
# Ao abrir, busca o pacote novo na release do GitHub, confere e carrega por cima do que veio no APK. Sem internet, usa o último.
# CASCA só aumenta quando um pacote novo deixa de funcionar no APK antigo (engine, plugins, este arquivo): aí o app pede para instalar.

const BASE := "https://github.com/thaavinx-netizen/corrida-da-horda/releases/download/play-nativo/"
const PACOTE := "user://jogo.pck"
const FICHA := "user://pacote.json" # o que está guardado: versao, casca, sha256
const TENTA := "user://tentando.json" # sobra no disco se o pacote derrubou o app
const RUIM := "user://ruim.json"

signal andamento(texto: String, parte: float)
signal novidade(tipo: String) # "pacote": já baixado, vale ao reabrir; "app": precisa instalar

var casca := 0
var embutida := 0
var pendente := "" # novidade que apareceu antes de o jogo abrir
var versao := 0 # a que está rodando
var base := BASE
var aberto := false
var _ocupado := false
var _http: HTTPRequest
var _ult := 0

static func le(f: String) -> Dictionary:
	if not FileAccess.file_exists(f): return {}
	var d = JSON.parse_string(FileAccess.get_file_as_string(f)); return d if d is Dictionary else {}
static func grava(f: String, d: Dictionary) -> void:
	var a := FileAccess.open(f, FileAccess.WRITE); if a: a.store_string(JSON.stringify(d)); a.close()
static func apaga(f: String) -> void: if FileAccess.file_exists(f): DirAccess.remove_absolute(f)

func _ready() -> void:
	var v := le("res://versao.json"); casca = int(v.get("casca", 1)); embutida = int(v.get("versao", 0)); versao = embutida
	if OS.has_feature("teste") or OS.has_feature("editor"): # só nos testes: servidor local no lugar da release
		for a in OS.get_cmdline_user_args(): if a.begins_with("base="): base = a.substr(5)
		if FileAccess.file_exists("res://base_teste.txt"): base = FileAccess.get_file_as_string("res://base_teste.txt").strip_edges()
		var rel := Timer.new(); rel.wait_time = 3; rel.autostart = true; rel.timeout.connect(func(): print("VIVO quadros ", Engine.get_process_frames(), " baixado ", _http.get_downloaded_bytes())); add_child(rel)
	_http = HTTPRequest.new(); _http.use_threads = true; add_child(_http)
	get_tree().create_timer(180).timeout.connect(_de_tempos)

func _de_tempos() -> void: get_tree().create_timer(180).timeout.connect(_de_tempos); verifica()

func _notification(o: int) -> void:
	if o == NOTIFICATION_APPLICATION_RESUMED and Time.get_ticks_msec() - _ult > 20000:
		for i in 3: await get_tree().process_frame # o primeiro quadro da volta conta o tempo parado e estouraria o prazo
		verifica()
	if o == NOTIFICATION_APPLICATION_PAUSED: apaga(TENTA)

func _guardada() -> int:
	var f := le(FICHA)
	return int(f.versao) if f.has("versao") and int(f.get("casca", 0)) == casca and FileAccess.file_exists(PACOTE) else 0

# procura e baixa; não troca nada com o jogo rodando
func verifica(espera := 15.0) -> void:
	if _ocupado: return
	_ocupado = true; _ult = Time.get_ticks_msec(); await _verifica(espera); _ocupado = false

func _verifica(espera: float) -> void:
	_http.timeout = espera; _http.download_file = ""
	if _http.request(base + "versao.json") != OK: return
	var r: Array = await _http.request_completed
	if r[0] != HTTPRequest.RESULT_SUCCESS or r[1] != 200: print("ATUALIZA sem resposta ", r[0], " ", r[1]); return
	var d = JSON.parse_string(r[3].get_string_from_utf8()); if not d is Dictionary: return
	var nova := int(d.get("versao", 0)); var sha := str(d.get("sha256", "")); var tam := float(d.get("bytes", 0))
	if nova <= versao: return
	if int(d.get("casca", 1)) > casca: _avisa("app"); return
	if int(d.get("casca", 1)) < casca or nova == int(le(RUIM).get("versao", 0)): return
	if nova > _guardada():
		var tmp := "user://baixando.pck"; _http.download_file = tmp; _http.timeout = 120
		if _http.request(base + "jogo-%d.pck" % nova) != OK: return
		var baixando := [true]; _acompanha(baixando, tam); r = await _http.request_completed; baixando[0] = false; _http.download_file = ""
		if r[0] != HTTPRequest.RESULT_SUCCESS or r[1] != 200 or FileAccess.get_sha256(tmp) != sha: print("ATUALIZA pacote com defeito"); apaga(tmp); return
		apaga(FICHA); apaga(PACOTE); DirAccess.rename_absolute(tmp, PACOTE); grava(FICHA, {versao = nova, casca = casca, sha256 = sha}); print("ATUALIZA baixou ", nova)
	if aberto: _avisa("pacote") # na abertura, abre() já carrega o pacote

func _avisa(tipo: String) -> void: pendente = tipo; novidade.emit(tipo)

func _acompanha(vale: Array, tam: float) -> void:
	while vale[0]: andamento.emit("Baixando versão nova", _http.get_downloaded_bytes() / maxf(1, tam)); await get_tree().process_frame

# carrega o pacote guardado, se for mais novo que o do APK. Se ele já derrubou o app duas vezes, joga fora.
func abre() -> void:
	var g := _guardada(); var antes := le(TENTA); var vezes := int(antes.get("vezes", 0)) if int(antes.get("versao", 0)) == g else 0
	if g > embutida:
		if vezes >= 2 or FileAccess.get_sha256(PACOTE) != str(le(FICHA).get("sha256")):
			if vezes >= 2: grava(RUIM, {versao = g})
			print("ATUALIZA descartou ", g); apaga(PACOTE); apaga(FICHA); apaga(TENTA)
		else:
			grava(TENTA, {versao = g, vezes = vezes + 1})
			if ProjectSettings.load_resource_pack(PACOTE, true): versao = g
			get_tree().create_timer(6).timeout.connect(func(): apaga(TENTA))
	elif g > 0: apaga(PACOTE); apaga(FICHA)
	aberto = true; print("ATUALIZA rodando versao ", versao, " casca ", casca)
	get_tree().change_scene_to_file("res://jogo/principal.tscn")

func instala() -> void: OS.shell_open(base + "play-hordex-nativo.apk")

func reabre() -> void:
	apaga(TENTA)
	if OS.has_feature("android") and Engine.has_singleton("AndroidRuntime"):
		var tela = Engine.get_singleton("AndroidRuntime").getActivity()
		var i = tela.getPackageManager().getLaunchIntentForPackage(tela.getPackageName())
		i.addFlags(0x10008000) # nova tarefa, limpando a atual
		tela.startActivity(i)
		await get_tree().create_timer(0.25).timeout
		OS.kill(OS.get_process_id())
	get_tree().quit()
