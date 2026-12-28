-- Os comentários por disco (decisão 0068).
-- Rode depois de esquema.sql, comunidade.sql e correcoes.sql, tudo de uma vez,
-- no SQL Editor. Pode rodar de novo: cada comando substitui o anterior.
--
-- Ninguém grava direto nos comentários: cada passo é uma função, que confere
-- quem pede. Um erro previsto sai com um código curto (sem_perfil, limite…),
-- que o app traduz. As resenhas em destaque e a compatibilidade de gosto não
-- precisam de nada daqui.

-- Um comentário de um disco ou uma resposta a ele (um nível só). Sem autor e
-- sem texto: foi apagado, mas alguém já tinha respondido.
create table if not exists public.comentarios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  ambiente text not null check (ambiente in ('dev', 'qa', 'prd')),
  album_id text not null check (
    album_id ~* '^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$'
  ),
  -- O título e o artista, para os avisos e as denúncias.
  retrato jsonb not null,
  resposta_a uuid references public.comentarios (id) on delete cascade,
  texto text check (char_length(texto) between 1 and 1000),
  criado_em timestamptz not null default now(),
  check ((user_id is null) = (texto is null))
);
create index if not exists comentarios_do_disco
  on public.comentarios (ambiente, album_id, criado_em desc);
create index if not exists comentarios_por_resposta
  on public.comentarios (resposta_a);
create index if not exists comentarios_por_pessoa
  on public.comentarios (user_id, criado_em desc);

create table if not exists public.curtidas_de_comentarios (
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  comentario_id uuid not null references public.comentarios (id)
    on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (user_id, comentario_id)
);
create index if not exists curtidas_por_comentario
  on public.curtidas_de_comentarios (comentario_id);

-- Um comentário não se edita: cada pessoa o denuncia uma vez, e a resposta
-- vale.
create table if not exists public.denuncias_de_comentarios (
  quem uuid not null references auth.users (id) on delete cascade,
  comentario_id uuid not null references public.comentarios (id)
    on delete cascade,
  motivo text not null check (motivo in ('spam', 'ofensivo', 'outro')),
  detalhe text check (char_length(detalhe) <= 500),
  criado_em timestamptz not null default now(),
  resolvida_em timestamptz,
  primary key (quem, comentario_id)
);

-- O aviso a quem teve um comentário tirado do ar, com o motivo.
create table if not exists public.comentarios_retirados (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  ambiente text not null,
  album_id text not null,
  retrato jsonb not null,
  motivo text not null check (char_length(motivo) <= 500),
  retirado_em timestamptz not null default now()
);

alter table public.comentarios enable row level security;
alter table public.curtidas_de_comentarios enable row level security;
alter table public.denuncias_de_comentarios enable row level security;
alter table public.comentarios_retirados enable row level security;
revoke all on public.comentarios, public.curtidas_de_comentarios,
  public.denuncias_de_comentarios, public.comentarios_retirados
  from anon, authenticated;

-- Quem está dentro vê este comentário? Um bloqueio com quem o escreveu, ou com
-- quem começou a conversa, o esconde.
create or replace function privado.ve_comentario(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.comentarios c
    left join public.comentarios raiz on raiz.id = c.resposta_a
    where c.id = p_id
      and auth.uid() is not null
      and not privado.ha_bloqueio(c.user_id, auth.uid())
      and not privado.ha_bloqueio(raiz.user_id, auth.uid())
  );
$$;

-- Tira um comentário. Com respostas, some o texto e o autor, e elas ficam;
-- a última resposta a sair leva junto a conversa já vazia.
create or replace function privado.tirar_comentario(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  raiz uuid;
begin
  -- A conversa inteira espera: ninguém responde enquanto ela sai.
  select coalesce(c.resposta_a, c.id) into raiz
  from public.comentarios c where c.id = p_id;
  perform 1 from public.comentarios c where c.id = raiz for update;
  if exists (select 1 from public.comentarios c where c.resposta_a = p_id) then
    update public.comentarios set user_id = null, texto = null
    where id = p_id;
    delete from public.curtidas_de_comentarios where comentario_id = p_id;
    delete from public.denuncias_de_comentarios where comentario_id = p_id;
    return;
  end if;
  delete from public.comentarios where id = p_id;
  delete from public.comentarios c
  where c.id = raiz and c.user_id is null
    and not exists (
      select 1 from public.comentarios r where r.resposta_a = c.id
    );
end;
$$;

-- Tudo o que a pessoa disse e curtiu nos comentários (usada por
-- apagar_conta). As respostas primeiro: uma conversa só dela sai inteira.
create or replace function privado.apagar_conversa(p_pessoa uuid, p_ambiente text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  um uuid;
begin
  for um in
    select c.id from public.comentarios c
    where c.user_id = p_pessoa
      and (p_ambiente = 'prd' or c.ambiente = p_ambiente)
    order by (c.resposta_a is null)
  loop
    perform privado.tirar_comentario(um);
  end loop;
  delete from public.curtidas_de_comentarios k
  using public.comentarios c
  where c.id = k.comentario_id and k.user_id = p_pessoa
    and (p_ambiente = 'prd' or c.ambiente = p_ambiente);
  delete from public.denuncias_de_comentarios d
  using public.comentarios c
  where c.id = d.comentario_id and d.quem = p_pessoa
    and (p_ambiente = 'prd' or c.ambiente = p_ambiente);
  delete from public.comentarios_retirados
  where user_id = p_pessoa and (p_ambiente = 'prd' or ambiente = p_ambiente);
end;
$$;

revoke all on function privado.ve_comentario(uuid),
  privado.tirar_comentario(uuid), privado.apagar_conversa(uuid, text)
  from public, anon, authenticated;

-- Os comentários de cada disco, com o autor e as curtidas.
drop view if exists public.comentarios_visiveis;
create view public.comentarios_visiveis as
select
  c.id,
  c.ambiente,
  c.album_id,
  c.resposta_a,
  c.texto,
  c.criado_em,
  c.retrato ->> 'titulo' as titulo,
  c.retrato ->> 'artista' as artista,
  c.user_id as autor_id,
  pf.arroba,
  pf.nome,
  pf.foto,
  (select count(*) from public.curtidas_de_comentarios k
    where k.comentario_id = c.id)::int as curtidas,
  exists (
    select 1 from public.curtidas_de_comentarios k
    where k.comentario_id = c.id and k.user_id = auth.uid()
  ) as curti
from public.comentarios c
left join public.perfis pf on pf.user_id = c.user_id
left join public.comentarios raiz on raiz.id = c.resposta_a
where auth.uid() is not null
  -- O que é meu eu sempre vejo: preciso poder apagar e exportar.
  and (c.user_id = auth.uid() or not exists (
    select 1 from public.bloqueios b
    where (b.quem = auth.uid() and b.bloqueado in (c.user_id, raiz.user_id))
      or (b.bloqueado = auth.uid() and b.quem in (c.user_id, raiz.user_id))
  ));
revoke all on public.comentarios_visiveis from anon, authenticated;
grant select on public.comentarios_visiveis to authenticated;

-- Comenta um disco ou responde. Responder a uma resposta entra na mesma
-- conversa.
create or replace function public.comentar(
  p_ambiente text, p_album text, p_retrato jsonb, p_texto text,
  p_resposta_a uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  limpo text := btrim(coalesce(p_texto, ''), E' \t\r\n');
  raiz uuid;
  novo uuid;
begin
  if not exists (select 1 from public.perfis p where p.user_id = uid) then
    raise exception 'sem_perfil';
  end if;
  if char_length(limpo) not between 1 and 1000
    or p_ambiente not in ('dev', 'qa', 'prd')
    or coalesce(p_album, '') !~* '^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$'
    or char_length(coalesce(p_retrato ->> 'titulo', '')) not between 1 and 500
    or char_length(coalesce(p_retrato ->> 'artista', '')) not between 1 and 500
  then
    raise exception 'invalido';
  end if;
  -- Um pedido de cada vez por pessoa: dois juntos não furam o limite.
  perform pg_advisory_xact_lock(hashtextextended('comentar:' || uid::text, 0));
  if (select count(*) from public.comentarios c
    where c.user_id = uid and c.criado_em > now() - interval '1 hour') >= 20
  then
    raise exception 'limite';
  end if;
  if p_resposta_a is not null then
    select coalesce(c.resposta_a, c.id) into raiz
    from public.comentarios c
    where c.id = p_resposta_a and c.ambiente = p_ambiente
      and c.album_id = lower(p_album) and c.user_id is not null;
    -- Presa até o fim: a conversa não sai no meio.
    perform 1 from public.comentarios c where c.id = raiz for share;
    if not found or not privado.ve_comentario(p_resposta_a) then
      raise exception 'nao_existe';
    end if;
  end if;
  insert into public.comentarios
    (user_id, ambiente, album_id, retrato, resposta_a, texto)
  values (uid, p_ambiente, lower(p_album),
    jsonb_build_object('titulo', p_retrato ->> 'titulo',
      'artista', p_retrato ->> 'artista'),
    raiz, limpo)
  returning id into novo;
  return novo;
end;
$$;

create or replace function public.apagar_comentario(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.comentarios c
    where c.id = p_id and c.user_id = auth.uid()) then
    raise exception 'nao_existe';
  end if;
  perform privado.tirar_comentario(p_id);
end;
$$;

create or replace function public.curtir_comentario(p_id uuid, p_curtir boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if not coalesce(p_curtir, false) then
    delete from public.curtidas_de_comentarios
    where user_id = uid and comentario_id = p_id;
    return;
  end if;
  if not privado.ve_comentario(p_id) or not exists (
    select 1 from public.comentarios c
    where c.id = p_id and c.user_id <> uid
  ) then
    raise exception 'nao_existe';
  end if;
  insert into public.curtidas_de_comentarios (user_id, comentario_id)
  values (uid, p_id) on conflict do nothing;
end;
$$;

create or replace function public.denunciar_comentario(
  p_id uuid, p_motivo text, p_detalhe text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not privado.ve_comentario(p_id) or not exists (
    select 1 from public.comentarios c
    where c.id = p_id and c.user_id <> auth.uid()
  ) then
    raise exception 'nao_existe';
  end if;
  insert into public.denuncias_de_comentarios
    (quem, comentario_id, motivo, detalhe)
  values (auth.uid(), p_id, p_motivo, nullif(btrim(p_detalhe), ''))
  on conflict do nothing;
end;
$$;

-- Bloquear também tira as curtidas que um deu nos comentários do outro.
create or replace function public.ao_bloquear_na_conversa()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.curtidas_de_comentarios k
  using public.comentarios c
  where c.id = k.comentario_id
    and ((k.user_id = new.quem and c.user_id = new.bloqueado)
      or (k.user_id = new.bloqueado and c.user_id = new.quem));
  return new;
end;
$$;
drop trigger if exists ao_bloquear_na_conversa on public.bloqueios;
create trigger ao_bloquear_na_conversa after insert on public.bloqueios
  for each row execute function public.ao_bloquear_na_conversa();

-- O que aconteceu com os meus comentários: quem curtiu, quem respondeu (a mim,
-- ou numa conversa em que eu já estava) e o que saiu do ar, do mais novo.
create or replace function public.avisos_da_conversa(p_ambiente text)
returns table (
  tipo text, em timestamptz, comentario_id uuid, album_id text, titulo text,
  texto text, arroba text, nome text, foto text
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.tipo, a.em, a.comentario_id, a.album_id, a.titulo, a.texto,
    pf.arroba, pf.nome, pf.foto
  from (
    select 'curtida' as tipo, k.criado_em as em, c.id as comentario_id,
      c.album_id, c.retrato ->> 'titulo' as titulo, c.texto, k.user_id as quem
    from public.curtidas_de_comentarios k
    join public.comentarios c on c.id = k.comentario_id
    where c.user_id = auth.uid() and c.ambiente = p_ambiente
    union all
    select 'resposta', r.criado_em, r.id, r.album_id, r.retrato ->> 'titulo',
      r.texto, r.user_id
    from public.comentarios r
    join public.comentarios raiz on raiz.id = r.resposta_a
    where r.ambiente = p_ambiente and r.user_id <> auth.uid()
      and privado.ve_comentario(r.id)
      and (raiz.user_id = auth.uid() or exists (
        select 1 from public.comentarios m
        where m.resposta_a = raiz.id and m.user_id = auth.uid()
          and m.criado_em < r.criado_em
      ))
    union all
    select 'retirado', t.retirado_em, t.id, t.album_id,
      t.retrato ->> 'titulo', t.motivo, null::uuid
    from public.comentarios_retirados t
    where t.user_id = auth.uid() and t.ambiente = p_ambiente
  ) a
  left join public.perfis pf on pf.user_id = a.quem
  where a.quem is null or not privado.ha_bloqueio(a.quem, auth.uid())
  order by a.em desc
  limit 50;
$$;

-- Só para a pessoa dona: os comentários com denúncia sem resposta, sem dizer
-- quem denunciou.
create or replace function public.comentarios_denunciados(p_ambiente text)
returns table (
  id uuid, album_id text, titulo text, artista text, texto text,
  criado_em timestamptz, autor_id uuid, arroba text, nome text, foto text,
  motivos jsonb
)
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
  select c.id, c.album_id, c.retrato ->> 'titulo', c.retrato ->> 'artista',
    c.texto, c.criado_em, c.user_id, pf.arroba, pf.nome, pf.foto,
    jsonb_agg(jsonb_build_object('motivo', d.motivo, 'detalhe', d.detalhe)
      order by d.criado_em)
  from public.denuncias_de_comentarios d
  join public.comentarios c on c.id = d.comentario_id
  join public.perfis pf on pf.user_id = c.user_id
  where c.ambiente = p_ambiente and d.resolvida_em is null
  group by c.id, pf.user_id
  order by min(d.criado_em);
end;
$$;

create or replace function public.decidir_comentario(
  p_id uuid, p_tirar boolean, p_motivo text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.comentarios;
begin
  select * into c from public.comentarios x where x.id = p_id;
  -- A pessoa já apagou: não há o que decidir.
  if not found then
    return;
  end if;
  if privado.papel_de(auth.uid(), c.ambiente) is distinct from 'dono' then
    raise exception 'sem_permissao';
  end if;
  if not coalesce(p_tirar, false) then
    update public.denuncias_de_comentarios set resolvida_em = now()
    where comentario_id = p_id and resolvida_em is null;
    return;
  end if;
  if coalesce(btrim(p_motivo), '') = '' then
    raise exception 'sem_motivo';
  end if;
  -- Só o lugar, sem o texto: também já foi apagado.
  if c.user_id is not null then
    insert into public.comentarios_retirados
      (user_id, ambiente, album_id, retrato, motivo)
    values (c.user_id, c.ambiente, c.album_id, c.retrato, btrim(p_motivo));
    perform privado.tirar_comentario(p_id);
  end if;
end;
$$;

revoke execute on function
  public.comentar(text, text, jsonb, text, uuid),
  public.apagar_comentario(uuid),
  public.curtir_comentario(uuid, boolean),
  public.denunciar_comentario(uuid, text, text),
  public.avisos_da_conversa(text),
  public.comentarios_denunciados(text),
  public.decidir_comentario(uuid, boolean, text),
  public.ao_bloquear_na_conversa()
  from public, anon, authenticated;
grant execute on function
  public.comentar(text, text, jsonb, text, uuid),
  public.apagar_comentario(uuid),
  public.curtir_comentario(uuid, boolean),
  public.denunciar_comentario(uuid, text, text),
  public.avisos_da_conversa(text),
  public.comentarios_denunciados(text),
  public.decidir_comentario(uuid, boolean, text)
  to authenticated;

-- Apagar a conta, agora com os comentários: uma cópia igual à de
-- correcoes.sql, para valer também onde aquele rodou antes deste.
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
  delete from public.correcoes
  where quem = uid
    and (estado <> 'aceita' or valor ->> 'origem' = 'propria')
    and (p_ambiente = 'prd' or ambiente = p_ambiente);
  update public.correcoes set quem = null, comentario = null
  where quem = uid and (p_ambiente = 'prd' or ambiente = p_ambiente);
  -- Os comentários, se o conversar.sql já rodou: some o texto, e as respostas
  -- dos outros ficam.
  if to_regprocedure('privado.apagar_conversa(uuid, text)') is not null then
    perform privado.apagar_conversa(uid, p_ambiente);
  end if;
  if p_ambiente = 'prd' then
    delete from auth.users where id = uid;
    return;
  end if;
  delete from public.registros where user_id = uid and ambiente = p_ambiente;
  delete from public.publicacoes where user_id = uid and ambiente = p_ambiente;
  delete from public.publicacoes_retiradas
  where user_id = uid and ambiente = p_ambiente;
  delete from public.pedidos_de_adm
  where user_id = uid and ambiente = p_ambiente;
  -- A pessoa dona continua dona: senão, ninguém cuidaria do ambiente.
  delete from public.papeis
  where user_id = uid and ambiente = p_ambiente and papel <> 'dono';
  delete from public.denuncias where autor = uid and ambiente = p_ambiente;
  delete from public.seguindo
  where ambiente = p_ambiente and (seguidor = uid or seguido = uid);
  delete from public.inscricoes_push
  where user_id = uid and ambiente = p_ambiente;
  delete from public.push_enviados where user_id = uid and ambiente = p_ambiente;
end;
$$;

revoke execute on function public.apagar_conta(text) from public, anon;
grant execute on function public.apagar_conta(text) to authenticated;

-- A API do Supabase relê as tabelas e as funções.
notify pgrst, 'reload schema';

select 'Pronto: os comentários por disco' as resultado;
