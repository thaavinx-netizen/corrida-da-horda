#!/bin/bash
# Gera o APK e o pacote de atualização. Uso: gera.sh <versao> [Android|Teste]   (saída em play-nativo/saida)
# Assinatura: GODOT_ANDROID_KEYSTORE_RELEASE_PATH, _USER e _PASSWORD.
set -e; cd "$(dirname "$0")/.."; V=$1; P=${2:-Android}; G=${GODOT:-godot}; mkdir -p saida; touch saida/.gdignore
CASCA=$(grep -o '"casca": *[0-9]*' versao.json | grep -o '[0-9]*$')
cp versao.json export_presets.cfg saida/; volta() { mv saida/versao.json versao.json; mv saida/export_presets.cfg export_presets.cfg; }; trap volta EXIT
echo "{\"versao\": $V, \"casca\": $CASCA}" > versao.json
sed -i "s/^version\/code=.*/version\/code=$V/; s/^version\/name=.*/version\/name=\"0.1.$V\"/" export_presets.cfg
$G --headless --path . --import > saida/importa.log 2>&1 || { cat saida/importa.log; exit 1; }
$G --headless --path . --export-release "$P" saida/play-hordex-nativo.apk 2>&1 | tee saida/apk.log | grep -i "error\|warn" || true
$G --headless --path . --export-pack "$P" saida/jogo-$V.pck 2>&1 | tee saida/pck.log | grep -i "error\|warn" || true
if grep -q "SCRIPT ERROR\|Parse Error" saida/*.log; then echo "erro de script"; exit 1; fi
test -s saida/play-hordex-nativo.apk; test -s saida/jogo-$V.pck
D=saida/jogo-$V.pck
echo "{\"versao\": $V, \"casca\": $CASCA, \"sha256\": \"$(sha256sum $D | cut -d' ' -f1)\", \"bytes\": $(stat -c %s $D)}" > saida/publica.json
ls -la saida
