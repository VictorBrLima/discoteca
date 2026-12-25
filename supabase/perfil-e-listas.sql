-- Quem vê cada publicação e os cinco discos na página da pessoa (decisão 0065).
-- Rode depois de esquema.sql, comunidade.sql e correcoes.sql, tudo de uma vez,
-- no SQL Editor. Pode rodar de novo: cada comando substitui o anterior.
--
-- As listas de discos não precisam de nada daqui: os discos vão dentro do
-- registro da lista, que a publicação já mostra.

-- 'todos': todo mundo que tem conta. 'seguidos': só quem o autor segue; não
-- são os seguidores, porque qualquer um pode seguir. O que já estava
-- publicado continua de todos.
alter table public.publicacoes
  add column if not exists visibilidade text not null default 'todos';
alter table public.publicacoes
  drop constraint if exists publicacoes_visibilidade_check;
alter table public.publicacoes add constraint publicacoes_visibilidade_check
  check (visibilidade in ('todos', 'seguidos'));

-- O dono muda quem vê, e só isso: o resto da linha não se altera.
revoke update on public.publicacoes from authenticated, anon;
grant update (visibilidade) on public.publicacoes to authenticated;
drop policy if exists "dono muda quem vê" on public.publicacoes;
create policy "dono muda quem vê" on public.publicacoes
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Quem está dentro pode ver o que este autor mostra assim?
create or replace function privado.pode_ver(
  p_autor uuid, p_ambiente text, p_visibilidade text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    p_autor = auth.uid()
    or p_visibilidade = 'todos'
    or (p_visibilidade = 'seguidos' and exists (
      select 1 from public.seguindo s
      where s.seguidor = p_autor
        and s.seguido = auth.uid()
        and s.ambiente = p_ambiente
    )),
    false
  );
$$;
revoke all on function privado.pode_ver(uuid, text, text) from public, anon;
grant execute on function privado.pode_ver(uuid, text, text) to authenticated;

-- Só se curte o que se vê (substitui a de comunidade.sql).
create or replace function privado.pode_curtir(p_publicacao uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.publicacoes p
    where p.id = p_publicacao
      and p.user_id <> auth.uid()
      and privado.pode_ver(p.user_id, p.ambiente, p.visibilidade)
      and not privado.ha_bloqueio(p.user_id, auth.uid())
  );
$$;

-- O que foi publicado, para quem pode ver (substitui a de comunidade.sql).
drop view if exists public.publicacoes_visiveis;
create view public.publicacoes_visiveis as
select
  p.id,
  p.ambiente,
  p.tipo,
  p.origem_id,
  p.publicado_em,
  p.user_id as autor_id,
  pf.arroba,
  pf.nome,
  pf.foto,
  r.dados,
  r.dados ->> 'albumId' as album_id,
  case when p.tipo = 'lista' then (
    select coalesce(
      jsonb_agg(i.dados order by i.dados ->> 'criadoEm'), '[]'::jsonb)
    from public.registros i
    where i.user_id = p.user_id
      and i.ambiente = p.ambiente
      and i.tabela = 'itensLista'
      and not i.excluido
      and i.dados ->> 'listaId' = p.origem_id
  ) end as itens,
  (select count(*) from public.curtidas c where c.publicacao_id = p.id)::int
    as curtidas,
  exists (
    select 1 from public.curtidas c
    where c.publicacao_id = p.id and c.user_id = auth.uid()
  ) as curti
from public.publicacoes p
join public.perfis pf on pf.user_id = p.user_id
join public.registros r
  on r.user_id = p.user_id
  and r.ambiente = p.ambiente
  and r.tabela = case p.tipo when 'resenha' then 'escutas' else 'listas' end
  and r.chave = p.origem_id
  and not r.excluido
where auth.uid() is not null
  and privado.pode_ver(p.user_id, p.ambiente, p.visibilidade)
  and not exists (
    select 1 from public.bloqueios b
    where (b.quem = auth.uid() and b.bloqueado = p.user_id)
      or (b.quem = p.user_id and b.bloqueado = auth.uid())
  );

revoke all on public.publicacoes_visiveis from anon;
grant select on public.publicacoes_visiveis to authenticated;

-- Os números do site (substitui a de comunidade.sql): a média e a contagem do
-- disco são só das resenhas de todos, para não entregarem uma restrita.
create or replace function public.recalcular_numeros()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.numeros_dos_discos where true;
  -- Uma nota por pessoa e disco (a média das dela), e só notas de 0 a 5:
  -- os registros vêm do navegador e não passam por outra checagem.
  insert into public.numeros_dos_discos (ambiente, album_id, resenhas, media)
  select ambiente, album_id, sum(resenhas)::int, round(avg(nota), 2)
  from (
    select p.ambiente, r.dados ->> 'albumId' as album_id, p.user_id,
      count(*) as resenhas,
      avg(
        case when jsonb_typeof(r.dados -> 'nota') = 'number' then
          case when (r.dados ->> 'nota')::numeric between 0 and 5
            then (r.dados ->> 'nota')::numeric end
        end
      ) as nota
    from public.publicacoes p
    join public.registros r
      on r.user_id = p.user_id and r.ambiente = p.ambiente
      and r.tabela = 'escutas' and r.chave = p.origem_id and not r.excluido
    where p.tipo = 'resenha'
      and p.visibilidade = 'todos'
      and r.dados ->> 'albumId' ~* '^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$'
    group by 1, 2, 3
  ) por_pessoa
  group by 1, 2;

  delete from public.em_alta_na_discoteca where true;
  insert into public.em_alta_na_discoteca
    (ambiente, posicao, album_id, retrato, pessoas)
  select ambiente, posicao, album_id, retrato, pessoas
  from (
    select ambiente, album_id, retrato, pessoas,
      row_number() over (
        partition by ambiente order by pessoas desc, album_id
      )::int as posicao
    from (
      select r.ambiente, r.dados ->> 'albumId' as album_id,
        (array_agg(r.dados -> 'retrato'))[1] as retrato,
        count(distinct r.user_id)::int as pessoas
      from public.registros r
      where r.tabela = 'escutas'
        and not r.excluido
        and r.dados ->> 'data' >= to_char(current_date - 7, 'YYYY-MM-DD')
        and r.dados ->> 'albumId' ~* '^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$'
        -- O retrato vai para a tela de todos: só um objeto com título e
        -- artista em texto.
        and jsonb_typeof(r.dados -> 'retrato') = 'object'
        and jsonb_typeof(r.dados -> 'retrato' -> 'titulo') = 'string'
        and jsonb_typeof(r.dados -> 'retrato' -> 'artista') = 'string'
      group by 1, 2
    ) agrupado
    where pessoas >= case when ambiente = 'prd' then 2 else 1 end
  ) ordenado
  where posicao <= 10;
end;
$$;

-- Uma resenha que se fecha sai dos números já, e não na próxima hora: com uma
-- só, a média do disco seria a nota dela. O disco volta na próxima conta.
create or replace function public.ao_mudar_quem_ve()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.numeros_dos_discos n
  using public.registros r
  where r.user_id = new.user_id and r.ambiente = new.ambiente
    and r.tabela = 'escutas' and r.chave = new.origem_id
    and n.ambiente = new.ambiente and n.album_id = r.dados ->> 'albumId';
  return new;
end;
$$;
revoke execute on function public.ao_mudar_quem_ve()
  from public, anon, authenticated;
drop trigger if exists ao_mudar_quem_ve on public.publicacoes;
create trigger ao_mudar_quem_ve after update of visibilidade
  on public.publicacoes for each row
  when (new.tipo = 'resenha' and new.visibilidade <> 'todos'
    and old.visibilidade = 'todos')
  execute function public.ao_mudar_quem_ve();

revoke execute on function public.recalcular_numeros() from public, anon,
  authenticated;
select public.recalcular_numeros();

-- Os cinco discos de uma pessoa, na ordem dela. A escolha de mostrar fica nos
-- registros (configuracoes, vitrinePublica): sem ela, a lista vem vazia, até
-- para a própria pessoa, que vê a sua página como os outros a veem.
create or replace function public.cinco_discos(
  p_pessoa uuid, p_ambiente text
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(d.retrato order by d.lugar), '[]'::jsonb)
  from (
    select v.lugar, e.retrato
    from public.registros q
    join public.registros r
      on r.user_id = q.user_id and r.ambiente = q.ambiente
      and r.tabela = 'configuracoes' and r.chave = 'vitrine'
      and not r.excluido
    cross join lateral jsonb_array_elements_text(
      case when jsonb_typeof(r.dados -> 'valor') = 'array'
        then r.dados -> 'valor' else '[]'::jsonb end
    ) with ordinality as v(album_id, lugar)
    -- O título e o artista vêm da escuta mais nova do disco: sem escuta, ele
    -- sai, como no Perfil.
    join lateral (
      select x.dados -> 'retrato' as retrato
      from public.registros x
      where x.user_id = q.user_id and x.ambiente = q.ambiente
        and x.tabela = 'escutas' and not x.excluido
        and x.dados ->> 'albumId' = v.album_id
        and jsonb_typeof(x.dados -> 'retrato' -> 'titulo') = 'string'
        and jsonb_typeof(x.dados -> 'retrato' -> 'artista') = 'string'
      order by x.alterado_em desc
      limit 1
    ) e on true
    where auth.uid() is not null
      and q.user_id = p_pessoa and q.ambiente = p_ambiente
      and q.tabela = 'configuracoes' and q.chave = 'vitrinePublica'
      and not q.excluido
      and privado.pode_ver(p_pessoa, p_ambiente, q.dados ->> 'valor')
      and q.dados ->> 'valor' in ('todos', 'seguidos')
      and exists (select 1 from public.perfis p where p.user_id = p_pessoa)
      and not privado.ha_bloqueio(p_pessoa, auth.uid())
    order by v.lugar
    limit 5
  ) d;
$$;
revoke execute on function public.cinco_discos(uuid, text) from public, anon;
grant execute on function public.cinco_discos(uuid, text) to authenticated;

-- A API do Supabase relê as tabelas e as funções.
notify pgrst, 'reload schema';

select 'Pronto: quem vê cada publicação e os cinco discos no perfil' as resultado;
