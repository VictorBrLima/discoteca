-- A comunidade (Fase 9, docs/fase-9.md, decisão 0038).
-- Rode depois de esquema.sql, tudo de uma vez, no SQL Editor. Pode rodar de
-- novo: cada comando substitui o anterior. Rodou esquema.sql de novo? Rode
-- este também, depois: ele troca a função apagar_conta. E, depois deste,
-- correcoes.sql, que a troca de novo e responde às denúncias. O último é
-- perfil-e-listas.sql: se ele já rodou, este não desfaz o que ele mudou.
--
-- Publicar é guardar um ponteiro (publicacoes): o conteúdo vem do registro
-- sincronizado (registros), por uma view que só mostra o que foi publicado.
-- Editar a resenha atualiza a publicação; apagar a escuta a tira do ar.

-- O perfil público: o @, o nome e a foto. Todo mundo que entrou vê.
create table if not exists public.perfis (
  user_id uuid primary key default auth.uid()
    references auth.users (id) on delete cascade,
  arroba text not null unique check (arroba ~ '^[a-z0-9_]{3,20}$'),
  nome text check (char_length(nome) <= 80),
  foto text,
  criado_em timestamptz not null default now()
);
-- A foto é a do Google: um endereço de outro lugar serviria para rastrear
-- quem abre a página. Refeita aqui para valer também numa tabela antiga.
alter table public.perfis drop constraint if exists perfis_foto_check;
alter table public.perfis add constraint perfis_foto_check check (
  foto is null or (
    char_length(foto) <= 500
    and foto ~ '^https://lh[0-9]+\.googleusercontent\.com/'
  )
);

create table if not exists public.publicacoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  ambiente text not null check (ambiente in ('dev', 'qa', 'prd')),
  tipo text not null check (tipo in ('resenha', 'lista')),
  -- O id da escuta ou da lista no navegador (a chave em registros).
  origem_id text not null,
  publicado_em timestamptz not null default now(),
  unique (user_id, ambiente, tipo, origem_id)
);

create table if not exists public.seguindo (
  seguidor uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  seguido uuid not null references auth.users (id) on delete cascade,
  ambiente text not null check (ambiente in ('dev', 'qa', 'prd')),
  criado_em timestamptz not null default now(),
  primary key (seguidor, seguido, ambiente),
  check (seguidor <> seguido)
);

create table if not exists public.curtidas (
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  publicacao_id uuid not null references public.publicacoes (id)
    on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (user_id, publicacao_id)
);

create table if not exists public.bloqueios (
  quem uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  bloqueado uuid not null references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (quem, bloqueado),
  check (quem <> bloqueado)
);

-- Quem denuncia só grava; a pessoa dona responde (correcoes.sql).
create table if not exists public.denuncias (
  id uuid primary key default gen_random_uuid(),
  quem uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  publicacao_id uuid not null references public.publicacoes (id)
    on delete cascade,
  motivo text not null check (motivo in ('spam', 'ofensivo', 'outro')),
  detalhe text check (char_length(detalhe) <= 500),
  criado_em timestamptz not null default now()
);

create index if not exists publicacoes_por_data
  on public.publicacoes (ambiente, publicado_em desc);
create index if not exists seguindo_por_seguido
  on public.seguindo (seguido, ambiente);
create index if not exists curtidas_por_publicacao
  on public.curtidas (publicacao_id);

-- As checagens que precisam ver o que o RLS esconde (os bloqueios do outro
-- lado), num esquema que a API não publica.
create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

create or replace function privado.ha_bloqueio(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.bloqueios x
    where (x.quem = a and x.bloqueado = b) or (x.quem = b and x.bloqueado = a)
  );
$$;

-- Só se curte o que se vê: a publicação existe e ninguém bloqueou ninguém.
-- Depois do perfil-e-listas.sql, a versão que vale é a de lá: esta, por não
-- saber quem vê cada publicação, mostraria a todos o que é só de alguns.
do $guarda$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'publicacoes'
      and column_name = 'visibilidade'
  ) then
    execute $sql$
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
      and not privado.ha_bloqueio(p.user_id, auth.uid())
  );
$$;
    $sql$;
  end if;
end;
$guarda$;

revoke all on function privado.ha_bloqueio(uuid, uuid),
  privado.pode_curtir(uuid) from public, anon;
grant execute on function privado.ha_bloqueio(uuid, uuid),
  privado.pode_curtir(uuid) to authenticated;

-- Regras por linha.
alter table public.perfis enable row level security;
alter table public.publicacoes enable row level security;
alter table public.seguindo enable row level security;
alter table public.curtidas enable row level security;
alter table public.bloqueios enable row level security;
alter table public.denuncias enable row level security;

drop policy if exists "todos leem" on public.perfis;
create policy "todos leem" on public.perfis
  for select to authenticated using (true);
drop policy if exists "dono cria" on public.perfis;
create policy "dono cria" on public.perfis
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "dono altera" on public.perfis;
create policy "dono altera" on public.perfis
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Os outros leem as publicações pela view; a tabela, só o dono.
drop policy if exists "dono lê" on public.publicacoes;
create policy "dono lê" on public.publicacoes
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "dono publica" on public.publicacoes;
create policy "dono publica" on public.publicacoes
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.perfis p where p.user_id = auth.uid())
  );
drop policy if exists "dono tira" on public.publicacoes;
create policy "dono tira" on public.publicacoes
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Quem segue quem só aparece para os dois; os números vêm de
-- numeros_da_pessoa().
drop policy if exists "todos leem" on public.seguindo;
drop policy if exists "os dois leem" on public.seguindo;
create policy "os dois leem" on public.seguindo
  for select to authenticated
  using ((select auth.uid()) in (seguidor, seguido));
drop policy if exists "dono segue" on public.seguindo;
create policy "dono segue" on public.seguindo
  for insert to authenticated with check (
    (select auth.uid()) = seguidor
    and not privado.ha_bloqueio(seguidor, seguido)
  );
drop policy if exists "dono deixa" on public.seguindo;
create policy "dono deixa" on public.seguindo
  for delete to authenticated using ((select auth.uid()) = seguidor);

-- As curtidas de cada um são dele; as contagens vêm pelas views.
drop policy if exists "todos leem" on public.curtidas;
drop policy if exists "dono lê" on public.curtidas;
create policy "dono lê" on public.curtidas
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "dono curte" on public.curtidas;
create policy "dono curte" on public.curtidas
  for insert to authenticated with check (
    (select auth.uid()) = user_id and privado.pode_curtir(publicacao_id)
  );
drop policy if exists "dono descurte" on public.curtidas;
create policy "dono descurte" on public.curtidas
  for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "dono lê" on public.bloqueios;
create policy "dono lê" on public.bloqueios
  for select to authenticated using ((select auth.uid()) = quem);
drop policy if exists "dono bloqueia" on public.bloqueios;
create policy "dono bloqueia" on public.bloqueios
  for insert to authenticated with check ((select auth.uid()) = quem);
drop policy if exists "dono desbloqueia" on public.bloqueios;
create policy "dono desbloqueia" on public.bloqueios
  for delete to authenticated using ((select auth.uid()) = quem);

drop policy if exists "dono denuncia" on public.denuncias;
create policy "dono denuncia" on public.denuncias
  for insert to authenticated with check ((select auth.uid()) = quem);

revoke all on public.perfis, public.publicacoes, public.seguindo,
  public.curtidas, public.bloqueios, public.denuncias from anon;
grant select, insert, update on public.perfis to authenticated;
grant select, insert, delete on public.publicacoes, public.seguindo,
  public.curtidas, public.bloqueios to authenticated;
grant insert on public.denuncias to authenticated;

-- Bloquear desfaz o seguir, dos dois lados.
create or replace function public.ao_bloquear()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.seguindo
  where (seguidor = new.quem and seguido = new.bloqueado)
    or (seguidor = new.bloqueado and seguido = new.quem);
  -- E as curtidas entre os dois.
  delete from public.curtidas c
  using public.publicacoes p
  where p.id = c.publicacao_id
    and ((c.user_id = new.quem and p.user_id = new.bloqueado)
      or (c.user_id = new.bloqueado and p.user_id = new.quem));
  return new;
end;
$$;

drop trigger if exists ao_bloquear on public.bloqueios;
create trigger ao_bloquear after insert on public.bloqueios
  for each row execute function public.ao_bloquear();

-- O que foi publicado, com o conteúdo atual, o autor e as curtidas. Roda com
-- os direitos do dono do banco (sem security_invoker), para ler em registros
-- só a linha publicada; esconde quem bloqueou ou foi bloqueado.
-- Depois do perfil-e-listas.sql, a versão que vale é a de lá: esta, por não
-- saber quem vê cada publicação, mostraria a todos o que é só de alguns.
do $guarda$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'publicacoes'
      and column_name = 'visibilidade'
  ) then
    execute $sql$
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
  and not exists (
    select 1 from public.bloqueios b
    where (b.quem = auth.uid() and b.bloqueado = p.user_id)
      or (b.quem = p.user_id and b.bloqueado = auth.uid())
  );

revoke all on public.publicacoes_visiveis from anon;
grant select on public.publicacoes_visiveis to authenticated;
    $sql$;
  end if;
end;
$guarda$;

-- As curtidas que as minhas publicações receberam, com quem curtiu.
drop view if exists public.curtidas_recebidas;
create view public.curtidas_recebidas as
select
  c.publicacao_id,
  c.criado_em,
  p.ambiente,
  p.tipo,
  pf.arroba,
  pf.nome,
  pf.foto,
  case p.tipo
    when 'resenha' then r.dados -> 'retrato' ->> 'titulo'
    else r.dados ->> 'nome'
  end as titulo
from public.curtidas c
join public.publicacoes p on p.id = c.publicacao_id
join public.perfis pf on pf.user_id = c.user_id
join public.registros r
  on r.user_id = p.user_id
  and r.ambiente = p.ambiente
  and r.tabela = case p.tipo when 'resenha' then 'escutas' else 'listas' end
  and r.chave = p.origem_id
where p.user_id = auth.uid()
  and c.user_id <> auth.uid()
  and not exists (
    select 1 from public.bloqueios b
    where (b.quem = auth.uid() and b.bloqueado = c.user_id)
      or (b.quem = c.user_id and b.bloqueado = auth.uid())
  );

-- Quantos seguem a pessoa e quantos ela segue, sem dizer quem.
create or replace function public.numeros_da_pessoa(
  p_pessoa uuid, p_ambiente text
)
returns table (seguidores int, seguindo int)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*) from public.seguindo
      where seguido = p_pessoa and ambiente = p_ambiente)::int,
    (select count(*) from public.seguindo
      where seguidor = p_pessoa and ambiente = p_ambiente)::int;
$$;

revoke execute on function public.numeros_da_pessoa(uuid, text)
  from public, anon;
grant execute on function public.numeros_da_pessoa(uuid, text)
  to authenticated;

revoke all on public.curtidas_recebidas from anon;
grant select on public.curtidas_recebidas to authenticated;

-- Os números do site, recalculados a cada hora (pg_cron).
create table if not exists public.numeros_dos_discos (
  ambiente text not null,
  album_id text not null,
  resenhas int not null,
  media numeric(3, 2),
  primary key (ambiente, album_id)
);

create table if not exists public.em_alta_na_discoteca (
  ambiente text not null,
  posicao int not null,
  album_id text not null,
  retrato jsonb not null,
  pessoas int not null,
  primary key (ambiente, posicao)
);

alter table public.numeros_dos_discos enable row level security;
alter table public.em_alta_na_discoteca enable row level security;
drop policy if exists "todos leem" on public.numeros_dos_discos;
create policy "todos leem" on public.numeros_dos_discos
  for select to authenticated using (true);
drop policy if exists "todos leem" on public.em_alta_na_discoteca;
create policy "todos leem" on public.em_alta_na_discoteca
  for select to authenticated using (true);
revoke all on public.numeros_dos_discos, public.em_alta_na_discoteca from anon;
grant select on public.numeros_dos_discos, public.em_alta_na_discoteca
  to authenticated;

-- Resenhas e média: só das publicadas. Em alta: as escutas dos últimos 7
-- dias de todas as contas, contadas por pessoa, sem nomes; no PRD, só discos
-- com 2 pessoas ou mais, para um número não apontar ninguém.
-- Depois do perfil-e-listas.sql, a versão que vale é a de lá: esta, por não
-- saber quem vê cada publicação, mostraria a todos o que é só de alguns.
do $guarda$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'publicacoes'
      and column_name = 'visibilidade'
  ) then
    execute $sql$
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
    $sql$;
  end if;
end;
$guarda$;

revoke execute on function public.recalcular_numeros() from public, anon,
  authenticated;

create extension if not exists pg_cron;
select cron.unschedule('numeros-da-discoteca')
where exists (select 1 from cron.job where jobname = 'numeros-da-discoteca');
select cron.schedule(
  'numeros-da-discoteca', '15 * * * *', 'select public.recalcular_numeros()'
);
select public.recalcular_numeros();

-- O push com o app fechado (Edge Function conferir-lancamentos).
create table if not exists public.inscricoes_push (
  endpoint text primary key,
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  ambiente text not null check (ambiente in ('dev', 'qa', 'prd')),
  p256dh text not null,
  auth text not null,
  criado_em timestamptz not null default now()
);

-- Só os serviços de push dos navegadores: a Edge Function envia com a chave
-- de serviço, e um endereço qualquer a faria chamar outro servidor.
alter table public.inscricoes_push
  drop constraint if exists inscricoes_push_endpoint_check;
alter table public.inscricoes_push
  add constraint inscricoes_push_endpoint_check check (
    char_length(endpoint) <= 1000
    and endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'
  );

-- O que já foi avisado a cada pessoa: só a Edge Function lê e grava.
create table if not exists public.push_enviados (
  user_id uuid not null references auth.users (id) on delete cascade,
  ambiente text not null,
  album_id text not null,
  enviado_em timestamptz not null default now(),
  primary key (user_id, ambiente, album_id)
);

alter table public.inscricoes_push enable row level security;
alter table public.push_enviados enable row level security;
drop policy if exists "dono lê" on public.inscricoes_push;
create policy "dono lê" on public.inscricoes_push
  for select to authenticated using ((select auth.uid()) = user_id);
-- Inscrever passa por inscrever_push(), que troca o dono de um aparelho
-- usado antes por outra conta.
drop policy if exists "dono inscreve" on public.inscricoes_push;
drop policy if exists "dono altera" on public.inscricoes_push;
drop policy if exists "dono cancela" on public.inscricoes_push;
create policy "dono cancela" on public.inscricoes_push
  for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.inscricoes_push, public.push_enviados from anon;
revoke insert, update on public.inscricoes_push from authenticated;
grant select, delete on public.inscricoes_push to authenticated;
-- A Edge Function entra como service_role: passa pelo RLS, mas precisa dos
-- direitos na tabela, que os projetos novos do Supabase não dão sozinhos.
grant select, delete on public.inscricoes_push to service_role;
grant select, insert, update on public.push_enviados to service_role;
grant select on public.registros to service_role;

-- Guarda a inscrição deste aparelho para quem está dentro; no máximo 10
-- aparelhos por pessoa (os mais antigos saem).
create or replace function public.inscrever_push(
  p_endpoint text, p_ambiente text, p_p256dh text, p_auth text
)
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
  if char_length(p_p256dh) > 200 or char_length(p_auth) > 100 then
    raise exception 'inscrição inválida';
  end if;
  insert into public.inscricoes_push (endpoint, user_id, ambiente, p256dh, auth)
  values (p_endpoint, uid, p_ambiente, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
      ambiente = excluded.ambiente,
      p256dh = excluded.p256dh,
      auth = excluded.auth,
      criado_em = now();
  delete from public.inscricoes_push
  where user_id = uid
    and endpoint not in (
      select endpoint from public.inscricoes_push
      where user_id = uid order by criado_em desc limit 10
    );
end;
$$;

revoke execute on function public.inscrever_push(text, text, text, text)
  from public, anon;
grant execute on function public.inscrever_push(text, text, text, text)
  to authenticated;

-- Apagar a conta, agora com a comunidade (substitui a de esquema.sql). No
-- PRD, apaga a conta, e o resto vai junto (on delete cascade); no QA e no
-- Dev, só o que é daquele ambiente.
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
    delete from auth.users where id = uid;
    return;
  end if;
  delete from public.registros where user_id = uid and ambiente = p_ambiente;
  delete from public.publicacoes where user_id = uid and ambiente = p_ambiente;
  delete from public.seguindo
  where ambiente = p_ambiente and (seguidor = uid or seguido = uid);
  delete from public.inscricoes_push
  where user_id = uid and ambiente = p_ambiente;
  delete from public.push_enviados where user_id = uid and ambiente = p_ambiente;
end;
$$;

revoke execute on function public.apagar_conta(text) from public, anon;
grant execute on function public.apagar_conta(text) to authenticated;
