-- O link das jornadas criadas pelas pessoas (decisão 0107) e as que são para
-- todos, na busca e na página dos artistas, com as denúncias (decisão 0110).
-- Rode depois de perfil-e-listas.sql, correcoes.sql e busca.sql, tudo de uma
-- vez, no SQL Editor. Pode rodar de novo: cada comando substitui o anterior.
--
-- Compartilhar é guardar um ponteiro, como nas publicações: o conteúdo vem do
-- registro da jornada, que segue sendo da pessoa. Apagar a jornada fecha o
-- link. Ninguém lê nem grava a tabela direto: cada passo é uma função. Um erro
-- previsto sai com um código curto (sem_perfil…), que o app traduz.

create table if not exists public.jornadas_compartilhadas (
  -- O que vai no link: 32 letras e números sorteados, que não se adivinham.
  codigo text primary key
    default replace(gen_random_uuid()::text, '-', ''),
  user_id uuid not null references auth.users (id) on delete cascade,
  ambiente text not null check (ambiente in ('dev', 'qa', 'prd')),
  -- O id da jornada no navegador (a chave em registros).
  origem_id text not null,
  -- 'so-eu' guarda o código: reabrir devolve o mesmo link.
  quem text not null,
  criada_em timestamptz not null default now(),
  unique (user_id, ambiente, origem_id)
);
alter table public.jornadas_compartilhadas
  drop constraint if exists jornadas_compartilhadas_quem_check;
alter table public.jornadas_compartilhadas
  add constraint jornadas_compartilhadas_quem_check
  check (quem in ('so-eu', 'seguidos', 'link', 'publico'));
alter table public.jornadas_compartilhadas
  -- A primeira vez em que foi para todos: fechar e reabrir não a põe na frente.
  add column if not exists publica_em timestamptz,
  -- Saiu do ar por uma denúncia: só quem criou abre. Para devolver, apague o
  -- motivo no Table Editor.
  add column if not exists retirada_motivo text
    check (char_length(retirada_motivo) <= 500);
create index if not exists jornadas_publicas
  on public.jornadas_compartilhadas (ambiente, publica_em desc)
  where quem = 'publico' and retirada_motivo is null;

-- Uma por pessoa e jornada. A jornada pode mudar depois da resposta: aí, quem
-- já denunciou pode denunciar de novo.
create table if not exists public.denuncias_de_jornadas (
  codigo text not null
    references public.jornadas_compartilhadas (codigo) on delete cascade,
  quem uuid not null references auth.users (id) on delete cascade,
  motivo text not null check (motivo in ('spam', 'ofensivo', 'outro')),
  detalhe text check (char_length(detalhe) <= 500),
  criada_em timestamptz not null default now(),
  resolvida_em timestamptz,
  primary key (codigo, quem)
);

alter table public.jornadas_compartilhadas enable row level security;
alter table public.denuncias_de_jornadas enable row level security;
revoke all on public.jornadas_compartilhadas, public.denuncias_de_jornadas
  from anon, authenticated;

-- Apagar os dados de um ambiente (apagar_conta) leva os links junto, sem
-- trocar aquela função outra vez.
create or replace function public.ao_apagar_a_jornada()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.jornadas_compartilhadas
  where user_id = old.user_id and ambiente = old.ambiente
    and origem_id = old.chave;
  return old;
end;
$$;
revoke execute on function public.ao_apagar_a_jornada()
  from public, anon, authenticated;
drop trigger if exists ao_apagar_a_jornada on public.registros;
create trigger ao_apagar_a_jornada after delete on public.registros
  for each row when (old.tabela = 'jornadasProprias')
  execute function public.ao_apagar_a_jornada();

-- Do registro, só os campos da jornada.
create or replace function privado.jornada_para_ler(p_dados jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'nome', p_dados -> 'nome',
    'descricao', p_dados -> 'descricao',
    'ordem', p_dados -> 'ordem',
    'montada', p_dados -> 'montada',
    'fraseDaOrdem', p_dados -> 'fraseDaOrdem'
  )) || jsonb_build_object('discos', p_dados -> 'discos');
$$;

-- Como está o link de uma jornada minha; null se nunca foi compartilhada.
-- 'retirada' é o motivo de ter saído do ar.
create or replace function public.link_da_jornada(
  p_origem text, p_ambiente text
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('codigo', c.codigo, 'quem', c.quem,
    'retirada', c.retirada_motivo)
  from public.jornadas_compartilhadas c
  where c.user_id = auth.uid() and c.ambiente = p_ambiente
    and c.origem_id = p_origem;
$$;

-- Escolhe quem abre, e devolve o link.
create or replace function public.compartilhar_jornada(
  p_origem text, p_ambiente text, p_quem text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'sem_sessao';
  end if;
  -- A página diz de quem é a jornada.
  if not exists (select 1 from public.perfis p where p.user_id = uid) then
    raise exception 'sem_perfil';
  end if;
  if not exists (
    select 1 from public.registros r
    where r.user_id = uid and r.ambiente = p_ambiente
      and r.tabela = 'jornadasProprias' and r.chave = p_origem
      and not r.excluido
      -- A que começou no link de outra pessoa é dela, e o link também.
      and not (r.dados ? 'de')
  ) then
    raise exception 'sem_jornada';
  end if;
  if p_quem <> 'so-eu' and exists (
    select 1 from public.jornadas_compartilhadas c
    where c.user_id = uid and c.ambiente = p_ambiente
      and c.origem_id = p_origem and c.retirada_motivo is not null
  ) then
    raise exception 'jornada_retirada';
  end if;
  insert into public.jornadas_compartilhadas as c
    (user_id, ambiente, origem_id, quem, publica_em)
  values (uid, p_ambiente, p_origem, p_quem,
    case when p_quem = 'publico' then now() end)
  on conflict (user_id, ambiente, origem_id) do update
    set quem = excluded.quem,
      publica_em = coalesce(c.publica_em, excluded.publica_em);
  return public.link_da_jornada(p_origem, p_ambiente);
end;
$$;

-- A jornada de um link, para quem pode abrir, com ou sem conta. null: não
-- existe, foi fechada ou há um bloqueio. {"restrita": true}: existe, mas é só
-- para quem o autor segue. Do registro saem só os campos da jornada.
create or replace function public.jornada_do_link(
  p_codigo text, p_ambiente text
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when c.user_id = auth.uid() or c.quem in ('link', 'publico')
      or privado.pode_ver(c.user_id, c.ambiente, c.quem)
    then jsonb_build_object(
      'codigo', c.codigo,
      'autor', coalesce(nullif(trim(p.nome), ''), '@' || p.arroba),
      -- O perfil, onde se bloqueia, só o de quem pôs a jornada para todos e
      -- só para quem tem conta, como na busca de pessoas.
      'arroba', case when c.quem = 'publico' and auth.uid() is not null
        then p.arroba end,
      -- Só para quem criou: leva à jornada na conta dela.
      'origem', case when c.user_id = auth.uid() then c.origem_id end,
      -- Há notas do autor, já publicadas e visíveis a quem pergunta, nos
      -- discos dela? Os valores não saem daqui: a tela do disco os mostra
      -- depois da escuta.
      'temNotas', exists (
        select 1
        from public.publicacoes b
        join public.registros e
          on e.user_id = b.user_id and e.ambiente = b.ambiente
          and e.tabela = 'escutas' and e.chave = b.origem_id
          and not e.excluido
        where b.user_id = c.user_id and b.ambiente = c.ambiente
          and b.tipo = 'resenha'
          and privado.pode_ver(b.user_id, b.ambiente, b.visibilidade)
          and jsonb_typeof(e.dados -> 'nota') = 'number'
          and r.dados -> 'discos' @> jsonb_build_array(
            jsonb_build_object('albumId', e.dados ->> 'albumId'))
      ),
      'jornada', privado.jornada_para_ler(r.dados)
    )
    else jsonb_build_object('restrita', true)
  end
  from public.jornadas_compartilhadas c
  join public.perfis p on p.user_id = c.user_id
  join public.registros r
    on r.user_id = c.user_id and r.ambiente = c.ambiente
    and r.tabela = 'jornadasProprias' and r.chave = c.origem_id
    and not r.excluido
  where c.codigo = p_codigo and c.ambiente = p_ambiente
    and ((c.quem <> 'so-eu' and c.retirada_motivo is null)
      or c.user_id = auth.uid())
    and not coalesce(privado.ha_bloqueio(c.user_id, auth.uid()), false);
$$;

-- As jornadas para todos que quem pergunta pode ver, menos as dele. O registro
-- vem do navegador de alguém: o que passa dos limites do app fica de fora, para
-- não pesar nem falhar para os outros.
create or replace function privado.jornadas_publicas(p_ambiente text)
returns table (codigo text, autor text, dados jsonb, publica_em timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select c.codigo, coalesce(nullif(trim(p.nome), ''), '@' || p.arroba),
    r.dados, c.publica_em
  from public.jornadas_compartilhadas c
  join public.perfis p on p.user_id = c.user_id
  join public.registros r
    on r.user_id = c.user_id and r.ambiente = c.ambiente
    and r.tabela = 'jornadasProprias' and r.chave = c.origem_id
    and not r.excluido and pg_column_size(r.dados) <= 200000
    and case jsonb_typeof(r.dados -> 'discos') when 'array'
      then jsonb_array_length(r.dados -> 'discos') between 2 and 100
      else false end
  where c.ambiente = p_ambiente and c.quem = 'publico'
    and c.retirada_motivo is null
    and c.user_id is distinct from auth.uid()
    and not coalesce(privado.ha_bloqueio(c.user_id, auth.uid()), false);
$$;
-- Sem o texto e os motivos, que ficam para a página dela.
create or replace function privado.jornada_na_lista(
  p_codigo text, p_autor text, p_dados jsonb
)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object('codigo', p_codigo, 'autor', p_autor,
    'jornada', (privado.jornada_para_ler(p_dados) - 'descricao')
      || jsonb_build_object('discos', (
        select coalesce(jsonb_agg(d - 'motivo' order by n), '[]'::jsonb)
        from jsonb_array_elements(p_dados -> 'discos') with ordinality x (d, n)
        where jsonb_typeof(d) = 'object'
      )));
$$;

-- As que têm um disco do artista, da mais nova: sem ranking (decisão 0110).
create or replace function public.jornadas_do_artista(
  p_artista text, p_ambiente text
)
returns setof jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select privado.jornada_na_lista(j.codigo, j.autor, j.dados)
  from privado.jornadas_publicas(p_ambiente) j
  where j.dados -> 'discos' @> jsonb_build_array(
    jsonb_build_object('artistaId', p_artista))
  order by j.publica_em desc, j.codigo
  limit 20;
$$;

-- As que respondem ao texto, como as listas (busca.sql): primeiro o nome igual,
-- depois o que começa por ele, o que o tem, e o texto, os discos e os artistas.
create or replace function public.buscar_jornadas(
  p_texto text, p_ambiente text
)
returns setof jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with pedido as (
    select public.texto_da_busca(p_texto) as texto
    where length(p_texto) between 2 and 100
  ),
  jornadas as materialized (
    select j.*, public.texto_da_busca(j.dados ->> 'nome') as nome
    from privado.jornadas_publicas(p_ambiente) j
  ),
  achadas as (
    select j.*, case
      when j.nome = p.texto then 0
      when starts_with(j.nome, rtrim(p.texto)) then 1
      when position(rtrim(p.texto) in j.nome) > 0 then 2
      when position(rtrim(p.texto) in
        public.texto_da_busca(j.dados ->> 'descricao')) > 0
      or exists (
        select 1 from jsonb_array_elements(j.dados -> 'discos') d
        where position(rtrim(p.texto) in
          public.texto_da_busca(d ->> 'artista')
          || public.texto_da_busca(d ->> 'titulo')) > 0
      ) then 3
    end as lugar
    from jornadas j cross join pedido p
    where trim(p.texto) <> ''
  )
  select privado.jornada_na_lista(a.codigo, a.autor, a.dados)
  from achadas a
  where a.lugar is not null
  order by a.lugar, a.publica_em desc, a.codigo
  limit 20;
$$;

-- Denuncia quem tem conta e consegue abrir.
create or replace function public.denunciar_jornada(
  p_codigo text, p_ambiente text, p_motivo text, p_detalhe text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  vista jsonb := public.jornada_do_link(p_codigo, p_ambiente);
begin
  if auth.uid() is null then
    raise exception 'sem_sessao';
  end if;
  if vista is null or vista ? 'restrita' or vista ->> 'origem' is not null then
    raise exception 'nao_existe';
  end if;
  insert into public.denuncias_de_jornadas as d
    (codigo, quem, motivo, detalhe)
  values (p_codigo, auth.uid(), p_motivo, nullif(btrim(p_detalhe), ''))
  on conflict (codigo, quem) do update
    set motivo = excluded.motivo, detalhe = excluded.detalhe,
      criada_em = now(), resolvida_em = null
    -- Já respondida, só volta se a jornada mudou de lá para cá.
    where d.resolvida_em is null or exists (
      select 1 from public.jornadas_compartilhadas c
      join public.registros r
        on r.user_id = c.user_id and r.ambiente = c.ambiente
        and r.tabela = 'jornadasProprias' and r.chave = c.origem_id
      where c.codigo = d.codigo and r.sincronizado_em > d.resolvida_em
    );
end;
$$;

-- Só para a pessoa dona: as jornadas com denúncia sem resposta, sem dizer quem
-- denunciou. A que o autor fechou espera ele a abrir de novo.
create or replace function public.jornadas_denunciadas(p_ambiente text)
returns setof jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if privado.papel_de(auth.uid(), p_ambiente) is distinct from 'dono' then
    raise exception 'sem_permissao';
  end if;
  return query
  select jsonb_build_object('codigo', c.codigo, 'arroba', p.arroba,
    'jornada', privado.jornada_para_ler(r.dados),
    'motivos', jsonb_agg(
      jsonb_build_object('motivo', d.motivo, 'detalhe', d.detalhe)
      order by d.criada_em))
  from public.denuncias_de_jornadas d
  join public.jornadas_compartilhadas c on c.codigo = d.codigo
  join public.perfis p on p.user_id = c.user_id
  join public.registros r
    on r.user_id = c.user_id and r.ambiente = c.ambiente
    and r.tabela = 'jornadasProprias' and r.chave = c.origem_id
    and not r.excluido
  where c.ambiente = p_ambiente and d.resolvida_em is null
    and c.quem <> 'so-eu' and c.retirada_motivo is null
  group by c.codigo, p.arroba, r.dados
  order by min(d.criada_em);
end;
$$;

-- Sem motivo, a jornada fica; com ele, sai do ar, e quem criou o lê.
create or replace function public.decidir_jornada(
  p_codigo text, p_ambiente text, p_motivo text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if privado.papel_de(auth.uid(), p_ambiente) is distinct from 'dono' then
    raise exception 'sem_permissao';
  end if;
  if p_motivo is not null and btrim(p_motivo) = '' then
    raise exception 'sem_motivo';
  end if;
  update public.denuncias_de_jornadas d set resolvida_em = now()
  from public.jornadas_compartilhadas c
  where c.codigo = d.codigo and c.ambiente = p_ambiente
    and d.codigo = p_codigo and d.resolvida_em is null;
  if p_motivo is not null then
    update public.jornadas_compartilhadas set retirada_motivo = btrim(p_motivo)
    where codigo = p_codigo and ambiente = p_ambiente;
  end if;
end;
$$;

revoke execute on function privado.jornada_para_ler(jsonb),
  privado.jornadas_publicas(text),
  privado.jornada_na_lista(text, text, jsonb) from public, anon, authenticated;
revoke execute on function public.jornadas_do_artista(text, text),
  public.buscar_jornadas(text, text),
  public.denunciar_jornada(text, text, text, text),
  public.jornadas_denunciadas(text),
  public.decidir_jornada(text, text, text) from public, anon;
grant execute on function public.jornadas_do_artista(text, text),
  public.buscar_jornadas(text, text),
  public.denunciar_jornada(text, text, text, text),
  public.jornadas_denunciadas(text),
  public.decidir_jornada(text, text, text) to authenticated;
revoke execute on function public.link_da_jornada(text, text),
  public.compartilhar_jornada(text, text, text),
  public.jornada_do_link(text, text) from public, anon;
grant execute on function public.link_da_jornada(text, text),
  public.compartilhar_jornada(text, text, text),
  public.jornada_do_link(text, text) to authenticated;
-- Quem recebe o link não precisa de conta.
grant execute on function public.jornada_do_link(text, text) to anon;
-- Nem quem procura uma jornada que é para todos.
grant execute on function public.jornadas_do_artista(text, text),
  public.buscar_jornadas(text, text) to anon;

-- A API do Supabase relê as tabelas e as funções.
notify pgrst, 'reload schema';

select 'Pronto: as jornadas já podem ser compartilhadas' as resultado;
