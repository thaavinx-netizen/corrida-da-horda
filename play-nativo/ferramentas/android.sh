#!/bin/bash
# No emulador: abre o app nativo, confere se desenha, se baixa a versão nova, se reabre sozinho e se funciona sem internet.
P=com.thaavinx.playhordex.nativo; falhas=0; mkdir -p fotos
diz() { echo "::notice title=nativo::$1"; echo "$1"; }
espera() { for i in $(seq 1 "$2"); do adb logcat -d | grep -q "$1" && return 0; sleep 2; done; return 1; }
confere() { if espera "$2" "$3"; then diz "OK $1"; else falhas=1; diz "FALHOU $1: $(adb logcat -d | grep -i 'godot\|AndroidRuntime' | tail -8 | cut -c1-240 | tr '\n' '|')"; fi; }
abre() { adb shell am force-stop $P; adb logcat -c; adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; }
foto() { adb exec-out screencap -p > fotos/$1.png; adb shell dumpsys window | grep -m1 mCurrentFocus; # vai também para o log, pequena
  python3 -c "import sys;from PIL import Image;i=Image.open('fotos/$1.png').convert('RGB');i.thumbnail((360,800));i.save('/tmp/f.jpg',quality=70)" && echo "FOTO $1 $(base64 -w0 /tmp/f.jpg)"; }
tudo() { echo "== log $1"; adb logcat -d | grep -i ' godot \| Godot \|GodotActivity\|AndroidRuntime\|DEBUG  ' | tail -${2:-25} | cut -c1-220; }
pip install -q pillow; adb shell wm size 390x844; adb shell wm density 160; adb shell settings put secure immersive_mode_confirmations confirmed; adb shell input keyevent 82; sleep 15 # deixa o Android assentar
adb install -r teste/play-hordex-nativo.apk || exit 1
python3 -m http.server 8099 -d vazio >/dev/null 2>&1 & S=$!; adb reverse tcp:8099 tcp:8099
# num Android recém-ligado o sistema pode recriar a tela e fechar o app nas primeiras aberturas; vale a primeira que ficar aberta
for i in 1 2 3 4 5; do abre; sleep 25; adb shell dumpsys window | grep mCurrentFocus | grep -q $P && break; echo "abertura $i: o sistema fechou a tela"; done
adb shell dumpsys window | grep mCurrentFocus | grep -q $P && diz "OK fica aberto (abertura $i)" || { falhas=1; diz "FALHOU fica aberto"; }
confere "abre com a versao do APK" "ATUALIZA rodando versao 1 " 30; foto 1-apk; tudo apk 40
kill $S; python3 -m http.server 8099 -d servidor >/dev/null 2>&1 & S=$!; sleep 1
adb logcat -c; adb shell input keyevent HOME; sleep 22; adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
confere "baixa a versao nova com o jogo aberto" "ATUALIZA baixou 2" 40; sleep 6; foto 2-aviso; tudo aviso
L=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1); W=${L%x*}
adb logcat -c; for y in 20 30 40 50; do adb shell input tap $((W/2)) $((W*y/390)); sleep 0.3; done
confere "o botao reabre na versao nova" "ATUALIZA rodando versao 2 " 40; sleep 8; foto 3-nova; tudo nova
kill $S; adb reverse --remove-all; adb shell svc wifi disable; adb shell svc data disable; sleep 4
abre; confere "abre sem internet na versao nova" "ATUALIZA rodando versao 2 " 60; sleep 8; foto 4-offline; tudo offline
# uma partida: toca em Jogar (perto do pé da tela), arrasta o dedo, e provas.gd (só nesta versão de teste) faz o resto
H=${L#*x}; adb shell input tap $((W/2)) $((H-W*104/390)); confere "o botao Jogar comeca a partida" "PROVA comecou" 15
adb shell input swipe $((W/2)) $((H*7/10)) $((W*8/10)) $((H*7/10)) 900; confere "o dedo move o exercito" "PROVA dedo move" 15; foto 5-partida; sleep 14; foto 6-partida
confere "joga um minuto sem cair" "PROVA fim" 90; confere "mostra o resultado" "PROVA resultado" 20; foto 7-resultado
confere "abre o compartilhar" "PARTILHA aberta" 30; sleep 5; foto 8-compartilhar; tudo partida 60
if adb logcat -d | grep -q 'SCRIPT ERROR'; then falhas=1; diz "FALHOU erro de script: $(adb logcat -d | grep -A3 'SCRIPT ERROR' | head -8 | cut -c1-240 | tr '\n' '|')"; fi
exit $falhas
