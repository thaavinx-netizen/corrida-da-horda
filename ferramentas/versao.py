#!/usr/bin/env python3
"""Escreve em site/play/sw.js a lista de arquivos do Play Hordex com o código de cada um.

Rode depois de mudar qualquer coisa em site/play. Com --confere, só avisa se a lista está velha.
"""
import hashlib
import json
import pathlib
import re
import sys

raiz = pathlib.Path(__file__).resolve().parent.parent / "site" / "play"
sw = raiz / "sw.js"
arquivos = sorted(p for p in raiz.rglob("*") if p.is_file() and p != sw and p.suffix != ".txt")
lista = {p.relative_to(raiz).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()[:16] for p in arquivos}
antes = sw.read_text(encoding="utf-8")
depois = re.sub(r"const LISTA = \{.*?\};", "const LISTA = " + json.dumps(lista, indent=2) + ";", antes, count=1, flags=re.S)
if "--confere" in sys.argv:
    if antes != depois:
        sys.exit("site/play/sw.js está velho: rode python3 ferramentas/versao.py")
elif antes != depois:
    sw.write_text(depois, encoding="utf-8")
print(len(lista), "arquivos,", sum(p.stat().st_size for p in arquivos) // 1000, "kB")
