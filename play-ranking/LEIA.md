# Ligar o ranking do Play Hordex

1. Crie um projeto grátis em https://supabase.com (região São Paulo, se aparecer).
2. No projeto, abra o SQL Editor, cole o conteúdo de `supabase.sql` e clique em Run.
3. Em Project Settings, API Keys, copie a **Publishable key** (`sb_publishable_...`) e, em Data API, a **Project URL** (`https://....supabase.co`).
4. Coloque as duas em `site/play/ranking.js`, em `RANKING`. As duas são públicas e podem ficar no código. Nunca coloque a chave `secret` nem a `service_role`.

O ranking tem três listas: Geral (melhor partida de cada jogador), Hoje (desafio do dia) e Infinito.

Limite conhecido: o jogo roda no celular, então alguém com conhecimento técnico pode mandar uma pontuação falsa dentro dos limites do SQL. Para prêmio valendo algo, o servidor precisa conferir a partida.
