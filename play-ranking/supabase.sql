-- Ranking do Play Hordex. Cole tudo no SQL Editor do Supabase e clique em Run. Pode rodar de novo sem perder pontuações.
-- Guarda só um código aleatório do aparelho, o apelido escolhido e a pontuação. Nada de e-mail, nome real ou localização.

create table if not exists public.play_recordes (
  jogador uuid not null,
  modo text not null check (modo in ('partida', 'diario', 'infinito')),
  dia date not null default date '2000-01-01', -- só o desafio diário usa a data
  apelido text not null check (char_length(apelido) between 1 and 14),
  dif smallint not null check (dif between 0 and 3),
  heroi text not null check (heroi in ('besteiro', 'maga', 'cavaleiro', 'barbaro')),
  onda integer not null check (onda between 0 and 200),
  pontos integer not null check (pontos between 1 and 20000000),
  quando timestamptz not null default now(),
  primary key (jogador, modo, dia)
);
create index if not exists play_recordes_top on public.play_recordes (modo, dia, pontos desc);

-- ninguém lê nem escreve direto na tabela: só pelas duas funções abaixo
alter table public.play_recordes enable row level security;
revoke all on public.play_recordes from anon, authenticated;

create or replace function public.play_enviar(p_jogador uuid, p_apelido text, p_modo text, p_dif integer, p_heroi text, p_onda integer, p_pontos integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_dia date := case when p_modo = 'diario' then (now() at time zone 'America/Sao_Paulo')::date else date '2000-01-01' end;
  v_apelido text := left(btrim(regexp_replace(coalesce(p_apelido, ''), '[[:cntrl:]<>]', '', 'g')), 14);
begin
  if v_apelido = '' then v_apelido := 'Jogador'; end if;
  -- limites do que o jogo consegue dar: partida comum tem 8 ondas
  if p_modo <> 'infinito' and (p_onda > 8 or p_pontos > 1000000) then raise exception 'pontuação fora do limite'; end if;
  insert into public.play_recordes as r (jogador, modo, dia, apelido, dif, heroi, onda, pontos)
  values (p_jogador, p_modo, v_dia, v_apelido, p_dif, p_heroi, p_onda, p_pontos)
  on conflict (jogador, modo, dia) do update set
    apelido = excluded.apelido,
    dif = case when excluded.pontos > r.pontos then excluded.dif else r.dif end,
    heroi = case when excluded.pontos > r.pontos then excluded.heroi else r.heroi end,
    onda = case when excluded.pontos > r.pontos then excluded.onda else r.onda end,
    quando = case when excluded.pontos > r.pontos then now() else r.quando end,
    pontos = greatest(excluded.pontos, r.pontos);
end $$;

create or replace function public.play_top(p_modo text)
returns table (apelido text, dif smallint, heroi text, onda integer, pontos integer)
language sql stable security definer set search_path = '' as $$
  select r.apelido, r.dif, r.heroi, r.onda, r.pontos from public.play_recordes r
  where r.modo = p_modo and r.dia = case when p_modo = 'diario' then (now() at time zone 'America/Sao_Paulo')::date else date '2000-01-01' end
  order by r.pontos desc, r.quando limit 50;
$$;

revoke all on function public.play_enviar(uuid, text, text, integer, text, integer, integer) from public;
revoke all on function public.play_top(text) from public;
grant execute on function public.play_enviar(uuid, text, text, integer, text, integer, integer) to anon, authenticated;
grant execute on function public.play_top(text) to anon, authenticated;
