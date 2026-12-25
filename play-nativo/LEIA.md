# Play Hordex nativo

O jogo refeito em Godot 4.7 (GDScript, renderizador Mobile/Vulkan). Sem WebView e sem site. Instala ao lado do Play Hordex atual (`com.thaavinx.playhordex.nativo`).

- `atualiza.gd`, `inicio.*`: a "casca", que vem no APK. Busca `versao.json` e `jogo-N.pck` na release `play-nativo`, confere o sha256 e carrega o pacote.
- `jogo/`: tudo que chega sozinho pela atualização. Não use `class_name` nem autoload aqui: o APK antigo não os conhece.
- `jogo/dados.gd` (equilíbrio), `regras.gd` (a partida, sem desenho), `principal.gd` (laço e desenho), `hud.gd`, `telas.gd`, `salvo.gd` (progresso), `som.gd`, `ranking.gd` (desligado até haver Supabase), `partilha.gd`, `provas.gd` (só no APK de teste do emulador).
- Só no nativo (em `dados.gd`, juntado ao `jogo.json` em `D.jogo()`): `CARTAS` (3 por herói, mudam o especial; cada nível soma `CARTA_DANO`), `CHEFES` (orc, golem e dragão, sorteados por partida, golpes em `_mira()` e `atinge()`), `FARDAS` (visual da tropa com 40, 100 e 200, sem força).
- Horda cheia: `CHEIA` multiplica os monstros comuns e divide vida, pontos, barra e perdas de cada um, então a dificuldade não muda. "Menos efeitos" e aparelho lento usam `cheia = 1`.
- Novato: até a terceira vitória no Normal, a vida dos monstros (`VIDA_NOVATO`) e o soco do chefe (`SOCO_NOVATO`) sobem aos poucos.
- `FORTES` em `dados.gd`: cartas de `jogo.json` com valor trocado no nativo, porque os robôs mostraram que eram fracas.
- Cuidado no GDScript: em `if a: if b: x` numa linha, um `else` na linha de baixo pertence ao `if` de dentro.
- `versao.json`: suba `casca` quando mudar a engine, o `project.godot`, as permissões ou a própria casca. O app pede para instalar o APK novo.
- `ferramentas/exporta.cjs`: gera os personagens a partir de `ferramentas/bonecos.js` e as imagens de `site/play`. `ferramentas/exporta_dados.cjs`: objetos, sons e tabelas. `ferramentas/gera.sh N`: gera APK e pacote. `ferramentas/android.sh`: teste no emulador.
- `ferramentas/cenarios.js` desenha os quatro cenários e `ferramentas/exporta_cenarios.cjs` gera `dados/cen_*.bin.gz`, `cenarios.json` e as imagens `pista_*` e `fundo_*`. No jogo, as peças ficam paradas na memória e o sombreador (`volta.gdshaderinc`) faz o cenário andar e se repetir a cada 132 m, número que também está em `cenarios.js` e `cenario.gd`.
- `ferramentas/testes/`: `robo.gd` (vitórias por dificuldade e herói), `promete.gd` (o número das cartas contra o efeito), `partida.gd` (o jogo inteiro sem tela, à procura de erro), `foto.gd` (imagens de cada tela). O uso está no topo de cada um.
- Publicação: workflow `play-nativo.yml`, a cada push que mexe nesta pasta.
- Play Store: a versão da loja deve sair sem o atualizador, porque a loja não aceita app que baixa o próprio código.
- O ritmo de quadros do Android (Swappy) está desligado em `project.godot`: com ele a tela congela no emulador, e só publicamos o que o teste abre.
