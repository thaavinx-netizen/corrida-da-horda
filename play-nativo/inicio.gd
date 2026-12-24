extends Control
# Tela de abertura: procura versão nova por poucos segundos e entra no jogo.
@onready var barra: ProgressBar = $Meio/Barra
@onready var diz: Label = $Meio/Diz

func _ready() -> void:
	Atualiza.andamento.connect(func(t: String, p: float): barra.visible = true; barra.value = p * 100; diz.text = "%s: %d%%" % [t, p * 100])
	diz.text = "Procurando versão nova"
	await get_tree().process_frame
	await Atualiza.verifica(6.0)
	diz.text = "Preparando a horda"; barra.visible = false
	await get_tree().process_frame
	await get_tree().process_frame
	Atualiza.abre()
