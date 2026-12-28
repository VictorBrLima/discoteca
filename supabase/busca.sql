-- A busca nas listas publicadas (decisão 0103).
-- Rode depois de comunidade.sql e perfil-e-listas.sql, tudo de uma vez, no SQL
-- Editor. Pode rodar de novo: cada comando substitui o anterior.
--
-- Quem pode ver cada lista continua sendo a view publicacoes_visiveis: a função
-- só procura no que ela já mostra a quem pergunta, e roda com os direitos dele.

-- O mesmo que `normalizar`, em src/dominio/texto.ts, no que importa aqui:
-- minúsculas, sem acento e sem pontuação, com um espaço em cada ponta.
create or replace function public.texto_da_busca(p_texto text)
returns text
language sql
immutable
set search_path = ''
as $$
  select ' ' || trim(regexp_replace(
    regexp_replace(
      lower(regexp_replace(
        normalize(coalesce(p_texto, ''), nfd), '[\u0300-\u036f]', '', 'g')),
      '[''’ʼ.]', '', 'g'),
    '[^[:alnum:]]+', ' ', 'g')) || ' '
$$;

-- As listas dos outros, pelo nome ou por um artista, disco ou música que está
-- nelas: primeiro o nome igual, depois o que começa pelo texto, depois o que o
-- tem, depois o conteúdo; no empate, a mais curtida.
create or replace function public.buscar_listas(
  p_texto text, p_ambiente text
)
returns setof jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with pedido as (
    select public.texto_da_busca(p_texto) as texto
    where length(p_texto) between 2 and 100
  ),
  listas as materialized (
    select v.*, public.texto_da_busca(v.dados ->> 'nome') as nome_da_lista
    from public.publicacoes_visiveis v
    where v.ambiente = p_ambiente
      and v.tipo = 'lista'
      and v.autor_id <> auth.uid()
  ),
  achadas as (
    select l.*, case
      when l.nome_da_lista = p.texto then 0
      when starts_with(l.nome_da_lista, rtrim(p.texto)) then 1
      when position(rtrim(p.texto) in l.nome_da_lista) > 0 then 2
      when exists (
        select 1 from jsonb_array_elements(
          case jsonb_typeof(l.dados -> 'discos')
            when 'array' then l.dados -> 'discos' else '[]'::jsonb end) d
        where position(rtrim(p.texto) in
          public.texto_da_busca(d ->> 'artista')
          || public.texto_da_busca(d ->> 'titulo')) > 0
      ) or exists (
        select 1 from jsonb_array_elements(l.itens) i
        where position(rtrim(p.texto) in
          public.texto_da_busca(i -> 'retrato' -> 'album' ->> 'artista')
          || public.texto_da_busca(i -> 'retrato' -> 'album' ->> 'titulo')
          || public.texto_da_busca(i -> 'retrato' ->> 'titulo')) > 0
      ) then 3
    end as lugar
    from listas l cross join pedido p
    where trim(p.texto) <> ''
  )
  select to_jsonb(a) - 'nome_da_lista' - 'lugar'
  from achadas a
  where a.lugar is not null
  order by a.lugar, a.curtidas desc, a.publicado_em desc
  limit 20
$$;

revoke all on function public.texto_da_busca(text) from public, anon;
revoke all on function public.buscar_listas(text, text) from public, anon;
grant execute on function public.texto_da_busca(text) to authenticated;
grant execute on function public.buscar_listas(text, text) to authenticated;

select 'Pronto: a busca acha as listas publicadas' as resultado;
