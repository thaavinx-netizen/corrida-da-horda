# Hordex

- `site/` – o jogo (publicado no GitHub Pages). Mudou aqui, o APK mostra a versão nova sozinho.
- `app/` – casca Android (WebView) que abre o site. Só precisa ser reinstalada se esta pasta mudar.
- APK mais recente: https://github.com/thaavinx-netizen/corrida-da-horda/releases/latest/download/hordex.apk

# Play Hordex

Jogo separado, com app próprio. Não usa nenhum arquivo do Hordex.

- `site/play/` – o jogo (mesmo GitHub Pages, em `/play/`). Os scripts dividem o mesmo escopo e a ordem em `index.html` importa:
  - `regras.js` (partida e equilíbrio), `poderes.js` (poderes, combinações, escolhas), `telas.js` (o que fica salvo, menus, loja, missões, fim);
  - `bonecos.js` (todos os personagens e objetos cartoon, modelados e animados por código), `cena.js` (cenários, multidão, efeitos), `desenho.js` (cada quadro), `som.js` (sons e música gerados na hora);
  - `imagens.js` é só dados.
- `play-app/` – casca Android própria (`com.thaavinx.playhordex`), gerada por `.github/workflows/play-apk.yml` na release `play-apk`.
- `play-ranking/` – como ligar o ranking entre jogadores (Supabase). Enquanto `site/play/ranking.js` estiver vazio, ele fica desligado.
- Sem internet: `site/play/sw.js` guarda o jogo no aparelho. **Depois de mudar qualquer coisa em `site/play`, rode `python3 ferramentas/versao.py`**, senão os celulares não recebem a versão nova. O workflow "Conferir a versão" falha se faltar.
