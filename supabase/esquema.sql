-- O servidor da conta (Fase 8, docs/fase-8.md, decisão 0037).
-- Rode tudo de uma vez no SQL Editor do projeto no Supabase. Pode rodar de
-- novo: cada comando substitui o anterior.
--
-- Um registro do navegador é uma linha: a tabela do Dexie, a chave e os dados
-- em JSON. Vale o alterado por último; apagar deixa a marca (excluido), para
-- o outro aparelho apagar também. `ambiente` separa Dev, QA e PRD, que usam
-- a mesma conta.

create table if not exists public.registros (
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  ambiente text not null check (ambiente in ('dev', 'qa', 'prd')),
  tabela text not null,
  chave text not null,
  dados jsonb,
  excluido boolean not null default false,
  -- Quando o registro mudou no aparelho em que mudou.
  alterado_em timestamptz not null,
  -- Quando chegou aqui: é por ele que os aparelhos pedem o que é novo.
  sincronizado_em timestamptz not null default clock_timestamp(),
  primary key (user_id, ambiente, tabela, chave)
);

create index if not exists registros_por_chegada
  on public.registros (user_id, ambiente, sincronizado_em);

-- Cada pessoa vê e grava só as próprias linhas.
alter table public.registros enable row level security;

drop policy if exists "dono lê" on public.registros;
create policy "dono lê" on public.registros
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "dono grava" on public.registros;
create policy "dono grava" on public.registros
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "dono altera" on public.registros;
create policy "dono altera" on public.registros
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "dono apaga" on public.registros;
create policy "dono apaga" on public.registros
  for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.registros from anon;
grant select, insert, update, delete on public.registros to authenticated;

-- Sobe um lote: grava o que é mais novo que o daqui e devolve, como estão
-- aqui, os que ficaram de fora por serem mais velhos (o navegador aplica).
-- Uma data no futuro (o relógio do aparelho adiantado) vale como agora, senão
-- venceria para sempre.
create or replace function public.enviar_registros(
  p_ambiente text,
  p_registros jsonb
)
returns setof public.registros
language plpgsql
security invoker
set search_path = ''
as $$
begin
  return query
  with entrada as (
    select r.tabela, r.chave, r.dados, coalesce(r.excluido, false) as excluido,
      least(r.alterado_em, now()) as alterado_em
    from jsonb_to_recordset(p_registros) as r(
      tabela text, chave text, dados jsonb, excluido boolean,
      alterado_em timestamptz
    )
  ),
  gravados as (
    insert into public.registros as atual
      (user_id, ambiente, tabela, chave, dados, excluido, alterado_em)
    select auth.uid(), p_ambiente, e.tabela, e.chave,
      case when e.excluido then null else e.dados end,
      e.excluido, e.alterado_em
    from entrada e
    on conflict (user_id, ambiente, tabela, chave) do update
      set dados = excluded.dados,
        excluido = excluded.excluido,
        alterado_em = excluded.alterado_em,
        sincronizado_em = clock_timestamp()
      where excluded.alterado_em > atual.alterado_em
    returning atual.tabela, atual.chave
  )
  select a.*
  from public.registros a
  join entrada e on a.tabela = e.tabela and a.chave = e.chave
  where a.user_id = auth.uid()
    and a.ambiente = p_ambiente
    and not exists (
      select 1 from gravados g where g.tabela = e.tabela and g.chave = e.chave
    );
end;
$$;

revoke execute on function public.enviar_registros(text, jsonb) from public, anon;
grant execute on function public.enviar_registros(text, jsonb) to authenticated;

-- Apagar a conta. ATENÇÃO: comunidade.sql (Fase 9) troca esta função pela
-- versão que também apaga a comunidade; se rodar este arquivo de novo, rode
-- comunidade.sql e correcoes.sql logo depois.
-- No PRD, apaga tudo e a conta; no QA e no Dev, só os dados
-- daquele ambiente, e a conta continua.
create or replace function public.apagar_conta(p_ambiente text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'sem sessão';
  end if;
  if p_ambiente = 'prd' then
    delete from public.registros where user_id = uid;
    delete from auth.users where id = uid;
  else
    delete from public.registros where user_id = uid and ambiente = p_ambiente;
  end if;
end;
$$;

revoke execute on function public.apagar_conta(text) from public, anon;
grant execute on function public.apagar_conta(text) to authenticated;
