# Play Hordex nativo

O jogo refeito em Godot 4.7 (GDScript, renderizador Mobile/Vulkan). Sem WebView e sem site. Instala ao lado do Play Hordex atual (`com.thaavinx.playhordex.nativo`).

- `atualiza.gd`, `inicio.*`: a "casca", que vem no APK. Busca `versao.json` e `jogo-N.pck` na release `play-nativo`, confere o sha256 e carrega o pacote.
- `jogo/`: tudo que chega sozinho pela atualização. Não use `class_name` nem autoload aqui: o APK antigo não os conhece.
- `versao.json`: suba `casca` quando mudar a engine, o `project.godot`, as permissões ou a própria casca. O app pede para instalar o APK novo.
- `ferramentas/exporta.cjs`: traz os personagens e as imagens de `site/play`. `ferramentas/gera.sh N`: gera APK e pacote. `ferramentas/android.sh`: teste no emulador.
- Publicação: workflow `play-nativo.yml`, a cada push que mexe nesta pasta.
- Play Store: a versão da loja deve sair sem o atualizador, porque a loja não aceita app que baixa o próprio código.
- O ritmo de quadros do Android (Swappy) está desligado em `project.godot`: com ele a tela congela no emulador, e só publicamos o que o teste abre.
