-- O catálogo guardado no servidor (docs/decisoes/0077-catalogo-no-servidor.md).
-- Rode tudo de uma vez no SQL Editor, depois do push.sql. Pode rodar de novo:
-- nada do que já foi guardado se perde.
--
-- Uma linha por artista e por disco, com as respostas das fontes que as telas
-- usam. O QA e a produção leem o mesmo catálogo. Quem visita só lê, pelas
-- três funções públicas; quem grava é a função atualizar-catalogo.
--
-- Licenças: o básico do MusicBrainz, o Wikidata e o ListenBrainz são CC0. Os
-- campos `genres` e `tags` são CC BY-NC-SA 3.0: com crédito (na página De onde
-- vêm os dados) e só em uso não comercial.

create table if not exists public.catalogo (
  tipo text not null check (tipo in ('artista', 'album')),
  id uuid not null,
  -- {"<endereço pedido>": {"tipo": "<validade no cache>", "dado": …}}
  respostas jsonb not null,
  atualizado_em timestamptz not null default now(),
  primary key (tipo, id)
);
create index if not exists catalogo_por_idade
  on public.catalogo (tipo, atualizado_em);

-- Onde está a capa de cada disco no archive.org; nunca a imagem. Nulo: o disco
-- não tem capa.
create table if not exists public.catalogo_capas (
  album_id uuid primary key,
  caminho text check (caminho ~ '^mbid-[0-9a-f-]{36}/mbid-[0-9a-f-]{36}-[0-9]+$'),
  atualizado_em timestamptz not null default now()
);

-- Os nomes que a busca acha.
create table if not exists public.catalogo_nomes (
  tipo text not null check (tipo in ('artista', 'album')),
  id uuid not null,
  nome text not null,
  -- Sem acentos nem pontuação, como src/dominio/texto.ts escreve.
  busca text not null,
  artista text,
  ano integer,
  pais text,
  tipo_do_artista text,
  desambiguacao text,
  primary key (tipo, id)
);

-- O que falta buscar. Prioridade: 0, alguém abriu; 1, discos de quem foi
-- aberto; 2 e 3, a carga inicial e os discos dela; 4, atualização.
create table if not exists public.catalogo_fila (
  tipo text not null check (tipo in ('artista', 'album', 'capa')),
  id uuid not null,
  prioridade smallint not null,
  ordem integer not null default 0,
  pedido_em timestamptz not null default now(),
  tentar_em timestamptz not null default now(),
  tentativas integer not null default 0,
  -- Não existe na fonte ou falhou seis vezes: sai da fila em uma semana.
  desistiu boolean not null default false,
  primary key (tipo, id)
);
create index if not exists catalogo_fila_da_vez
  on public.catalogo_fila (prioridade, ordem, pedido_em);

alter table public.catalogo enable row level security;
alter table public.catalogo_capas enable row level security;
alter table public.catalogo_nomes enable row level security;
alter table public.catalogo_fila enable row level security;
revoke all on public.catalogo, public.catalogo_capas, public.catalogo_nomes,
  public.catalogo_fila from anon, authenticated;
grant select, insert, update, delete on public.catalogo, public.catalogo_capas,
  public.catalogo_nomes, public.catalogo_fila to service_role;

create schema if not exists privado;

-- O plano gratuito tem 500 MB para tudo, e as notas das pessoas vêm primeiro:
-- o catálogo para de crescer aos 350 MB.
create or replace function privado.cabe_no_catalogo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select pg_total_relation_size('public.catalogo')
    + pg_total_relation_size('public.catalogo_nomes')
    + pg_total_relation_size('public.catalogo_capas')
    + pg_total_relation_size('public.catalogo_fila') < 350 * 1024 * 1024
$$;

-- Põe na fila; quem já está só sobe de prioridade. Qualquer visita pode pedir:
-- com 5000 pedidos de visitas esperando, os novos ficam de fora.
create or replace function privado.pedir_ao_catalogo(
  p_tipo text, p_ids uuid[], p_prioridade integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(cardinality(p_ids), 0) = 0 or not privado.cabe_no_catalogo() then
    return;
  end if;
  if p_prioridade < 2 and (
    select count(*) from public.catalogo_fila
    where prioridade < 2 and not desistiu
  ) >= 5000 then
    return;
  end if;
  insert into public.catalogo_fila as f (tipo, id, prioridade, ordem)
  select p_tipo, i.id, p_prioridade, min(i.ordem)
  from unnest(p_ids) with ordinality as i(id, ordem)
  where i.id is not null
  group by i.id
  on conflict (tipo, id) do update
    set prioridade = excluded.prioridade, ordem = excluded.ordem
    where f.prioridade > excluded.prioridade and not f.desistiu;
end;
$$;

revoke all on function privado.cabe_no_catalogo() from public;
revoke all on function privado.pedir_ao_catalogo(text, uuid[], integer)
  from public;

-- O que o app chama ---------------------------------------------------------

-- {"atualizado_em": …, "respostas": …} de um artista ou disco; nulo se ainda
-- não há. O que falta ou envelheceu entra na fila. Os prazos são um pouco mais
-- curtos que os do navegador (src/api/cache.ts), para ele achar aqui a cópia
-- nova quando a dele vence.
create or replace function public.abrir_catalogo(p_tipo text, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  achado public.catalogo;
begin
  if p_id is null or p_tipo is null or p_tipo not in ('artista', 'album') then
    return null;
  end if;
  select * into achado from public.catalogo
  where tipo = p_tipo and id = p_id;
  if achado.id is null then
    perform privado.pedir_ao_catalogo(p_tipo, array[p_id], 0);
  elsif achado.atualizado_em < now() - (case p_tipo
    when 'artista' then interval '5 days' else interval '25 days' end) then
    perform privado.pedir_ao_catalogo(p_tipo, array[p_id], 1);
  end if;
  if achado.id is null then return null; end if;
  return jsonb_build_object(
    'atualizado_em', achado.atualizado_em, 'respostas', achado.respostas);
end;
$$;

-- {"<disco>": "<caminho>" ou null}; o disco que falta na resposta ainda não é
-- conhecido, e entra na fila.
create or replace function public.capas_do_catalogo(p_ids uuid[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  pedidos uuid[] := p_ids[1:200];
begin
  perform privado.pedir_ao_catalogo('capa', array(
    select i.id from unnest(pedidos) as i(id)
    where not exists (
      select 1 from public.catalogo_capas c where c.album_id = i.id
    )
  ), 0);
  return coalesce((
    select jsonb_object_agg(c.album_id, c.caminho)
    from public.catalogo_capas c where c.album_id = any (pedidos)
  ), '{}'::jsonb);
end;
$$;

-- Até 10 nomes com uma palavra que começa pelo texto: o nome igual primeiro,
-- depois os que começam por ele, depois os mais curtos.
create or replace function public.buscar_no_catalogo(p_tipo text, p_texto text)
returns table (
  id uuid, nome text, artista text, ano integer, pais text,
  tipo_do_artista text, desambiguacao text
)
language sql
stable
security definer
set search_path = ''
as $$
  select n.id, n.nome, n.artista, n.ano, n.pais, n.tipo_do_artista,
    n.desambiguacao
  from public.catalogo_nomes n
  where n.tipo = p_tipo
    and length(p_texto) between 2 and 100
    and position(' ' || p_texto in ' ' || n.busca) > 0
  order by n.busca = p_texto desc, starts_with(n.busca, p_texto) desc,
    length(n.busca), n.busca, n.id
  limit 10
$$;

revoke all on function public.abrir_catalogo(text, uuid) from public;
revoke all on function public.capas_do_catalogo(uuid[]) from public;
revoke all on function public.buscar_no_catalogo(text, text) from public;
grant execute on function public.abrir_catalogo(text, uuid)
  to anon, authenticated;
grant execute on function public.capas_do_catalogo(uuid[])
  to anon, authenticated;
grant execute on function public.buscar_no_catalogo(text, text)
  to anon, authenticated;

-- O que só a função atualizar-catalogo chama ---------------------------------

-- O próximo da fila; sem espaço, só o que troca uma cópia que já existe. Ele fica reservado por dez minutos: se a função cair no
-- meio, volta sozinho.
create or replace function public.catalogo_pegar(p_tipos text[])
returns table (tipo text, id uuid, prioridade smallint)
language sql
security definer
set search_path = ''
as $$
  update public.catalogo_fila f
  set tentar_em = now() + interval '10 minutes', tentativas = f.tentativas + 1
  from (
    select q.tipo, q.id from public.catalogo_fila q
    where q.tipo = any (p_tipos) and q.tentar_em <= now() and not q.desistiu
      and (
        (select privado.cabe_no_catalogo())
        or exists (select 1 from public.catalogo c
          where c.tipo = q.tipo and c.id = q.id)
        or (q.tipo = 'capa' and exists (
          select 1 from public.catalogo_capas c where c.album_id = q.id))
      )
    order by q.prioridade, q.ordem, q.pedido_em
    limit 1
    for update skip locked
  ) as vez
  where f.tipo = vez.tipo and f.id = vez.id
  returning f.tipo, f.id, f.prioridade
$$;

create or replace function public.catalogo_guardar(
  p_tipo text, p_id uuid, p_respostas jsonb, p_nomes jsonb, p_filhos uuid[],
  p_prioridade integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  dos_filhos integer := least(p_prioridade + 1, 4);
begin
  insert into public.catalogo (tipo, id, respostas)
  values (p_tipo, p_id, p_respostas)
  on conflict (tipo, id) do update
    set respostas = excluded.respostas, atualizado_em = now();
  insert into public.catalogo_nomes
    (tipo, id, nome, busca, artista, ano, pais, tipo_do_artista, desambiguacao)
  select distinct on (n.tipo, n.id) n.tipo, n.id, n.nome, n.busca, n.artista,
    n.ano, n.pais, n.tipo_do_artista, n.desambiguacao
  from jsonb_to_recordset(p_nomes) as n(
    tipo text, id uuid, nome text, busca text, artista text, ano integer,
    pais text, tipo_do_artista text, desambiguacao text
  )
  where n.busca <> ''
  on conflict (tipo, id) do update
    set nome = excluded.nome, busca = excluded.busca,
      artista = excluded.artista, ano = excluded.ano, pais = excluded.pais,
      tipo_do_artista = excluded.tipo_do_artista,
      desambiguacao = excluded.desambiguacao;
  delete from public.catalogo_fila where tipo = p_tipo and id = p_id;
  perform privado.pedir_ao_catalogo('album', array(
    select i.id from unnest(p_filhos) with ordinality as i(id, ordem)
    where not exists (
      select 1 from public.catalogo c where c.tipo = 'album' and c.id = i.id
    )
    order by i.ordem
  ), dos_filhos);
  perform privado.pedir_ao_catalogo('capa', array(
    select i.id from unnest(p_filhos) with ordinality as i(id, ordem)
    where not exists (
      select 1 from public.catalogo_capas c where c.album_id = i.id
    )
    order by i.ordem
  ), dos_filhos);
end;
$$;

create or replace function public.catalogo_guardar_capa(
  p_id uuid, p_caminho text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.catalogo_capas (album_id, caminho)
  values (p_id, p_caminho)
  on conflict (album_id) do update
    set caminho = excluded.caminho, atualizado_em = now();
  delete from public.catalogo_fila where tipo = 'capa' and id = p_id;
end;
$$;

-- Espera cada vez mais; quem não existe na fonte, ou falhou seis vezes, sai da
-- vez por uma semana.
create or replace function public.catalogo_falhou(
  p_tipo text, p_id uuid, p_desistir boolean
)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.catalogo_fila
  set tentar_em = now() + case
      when p_desistir or tentativas >= 6 then interval '7 days'
      else interval '3 minutes' * tentativas * tentativas end,
    desistiu = p_desistir or tentativas >= 6
  where tipo = p_tipo and id = p_id
$$;

-- Uma vez por dia: o que envelheceu volta à fila, do mais velho ao mais novo, e
-- sai o que alguém pediu e não existe, para pedidos inventados não ocuparem o
-- banco.
create or replace function privado.renovar_catalogo()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.catalogo_fila where desistiu and tentar_em <= now();
  delete from public.catalogo_capas c
  where c.caminho is null and c.atualizado_em < now() - interval '7 days'
    and not exists (select 1 from public.catalogo_nomes n
      where n.tipo = 'album' and n.id = c.album_id)
    and not exists (select 1 from public.catalogo d
      where d.tipo = 'album' and d.id = c.album_id);
  perform privado.pedir_ao_catalogo('artista', array(
    select id from public.catalogo
    where tipo = 'artista' and atualizado_em < now() - interval '5 days'
    order by atualizado_em limit 1500), 4);
  perform privado.pedir_ao_catalogo('album', array(
    select id from public.catalogo
    where tipo = 'album' and atualizado_em < now() - interval '25 days'
    order by atualizado_em limit 1500), 4);
  perform privado.pedir_ao_catalogo('capa', array(
    select album_id from public.catalogo_capas
    where atualizado_em < now() - interval '25 days'
    order by atualizado_em limit 1500), 4);
end;
$$;
revoke all on function privado.renovar_catalogo() from public;

do $$
declare
  f text;
begin
  foreach f in array array[
    'catalogo_pegar(text[])',
    'catalogo_guardar(text, uuid, jsonb, jsonb, uuid[], integer)',
    'catalogo_guardar_capa(uuid, text)',
    'catalogo_falhou(text, uuid, boolean)'
  ] loop
    execute format(
      'revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end
$$;

-- Os horários ----------------------------------------------------------------

-- A cada dois minutos, menos de :40 a :44: é quando a conferir-lancamentos
-- usa a vez do MusicBrainz.
select cron.unschedule('atualizar-catalogo')
where exists (select 1 from cron.job where jobname = 'atualizar-catalogo');
select cron.schedule(
  'atualizar-catalogo',
  '0-38/2,46-58/2 * * * *',
  $$
  select net.http_post(
    url := 'https://mcunloectjngcvmeykon.supabase.co/functions/v1/atualizar-catalogo',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-segredo', (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'segredo_da_tarefa'
      )
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 125000
  )
  where exists (
    select 1 from public.catalogo_fila
    where tentar_em <= now() and not desistiu
  );
  $$
);

select cron.unschedule('renovar-catalogo')
where exists (select 1 from cron.job where jobname = 'renovar-catalogo');
select cron.schedule(
  'renovar-catalogo', '20 7 * * *', 'select privado.renovar_catalogo()'
);

-- A carga inicial ------------------------------------------------------------

-- Os artistas mais ouvidos do índice da busca, na ordem do ranking; os discos
-- de estúdio de cada um entram na fila atrás de todos eles.
select privado.pedir_ao_catalogo('artista', array(
  select i.id from unnest('{
a74b1b7f-71a5-4011-9441-d0b5e4122711,
f59c5520-5f46-4d2c-b2c4-822eabf53419,
056e4f3e-d505-4dad-8ec1-d04f521cbb56,
b10bbbfc-cf9e-42e0-be17-e2c3e1d2600d,
381086ea-f511-4aba-bdf9-71c753dc5077,
164f0d73-1234-4e2c-8743-d77bf2191051,
83d91898-7763-47d7-b03b-b92132375c47,
e21857d5-3256-4547-afb3-4b6ded592596,
b95ce3ff-3d05-4e87-9e01-c97b66af13d4,
cc197bad-dc9c-440d-a5b5-d52ba2e14234,
c8b03190-306c-4120-bb0b-6f2ebfc06ea9,
5b11f4ce-a62d-471e-81fc-a69a8278c7da,
0383dadf-2a4e-4d10-a46a-e9e041da8eb3,
20244d07-534f-4eff-b4d4-930878889970,
8bfac288-ccc5-448d-9573-c33ea2aa5c30,
5441c29d-3602-4898-b1a1-b77fa23b8e50,
9c9f1380-2516-4fc9-a3e6-f9f61941d090,
ada7a83c-e3e1-40f1-93f9-3e73dbc9298a,
65f4f0c5-ef9e-490c-aee3-909e7ae6b2ab,
cc0b7089-c08d-4c10-b6b0-873582c17fd6,
084308bd-1654-436f-ba03-df6697104e19,
63aa26c3-d59b-4da4-84ac-716b54f1ef4d,
9fff2f8a-21e6-47de-a2b8-7f449929d43f,
f6beac20-5dfe-4d1f-ae02-0b0a740aafd6,
f4abc0b5-3f7a-4eff-8f78-ac078dbce533,
678d88b2-87b0-403b-b63d-5da7465aecc3,
650e7db6-b795-4eb5-a702-5ea2fc46c848,
260b6184-8828-48eb-945c-bc4cb6fc34ca,
67f66c07-6e61-4026-ade5-7e782fad3a5d,
b7539c32-53e7-4908-bda3-81449c367da6,
012151a8-0f9a-44c9-997f-ebd68b5389f9,
69ee3720-a7cb-4402-b48d-a02c366f2bcf,
0d79fe8e-ba27-4859-bb8c-2f255f346853,
f27ec8db-af05-4f36-916e-3d57f91ecf5e,
73e5e69d-3554-40d8-8516-00cb38737a1c,
b7ffd2af-418f-4be2-bdd1-22f8b48613da,
b071f9fa-14b0-4217-8e97-eb41da73f598,
f181961b-20f7-459e-89de-920ef03c7ed0,
f4fdbb4c-e4b7-47a0-b83b-d91bbfcfa387,
f22942a1-6f70-4f48-866e-238cb2308fbd,
c07f0676-9143-4217-8a9f-4c26bd636f13,
7527f6c2-d762-4b88-b5e2-9244f1e34c46,
44cf61b8-5197-448a-b82b-cef6ee89fac5,
a6c6897a-7415-4f8d-b5a5-3a5e05f3be67,
6fe07aa5-fec0-4eca-a456-f29bff451b04,
8538e728-ca0b-4321-b7e5-cff6565dd4c0,
95e1ead9-4d31-4808-a7ac-32c3614c116b,
bd13909f-1c29-4c27-a874-d4aaf27c5b1a,
6f1a58bf-9b1b-49cf-a44a-6cefad7ae04f,
b2d122f9-eadb-4930-a196-8f221eeb0c66,
ba0d6274-db14-4ef5-b28d-657ebde1a396,
e4a51f17-a57b-47b1-b37b-f552d0f8e9e6,
516cef4d-0718-4007-9939-f9b38af3f784,
e520459c-dff4-491d-a6e4-c97be35e0044,
7dc8f5bd-9d0b-4087-9f73-dc164950bbd8,
66c662b6-6e2f-4930-8610-912e24c63ed1,
66fc5bf8-daa4-4241-b378-9bc9077939d2,
b8a7c51f-362c-4dcb-a259-bc6e0095f0a6,
40f5d9e4-2de7-4f2d-ad41-e31a9a9fea27,
23a03e33-a603-404e-bcbf-2c00159d7067,
5182c1d9-c7d2-4dad-afa0-ccfeada921a8,
0743b15a-3c32-48c8-ad58-cb325350befa,
69158f97-4c07-4c4e-baf8-4e4ab1ed666e,
a466c2a2-6517-42fb-a160-1087c3bafd9f,
10adbe5e-a2c0-4bf3-8249-2b4cbf6e6ca8,
b1e26560-60e5-4236-bbdb-9aa5a8d5ee19,
f82bcf78-5b69-4622-a5ef-73800768d9ac,
074e3847-f67f-49f9-81f1-8c8cea147e8e,
52074ba6-e495-4ef3-9bb4-0703888a9f68,
72c536dc-7137-4477-a521-567eeb840fa8,
7fb57fba-a6ef-44c2-abab-2fa3bdee607e,
87c5dedd-371d-4a53-9f7f-80522fb7f3cb,
c485632c-b784-4ee9-8ea1-c5fb365681fc,
3798b104-01cb-484c-a3b0-56adc6399b80,
25b7b584-d952-4662-a8b9-dd8cdfbfeb64,
b6b2bb8d-54a9-491f-9607-7b546023b433,
ca891d65-d9b0-4258-89f7-e6ba29d83767,
11ae9fbb-f3d7-4a47-936f-4c0a04d3b3b5,
83b9cbe7-9857-49e2-ab8e-b57b01038103,
48262e82-db9f-4a92-b650-dfef979b73ec,
a3cb23fc-acd3-4ce0-8f36-1e5aa6a18432,
2f548675-008d-4332-876c-108b0c7ab9c5,
ea4dfa26-f633-4da6-a52a-f49ea4897b58,
ac9a487a-d9d2-4f27-bb23-0f4686488345,
b9472588-93f3-4922-a1a2-74082cdf9ce8,
d15721d8-56b4-453d-b506-fc915b14cba2,
4a4ee089-93b1-4470-af9a-6ff575d32704,
8e494408-8620-4c6a-82c2-c2ca4a1e4f12,
ac865b2e-bba8-4f5a-8756-dd40d5e39f46,
272989c8-5535-492d-a25c-9f58803e027f,
875203e1-8e58-4b86-8dcb-7190faf411c5,
5fee3020-513b-48c2-b1f7-4681b01db0c6,
01d3c51b-9b98-418a-8d8e-37f6fab59d8c,
122d63fc-8671-43e4-9752-34e846d62a9c,
3377f3bb-60fc-4403-aea9-7e800612e060,
eeb1195b-f213-4ce1-b28c-8565211f8e43,
afb680f2-b6eb-4cd7-a70b-a63b25c763d5,
0ab49580-c84f-44d4-875f-d83760ea2cfe,
859d0860-d480-4efd-970c-c05d5f1776b8,
302bd7b9-d012-4360-897a-93b00c855680,
9efff43b-3b29-4082-824e-bc82f646f93d,
39ab1aed-75e0-4140-bd47-540276886b60,
b83bc61f-8451-4a5d-8b8e-7e9ed295e822,
79239441-bfd5-4981-a70c-55c3f15c1287,
309c62ba-7a22-4277-9f67-4a162526d18a,
8dd98bdc-80ec-4e93-8509-2f46bafc09a7,
e6de1f3b-6484-491c-88dd-6d619f142abc,
f90e8b26-9e52-4669-a5c9-e28529c47894,
1036b808-f58c-4a3e-b461-a2c4492ecf1b,
6d7b7cd4-254b-4c25-83f6-dd20f98ceacd,
a94a7155-c79d-4409-9fcf-220cb0e4dc3a,
e0140a67-e4d1-4f13-8a01-364355bee46e,
437a0e49-c6ae-42f6-a6c1-84f25ed366bc,
d43d12a1-2dc9-4257-a2fd-0a3bb1081b86,
8264722b-df00-467a-858e-5c97cda169c9,
cc2c9c3c-b7bc-4b8b-84d8-4fbd8779e493,
ba853904-ae25-4ebb-89d6-c44cfbd71bd2,
ae002c5d-aac6-490b-a39a-30aa9e2edf2b,
4bd95eea-b9f6-4d70-a36c-cfea77431553,
8970d868-0723-483b-a75b-51088913d3d4,
ebfc1398-8d96-47e3-82c3-f782abcdb13d,
5df62a88-cac9-490a-b62c-c7c88f4020f4,
7e5a2a59-6d9f-4a17-b7c2-e1eedb7bd222,
2baf3276-ed6a-4349-8d2e-f4601e7b2167,
8f6bd1e4-fbe1-4f50-aa9b-94c450ec0f11,
6925db17-f35e-42f3-a4eb-84ee6bf5d4b0,
45a663b5-b1cb-4a91-bff6-2bef7bbfdd76,
d87e52c5-bb8d-4da8-b941-9f4928627dc8,
149f91ef-1287-46da-9a8e-87fee02f1471,
9beb62b2-88db-4cea-801e-162cd344ee53,
614e3804-7d34-41ba-857f-811bad7c2b7a,
fac55e3c-d459-45ed-9f9f-f5078d3b3423,
fa58cf24-0e44-421d-8519-8bf461dcfaa5,
a96ac800-bfcb-412a-8a63-0a98df600700,
4bb4e4e4-5f66-4509-98af-62dbb90c45c5,
c5c2ea1c-4bde-4f4d-bd0b-47b200bf99d6,
d5cc67b8-1cc4-453b-96e8-44487acdebea,
1c26f82c-b35d-4c8e-a1f4-9c20747495c9,
109958eb-a335-4c5e-907e-597ff4c6af46,
0039c7ae-e1a7-4a7d-9b49-0cbc716821a6,
8f92558c-2baa-4758-8c38-615519e9deda,
f4a31f0a-51dd-4fa7-986d-3095c40c5ed9,
aa7a2827-f74b-473c-bd79-03d065835cf7,
f2492c31-54a8-4347-a1fc-f81f72873bbf,
a0e8a1b1-5f8f-475a-a253-17415c17d0ff,
9a58fda3-f4ed-4080-a3a5-f457aac9fcdd,
e0e1db18-f7ba-4dee-95ff-7ae8cf545460,
c85cfd6b-b1e9-4a50-bd55-eb725f04f7d5,
606bf117-494f-4864-891f-09d63ff6aa4b,
33ca19f4-18c8-4411-98df-ac23890ce9f5,
4e4ebde4-0c56-4dec-844b-6c73adcdd92d,
f58384a4-2ad2-4f24-89c5-c7b74ae1cce7,
5dfdca28-9ddc-4853-933c-8bc97d87beec,
f9133036-ab3d-4e97-bd11-7a2c98ad148a,
fc7bbf00-fbaa-4736-986b-b3ac0266ca9b,
847e8284-8582-4b0e-9c26-b042a4f49e57,
1882fe91-cdd9-49c9-9956-8e06a3810bd4,
73fdb566-a9b1-494c-9f32-51768ec9fd27,
af37c51c-0790-4a29-b995-456f98a6b8c9,
8f9d6bb2-dba4-4cca-9967-cc02b9f4820c,
c33c2065-b1c3-4406-b066-d33a9e2ea71a,
8837b875-3689-4646-b3fd-d8b53815c7a8,
860b2707-6153-4e3a-aa57-74d2b42c55b5,
c296e10c-110a-4103-9e77-47bfebb7fb2e,
197450cd-0124-4164-b723-3c22dd16494d,
664c3e0e-42d8-48c1-b209-1efca19c0325,
188711ed-c99b-439c-844a-ca831f63a727,
70248960-cb53-4ea4-943a-edb18f7d336f,
9a709693-b4f8-4da9-8cc1-038c911a61be,
b23e8a63-8f47-4882-b55b-df2c92ef400e,
f1106b17-dcbb-45f6-b938-199ccfab50cc,
a9044915-8be3-4c7e-b11f-9e2d2ea0a91e,
9fdaa16b-a6c4-4831-b87c-bc9ca8ce7eaa,
d0c7656d-8169-4f77-9dbe-b8f24e40105d,
09887aa7-226e-4ecc-9a0c-02d2ae5777e1,
06fb1c8b-566e-4cb2-985b-b467c90781d4,
b1570544-93ab-4b2b-8398-131735394202,
0103c1cc-4a09-4a5d-a344-56ad99a77193,
cb67438a-7f50-4f2b-a6f1-2bb2729fd538,
1946a82a-f927-40c2-8235-38d64f50d043,
4a00ec9d-c635-463a-8cd4-eb61725f0c60,
c42e60f4-4520-4954-b6e4-82bbdf532c11,
6ffb8ea9-2370-44d8-b678-e9237bbd347b,
61af87f4-16ee-4431-8504-cc06187079fb,
800760de-bdf8-43a2-8fe0-44a2401a5515,
1ee18fb3-18a6-4c7f-8ba0-bc41cdd0462e,
9e0e2b01-41db-4008-bd8b-988977d6019a,
00a9f935-ba93-4fc8-a33a-993abe9c936b,
fabb37f8-eb2a-4cc1-a72a-b56935bbb72d,
37b2cb82-ef79-4d46-a184-a549450aa231,
3d2b98e5-556f-4451-a3ff-c50ea18d57cb,
5f6ab597-f57a-40da-be9e-adad48708203,
24e1b53c-3085-4581-8472-0b0088d2508c,
960afc67-9c21-46dd-9c7f-ff2b509e3150,
f6f2326f-6b25-4170-b89d-e235b25508e8,
c98d40fd-f6cf-4b26-883e-eaa515ee2851,
7e9bd05a-117f-4cce-87bc-e011527a8b18,
75167b8b-44e4-407b-9d35-effe87b223cf,
b41b38d4-ef3e-4f37-8c75-cfe9af999696,
89aa5ecb-59ad-46f5-b3eb-2d424e941f19,
153c9281-268f-4cf3-8938-f5a4593e5df4,
596ffa74-3d08-44ef-b113-765d43d12738,
cfbc0924-0035-4d6c-8197-f024653af823,
91a81925-92f9-4fc9-b897-93cf01226282,
5d02f264-e225-41ff-83f7-d9b1f0b1874a,
f2eef649-a6d5-4114-afba-e50ab26254d2,
64b94289-9474-4d43-8c93-918ccc1920d1,
03ad1736-b7c9-412a-b442-82536d63a5c4,
ff95eb47-41c4-4f7f-a104-cdc30f02e872,
070d193a-845c-479f-980e-bef15710653e,
5f95440d-7737-4a36-9bcf-c05337f7129b,
b4691384-50c3-4afd-9988-51d3ec5db65d,
01809552-4f87-45b0-afff-2c6f0730a3be,
4b585938-f271-45e2-b19a-91c634b5e396,
28737730-ec70-4da5-89c5-77ac13c5c34d,
1c70a3fc-fa3c-4be1-8b55-c3192db8a884,
d02dd67e-f655-4600-bc47-f789f59e7367,
2bcf2e02-5bc3-4c76-bf76-41126cb11444,
4ae36ade-1798-48c4-b06b-cc68b7d3d83f,
20395131-fbde-43ce-b141-b700cfdae99c,
5cbef01b-cc35-4f52-af7b-d0df0c4f61b9,
9689aa5a-4471-4fb4-9721-07cecda0fa9f,
31745282-b1ea-4d62-939f-226b14d68e7c,
7bd66c18-cb33-49aa-9279-140acedbdb49,
f09d2950-e3c6-47b2-b21c-2bad2cd3f616,
0c502791-4ee9-4c5f-9696-0602b721ff3b,
beff21d3-88c7-4ee0-8b7a-40b6db22c6d7,
5dcdb5eb-cb72-4e6e-9e63-b7bace604965,
e3e0abcd-7671-4482-a9d8-462f5acc9be5,
2aaf7396-6ab8-40f3-9776-a41c42c8e26b,
d786f59b-1836-4ddb-8393-ab753edbe984,
000fc734-b7e1-4a01-92d1-f544261b43f5,
6a93afbb-257f-4166-b389-9f2a1e5c5df8,
078a9376-3c04-4280-b7d7-b20e158f345d,
97b8d224-5660-419c-8dff-4b3bf0c33983,
c14b4180-dc87-481e-b17a-64e4150f90f6,
7eb1ce54-a355-41f9-8d68-e018b096d427,
bdacc37b-8633-4bf8-9dd5-4662ee651aec,
94b0fb9d-a066-4823-b2ec-af1d324bcfcf,
a16371b9-7d36-497a-a9d4-42b0a0440c5e,
e0e1a584-dd0a-4bd1-88d1-c4c62895039d,
6b335658-22c8-485d-93de-0bc29a1d0349,
8aa5b65a-5b3c-4029-92bf-47a544356934,
59db3d82-86ea-451f-881f-dffc8ec387c9,
c3aeb863-7b26-4388-94e8-5a240f2be21b,
d700b3f5-45af-4d02-95ed-57d301bda93e,
534ee493-bfac-4575-a44a-0ae41e2c3fe4,
6f1de078-6684-4792-820d-2ffad64c15ed,
8ca01f46-53ac-4af2-8516-55a909c0905e,
c5eb9407-caeb-4303-b383-6929aa94021c,
d5be5333-4171-427e-8e12-732087c6b78e,
78e854b8-9713-4ff2-9218-6b3784893bff,
e4bc69e2-a064-4f93-ada1-f7f209cc1cc3,
28503ab7-8bf2-4666-a7bd-2644bfc7cb1d,
c44e9c22-ef82-4a77-9bcd-af6c958446d6,
561d854a-6a28-4aa7-8c99-323e6ce46c2a,
044fd265-79dd-43eb-afc4-8b20becf7e17,
fab34286-b8e1-4879-bce3-194e1358fbd2,
a80c5dc5-b12e-4667-9f5a-b568961f3839,
4e024037-14b7-4aea-99ad-c6ace63b9620,
0b30341b-b59d-4979-8130-b66c0e475321,
f4857fb9-e255-4dc6-bd01-e4ca7cc68544,
dfe9a7c4-8cf2-47f4-9dcb-d233c2b86ec3,
8c538f11-c141-4588-8ecb-931083524186,
96855c21-b832-4366-ba12-0d2330c36a86,
1c5efd53-d6b6-4d63-9d22-a15025cf5f07,
172e1f1a-504d-4488-b053-6344ba63e6d0,
7441014f-f8f5-494f-81db-ff166fbc078d,
8dc08b1f-e393-4f85-a5dd-300f7693a8b8,
7c7f9c94-dee8-4903-892b-6cf44652e2de,
f4d5cc07-3bc9-4836-9b15-88a08359bc63,
56a55378-f155-48de-80a5-d80104221267,
75be165a-ad83-4d12-bd28-f589a15c479f,
584c04d2-4acc-491b-8a0a-e63133f4bfc4,
8d455809-96b3-4bb6-8829-ea4beb580d35,
4449ccf6-c948-4d33-aa97-b6ad98ce4b5b,
a506f761-2c22-4b2f-8a94-bd748c2c8f75,
bc5e2ad6-0a4a-4d90-b911-e9a7e6861727,
8e3fcd7d-bda1-4ca0-b987-b8528d2ee74e,
8da127cc-c432-418f-b356-ef36210d82ac,
1f43d76f-8edf-44f6-aaf1-b65f05ad9402,
efa2c11a-1a35-4b60-bc1b-66d37de88511,
fa97dd36-1b82-43d7-a6e4-2adeafd59cef,
aabb1d9f-be12-45b3-a84d-a1fc3e8181fd,
fc7376fe-1a6f-4414-b4a7-83f50ed59c92,
b665b768-0d83-4363-950c-31ed39317c15,
56756959-1e78-429c-b897-e1d056cb0225,
541f16f5-ad7a-428e-af89-9fa1b16d3c9c,
854a1807-025b-42a8-ba8c-2a39717f1d25,
8b22acd6-20e6-4463-a75c-c14b5cfdb666,
f46bd570-5768-462e-b84c-c7c993bbf47e,
382f1005-e9ab-4684-afd4-0bdae4ee37f2,
79491354-3d83-40e3-9d8e-7592d58d790a,
25f3abd9-63b5-471a-bd25-feb9672dfa11,
3ac96b4c-4f42-48c8-b793-84dbf54d7ac6,
5a85c140-dcf9-4dd2-b2c8-aff0471549f3,
b3977da4-f899-4328-921b-ecc599a5618a,
713e751f-3ddb-4b77-b3b1-9e6f2e953ad5,
bc710bcf-8815-42cf-bad2-3f1d12246aeb,
301b45a4-b8b9-410e-8344-4b4eaf96691a,
d6d45dda-2377-4faa-947b-e071efa085c0,
bbc5b66b-d037-4f26-aecf-0b129e7f876a,
e795e03d-b5d5-4a5f-834d-162cfb308a2c,
9e53f84d-ef44-4c16-9677-5fd4d78cbd7d,
1ee37742-1e3d-4e61-84d2-bc85f4c1459a,
169c4c28-858e-497b-81a4-8bc15e0026ea,
618b6900-0618-4f1e-b835-bccb17f84294,
6c8b9855-ba8b-48f9-ac1d-42167f7f7b18,
5b6ebfe0-f72b-4902-bba9-74c8af0f1af0,
57961a97-3796-4bf7-9f02-a985a8979ae9,
d6ed7887-a401-47a8-893c-34b967444d26,
134cb0bc-06fa-42f7-8078-b0c858349975,
23c8056b-ee13-4cfc-a772-2f5292e35bb5,
e1f1e33e-2e4c-4d43-b91b-7064068d3283,
020bfbb4-05c3-4c86-b372-17825c262094,
bf24ca37-25f4-4e34-9aec-460b94364cfc,
b29020d6-5dbf-4c99-b16f-c009f8a712ff,
afdb7919-059d-43c1-b668-ba1d265e7e42,
3bcff06f-675a-451f-9075-99e8657047e8,
17b53d9f-5c63-4a09-a593-dde4608e0db9,
48646387-1664-4c9a-9139-9bfd091b823c,
56c4b861-0922-4c3a-a9b9-3bfcb00f8274,
bce6d667-cde8-485e-b078-c0a05adea36d,
401c3991-b76b-499d-8082-9f2df958ef78,
f5dfa020-ad69-41cd-b3d4-fd7af0414e94,
7f3d82ee-3817-4367-9eec-f33a312247a1,
b38225b8-8e5f-42aa-bcdc-7bae5b5bdab3,
144ef525-85e9-40c3-8335-02c32d0861f3,
68c261d5-48c8-4ea9-9466-9fc908dc79bb,
0c751690-c784-4a4f-b1e4-c1de27d47581,
9ddce51c-2b75-4b3e-ac8c-1db09e7c89c6,
e5c7b94f-e264-473c-bb0f-37c85d4d5c70,
58f1e354-ecbc-4fd3-aa25-97eb1d9bd8b9,
35fd8d42-b4a6-4414-9827-8766bd0daa3c,
285e1285-aecc-478f-a8da-0c8cf69e1217,
7808accb-6395-4b25-858c-678bbb73896b,
2fddb92d-24b2-46a5-bf28-3aed46f4684c,
09720eec-3871-49d5-932d-eb7542768cd3,
14ecd19f-7121-4192-8549-e5056241a42f,
4ad8190b-d2fd-46f8-a3d9-c0f55c034976,
ee27b2d8-648c-4a9d-a68c-e55066959975,
484a4e90-6899-4e4b-a948-a2255d365340,
a6623d39-2d8e-4f70-8242-0a9553b91e50,
130d679a-9a92-4373-8348-0800b6b93a30,
d2582c77-6b0f-4b2f-802f-8f3cad1a5fec,
39a31de6-763d-48b6-a45c-f7cfad58ffd8,
b0e4bc50-3062-4d31-afad-def6a6b7a8e9,
d5d97b2b-b83b-4976-814a-056d9076c8c3,
6a65d878-fcd0-42cf-aff9-ca1d636a8bcc,
e01c3376-15fa-40d7-b747-5f219bdefdd7,
faf4cefb-036c-4c88-b93a-5b03dd0a0e6b,
1a1cd7f3-e5df-4eca-bae2-2757c9e656b5,
5334edc0-5faf-4ca5-b1df-000de3e1f752,
65314b12-0e08-43fa-ba33-baaa7b874c15,
27e2997f-f7a1-4353-bcc4-57b9274fa9a4,
1595addf-f76b-450a-a097-af852ff35f27,
985c709c-7771-4de3-9024-7bda29ebe3f9,
d8354b38-e942-4c89-ba93-29323432abc3,
99ea432a-e3d8-42cb-9d5e-db316a6a8458,
a0723a3c-4135-438e-85c5-012712144ede,
c3cceeed-3332-4cf0-8c4c-bbde425147b6,
1e4e9db7-5068-4a9c-bdd0-5777e47172c8,
0fabbc1d-8d94-4a61-bd1d-1099ad1e4559,
ff6e677f-91dd-4986-a174-8db0474b1799,
aab5c954-cabe-432e-899e-1c4f99757327,
27638856-79a1-4495-b7da-1912899560c7,
b15ebd71-a252-417d-9e1c-3e6863da68f8,
a9ee533f-8871-4f62-a6bb-91eb264abc90,
c234fa42-e6a6-443e-937e-2f4b073538a3,
ba550d0e-adac-4864-b88b-407cab5e76af,
83096042-3785-481e-8843-dee69f1aad12,
fa7b9055-3703-473a-8a09-adf2fe031a24,
7cf0ea9d-86b9-4dad-ba9e-2355a64899ea,
92da4329-77a4-425c-8e92-4280110cace9,
8e68819d-71be-4e7d-b41d-f1df81b01d3f,
373a4c98-a46b-48e4-86ec-f6ca65b4f438,
d530dbf9-69b1-404f-98f2-0431104f5a1e,
c1d4f2ba-cf39-460c-9528-6b827d3417a1,
ef326b3d-61f0-4379-aca0-21237d696d63,
509f20b2-5df3-4aec-9bbc-002131fb3f99,
3599a39e-4e10-4cb5-90d4-c8a015ebc73b,
d616b606-cf6a-4b6e-ab0f-e253b8db6610,
149e6720-4e4a-41a4-afca-6d29083fc091,
88d17133-abbc-42db-9526-4e2c1db60336,
7e8571b1-7c5a-4739-bc51-73d422ee9d74,
ae65c507-d9a0-4d42-9a6c-2b1f82158b9f,
34557d8f-ee4a-44ab-ae6e-49bb8ac604d0,
134e6410-6954-45d1-bd4a-0f2d2ad5471d,
eace2373-31c8-4aba-9a5c-7bce22dd140a,
25ab7547-a4d2-480b-b028-c7f3497bc858,
38f0c7ac-46eb-49ca-b3ab-c785ccd05a60,
31445b1e-96f3-4c7f-84ec-dd02e647e690,
01b8b5bf-06cb-45da-85fb-61ada72fcd69,
e5712ceb-c37a-4c49-a11c-ccf4e21852d4,
9e103f85-7af7-41d7-b83b-49ba8f0c5abf,
f467181e-d5e0-4285-b47e-e853dcc89ee7,
b7d92248-97e3-4450-8057-6fe06738f735,
f9ef7a22-4262-4596-a2a8-1d19345b8e50,
cd689e77-dfdd-4f81-b50c-5e5a3f5e38a4,
e20747e7-55a4-452e-8766-7b985585082d,
8c32bb01-58a3-453b-8050-8c0620edb0e5,
4d2956d1-a3f7-44bb-9a41-67563e1a0c94,
494e8d09-f85b-4543-892f-a5096aed1cd4,
fd429857-5ace-4609-ae54-1502c3bdac11,
cbef45a9-7acb-4325-94c9-70081ac8d1b8,
a668565b-41b8-44a8-9d5c-8e609dbf69fc,
942a9807-9c1a-4a0e-a285-1fde2c5be9d1,
36bfa85f-737b-41db-a8fc-b8825850ffc3,
db008806-16f6-48fc-8521-3d953709689d,
eab76c9f-ff91-4431-b6dd-3b976c598020,
ba0e7638-0cd6-4ff4-8987-c3e224d22c23,
dff0d392-4cd5-4052-9fbb-f485df3891e5,
a66999a7-ae5c-460e-ba94-1a01143ae847,
d262ea27-3ffe-40f7-b922-85c42d625e67,
d2ff6b6b-fc30-48dc-8952-06f9d8fc64f8,
34c63966-445c-4613-afe1-4f0e1e53ae9a,
c544ed4d-2390-4442-a83e-1ea2883b09c8,
775ad383-ac2d-479a-af9d-b561442cb749,
aea4c9b9-9f8d-49dc-b2ca-57d6f26e8634,
5700dcd4-c139-4f31-aa3e-6382b9af9032,
6e0c7c0e-cba5-4c2c-a652-38f71ef5785d,
13bcb2bb-db37-4397-baf5-e0f085be2d64,
be540c02-7898-4b79-9acc-c8122c7d9e83,
db8fad3a-e131-47a1-8782-c2ee93708cdd,
0febdcf7-4e1f-4661-9493-b40427de2c13,
148ddea2-6839-4354-8e2c-5dfadf136b7f,
8e66ea2b-b57b-47d9-8df0-df4630aeb8e5,
100b8734-f4f0-4536-9960-47f7c59d1b4c,
abd506e1-6f2b-4d6f-b937-92c267f6f88b,
72eabb1a-4d2c-4de6-90f2-671b2cada42b,
add5f522-25df-41c4-815e-0ca9f60b83e4,
debabff3-2559-46e5-862d-ef2a906d7010,
ee190f6b-7d98-43ec-b924-da5f8018eca0,
7944ed53-2a58-4035-9b93-140a71e41c34,
69b39eab-6577-46a4-a9f5-817839092033,
fbb375f9-48bb-4635-824e-4120273b3ba7,
84eac621-1c5a-49a1-9500-555099c6e184,
df6c619f-4334-43e2-8b6a-4a32af1e4f85,
9f81247f-7f57-42f3-a8ba-75bef554e591,
95f5b748-d370-47fe-85bd-0af2dc450bc0,
d8f43dc5-4613-48ac-8c23-a62b82f8c67a,
69681b02-05b8-4685-80cb-e98983b7a96f,
3285dc48-9505-469d-ad8a-bdf2d3dba632,
21645c31-fe1c-45a4-955c-3e172b12c3f9,
c3f28da8-662d-4f09-bdc7-3084bf685930,
477b8c0c-c5fc-4ad2-b5b2-191f0bf2a9df,
2386cd66-e923-4e8e-bf14-2eebe2e9b973,
05dffdbe-dc6e-4c8d-a075-50a09c4cb45c,
4593d49a-7f67-46ba-9ec0-126bd676286f,
a8ebde98-7e91-46c7-992c-90039ba42017,
9757ae7d-44b1-4d63-81ce-b463fe27b9ae,
05517043-ff78-4988-9c22-88c68588ebb9,
3cdb40fe-a63e-4bb9-b40d-17cda5f50979,
525f1f1c-03f0-4bc8-8dfd-e7521f87631b,
2a7ef045-ca10-4cb5-8fe9-1f5d38e84bc2,
ab1a3f85-e0ea-470a-af5c-175447ae774c,
14387b0f-765c-4852-852f-135335790466,
20883363-1ea4-4d72-ad72-c0e767038f3e,
4d5447d7-c61c-4120-ba1b-d7f471d385b9,
1d93c839-22e7-4f76-ad84-d27039efc048,
f82f3a3e-29c2-42ca-b589-bc5dc210fa9e,
5660a8c7-d0d9-4181-89b4-8e125328e31e,
e6e879c0-3d56-4f12-b3c5-3ce459661a8e,
4967c0a1-b9f3-465e-8440-4598fd9fc33c,
16a43d5e-c52d-4eaa-9c3b-00b2c1d8e816,
b202beb7-99bd-47e7-8b72-195c8d72ebdd,
4bdcee62-4902-4773-8cd1-e252e2e31225,
0b0c25f4-f31c-46a5-a4fb-ccbf53d663bd,
53b106e7-0cc6-42cc-ac95-ed8d30a3a98e,
f089f636-6b85-4e0e-a192-0d30ed2b44d1,
ad279295-653f-42e1-9aaa-b731df2e78ba,
535afeda-2538-435d-9dd1-5e10be586774,
fbd2a255-1d57-4d31-ac11-65b671c19958,
4236acde-2ce2-441c-a3d4-38d55f1b5474,
a505bb48-ad65-4af4-ae47-29149715bff9,
c995a379-60b9-404b-bd97-a7e2de0751d3,
355cc194-b8db-4af2-8678-c7ad54213f4b,
9d1ebcfe-4c15-4d18-95d3-d919898638a1,
cbcbb22c-3a8d-46af-b4ba-09c98f0d7931,
f5c4c27e-5902-4fc0-adfb-7775da3d5363,
a81259a0-a2f5-464b-866e-71220f2739f1,
b625448e-bf4a-41c3-a421-72ad46cdb831,
21a89505-10a9-4ac0-8388-833bc07b9f86,
5b687684-ad34-4a9f-b425-0e7aa81fbd38,
13655113-cd16-4b43-9dca-cadbbf26ee05,
9a3bf45c-347d-4630-894d-7cf3e8e0b632,
3f542031-b054-454d-b57b-812fa2a81b11,
303abdee-ffca-4685-a582-6aaaefd81b01,
7364dea6-ca9a-48e3-be01-b44ad0d19897,
8032cf05-d916-4b2a-9c53-6e75d4a24bd8,
97b1142f-c71e-4971-8736-4a8ceaf6b4c3,
2f3c4d70-0462-40da-bba3-0aec5772c556,
03f3deb7-0419-4bf9-a1e7-511946385717,
d1353a0c-26fb-4318-a116-defde9c7c9ad,
aef06569-098f-4218-a577-b413944d9493,
fbcd7b29-455f-49e6-9c4f-8249d20a055e,
bca46a0c-25c9-42ca-98c2-e64c8a5e337e,
c7020c6d-cae9-4db3-92a7-e5c561cbad50,
233fc3f3-6de2-465c-985e-e721dbabbace,
81d12ca7-5b89-4d21-8736-860b7400b4eb,
f9133869-f87c-459c-9aa7-2f176cda7e06,
ac7e838c-3d95-47c2-92a9-81767ad7c217,
410c9baf-5469-44f6-9852-826524b80c61,
c7df5ec5-380a-40f9-856f-28fb4a33d946,
fa34b363-79df-434f-a5b8-be4e6898543f,
54799c0e-eb45-4eea-996d-c4d71a63c499,
4f0cb3b7-6c06-4317-ae35-ddf3106a17ee,
54fc0558-12b5-4854-9d57-9441bcd73a72,
735e3514-a8ae-401f-af3b-6300df1b8d2c,
bf0f7e29-dfe1-416c-b5c6-f9ebc19ea810,
5e284bdc-3774-41dc-b5e2-b125d0349acf,
aa62b28e-b6d4-4086-91d4-e5fac1ed56f3,
9b58672a-e68e-4972-956e-a8985a165a1f,
125ec42a-7229-4250-afc5-e057484327fe,
62162215-b023-4f0e-84bd-1e9412d5b32c,
f37b3f31-b1f8-4b88-8cb5-b34f709b17d7,
8ed2e0b3-aa4c-4e13-bec3-dc7393ed4d6b,
a670e05a-cea8-4b37-bce9-d82daf1a0fa4,
321531fc-db73-4ffa-a959-61a61a2908c1,
7df4c4de-3181-4a69-bd36-9d663970cebb,
67930b3e-e00b-469f-8c74-fd69f20522ec,
2eb55bd9-cfbf-44fd-a5da-92dd825284c7,
d42a5768-ada1-4fb6-85fd-f61aba6264e0,
59a7fbcb-ff74-494d-abd0-9c82359040c9,
e07d9474-00ea-4460-ac27-88b46b3d976e,
8ed919fb-eaee-45a1-ba99-b3ede9ca5f1d,
7a3970c9-ecd8-4eee-a267-4d8c77d97ff3,
49204a7a-ed85-407a-828f-6fd46f1d8126,
7fa7fc04-1011-4876-8095-ecd232edea87,
bfcb6630-9b31-4e63-b11f-7b0363be72b5,
ece57992-dc2e-4f67-a269-fa43626c1a3d,
757ed661-fbad-4e45-b1cd-a6b09f06f54a,
183d6ef6-e161-47ff-9085-063c8b897e97,
adc0f033-95c2-4e0b-87bc-c23ed3f26ce6,
9311e2bc-bb3f-44cf-90d8-b1fe6912b60b,
75a72702-a5ef-4513-bca5-c5b944903546,
3414d446-735a-443c-931f-10634f57e5b9,
3a6d6481-142d-423f-91d4-55bbfff318ed,
a41ac10f-0a56-4672-9161-b83f9b223559,
889db25c-d1df-457a-b0d1-c405f34a01f3,
6de0f914-3e60-4418-be3b-42e0feb6eb4d,
a17ce9c3-8f6f-4dcc-a1b7-2a04ab9e31f0,
2e222fce-02ae-4221-b1c6-3c3242b423b6,
daeec599-bf5d-4428-994a-e76ba5f86e2f,
ea9078ef-20ca-4506-81ea-2ae5fe3a42e8,
3862342a-43c4-4cdb-8250-bfdbfb5e1419,
61ed9c9c-79eb-4e8f-8015-bd599ac0ab49,
eb872766-98f6-453d-883f-2ae908a18315,
eecada09-acfc-472d-ae55-e9e5a43f12d8,
0221734a-35a8-40f7-b5c5-2f61a200bc7c,
f413369d-d72f-46b9-8744-2d09344a9c6a,
c0eee88b-47f2-4cd2-ac48-a045e902a432,
0af78501-5647-4c18-9a0d-66ac8789e13b,
dacc2d64-7e59-42a8-87a9-10c53919aff2,
8ef1df30-ae4f-4dbd-9351-1a32b208a01e,
3e55d51d-687f-4a9d-af96-2fabccf802e5,
1c3919b2-43ca-4a4a-935d-9d50135ec0ef,
36494952-f434-45d8-a958-8b4acdbcf8a8,
298909e4-ebcb-47b8-95e9-cc53b087fc65,
788ad31c-bf0c-4a31-83f8-b8b130d79c76,
6655955b-1c1e-4bcb-84e4-81bcd9efab30,
9639cd52-c351-4a17-9797-58880e95a7ef,
78f797e3-4913-4026-aad0-1cd858bd735b,
dcaa4f81-bfb7-44eb-8594-4e74f004b6e4,
78ea5ea1-3c4d-4b7e-ac5d-68900319ebe2,
5bdeb32d-56a5-4b6d-a768-264101fa0a0a,
12d432a3-feb0-49b1-a107-d20751880764,
1a425bbd-cca4-4b2c-aeb7-71cb176c828a,
aba64937-3334-4c65-90a1-4e6b9d4d7ada,
6143403a-df6c-429e-8ee6-ef869896b0da,
f1df0431-9250-4ec8-95d8-f19ce7cf7fb6,
dbb3b771-ae77-4381-b61c-758b5b7898ec,
d339efbb-77b9-4147-ba9e-59f2f24550b2,
93eb7110-0bc9-4d3f-816b-4b52ef982ec8,
067102ea-9519-4622-9077-57ca4164cfbb,
8295ee00-0096-461d-95c7-c2263d2a4c6d,
ab2528d9-719f-4261-8098-21849222a0f2,
1138a764-2212-4d0a-b02d-0dc14df91e08,
1f5ff245-2837-4d4a-a609-e93e544478c3,
9cea062d-d476-447f-98b4-e67e14bfd1e4,
611700cf-27f0-4dc9-ae80-c513a767853e,
b46e298d-d3a5-4695-a03e-63e8c523b23e,
80609a00-b394-4a49-975b-2db6b543fa97,
936addc3-91aa-49de-8ec0-0dc186de151f,
d1515727-4a93-4c0d-88cb-d7a9fce01879,
d03a54bc-6e07-4c04-a8d4-7fbf2bd07a01,
172053e5-a7fb-4548-a64d-c53858b5e775,
754294d5-d7d2-4ea2-8184-1dcaaf55a56f,
05755bf1-380c-487f-983f-d1a02401fa28,
2eada8f8-056a-4093-bbc2-004909ce743b,
3648db01-b29d-4ab9-835c-83f6a5068fe4,
bf710b71-48e5-4e15-9bd6-96debb2e4e98,
e8374874-4178-4869-b92e-fef6bf30dc04,
fa1de503-aba7-41fa-a1ed-371b3e87a717,
99450990-b24e-4132-bb68-235f8c3e2564,
3ae2fb37-8a23-429d-9920-bac811c4fc22,
cc7d4686-ea02-45fd-956e-94c1a322558c,
5a8e07d5-d932-4484-a7f7-e700793a9c94,
d8915e13-d67a-4aa0-9c0b-1f126af951af,
1fa3bded-908f-47be-9784-3c9ef850682b,
e631bb92-3e2b-43e3-a2cb-b605e2fb53bd,
42a8f507-8412-4611-854f-926571049fa0,
e2c00c56-8365-4160-9f40-a64682917633,
0df563ec-1a79-486e-a46d-5b9862a40311,
52494f9b-789d-4467-bcaf-9915e70cc8f6,
fd87acc7-e0a0-4a45-bc2a-d2ab5c10be68,
b51c672b-85e0-48fe-8648-470a2422229f,
328d146c-79f1-4eb6-9e40-8ee5710c14e5,
eea8a864-fcda-4602-9569-38ab446decd6,
c48d4327-8122-4286-af66-05e1ee6ac4d8,
cd8c5019-5d75-4d5c-bc28-e1e26a7dd5c8,
8be564c3-dfba-440b-af8c-4ffbceeef45e,
cf15719f-51f9-4db8-a15d-5eed9664ce69,
e134b52f-2e9e-4734-9bc3-bea9648d1fa1,
92631c53-91ed-48f5-a09d-a104ba69cdc7,
c0b2500e-0cef-4130-869d-732b23ed9df5,
eb6de5f6-98f8-4b5a-bfdc-f87fa4936baa,
ba2f4f3b-0293-4bc8-bb94-2f73b5207343,
4dbf5678-7a31-406a-abbe-232f8ac2cd63,
dfe78af2-779e-4137-826a-3073a16e3278,
04cd0cfd-bfd1-4c36-bc38-95c35e2c045f,
97b226c8-7140-4da3-91ac-15e62e131a81,
daa09819-5da5-4c7a-8bef-eb372bb27ff1,
2944824d-4c26-476f-a981-be849081942f,
3e1f2ee4-16be-4406-bf18-6173840cf2b1,
a16e47f5-aa54-47fe-87e4-bb8af91a9fdd,
d4d17620-fd97-4574-92a8-a2cb7e72ce42,
f57e14e4-b030-467c-b202-539453f504ec,
e337c918-098f-418e-97a2-81dc224b1bf9,
883cbf1f-dcaa-4d17-b9ed-394e1fdabc87,
2f9ecbed-27be-40e6-abca-6de49d50299e,
f7ba7fbe-c6bd-4ac0-bee9-c25c558d7d62,
07b6020a-c539-4d68-aeef-f159f3befc76,
44f42386-a733-4b51-8298-fe5c807d03aa,
c7423e0c-ab3e-4ab4-be10-cdff5a9d3062,
fe1a873d-2000-4789-a895-4187fe756203,
3d254f1e-7d18-431b-baeb-68e57695dfdb,
ae1b47d5-5128-431c-9d30-e08fd90e0767,
7b885d42-3c41-4f43-9944-a5855ec5155e,
e9dfc148-d5f6-425e-b80b-f99ed2bd7c09,
4ca783b7-5bf7-4348-b494-46680660050f,
630662ea-1c7d-4208-99fd-ba3afec20f0c,
925c7673-0e85-410f-b7e4-d9705a7aa619,
e56aee57-d90e-40cf-a70d-beb70f6f3c69,
4ae429fe-735c-4968-8253-a591421b1bd0,
e56ab1ae-1cfa-4d0e-b33b-af31bff677c7,
be465d4f-c28d-4ba1-94ab-ebaada7db8af,
8475297d-fb78-4630-8d74-9b87b6bb7cc8,
a56bd8f9-8ef8-4d63-89a4-794ed1360dd2,
76b2e842-5e85-4c97-ab62-d5bc315595b5,
344bfb00-27f0-4ff2-b96b-048ed1c6a968,
cf8b3b8c-118e-4136-8d1d-c37091173413,
fdb53441-e5e6-4657-9aad-8dab672e1cdc,
01a36baf-fa2d-4659-8bc2-dbfb5ffed791,
e2305342-0bde-4a2c-aed0-4b88694834de,
9f75277c-b283-4846-ac8c-f932255cd0ac,
f93dbc64-6f08-4033-bcc7-8a0bb4689849,
db4624cf-0e44-481e-a9dc-2142b833ec2f,
80b3cf5e-18fe-4c59-98c7-e5bb87210710,
47c8f88b-987a-4b64-9175-2b1b57809727,
84dc4f23-c0b8-4fe1-bbca-a3993ddc8fc2,
e9403d9c-329b-4108-a26f-564159d441d9,
830e5c4e-6b7d-431d-86ab-00c751281dc5,
487bfd74-71bf-46dd-b89c-80b7a0f06f2f,
51508c1f-8d07-4a00-9cf1-26c570fe7b78,
c23b637b-97c6-41eb-8ef6-6c724efc80a8,
6faa7ca7-0d99-4a5e-bfa6-1fd5037520c6,
6bbb3983-ce8a-4971-96e0-7cae73268fc4,
081b133e-ce74-42ba-92c1-c18234acb532,
9c935736-7530-41e4-b776-1dbcf534c061,
396a9525-0994-4542-b480-c4587feeb476,
38474d18-9204-4f60-a137-1fcc6750b869,
2437980f-513a-44fc-80f1-b90d9d7fcf8f,
c55193fb-f5d2-4839-a263-4c044fca1456,
774b02d7-5056-4b0f-9d69-a82b6ae27cde,
a63df8c3-28e4-41db-bac2-c6c6e8ff8f28,
0ef3f425-9bd2-4216-9dd2-219d2fe90f1f,
c3da3346-2643-48a7-93cd-011f6834b3d7,
37c78aeb-d196-42b5-b991-6afb4fc9bc2e,
57fca0e2-f9ad-4ae6-af9d-6a6f50cbcd5f,
2e41ae9c-afd2-4f20-8f1e-17281ce9b472,
6fea1339-260c-40fe-bb7a-ace5c8438955,
87b9b3b8-ab93-426c-a200-4012d667a626,
6805e4d5-f550-40fe-b731-05dc8229e74b,
5ec1ecc6-4535-4911-a27a-e26343f4a189,
321fdfbb-426b-43f7-8295-fa9aca6348d9,
33b3c323-77c2-417c-a5b4-af7e6a111cc9,
90218af4-4d58-4821-8d41-2ee295ebbe21,
c8a9ae11-63bf-409b-8bf3-a96b3712a2ff,
09885b8e-f235-4b80-a02a-055539493173,
8456e9f7-debf-4579-a86c-33a325a35d2d,
4f416ed7-dda2-45de-a6f1-b986e861cf4b,
4753fcb7-9270-493a-974d-8daca4e49125,
8c529495-91f5-4e2f-b71b-adcb66878d04,
7249b899-8db8-43e7-9e6e-22f1e736024e,
a7e3c900-1c91-444c-9fce-77d230e5791b,
7e2e4e3a-4e85-4d5a-b78e-5e4afd467a3e,
879d43c6-13a8-42f6-b8df-a9b7d50aa9e2,
299278d3-25dd-4f30-bae4-5b571c28034d,
b267ca80-034e-4dc1-9ed4-ec45f1fed41d,
a1ced3e5-476c-4046-bd74-d428f419989b,
ac2d1c91-3667-46aa-9fe7-170ca7fce9e2,
45c25199-fa62-4d4c-b0a2-11eeed6923c3,
ccb8f30e-4d71-40c4-8b1d-846dafe73e2c,
aa1d4315-5246-42b2-b62b-f997d046d8b2,
b4b5b5a7-feff-47d0-9458-83d0d135a692,
e941e097-0f9e-496d-a381-dd74a953682c,
e3f7631b-e50b-4923-9049-2fa84dfcaf71,
10a9ff92-9637-4498-afea-7044b2ab0dc0,
3630fff3-52fc-4e97-ab01-d68fd88e4135,
4d86ad4e-28d8-4e9f-8cf4-735c57060fdc,
ce55e49a-32f4-4757-9849-bf04d06d5fcc,
b5bd9f88-962e-4730-84a7-795592ba42e8,
c0ef2ba5-a7b7-40ea-bd27-30acccfcac11,
82b1f5fd-cd31-41a9-b5d4-7e33f0eb9751,
f1693075-b637-49f8-8d0e-8cee8bec77cb,
e105c272-b5d7-4135-82ef-d60bded54345,
20aa23e3-3532-42ca-acf6-e8c2e9df2688,
3ab2ee23-1c2f-458c-9c8c-ca4844729120,
d13f0f47-36f9-4661-87fe-2de56f45c649,
4dbe08c1-b40a-43b3-ab89-210000bd8ab2,
7999a8a1-6cbd-4453-8dd4-ebd03a10e44f,
26f07661-e115-471d-a930-206f5c89d17c,
c3c82bdc-d9e7-4836-9746-c24ead47ca19,
fd1a2d9d-9bb6-44de-83a3-41560658aba9,
a7229e38-bab7-48c1-9f35-9b4c49738b0f,
a2a3f910-b188-43e7-81d0-f1ac2a2f3e12,
f0c8f75f-8736-4b1d-b312-9349fcff321d,
3b39abeb-0064-4eed-9ddd-ee47a45c54cb,
a0327dc2-dc76-44d5-aec6-47cd2dff1469,
39c2a93d-9afa-4a22-9bba-c087ab056e1c,
2e62daef-dc0d-40ad-b430-fd6872e992aa,
22a1f4d7-81ff-4216-ac06-3387da6bc118,
a6de8ef9-b1a1-4756-97aa-481bbb8a4069,
db48610c-6d8f-4d10-90ca-c4d14bb1a8b1,
5f43abf6-92a5-468a-a633-b73f94627972,
3ef77bdc-b1ce-4e44-aa4b-acfa763c5284,
c45d161f-83ce-4464-ba41-44202e6916d9,
42faad37-8aaa-42e4-a300-5a7dae79ed24,
9e6a6a2f-f696-4cc0-87f1-e4f712e46802,
ef58d4c9-0d40-42ba-bfab-9186c1483edd,
be407b02-f3e6-4ed5-9489-f8e5f0ab36dc,
5bf64d94-efd9-4334-96fd-e6197b0b02b8,
0cd12ab3-9628-45ef-a97b-ff18624f14a0,
b2dbfc09-b332-408b-a235-1850e41971c5,
e3d5b5ec-101a-4529-9f2d-01dca64cf44e,
f23ef341-33bd-47c1-b83c-846a78581f05,
9d30e408-1559-448b-b491-2f8de1583ccf,
77c167d2-4965-4421-830a-9815e4956475,
77b29df2-056e-409e-a1b2-5e2bbfe421c4,
0efe858c-89e5-4e47-906a-356fa953fd6e,
013fa897-86db-41d3-8e9f-386c8a34f4e6,
eb3c021d-e056-42d6-8fad-064205a90527,
8000598a-5edb-401c-8e6d-36b167feaf38,
7746d775-9550-4360-b8d5-c37bd448ce01,
c7ee3bc9-780c-42c0-91e9-4cd70ad692d3,
0307edfc-437c-4b48-8700-80680e66a228,
53e40f93-f4af-4f8c-819c-7bbe4b6f0a1c,
6897b46a-9236-4480-9ed7-300f6b85d62f,
481bf5f9-2e7c-4c44-b08a-05b32bc7c00d,
850a8b03-98a7-4fd3-afbd-5e5520b4ef5f,
a39acc4a-985e-4173-a9ed-f325f2d3bc1c,
60e8e938-365e-4429-a141-4c79eb49588d,
7570a0dd-5a67-401b-b19a-261eee01a284,
df36f6db-5987-46ed-9d02-0cf36ed4e060,
3ff72a59-f39d-411d-9f93-2d4a86413013,
b4d32cff-f19e-455f-86c4-f347d824ca61,
bfd5aec5-62a2-4560-a316-7c46c17babda,
70923a5d-d3ba-4ef7-9064-ea5f709aa076,
fa31e7d4-a03a-4110-98fc-f8826e95ec25,
3547f34a-db02-4ab7-b4a0-380e1ef951a9,
cf075492-d880-4afc-b87b-d6b03e33dacc,
6ed40778-8d03-4a5c-ad35-93cf814627c9,
1d11e2a1-4531-4d61-a8c7-7b5c6a608fd2,
7b748dac-f5ce-45a7-9b95-c1d8b5b013ed,
0638ba22-040f-438d-83a5-9b670c4adaf5,
7754905b-8bf7-48e2-935a-03d566fec464,
0068ae6c-7156-40f9-a81f-39294af6a549,
21985b14-1b0d-44fe-b357-310b29bba510,
99075985-0d80-4692-a15e-b16f78831792,
8a9ac1cb-faae-434e-8d60-b139a3707dfc,
765774a0-2060-469b-8b7d-612eea48579b,
9118f524-be76-4eaf-875c-ccf15e2a2ad6,
66ab36ce-8f58-46fb-9284-396c2c90ecbd,
6648391e-7890-4f6c-b939-976f215195d3,
97e69730-3791-423b-9770-287261588854,
2f569e60-0a1b-4fb9-95a4-3dc1525d1aad,
f98711e5-06f7-43ed-8239-da0f61a9c460,
ea0f2a37-7007-4217-a812-396227f5013a,
8fb5370b-9568-4b61-9da5-2aa12c9928db,
efaefde1-e09b-4d49-9d8e-b1304d2ece8d,
4ebb5ad3-9018-407d-8c24-c03011ab9ac6,
6bbfc71b-5f18-4e61-82fb-bee0c2a6b5f9,
f3e2a7d9-c6bb-4848-95e5-04c0a1e2f511,
6f6fd596-76e0-4b82-aa37-f558ac2d337b,
f7625f34-1799-42a4-a1c6-22b5377c767b,
b616d6f0-ec1f-4c69-8a79-12a97ece7372,
32efea44-6cb5-4b4f-bdaa-c8b8f6cef981,
ca1dcba2-792c-4550-abf2-7b45396e81ca,
9058d01e-8afc-47a4-8664-621fb5f159c0,
87ae83df-6173-40cc-a0f2-bad543faa6aa,
4c98aa1b-34eb-4336-987f-5e50aa059c00,
e938a15c-b17e-4e7a-9f68-ff0d536cab44,
93ccd76c-3790-4435-a8bf-02bc26294b93,
1d543e07-d0d2-4834-a8db-d65c50c2a856,
97b20fe3-0924-4a5f-9955-d0b5c5f9587f,
51c76d97-0635-433c-b26d-66beb81657f8,
fd3c3f9f-a471-498e-ab3a-940ac20b6bbd,
fad2875e-ba81-4637-b859-4684622dcb1c,
23a32153-7314-4359-a5cd-9e584fe83504,
b45335d1-5219-4262-a44d-936aa36eeaed,
1ba1d493-7114-45e2-b163-a36d49a0c065,
9f4c3bca-4d80-428f-9ed2-0de052d92ecc,
ccda046a-2674-4f7d-97e6-f23d6c156432,
c0daae21-ec2a-4dd0-a323-4f53f5945d04,
d7604213-38a4-4372-b682-16f9b831d3a8,
10bf95b6-30e3-44f1-817f-45762cdc0de0,
b5fa29f1-6c22-4321-a488-b5f363b06b06,
8ab5d936-49d1-415e-92c8-151e0e7dd912,
749ef494-8518-4b49-b685-63d8e728d25c,
1c5b9bd6-76e8-4fe7-a6df-3bc0b5a452cc,
3260ce89-5eb0-4c6a-89c7-379c0dfc2ab9,
33b1695b-0b35-4e22-b1d4-be4971fb71ba,
6d230d98-fb8d-4421-a6e8-daca4e55d53e,
0688add2-c282-4ee2-ba61-223ffdb3c201,
6b014cfd-4927-4187-a741-715998e6d785,
9880800a-f6f8-4f8f-a00e-b4b664776c0c,
2ddd167f-5b8a-4372-b350-6ad50493bac0,
e4d7cfe5-0bed-46cf-acad-ab9a4dcb7aa6,
9d2fde91-4633-430d-87f0-2b9bbb7fa451,
d59c4cda-11d9-48db-8bfe-b557ee602aed,
20ff3303-4fe2-4a47-a1b6-291e26aa3438,
329f95db-f02e-40bf-a5f7-0dea11529ce3,
24f8d8a5-269b-475c-a1cb-792990b0b2ee,
f4b6e451-5dce-4842-a555-f793892299b3,
c6d571dd-c0ae-4ac8-9500-780b1b9b25e5,
0d8b0d50-e4cf-4da4-965d-f24c58ec3268,
ccd4879c-5e88-4385-b131-bf65296bf245,
ce09ea31-3d4a-4487-a797-e315175457a0,
350bce49-c21b-4137-b50a-0766ded07e4d,
a1684a49-feaa-4150-b758-d9412fc59f12,
2ce02909-598b-44ef-a456-151ba0a3bd70,
92a42e82-b36f-4308-82c1-68bad2e03c89,
eaed2193-e026-493b-ac57-113360407b06,
201412c6-7ced-472b-87a9-9259ec3c07d3,
c0a1179b-b14a-4d68-a3c1-1fdab16ed602,
469d6414-1f06-43de-80d5-17762d4a356a,
cc699fe3-db51-4837-928f-8f712c61a01a,
4b1a830b-0a1f-42e5-b8d5-1d6743912e99,
5b8ec72b-9e39-4a06-a2bf-964166b92a71,
b2029169-2574-4305-820f-252a5fde3697,
bc880664-6751-4998-984d-ebdbff15d229,
62d364d2-550b-420e-b918-b3bd1e4a2efc,
16456fed-c9f2-4adf-b6ea-97b648c474d2,
1a120ec5-35b3-4f3e-aa49-7201550d9feb,
8262d8e4-9137-4bb3-a787-3caabbbc13e9,
3ac482b8-1494-4071-a0e9-f192f9d2c2b0,
13df2a46-f72f-40e7-aa63-26fcf62c7048,
e471b63c-c3b5-4f62-a971-cd0b2273838f,
82eb8936-7bf6-4577-8320-a2639465206d,
dd77b8da-cdc7-46b8-8a7f-10894ca0490e,
c17f08f4-2542-46fb-97f3-3202d60c225a,
6821bf3f-5d5b-4b0f-8fa4-79d2ab2d9219,
1fefa8b3-806b-4ab9-a066-66574b22aa16,
fbe054ec-a143-4101-9e9e-64abc5ff5ac9,
9df7ddfb-75fe-4470-9269-5810d9263b09,
6f2f87e7-3ce9-4f1c-81dd-6f068a78cf26,
7d0e8067-10b9-4069-95dc-1110a0fbb877,
8ac9e35c-e92d-4030-99ef-ba4127b1555c,
d1393ecb-431b-4fde-a6ea-d769f2f040cb,
136c4166-85b3-4994-aa04-59857c434199,
a74f43e4-50c4-4b19-a2ce-c05ce9bccb03,
d2db1078-c170-4e22-b261-14f3ad60a690,
8ce77888-cd3b-4014-b710-88f83ec93633,
7e13cd1c-0300-4d03-bd8e-5f86dd99d74f,
130c2184-14f2-4180-a216-04b5a333be57,
7d209631-ccb8-4a87-8516-64abe4c22dba,
eb380962-99bb-46c0-af40-1c7790a7822a,
407d7ae0-c297-491c-bd19-4185e2b12ef2,
5ca3f318-d028-4151-ac73-78e2b2d6cdcc,
028e1863-cab4-4a3d-9dd9-91c682c91005,
b345af35-205e-4eca-8006-029e5c20127e,
298f4089-1948-44b5-b5e8-d5381f42362f,
b675f327-4738-4af4-bb83-1adb0003f2d3,
34cf95c7-4be9-4efd-a48a-c2ea4a0bb114,
c0252a1b-0133-46bb-8c4f-cade46349ec3,
97529a9e-4b5a-4a9c-9c08-c42401d1c268,
27613b78-1b9d-4ec3-9db5-fa0743465fdd,
f41490ce-fe39-435d-86c0-ab5ce098b423,
a47c3aa2-7d87-475c-a2c7-1e2047dafb09,
f4ccf6c5-ad41-4f8f-bb9e-6e2c6ad23302,
e5257dc5-1edd-4fca-b7e6-1158e00522c8,
7e07ffb5-c0f6-4891-a74d-a5e12a247785,
a4a01f5d-18e7-4571-8c3a-76ec0e24e2d7,
f6af669a-56ea-448a-a044-de76181ada33,
69632f9c-31eb-43d5-a864-e73ac72efc66,
2f522f5c-111c-4ce8-8bd0-d82e97c227ad,
777a21a8-0d0f-4cf3-86b4-65bc0eba5649,
6a726ac6-019e-455c-8bbb-571a77bed52e,
244afcb7-fa9a-49b1-9aa6-0149512d1c52,
12398bf3-1b99-47b7-930c-f3956773f35a,
9fae44ec-b95c-4b0f-a0a6-f0008613eabf,
92bb085a-2924-4479-b627-181a1835d2f5,
3a51b862-0144-40f6-aa17-6aaeefea29d9,
7d3ec1fb-c3f1-4853-915e-871c0718eae4,
84ca8fa4-7cca-4948-a90a-cb44db29853d,
dfc6a151-3792-4695-8fda-f64723eaa788,
142b343d-bf5a-428c-a64f-6d1a7566bbe9,
1921c28c-ec61-4725-8e35-38dd656f7923,
3f6ee55e-d523-4dd8-a027-7a6af9909ae1,
bd057a0c-a7b6-47bf-8dc3-45e0efac1798,
07832b42-8826-4ab1-acd3-c49a2f595ffe,
0741b30d-e15b-4a8c-b2e5-8834a03d6116,
ebee61b4-bbdd-4087-9bcb-d5aa099088ec,
88d1360a-bc2d-47df-90d1-d2de285560aa,
9ccfbc94-a4f4-42f7-b6f5-d903ab77cccb,
fad8967c-a327-4af5-a64a-d4de66ece652,
6c85f4c3-026c-4c16-9a7c-f546f42ed0fb,
dc99e6fd-c710-4f79-b74b-127b4d0b7849,
944e1036-8a03-4611-8aa0-31515a05c848,
160629ab-ec18-4931-8c95-02cb92d06186,
54f8c12e-571c-4c5a-9f79-5336b39e84b0,
a0b8cb9e-7532-45fe-a74c-30e7c4009a39,
e3cb4543-210f-499a-b0d1-3882c312dfb9,
985f7e6f-0a7e-4de7-b9ec-a5dac63cb2f7,
a35237a0-4f47-40a6-b6f3-1e786db23402,
d8e41375-bd8d-4e39-9da7-f0c171e97086,
b0337af1-8d93-4671-b6c9-ba306bf942bf,
37547347-ea75-45fa-9766-ff36b44d8147,
a436dd02-0549-4c91-b608-df451217fdeb,
f0602f55-1770-483d-89bd-4bae0d0ac086,
23d9d74d-c95e-46a6-be26-a6075c49747a,
5a2e9cd3-010a-4aae-9f83-629253284202,
5721c227-4caf-48b1-bbfc-1a4ed3276963,
4cc51547-88ae-49a2-bf7e-0ef65ee7a94c,
185527bf-c293-4c24-8213-ed98fb8976be,
56abaa47-0101-463b-b37e-e961136fec39,
c9dd033c-0270-463c-b3ec-f4b7712486fe,
420e923e-e74c-42ef-b771-2e2bcee93394,
bdbd48f5-abf3-4a4f-9a21-4551dbc3fde9,
17167af8-c1da-45cc-bba2-9d23f068b7a3,
6dee6b6f-aa72-424c-9c8c-0d31ba5ff673,
07e748f1-075e-428d-85dc-ce3be434e906,
0ae49abe-d6af-44fa-8ab0-b9ace5690e6f,
dc3dbfc1-f1f1-49c6-9d7c-425fabf3ae12,
7c158ea8-c0aa-410e-bdc1-20bba9759577,
52fbc948-398c-45f6-833b-dd75164b896a,
38f59974-2f4d-4bfa-b2e3-d2696de1b675,
ec22a32b-acab-432e-a88c-ffe6ae68fa16,
7e571e09-887e-4544-b993-eb75e7837ec1,
f4ad883e-9a92-45ed-a540-a49c2d1c36dd,
e132d370-2a59-4437-8610-756df28a5a02,
5c2593bc-1621-4c4d-821b-b7bb6ff213b5,
69689acf-d9cd-4d20-a972-47db4ed51b1a,
0bfba3d3-6a04-4779-bb0a-df07df5b0558,
44c64a30-1d58-49c5-b314-6e02fba49526,
163218c2-9e0f-4d2d-aecb-ebbdef6aab70,
370bd5a3-4abf-4356-8576-3a8fc0c11d65,
892500b7-09a6-4049-ba92-2d192dd70563,
bce172fc-51bb-43f7-9a25-b406a0a581d5,
592a3b6d-c42b-4567-99c9-ecf63bd66499,
319b1175-ced9-438f-986b-9239c3edd92d,
f1d1df24-91af-4d27-83a4-9b4ad29b37eb,
5f572b31-8fd9-45ae-9beb-358c98d839df,
57652bf8-cfe8-42e7-b9a7-5572a7080d8d,
668fd73c-bf54-4310-a139-305517f05311,
092b603f-eb4c-4958-b10e-02420de5885b,
91ae77d8-3bb5-4e59-98a7-532ac0f2825d,
74963434-dcb6-4b14-98cc-99873b06db66,
21a14ee3-cede-420a-9d6d-a33517d2f952,
e3c4c4af-f83b-4168-84cb-898009dd0447,
35723b60-732e-4bd8-957f-320b416e7b7f,
d4aad415-9cd0-4845-9b05-0416fdcc9fc4,
6be2828f-6c0d-4059-99d4-fa18acf1a296,
7fe96b15-5608-430e-ad25-77a01353c5d9,
f2fb0ff0-5679-42ec-a55c-15109ce6e320,
90744b3e-363a-458e-8da1-e3e392a489c4,
d2a92ee2-27ce-4e71-bfc5-12e34fe8ef56,
7c20f558-d664-42bd-b6f1-81acf9dbb72d,
92dc699f-fcbc-4278-afbe-40b5ad060a55,
d922d727-240a-4432-9a88-05a7cf9bc403,
331ce348-1b08-40b9-8ed7-0763b92bd003,
1bc41dff-5397-4c53-bb50-469d2c277197,
3cb3928a-526c-4a3d-93c5-53315fa9bde0,
36f83895-5a69-47c1-a4a2-e2449acbf64a,
69421e11-e4c3-4854-951b-ceab4972e38e,
2449300a-6ca7-45da-8102-22789d256475,
b8c5cc4f-239f-4e02-b46f-b040b77c2030,
45074d7c-5307-44a8-854f-ae072e1622ae,
85d76093-9865-4605-97fa-8c910929d366,
49d67664-6962-4f69-adc4-f52208c78dd2,
753a1564-aaef-4d39-bc68-4a8d5e328cf7,
793e220b-64f8-46d9-954d-e033dbcfeef4,
d570bb31-b9ca-45a4-a2d9-11b186d9c159,
395cc503-63b5-4a0b-a20a-604e3fcacea2,
e5db18cb-4b1f-496d-a308-548b611090d3,
ad48da93-fce0-4701-bbad-043c0166ab0e,
216a7b44-3846-494c-93f5-f2d4d9b95b36,
4bc09c51-5d42-4c93-9ba6-8cc21a0edb8d,
f7df5df4-4dfa-459d-972b-1ba051c15ddc,
119a2c67-e6d6-41cf-a58c-c51b75c80daa,
e8414012-4a1c-4ad4-be5e-fc55294e28cc,
9d0ddf82-b7b1-45fc-a287-763df2b5d08a,
2a85ecff-41e9-4be1-aca6-c87054a4c334,
be0cb2f2-71c3-4e95-a584-c19248951ff4,
7bd9e20e-74b9-446a-a2ed-a223f82a36e7,
2aab61bc-67f4-4722-8c6e-e1821b2e32a6
}'::uuid[]) with ordinality as i(id, ordem)
  where not exists (
    select 1 from public.catalogo c where c.tipo = 'artista' and c.id = i.id
  )
  order by i.ordem
), 2);

-- A API do Supabase relê as funções.
notify pgrst, 'reload schema';

select 'Pronto: o catálogo está na fila, com '
  || (select count(*) from public.catalogo_fila) || ' itens' as resultado;
