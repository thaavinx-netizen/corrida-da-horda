#!/bin/bash
# Abre o app num emulador com internet, depois sem, e confere pelo log se o jogo abre do aparelho.
P=com.thaavinx.playhordex; falhas=0
espera() { for i in $(seq 1 "$2"); do adb logcat -d | grep -q "$1" && return 0; sleep 3; done; return 1; }
diz() { echo "::notice title=offline::$1"; }
confere() { if espera "$2" "$3"; then diz "OK $1"; else falhas=1; diz "FALHOU $1: $(adb logcat -d | grep -i 'console\|chromium' | tail -6 | cut -c1-260 | tr '\n' '|')"; fi; }
abre() { adb shell am force-stop $P; adb logcat -c; adb shell am start -n $P/.MainActivity >/dev/null; }
servidor() { python3 -m http.server 8080 -d site >/tmp/srv.log 2>&1 & S=$!; adb reverse tcp:8080 tcp:8080; sleep 1; }
adb install -r play-app/app/build/outputs/apk/release/app-release.apk; diz "WebView $(adb shell dumpsys webviewupdate | grep -m1 'Current WebView')"
servidor; abre; confere "primeira abertura com internet" "Play Hordex pronto com internet" 50; confere "guardou no aparelho" "Play Hordex guardado no aparelho" 30
kill $S; adb reverse --remove-all; adb shell cmd connectivity airplane-mode enable; adb shell svc wifi disable; adb shell svc data disable; sleep 6
abre; confere "abre sem internet" "Play Hordex pronto sem internet do aparelho" 50
adb shell cmd connectivity airplane-mode disable; adb shell svc wifi enable; adb shell svc data enable; sleep 12
echo "console.log('VERSAO NOVA NO AR');" >> site/play/som.js; python3 ferramentas/versao.py; servidor
abre; confere "atualiza sozinho quando a internet volta" "VERSAO NOVA NO AR" 50
kill $S; exit $falhas
