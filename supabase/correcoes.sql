-- As correções da comunidade (docs/correcoes.md, decisão 0063).
-- Rode depois de esquema.sql e comunidade.sql, tudo de uma vez, no SQL
-- Editor. Pode rodar de novo: cada comando substitui o anterior. Rodou um dos
-- dois de novo? Rode este também, depois: ele troca a função apagar_conta.
--
-- Na primeira vez, diga quem é a pessoa dona da Discoteca, com o @ dela na
-- comunidade (só funciona aqui, no SQL Editor):
--   select privado.definir_dono('o_seu_arroba');
--
-- Ninguém grava direto nas tabelas daqui: cada passo é uma função, que confere
-- quem pede. Um erro previsto sai com um código curto (sem_perfil, limite…),
-- que o app traduz.

-- Quem cuida das informações. Cada ambiente tem os seus.
create table if not exists public.papeis (
  user_id uuid not null references auth.users (id) on delete cascade,
  ambiente text not null check (ambiente in ('dev', 'qa', 'prd')),
  papel text not null check (papel in ('dono', 'adm')),
  desde timestamptz not null default now(),
  primary key (user_id, ambiente)
);
create unique index if not exists papeis_um_dono
  on public.papeis (ambiente) where papel = 'dono';

create table if not exists public.correcoes (
  id uuid primary key default gen_random_uuid(),
  ambiente text not null check (ambiente in ('dev', 'qa', 'prd')),
  -- Quem apagou a conta deixa as correções aceitas, sem o nome.
  quem uuid references auth.users (id) on delete set null,
  -- O que se corrige: o disco ou, num campo artista_*, o artista.
  album_id text not null check (
    album_id ~ '^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$'
  ),
  -- O título e o artista, para a fila não consultar o MusicBrainz.
  retrato jsonb not null,
  campo text not null,
  -- O que o campo tem mais de um: a edição do link, a página da crítica, a
  -- trilha. Vale a última aceita de cada disco, campo e chave.
  chave text not null default '',
  valor jsonb not null,
  prova text not null,
  comentario text check (char_length(comentario) <= 500),
  estado text not null default 'pendente' check (
    estado in ('pendente', 'aceita', 'recusada', 'desfeita')
  ),
  motivo text check (char_length(motivo) <= 500),
  criada_em timestamptz not null default now(),
  decidida_por uuid references auth.users (id) on delete set null,
  decidida_em timestamptz
);
-- Completar o artista (decisão 0083). À parte, para quem já tinha a tabela.
alter table public.correcoes
  -- De quem são as informações, para a fila as juntar.
  add column if not exists artista_id text check (
    artista_id ~ '^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$'
  ),
  drop constraint if exists correcoes_campo_check,
  add constraint correcoes_campo_check check (campo in (
    'genero', 'tags', 'spotify', 'edicao', 'critica', 'trilha', 'disco_data',
    'artista_foto', 'artista_bio', 'artista_inicio', 'artista_origem',
    'artista_genero'
  ));
-- A foto fica fora da lista das aceitas, que vem inteira a cada visita. Ela
-- some com a sugestão, e também quando a sugestão é recusada ou desfeita.
create table if not exists public.fotos_de_artistas (
  correcao_id uuid primary key
    references public.correcoes (id) on delete cascade,
  jpeg bytea not null check (octet_length(jpeg) <= 500000)
);

create index if not exists correcoes_por_estado
  on public.correcoes (ambiente, estado, criada_em);
create index if not exists correcoes_por_pessoa
  on public.correcoes (quem, ambiente);
create unique index if not exists correcoes_sem_repetir
  on public.correcoes (quem, ambiente, album_id, campo, chave)
  where estado = 'pendente';

create table if not exists public.pedidos_de_adm (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  ambiente text not null check (ambiente in ('dev', 'qa', 'prd')),
  estado text not null default 'pendente' check (
    estado in ('pendente', 'aceito', 'recusado')
  ),
  criado_em timestamptz not null default now(),
  decidido_em timestamptz
);
create unique index if not exists pedidos_um_por_vez
  on public.pedidos_de_adm (user_id, ambiente) where estado = 'pendente';

-- As denúncias (comunidade.sql) ganham uma resposta e passam a apontar para o
-- que foi publicado, e não só para a publicação: tirar e publicar de novo não
-- as apaga.
alter table public.denuncias
  add column if not exists resolvida_em timestamptz,
  add column if not exists autor uuid
    references auth.users (id) on delete cascade,
  add column if not exists ambiente text,
  add column if not exists tipo text,
  add column if not exists origem_id text,
  alter column publicacao_id drop not null,
  drop constraint if exists denuncias_publicacao_id_fkey,
  add constraint denuncias_publicacao_id_fkey foreign key (publicacao_id)
    references public.publicacoes (id) on delete set null;
update public.denuncias d
set autor = p.user_id, ambiente = p.ambiente, tipo = p.tipo,
  origem_id = p.origem_id
from public.publicacoes p
where p.id = d.publicacao_id and d.autor is null;

create or replace function public.ao_denunciar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select p.user_id, p.ambiente, p.tipo, p.origem_id
    into new.autor, new.ambiente, new.tipo, new.origem_id
    from public.publicacoes p where p.id = new.publicacao_id;
  return new;
end;
$$;
drop trigger if exists ao_denunciar on public.denuncias;
create trigger ao_denunciar before insert on public.denuncias
  for each row execute function public.ao_denunciar();
-- Quem denuncia não mexe na resposta.
revoke all on public.denuncias from authenticated;
grant insert (publicacao_id, motivo, detalhe) on public.denuncias
  to authenticated;

-- O que saiu do ar por uma denúncia não volta com um novo Publicar. Para
-- devolver, apague a linha no Table Editor.
create table if not exists public.publicacoes_retiradas (
  user_id uuid not null references auth.users (id) on delete cascade,
  ambiente text not null check (ambiente in ('dev', 'qa', 'prd')),
  tipo text not null,
  origem_id text not null,
  motivo text not null check (char_length(motivo) <= 500),
  retirada_em timestamptz not null default now(),
  primary key (user_id, ambiente, tipo, origem_id)
);

alter table public.papeis enable row level security;
alter table public.correcoes enable row level security;
alter table public.fotos_de_artistas enable row level security;
alter table public.pedidos_de_adm enable row level security;
alter table public.publicacoes_retiradas enable row level security;
revoke all on public.papeis, public.correcoes, public.pedidos_de_adm,
  public.publicacoes_retiradas, public.fotos_de_artistas
  from anon, authenticated;

-- As publicações no ar com denúncia sem resposta, com o conteúdo atual.
create or replace function privado.denunciadas(p_ambiente text)
returns table (
  id uuid, tipo text, autor uuid, origem_id text, dados jsonb, motivos jsonb,
  primeira timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.tipo, p.user_id, p.origem_id, r.dados,
    jsonb_agg(jsonb_build_object('motivo', d.motivo, 'detalhe', d.detalhe)
      order by d.criado_em),
    min(d.criado_em)
  from public.denuncias d
  join public.publicacoes p
    on p.user_id = d.autor and p.ambiente = d.ambiente
    and p.tipo = d.tipo and p.origem_id = d.origem_id
  join public.registros r
    on r.user_id = p.user_id and r.ambiente = p.ambiente
    and r.tabela = case p.tipo when 'resenha' then 'escutas' else 'listas' end
    and r.chave = p.origem_id and not r.excluido
  where p.ambiente = p_ambiente and d.resolvida_em is null
  group by p.id, r.dados;
$$;
revoke all on function privado.denunciadas(text)
  from public, anon, authenticated;

create or replace function privado.papel_de(p_pessoa uuid, p_ambiente text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select papel from public.papeis
  where user_id = p_pessoa and ambiente = p_ambiente;
$$;

-- Só pelo SQL Editor: nenhuma conta do app pode chamar.
create or replace function privado.definir_dono(p_arroba text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  pessoa uuid;
begin
  select user_id into pessoa from public.perfis
  where arroba = lower(ltrim(trim(p_arroba), '@'));
  if pessoa is null then
    raise exception 'Ninguém tem o @ %. Escolha o seu na Discoteca primeiro.',
      p_arroba;
  end if;
  delete from public.papeis where papel = 'dono';
  insert into public.papeis (user_id, ambiente, papel)
  select pessoa, a, 'dono' from unnest(array['dev', 'qa', 'prd']) a
  on conflict (user_id, ambiente) do update set papel = 'dono';
  return 'Pronto: a Discoteca é de @' || lower(ltrim(trim(p_arroba), '@'));
end;
$$;

revoke all on function privado.papel_de(uuid, text),
  privado.definir_dono(text) from public, anon, authenticated;

create or replace function privado.texto_entre(
  p_texto text, p_minimo int, p_maximo int
)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  limpo text := trim(regexp_replace(coalesce(p_texto, ''), '\s+', ' ', 'g'));
begin
  if char_length(limpo) not between p_minimo and p_maximo then
    raise exception 'invalida';
  end if;
  return limpo;
end;
$$;

create or replace function privado.endereco_https(p_texto text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_texto is null or char_length(p_texto) > 500
    or p_texto !~ '^https://[A-Za-z0-9.-]+\.[A-Za-z]{2,}(:[0-9]+)?([/?#][^\s<>"]*)?$'
  then
    raise exception 'invalida';
  end if;
  return p_texto;
end;
$$;

-- "1997", "1997-06" ou "1997-06-16", de verdade e que já passou.
create or replace function privado.data_parcial(p_texto text)
returns text
language plpgsql
stable
set search_path = ''
as $$
begin
  if coalesce(p_texto, '') !~ '^[1-2][0-9]{3}(-[0-9]{2}(-[0-9]{2})?)?$'
    -- Um dia a mais: o servidor pode estar atrás do fuso de quem envia.
    or (p_texto || substr('-01-01', char_length(p_texto) - 3))::date
      > current_date + 1
  then
    raise exception 'invalida';
  end if;
  return p_texto;
exception
  when datetime_field_overflow or invalid_datetime_format then
    raise exception 'invalida';
end;
$$;

-- O texto da biografia, com os parágrafos.
create or replace function privado.paragrafos(
  p_texto text, p_minimo int, p_maximo int
)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  limpo text := btrim(regexp_replace(regexp_replace(
    coalesce(p_texto, ''), '[^\S\n]+', ' ', 'g'),
    ' ?\n\s*', E'\n\n', 'g'), E' \n');
begin
  -- A linha em branco é daqui: conta como a quebra que a pessoa escreveu.
  if char_length(replace(limpo, E'\n\n', E'\n')) not between p_minimo and p_maximo then
    raise exception 'invalida';
  end if;
  return limpo;
end;
$$;

-- O valor de cada campo, só com o que se espera: ele vai para a tela de todos.
create or replace function privado.valor_da_correcao(
  p_campo text, p_valor jsonb
)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  uuid_ok constant text := '^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$';
  itens jsonb;
begin
  if jsonb_typeof(p_valor) is distinct from 'object' then
    raise exception 'invalida';
  end if;
  case p_campo
  when 'genero' then
    return jsonb_build_object(
      'nome', privado.texto_entre(p_valor ->> 'nome', 2, 60));
  when 'tags' then
    if jsonb_typeof(p_valor -> 'nomes') is distinct from 'array'
      or jsonb_array_length(p_valor -> 'nomes') not between 1 and 8 then
      raise exception 'invalida';
    end if;
    select jsonb_agg(privado.texto_entre(t.nome, 2, 40) order by t.n)
      into itens
      from jsonb_array_elements_text(p_valor -> 'nomes')
        with ordinality t(nome, n);
    return jsonb_build_object('nomes', itens);
  when 'spotify' then
    if coalesce(p_valor ->> 'edicaoId', '') !~ uuid_ok
      or coalesce(p_valor ->> 'url', '')
        !~ '^https://open\.spotify\.com/album/[A-Za-z0-9]{22}$' then
      raise exception 'invalida';
    end if;
    return jsonb_build_object('edicaoId', p_valor ->> 'edicaoId',
      'edicao', privado.texto_entre(p_valor ->> 'edicao', 1, 120),
      'url', p_valor ->> 'url');
  when 'edicao' then
    if coalesce(p_valor ->> 'edicaoId', '') !~ uuid_ok then
      raise exception 'invalida';
    end if;
    return jsonb_build_object('edicaoId', p_valor ->> 'edicaoId',
      'edicao', privado.texto_entre(p_valor ->> 'edicao', 1, 120));
  when 'critica' then
    -- Só uma nota com escala: "4,5/5", "80%" ou "A-".
    if coalesce(p_valor ->> 'nota', '') <> '' and (
      char_length(p_valor ->> 'nota') > 12
      or p_valor ->> 'nota' !~*
        '^([0-9]+([.,][0-9]+)?( ?/ ?[0-9]+([.,][0-9]+)?| ?%)|[a-f][+-]?)$'
    ) then
      raise exception 'invalida';
    end if;
    return jsonb_strip_nulls(jsonb_build_object(
      'fonte', privado.texto_entre(p_valor ->> 'fonte', 2, 80),
      'url', privado.endereco_https(p_valor ->> 'url'),
      'nota', case when coalesce(p_valor ->> 'nota', '') <> ''
        then p_valor ->> 'nota' end));
  when 'trilha' then
    if coalesce(p_valor ->> 'trilhaId', '') !~ '^[a-z0-9-]{1,60}$' then
      raise exception 'invalida';
    end if;
    return jsonb_build_object('trilhaId', p_valor ->> 'trilhaId',
      'trilha', privado.texto_entre(p_valor ->> 'trilha', 1, 60));
  when 'disco_data', 'artista_inicio' then
    return jsonb_build_object(
      'data', privado.data_parcial(p_valor ->> 'data'));
  when 'artista_origem', 'artista_genero' then
    return jsonb_build_object(
      'nome', privado.texto_entre(p_valor ->> 'nome', 2, 60));
  when 'artista_bio' then
    return jsonb_build_object(
      'texto', privado.paragrafos(p_valor ->> 'texto', 80, 1500));
  when 'artista_foto' then
    -- De quem a tirou, que deixa usar, ou com licença livre, com a página que
    -- a diz.
    if coalesce(p_valor ->> 'origem', '') not in ('propria', 'livre') then
      raise exception 'invalida';
    end if;
    return jsonb_strip_nulls(jsonb_build_object(
      'origem', p_valor ->> 'origem',
      'credito', privado.texto_entre(p_valor ->> 'credito', 2, 80),
      'url', case when p_valor ->> 'origem' = 'livre'
        then privado.endereco_https(p_valor ->> 'url') end));
  else
    raise exception 'invalida';
  end case;
end;
$$;

revoke all on function privado.texto_entre(text, int, int),
  privado.endereco_https(text), privado.data_parcial(text),
  privado.paragrafos(text, int, int), privado.valor_da_correcao(text, jsonb)
  from public, anon, authenticated;

-- Sugerir. A crítica e a foto com licença livre são a própria prova; a foto de
-- quem a tirou não tem uma, e vale a declaração; nos outros, o link vem à
-- parte. A foto chega em base64, já diminuída pelo app.
drop function if exists
  public.sugerir_correcao(text, text, jsonb, text, jsonb, text, text);
create or replace function public.sugerir_correcao(
  p_ambiente text, p_album_id text, p_retrato jsonb, p_campo text,
  p_valor jsonb, p_prova text, p_comentario text default null,
  p_artista_id text default null, p_foto text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  limpo jsonb;
  nova uuid;
  jpeg bytea;
begin
  if uid is null then
    raise exception 'sem_sessao';
  end if;
  if not exists (select 1 from public.perfis where user_id = uid) then
    raise exception 'sem_perfil';
  end if;
  -- Uma por vez por pessoa: dois pedidos juntos não furam o limite.
  perform pg_advisory_xact_lock(hashtextextended('correcoes' || uid, 0));
  if (select count(*) from public.correcoes
    where quem = uid and ambiente = p_ambiente and estado = 'pendente') >= 50
  then
    raise exception 'limite';
  end if;
  limpo := privado.valor_da_correcao(p_campo, p_valor);
  -- O artista vem com o que é dele, e só com isso. A data só se diz aqui num
  -- disco da loja (decisão 0080): as outras se corrigem na fonte.
  if (p_campo like 'artista\_%' and p_artista_id is distinct from p_album_id)
    or (p_campo = 'disco_data' and (p_artista_id is null
      or p_album_id !~ '^a991e000-0001-'))
    or (p_campo !~ '^(artista_|disco_data$)' and p_artista_id is not null)
    or (p_campo = 'artista_foto') <> (p_foto is not null)
  then
    raise exception 'invalida';
  end if;
  if p_foto is not null then
    if char_length(p_foto) > 700000 then
      raise exception 'invalida';
    end if;
    jpeg := decode(p_foto, 'base64');
    if substr(jpeg, 1, 3) <> '\xffd8ff'::bytea then
      raise exception 'invalida';
    end if;
  end if;
  insert into public.correcoes
    (ambiente, quem, album_id, artista_id, retrato, campo, chave, valor, prova,
      comentario)
  values (
    p_ambiente, uid, p_album_id, p_artista_id,
    jsonb_build_object(
      'titulo', privado.texto_entre(p_retrato ->> 'titulo', 1, 300),
      'artista', privado.texto_entre(p_retrato ->> 'artista', 1, 300)),
    p_campo,
    case p_campo
      when 'spotify' then limpo ->> 'edicaoId'
      when 'critica' then limpo ->> 'url'
      when 'trilha' then limpo ->> 'trilhaId'
      else ''
    end,
    limpo,
    case when p_campo in ('critica', 'artista_foto')
      then coalesce(limpo ->> 'url', '')
      else privado.endereco_https(p_prova) end,
    nullif(trim(p_comentario), '')
  )
  returning id into nova;
  if jpeg is not null then
    insert into public.fotos_de_artistas values (nova, jpeg);
  end if;
  return nova;
exception
  when unique_violation then
    raise exception 'repetida';
  when check_violation or not_null_violation or invalid_parameter_value then
    raise exception 'invalida';
end;
$$;

-- Quem sugeriu desiste enquanto ninguém decidiu.
create or replace function public.retirar_correcao(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.correcoes
  where id = p_id and quem = auth.uid() and estado = 'pendente';
  if not found then
    raise exception 'ja_decidida';
  end if;
end;
$$;

create or replace function public.decidir_correcao(
  p_id uuid, p_aceitar boolean, p_motivo text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  c public.correcoes;
begin
  select * into c from public.correcoes where id = p_id for update;
  if privado.papel_de(uid, c.ambiente) is null then
    raise exception 'sem_permissao';
  end if;
  if c.estado <> 'pendente' then
    raise exception 'ja_decidida';
  end if;
  if c.quem is not distinct from uid then
    raise exception 'propria';
  end if;
  if not coalesce(p_aceitar, false) and coalesce(trim(p_motivo), '') = '' then
    raise exception 'sem_motivo';
  end if;
  update public.correcoes
  set estado = case when p_aceitar then 'aceita' else 'recusada' end,
    motivo = nullif(trim(p_motivo), ''),
    decidida_por = uid,
    decidida_em = clock_timestamp()
  where id = p_id;
  if not p_aceitar then
    delete from public.fotos_de_artistas where correcao_id = p_id;
  end if;
end;
$$;

-- Desfazer traz de volta a correção anterior do mesmo campo, se havia uma.
create or replace function public.desfazer_correcao(p_id uuid, p_motivo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  c public.correcoes;
begin
  select * into c from public.correcoes where id = p_id for update;
  if privado.papel_de(uid, c.ambiente) is null then
    raise exception 'sem_permissao';
  end if;
  if c.estado <> 'aceita' then
    raise exception 'ja_decidida';
  end if;
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'sem_motivo';
  end if;
  update public.correcoes
  set estado = 'desfeita', motivo = trim(p_motivo), decidida_por = uid,
    decidida_em = clock_timestamp()
  where id = p_id;
  delete from public.fotos_de_artistas where correcao_id = p_id;
end;
$$;

-- A foto em base64: a aceita, para todos; as outras, para quem a enviou e para
-- os adms.
create or replace function public.foto_da_correcao(p_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select translate(encode(f.jpeg, 'base64'), E'\n', '')
  from public.fotos_de_artistas f
  join public.correcoes c on c.id = f.correcao_id
  where f.correcao_id = p_id and (
    c.estado = 'aceita' or c.quem = auth.uid()
    or privado.papel_de(auth.uid(), c.ambiente) is not null
  );
$$;
revoke all on function public.foto_da_correcao(uuid) from public;
grant execute on function public.foto_da_correcao(uuid) to anon, authenticated;

-- O que vale agora, para todos, até sem conta. O @ de quem sugeriu só aparece
-- para quem entrou, como o resto da comunidade.
drop view if exists public.correcoes_aceitas;
create view public.correcoes_aceitas as
select distinct on (c.ambiente, c.album_id, c.campo, c.chave)
  c.id,
  c.ambiente,
  c.album_id,
  c.campo,
  c.valor,
  c.decidida_em,
  case when auth.uid() is not null then p.arroba end as arroba
from public.correcoes c
left join public.perfis p on p.user_id = c.quem
where c.estado = 'aceita'
order by c.ambiente, c.album_id, c.campo, c.chave, c.decidida_em desc, c.id;

drop view if exists public.minhas_correcoes;
create view public.minhas_correcoes as
select c.id, c.ambiente, c.album_id, c.artista_id, c.retrato, c.campo,
  c.valor, c.prova,
  c.comentario, c.estado, c.motivo, c.criada_em, c.decidida_em
from public.correcoes c
where c.quem = auth.uid();

-- A fila e as já decididas, só para quem é adm naquele ambiente.
drop view if exists public.fila_de_correcoes;
create view public.fila_de_correcoes as
select c.id, c.ambiente, c.album_id, c.artista_id, c.retrato, c.campo,
  c.valor, c.prova,
  c.comentario, c.estado, c.motivo, c.criada_em, c.decidida_em,
  c.quem is not distinct from auth.uid() as minha,
  p.arroba,
  d.arroba as decidida_por
from public.correcoes c
join public.papeis eu on eu.user_id = auth.uid() and eu.ambiente = c.ambiente
left join public.perfis p on p.user_id = c.quem
left join public.perfis d on d.user_id = c.decidida_por
where c.quem is not null or c.estado <> 'pendente';

-- O Supabase dá todos os direitos numa view nova; numa view simples, isso
-- deixaria gravar na tabela por ela.
revoke all on public.correcoes_aceitas, public.minhas_correcoes,
  public.fila_de_correcoes from anon, authenticated;
grant select on public.correcoes_aceitas to anon, authenticated;
grant select on public.minhas_correcoes, public.fila_de_correcoes
  to authenticated;

-- O meu lugar nas correções e o que espera por mim.
create or replace function public.eu_nas_correcoes(p_ambiente text)
returns table (
  papel text, aceitas int, pediu boolean, pode_pedir boolean,
  na_fila int, pedidos int, denuncias int
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  papel := privado.papel_de(uid, p_ambiente);
  select count(*) into aceitas from public.correcoes c
  where c.quem = uid and c.ambiente = p_ambiente and c.estado = 'aceita';
  pediu := exists (select 1 from public.pedidos_de_adm x
    where x.user_id = uid and x.ambiente = p_ambiente
      and x.estado = 'pendente');
  pode_pedir := papel is null and not pediu and aceitas >= 5
    and not exists (select 1 from public.pedidos_de_adm x
      where x.user_id = uid and x.ambiente = p_ambiente
        and x.estado = 'recusado'
        and x.decidido_em > now() - interval '30 days');
  na_fila := 0;
  pedidos := 0;
  denuncias := 0;
  if papel is not null then
    select count(*) into na_fila from public.correcoes c
    where c.ambiente = p_ambiente and c.estado = 'pendente' and c.quem <> uid;
  end if;
  if papel = 'dono' then
    select count(*) into pedidos from public.pedidos_de_adm x
    where x.ambiente = p_ambiente and x.estado = 'pendente';
    select count(*) into denuncias from privado.denunciadas(p_ambiente);
  end if;
  return next;
end;
$$;

create or replace function public.pedir_para_ser_adm(p_ambiente text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select e.pode_pedir from public.eu_nas_correcoes(p_ambiente) e) then
    raise exception 'sem_permissao';
  end if;
  insert into public.pedidos_de_adm (user_id, ambiente)
  values (auth.uid(), p_ambiente)
  on conflict do nothing;
end;
$$;

-- Para a pessoa dona: os pedidos e os adms, cada um com o histórico.
create or replace function public.pessoas_das_correcoes(p_ambiente text)
returns table (
  user_id uuid, arroba text, nome text, foto text, pedido uuid,
  desde timestamptz, aceitas int, recusadas int, desfeitas int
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
  select p.user_id, p.arroba, p.nome, p.foto, q.pedido, q.desde,
    (count(c.id) filter (where c.estado = 'aceita'))::int,
    (count(c.id) filter (where c.estado = 'recusada'))::int,
    (count(c.id) filter (where c.estado = 'desfeita'))::int
  from (
    select x.user_id as quem, x.id as pedido, x.criado_em as desde
    from public.pedidos_de_adm x
    where x.ambiente = p_ambiente and x.estado = 'pendente'
    union all
    select a.user_id, null, a.desde from public.papeis a
    where a.ambiente = p_ambiente and a.papel = 'adm'
  ) q
  join public.perfis p on p.user_id = q.quem
  left join public.correcoes c
    on c.quem = q.quem and c.ambiente = p_ambiente
  group by p.user_id, p.arroba, p.nome, p.foto, q.pedido, q.desde
  order by q.desde;
end;
$$;

create or replace function public.decidir_pedido_de_adm(
  p_id uuid, p_aceitar boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  x public.pedidos_de_adm;
begin
  select * into x from public.pedidos_de_adm where id = p_id for update;
  if privado.papel_de(auth.uid(), x.ambiente) is distinct from 'dono' then
    raise exception 'sem_permissao';
  end if;
  if x.estado <> 'pendente' then
    raise exception 'ja_decidida';
  end if;
  update public.pedidos_de_adm
  set estado = case when p_aceitar then 'aceito' else 'recusado' end,
    decidido_em = now()
  where id = p_id;
  if p_aceitar then
    insert into public.papeis (user_id, ambiente, papel)
    values (x.user_id, x.ambiente, 'adm')
    on conflict do nothing;
  end if;
end;
$$;

create or replace function public.retirar_adm(p_pessoa uuid, p_ambiente text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if privado.papel_de(auth.uid(), p_ambiente) is distinct from 'dono' then
    raise exception 'sem_permissao';
  end if;
  delete from public.papeis
  where user_id = p_pessoa and ambiente = p_ambiente and papel = 'adm';
end;
$$;

-- As publicações denunciadas, sem dizer quem denunciou.
create or replace function public.denuncias_abertas(p_ambiente text)
returns table (
  publicacao_id uuid, tipo text, arroba text, nome text, foto text,
  dados jsonb, itens jsonb, motivos jsonb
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
  select d.id, d.tipo, pf.arroba, pf.nome, pf.foto, d.dados,
    (select coalesce(jsonb_agg(i.dados order by i.dados ->> 'criadoEm'),
        '[]'::jsonb)
      from public.registros i
      where i.user_id = d.autor and i.ambiente = p_ambiente
        and i.tabela = 'itensLista' and not i.excluido
        and i.dados ->> 'listaId' = d.origem_id),
    d.motivos
  from privado.denunciadas(p_ambiente) d
  join public.perfis pf on pf.user_id = d.autor
  order by d.primeira;
end;
$$;

create or replace function public.decidir_denuncia(
  p_publicacao uuid, p_tirar boolean, p_motivo text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.publicacoes;
begin
  select * into p from public.publicacoes where id = p_publicacao for update;
  if privado.papel_de(auth.uid(), p.ambiente) is distinct from 'dono' then
    raise exception 'sem_permissao';
  end if;
  if not coalesce(p_tirar, false) then
    update public.denuncias set resolvida_em = now()
    where autor = p.user_id and ambiente = p.ambiente and tipo = p.tipo
      and origem_id = p.origem_id and resolvida_em is null;
    return;
  end if;
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'sem_motivo';
  end if;
  insert into public.publicacoes_retiradas
    (user_id, ambiente, tipo, origem_id, motivo)
  values (p.user_id, p.ambiente, p.tipo, p.origem_id, trim(p_motivo))
  on conflict (user_id, ambiente, tipo, origem_id)
    do update set motivo = excluded.motivo, retirada_em = now();
  update public.denuncias set resolvida_em = now()
  where autor = p.user_id and ambiente = p.ambiente and tipo = p.tipo
    and origem_id = p.origem_id and resolvida_em is null;
  -- As curtidas vão junto (on delete cascade).
  delete from public.publicacoes where id = p_publicacao;
end;
$$;

create or replace function public.ao_publicar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  por_que text;
begin
  select x.motivo into por_que from public.publicacoes_retiradas x
  where x.user_id = new.user_id and x.user_id = auth.uid()
    and x.ambiente = new.ambiente
    and x.tipo = new.tipo and x.origem_id = new.origem_id;
  if found then
    -- O app mostra o motivo a quem publicou.
    raise exception 'publicacao_retirada: %', por_que;
  end if;
  return new;
end;
$$;
drop trigger if exists ao_publicar on public.publicacoes;
create trigger ao_publicar before insert on public.publicacoes
  for each row execute function public.ao_publicar();

-- Os avisos de quem teve algo retirado: o próprio dono lê, com o motivo.
drop policy if exists "dono lê" on public.publicacoes_retiradas;
create policy "dono lê" on public.publicacoes_retiradas
  for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.publicacoes_retiradas to authenticated;

revoke execute on function
  public.sugerir_correcao(
    text, text, jsonb, text, jsonb, text, text, text, text),
  public.retirar_correcao(uuid),
  public.decidir_correcao(uuid, boolean, text),
  public.desfazer_correcao(uuid, text),
  public.eu_nas_correcoes(text),
  public.pedir_para_ser_adm(text),
  public.pessoas_das_correcoes(text),
  public.decidir_pedido_de_adm(uuid, boolean),
  public.retirar_adm(uuid, text),
  public.denuncias_abertas(text),
  public.decidir_denuncia(uuid, boolean, text),
  public.ao_publicar(),
  public.ao_denunciar()
  from public, anon, authenticated;
grant execute on function
  public.sugerir_correcao(
    text, text, jsonb, text, jsonb, text, text, text, text),
  public.retirar_correcao(uuid),
  public.decidir_correcao(uuid, boolean, text),
  public.desfazer_correcao(uuid, text),
  public.eu_nas_correcoes(text),
  public.pedir_para_ser_adm(text),
  public.pessoas_das_correcoes(text),
  public.decidir_pedido_de_adm(uuid, boolean),
  public.retirar_adm(uuid, text),
  public.denuncias_abertas(text),
  public.decidir_denuncia(uuid, boolean, text)
  to authenticated;

-- Apagar a conta, agora com as correções (substitui a de comunidade.sql; o
-- conversar.sql traz uma cópia igual, para quem rodou esta antes dele). As
-- aceitas ficam, sem o nome e sem o comentário; o resto sai, e a foto que a
-- própria pessoa tirou também.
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
