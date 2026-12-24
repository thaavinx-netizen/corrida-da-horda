#!/bin/bash
# No emulador: abre o app nativo, confere se desenha, se baixa a versão nova, se reabre sozinho e se funciona sem internet.
P=com.thaavinx.playhordex.nativo; falhas=0; mkdir -p fotos
diz() { echo "::notice title=nativo::$1"; echo "$1"; }
espera() { for i in $(seq 1 "$2"); do adb logcat -d | grep -q "$1" && return 0; sleep 2; done; return 1; }
confere() { if espera "$2" "$3"; then diz "OK $1"; else falhas=1; diz "FALHOU $1: $(adb logcat -d | grep -i 'godot\|AndroidRuntime' | tail -8 | cut -c1-240 | tr '\n' '|')"; fi; }
abre() { adb shell am force-stop $P; adb logcat -c; adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; }
foto() { adb exec-out screencap -p > fotos/$1.png; }
adb install -r teste/play-hordex-nativo.apk || exit 1
python3 -m http.server 8099 -d vazio >/dev/null 2>&1 & S=$!; adb reverse tcp:8099 tcp:8099
abre; confere "abre com a versao do APK" "ATUALIZA rodando versao 1 " 60; sleep 12; foto 1-apk
adb logcat -d | grep -i "vulkan\|ERROR" | grep -i godot | head -8
kill $S; python3 -m http.server 8099 -d servidor >/dev/null 2>&1 & S=$!; sleep 1
adb logcat -c; adb shell input keyevent HOME; sleep 22; adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
confere "baixa a versao nova com o jogo aberto" "ATUALIZA baixou 2" 40; sleep 6; foto 2-aviso
L=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1); W=${L%x*}
adb logcat -c; for y in 14 15 16 17 18 19; do adb shell input tap $((W/2)) $((W*y*10/390 + 0)); sleep 0.3; done
confere "o botao reabre na versao nova" "ATUALIZA rodando versao 2 " 40; sleep 8; foto 3-nova
kill $S; adb reverse --remove-all; adb shell svc wifi disable; adb shell svc data disable; sleep 4
abre; confere "abre sem internet na versao nova" "ATUALIZA rodando versao 2 " 60; sleep 8; foto 4-offline
exit $falhas
