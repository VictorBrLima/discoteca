-- As regras do catálogo (decisão 0077): quem visita só lê e pede; só o
-- servidor grava. Tudo é desfeito no fim.
begin;
delete from public.catalogo_fila;

do $$
declare
  artista uuid := '00000000-0000-4000-8000-00000000000a';
  disco1 uuid := '00000000-0000-4000-8000-000000000001';
  disco2 uuid := '00000000-0000-4000-8000-000000000002';
  caminho text := 'mbid-00000000-0000-4000-8000-000000000001/'
    || 'mbid-00000000-0000-4000-8000-000000000001-123';
  vez record;
  tela jsonb;
begin
  -- Sem conta: abre, e o que falta entra na fila uma vez só.
  set local role anon;
  assert public.abrir_catalogo('artista', artista) is null, 'ainda não há';
  assert public.abrir_catalogo('artista', artista) is null, 'nem na segunda';
  assert public.abrir_catalogo('outro', artista) is null, 'tipo inválido';
  begin
    perform 1 from public.catalogo;
    raise exception 'anon leu a tabela';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.catalogo_guardar('artista', artista, '{}', '[]', '{}', 0);
    raise exception 'anon gravou';
  exception when insufficient_privilege then null;
  end;
  begin
    perform privado.pedir_ao_catalogo('artista', array[artista], 0);
    raise exception 'anon usou a função privada';
  exception when insufficient_privilege then null;
  end;
  reset role;
  assert (select count(*) from public.catalogo_fila) = 1, 'uma linha na fila';

  -- O servidor pega, e ninguém mais pega o mesmo.
  set local role service_role;
  select * into vez from public.catalogo_pegar(array['artista', 'album']);
  assert vez.id = artista and vez.prioridade = 0, 'a vez do artista';
  assert not exists (select 1 from public.catalogo_pegar(array['artista'])),
    'reservado';
  perform public.catalogo_guardar(
    'artista', artista, '{"u": {"tipo": "artista", "dado": {"id": 1}}}',
    jsonb_build_array(
      jsonb_build_object('tipo', 'artista', 'id', artista,
        'nome', 'Nação Zumbi', 'busca', 'nacao zumbi', 'pais', 'BR'),
      jsonb_build_object('tipo', 'album', 'id', disco1, 'nome', 'Afrociberdelia',
        'busca', 'afrociberdelia', 'artista', 'Nação Zumbi', 'ano', 1996)
    ),
    array[disco1, disco2], 0);
  assert (select count(*) from public.catalogo_fila where tipo = 'album'
    and prioridade = 1) = 2, 'os discos entram na fila';
  assert (select count(*) from public.catalogo_fila where tipo = 'capa') = 2,
    'as capas também';
  select * into vez from public.catalogo_pegar(array['album']);
  assert vez.id = disco1, 'na ordem de lançamento';
  perform public.catalogo_falhou('album', disco1, false);
  assert (select tentar_em > now() and prioridade = 1
    from public.catalogo_fila where tipo = 'album' and id = disco1),
    'a falha espera';
  perform public.catalogo_guardar_capa(disco1, caminho);
  perform public.catalogo_guardar_capa(disco2, null);
  begin
    perform public.catalogo_guardar_capa(disco2, 'https://outro.site/x');
    raise exception 'aceitou um caminho qualquer';
  exception when check_violation then null;
  end;
  reset role;

  -- E quem visita recebe.
  set local role anon;
  assert public.abrir_catalogo('artista', artista) #>> '{respostas,u,dado,id}' = '1',
    'o pacote abre';
  tela := public.capas_do_catalogo(array[disco1, disco2, artista]);
  assert tela ->> disco1::text = caminho, 'a capa';
  assert tela ? disco2::text and tela ->> disco2::text is null, 'sem capa';
  assert not tela ? artista::text, 'ainda desconhecida';
  assert (select nome from public.buscar_no_catalogo('artista', 'zumbi'))
    = 'Nação Zumbi', 'acha pela segunda palavra';
  assert (select count(*) from public.buscar_no_catalogo('artista', 'umbi')) = 0,
    'não acha pelo meio da palavra';
  assert (select ano from public.buscar_no_catalogo('album', 'afro')) = 1996,
    'acha o disco';
  assert (select count(*) from public.buscar_no_catalogo('album', '%%')) = 0,
    'nada de curinga';
  reset role;
  assert (select count(*) from public.catalogo_fila
    where tipo = 'artista') = 0, 'o que é novo não volta à fila';

  -- Sem espaço, nada novo entra; o que já existe se renova.
  delete from public.catalogo_fila;
  insert into public.catalogo_fila (tipo, id, prioridade)
  values ('album', disco2, 0), ('artista', artista, 4);
  create or replace function privado.cabe_no_catalogo() returns boolean
    language sql stable security definer set search_path = '' as 'select false';
  select * into vez from public.catalogo_pegar(array['artista', 'album']);
  assert vez.id = artista, 'só a renovação';
  create or replace function privado.cabe_no_catalogo() returns boolean
    language sql stable security definer set search_path = '' as 'select true';

  -- Quem não existe sai da vez, pedir de novo não muda isso, e a faxina apaga.
  perform public.catalogo_falhou('album', disco2, true);
  perform privado.pedir_ao_catalogo('album', array[disco2], 0);
  assert (select desistiu and tentar_em > now() + interval '6 days'
    from public.catalogo_fila where id = disco2), 'desistiu';
  update public.catalogo_fila set tentar_em = now() where id = disco2;
  insert into public.catalogo_capas values
    ('00000000-0000-4000-8000-0000000000ff', null, now() - interval '8 days');
  update public.catalogo_capas set atualizado_em = now() - interval '8 days';
  perform privado.renovar_catalogo();
  assert not exists (select 1 from public.catalogo_fila where id = disco2),
    'a faxina tira quem desistiu';
  assert not exists (select 1 from public.catalogo_capas
    where album_id = '00000000-0000-4000-8000-0000000000ff'), 'e a capa inventada';
  assert exists (select 1 from public.catalogo_capas where album_id = disco1),
    'a de verdade fica';
  delete from public.catalogo_fila;

  -- O que envelhece volta.
  update public.catalogo set atualizado_em = now() - interval '8 days';
  perform privado.renovar_catalogo();
  assert (select prioridade from public.catalogo_fila where tipo = 'artista') = 4,
    'renovação no fim da fila';
  perform public.abrir_catalogo('artista', artista);
  assert (select prioridade from public.catalogo_fila where tipo = 'artista') = 1,
    'alguém abriu: sobe';
end
$$;
rollback;
