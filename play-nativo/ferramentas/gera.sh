#!/bin/bash
# Gera o APK e o pacote de atualização. Uso: gera.sh <versao> [Android|Teste]   (saída em play-nativo/saida)
# Assinatura: GODOT_ANDROID_KEYSTORE_RELEASE_PATH, _USER e _PASSWORD.
set -e; cd "$(dirname "$0")/.."; V=$1; P=${2:-Android}; G=${GODOT:-godot}; mkdir -p saida; touch saida/.gdignore
CASCA=$(python3 -c 'import json;print(json.load(open("versao.json"))["casca"])')
cp versao.json export_presets.cfg saida/; volta() { mv saida/versao.json versao.json; mv saida/export_presets.cfg export_presets.cfg; }; trap volta EXIT
echo "{\"versao\": $V, \"casca\": $CASCA}" > versao.json
sed -i "s/^version\/code=.*/version\/code=$V/; s/^version\/name=.*/version\/name=\"0.1.$V\"/" export_presets.cfg
$G --headless --path . --import > saida/importa.log 2>&1 || { cat saida/importa.log; exit 1; }
$G --headless --path . --export-release "$P" saida/play-hordex-nativo.apk 2>&1 | tee saida/apk.log | grep -i "error\|warn" || true
$G --headless --path . --export-pack "$P" saida/jogo-$V.pck 2>&1 | tee saida/pck.log | grep -i "error\|warn" || true
if grep -q "SCRIPT ERROR\|Parse Error" saida/*.log; then echo "erro de script"; exit 1; fi
test -s saida/play-hordex-nativo.apk; test -s saida/jogo-$V.pck
python3 - "$V" "$CASCA" <<'P'
import hashlib,json,sys
d=open(f'saida/jogo-{sys.argv[1]}.pck','rb').read()
json.dump({'versao':int(sys.argv[1]),'casca':int(sys.argv[2]),'sha256':hashlib.sha256(d).hexdigest(),'bytes':len(d)},open('saida/publica.json','w'))
P
ls -la saida
