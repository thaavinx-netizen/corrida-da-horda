extends Node
# Ranking entre jogadores. Fica desligado até preencher URL e CHAVE do Supabase (ver play-ranking/LEIA.md). Só a chave pública pode ficar aqui.
const URL := ""
const CHAVE := ""
func ligado() -> bool: return URL != "" and CHAVE != ""
func _chama(fn: String, corpo: Dictionary):
	var h := HTTPRequest.new(); h.timeout = 8; add_child(h); var c := ["Content-Type: application/json", "apikey: " + CHAVE]; if CHAVE.begins_with("eyJ"): c.append("Authorization: Bearer " + CHAVE)
	if h.request(URL.trim_suffix("/") + "/rest/v1/rpc/" + fn, c, HTTPClient.METHOD_POST, JSON.stringify(corpo)) != OK: h.queue_free(); return null
	var r: Array = await h.request_completed; h.queue_free(); return JSON.parse_string(r[3].get_string_from_utf8()) if r[0] == HTTPRequest.RESULT_SUCCESS and r[1] < 300 else null
func envia(s, r) -> void: _chama("play_enviar", {p_jogador = s.d.id, p_apelido = s.d.nome if s.d.nome else "Jogador", p_modo = r.modo, p_dif = r.nd, p_heroi = r.heroi, p_onda = r.onda + 1, p_pontos = r.pontos})
func topo(modo: String): return await _chama("play_top", {p_modo = modo})
