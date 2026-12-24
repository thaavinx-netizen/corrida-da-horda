# Play Hordex nativo

O jogo refeito em Godot 4.7 (GDScript, renderizador Mobile/Vulkan). Sem WebView e sem site. Instala ao lado do Play Hordex atual (`com.thaavinx.playhordex.nativo`).

- `atualiza.gd`, `inicio.*`: a "casca", que vem no APK. Busca `versao.json` e `jogo-N.pck` na release `play-nativo`, confere o sha256 e carrega o pacote.
- `jogo/`: tudo que chega sozinho pela atualização. Não use `class_name` nem autoload aqui: o APK antigo não os conhece.
- `jogo/dados.gd` (equilíbrio), `regras.gd` (a partida, sem desenho), `principal.gd` (laço e desenho), `hud.gd`, `telas.gd`, `salvo.gd` (progresso), `som.gd`, `ranking.gd` (desligado até haver Supabase), `partilha.gd`, `provas.gd` (só no APK de teste do emulador).
- Cuidado no GDScript: em `if a: if b: x` numa linha, um `else` na linha de baixo pertence ao `if` de dentro.
- `versao.json`: suba `casca` quando mudar a engine, o `project.godot`, as permissões ou a própria casca. O app pede para instalar o APK novo.
- `ferramentas/exporta.cjs`: gera os personagens a partir de `ferramentas/bonecos.js` e as imagens de `site/play`. `ferramentas/exporta_dados.cjs`: objetos, sons e tabelas. `ferramentas/gera.sh N`: gera APK e pacote. `ferramentas/android.sh`: teste no emulador.
- `ferramentas/testes/`: `robo.gd` (vitórias por dificuldade e herói), `promete.gd` (o número das cartas contra o efeito), `partida.gd` (o jogo inteiro sem tela, à procura de erro), `foto.gd` (imagens de cada tela). O uso está no topo de cada um.
- Publicação: workflow `play-nativo.yml`, a cada push que mexe nesta pasta.
- Play Store: a versão da loja deve sair sem o atualizador, porque a loja não aceita app que baixa o próprio código.
- O ritmo de quadros do Android (Swappy) está desligado em `project.godot`: com ele a tela congela no emulador, e só publicamos o que o teste abre.
