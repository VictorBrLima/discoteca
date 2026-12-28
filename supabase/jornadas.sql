-- O link das jornadas criadas pelas pessoas (decisão 0107).
-- Rode depois de comunidade.sql e perfil-e-listas.sql, tudo de uma vez, no SQL
-- Editor. Pode rodar de novo: cada comando substitui o anterior.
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
  check (quem in ('so-eu', 'seguidos', 'link'));

alter table public.jornadas_compartilhadas enable row level security;
revoke all on public.jornadas_compartilhadas from anon, authenticated;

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

-- Como está o link de uma jornada minha; null se nunca foi compartilhada.
create or replace function public.link_da_jornada(
  p_origem text, p_ambiente text
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('codigo', c.codigo, 'quem', c.quem)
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
  insert into public.jornadas_compartilhadas as c
    (user_id, ambiente, origem_id, quem)
  values (uid, p_ambiente, p_origem, p_quem)
  on conflict (user_id, ambiente, origem_id) do update set quem = excluded.quem;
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
    when c.user_id = auth.uid() or c.quem = 'link'
      or privado.pode_ver(c.user_id, c.ambiente, c.quem)
    then jsonb_build_object(
      'codigo', c.codigo,
      'autor', coalesce(nullif(trim(p.nome), ''), '@' || p.arroba),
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
      'jornada', jsonb_strip_nulls(jsonb_build_object(
        'nome', r.dados -> 'nome',
        'descricao', r.dados -> 'descricao',
        'ordem', r.dados -> 'ordem',
        'montada', r.dados -> 'montada',
        'fraseDaOrdem', r.dados -> 'fraseDaOrdem'
      )) || jsonb_build_object('discos', r.dados -> 'discos')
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
    and (c.quem <> 'so-eu' or c.user_id = auth.uid())
    and not coalesce(privado.ha_bloqueio(c.user_id, auth.uid()), false);
$$;

revoke execute on function public.link_da_jornada(text, text),
  public.compartilhar_jornada(text, text, text),
  public.jornada_do_link(text, text) from public, anon;
grant execute on function public.link_da_jornada(text, text),
  public.compartilhar_jornada(text, text, text),
  public.jornada_do_link(text, text) to authenticated;
-- Quem recebe o link não precisa de conta.
grant execute on function public.jornada_do_link(text, text) to anon;

-- A API do Supabase relê as tabelas e as funções.
notify pgrst, 'reload schema';

select 'Pronto: as jornadas já podem ser compartilhadas' as resultado;
