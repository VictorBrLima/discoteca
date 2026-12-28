-- O link das jornadas criadas pelas pessoas (decisão 0107), depois de
-- perfil-e-listas.sql, que cria as pessoas. Roda de novo: começa limpando.
\set ON_ERROR_STOP on
set client_min_messages = warning;
reset role;

delete from public.publicacoes where ambiente = 'dev';
delete from public.registros where ambiente = 'dev';
delete from public.seguindo where ambiente = 'dev';
delete from public.bloqueios;
select teste.igual('apagar o registro leva o link',
  (select count(*)::int from public.jornadas_compartilhadas), 0);

-- O que a pessoa n vê no link da jornada da Ana (2): '' nada, 'restrita', ou o
-- nome. Por fora das permissões, só para achar o código.
create or replace function teste.codigo() returns text
language sql security definer set search_path = '' as $$
  select codigo from public.jornadas_compartilhadas where origem_id = 'j1'
$$;
create or replace function teste.abre(n int, esperado text, o_que text)
returns void language plpgsql as $$
declare
  j jsonb;
begin
  perform teste.entrar(n);
  j := public.jornada_do_link(teste.codigo(), 'dev');
  perform teste.igual(o_que, case when j is null then ''
    when j ? 'restrita' then 'restrita' else j -> 'jornada' ->> 'nome' end,
    esperado);
end $$;
grant execute on all functions in schema teste to anon, authenticated;

insert into auth.users (id) values (teste.id(1)), (teste.id(2)), (teste.id(3))
  on conflict do nothing;
insert into public.perfis (user_id, arroba) values
  (teste.id(1), 'dona'), (teste.id(2), 'ana'), (teste.id(3), 'bia')
  on conflict do nothing;
insert into public.registros
  (user_id, ambiente, tabela, chave, dados, alterado_em)
values
  (teste.id(2), 'dev', 'jornadasProprias', 'j1', jsonb_build_object(
    'id', 'j1', 'nome', 'Rap', 'ordem', 'propria', 'segredo', 'x',
    'discos', jsonb_build_array(jsonb_build_object(
      'albumId', teste.disco(1), 'titulo', 'AmarElo'))), now()),
  (teste.id(2), 'dev', 'jornadasProprias', 'j2',
    '{"nome":"De outra pessoa","de":{"codigo":"c","autor":"Bia"}}', now()),
  (teste.id(2), 'dev', 'escutas', 'e1', jsonb_build_object(
    'albumId', teste.disco(1), 'nota', 5), now());

set role authenticated;
select teste.entrar(2);
select teste.igual('sem link, antes de compartilhar',
  public.link_da_jornada('j1', 'dev'), null::jsonb);
select teste.recusa('a de outra pessoa não se compartilha como minha',
  $$select public.compartilhar_jornada('j2', 'dev', 'link')$$, 'sem_jornada');
select teste.recusa('só as opções que existem',
  $$select public.compartilhar_jornada('j1', 'dev', 'marte')$$, 'quem_check');
select teste.recusa('a tabela não se lê direto',
  $$select * from public.jornadas_compartilhadas$$, 'permission denied');
select teste.entrar(3);
select teste.recusa('ninguém compartilha a jornada dos outros',
  $$select public.compartilhar_jornada('j1', 'dev', 'link')$$, 'sem_jornada');

select teste.entrar(2);
select public.compartilhar_jornada('j1', 'dev', 'link');
select teste.abre(3, 'Rap', 'com conta, pelo link');
select teste.igual('quem recebe não leva o id do registro',
  public.jornada_do_link(teste.codigo(), 'dev') -> 'origem', 'null'::jsonb);
select teste.igual('nem um campo a mais',
  (public.jornada_do_link(teste.codigo(), 'dev') -> 'jornada') ? 'segredo',
  false);
select teste.igual('o @, sem um nome',
  public.jornada_do_link(teste.codigo(), 'dev') ->> 'autor', '@ana');
select teste.igual('noutro ambiente, não abre',
  public.jornada_do_link(teste.codigo(), 'qa'), null::jsonb);
select teste.entrar(2);
select teste.igual('quem criou volta à sua',
  public.jornada_do_link(teste.codigo(), 'dev') ->> 'origem', 'j1');
set role anon;
select teste.abre(0, 'Rap', 'sem conta, pelo link');
select teste.igual('a nota que não foi publicada não se anuncia',
  public.jornada_do_link(teste.codigo(), 'dev') -> 'temNotas', 'false'::jsonb);
select teste.recusa('sem conta não compartilha',
  $$select public.compartilhar_jornada('j1', 'dev', 'link')$$,
  'permission denied');

set role authenticated;
select teste.entrar(2);
insert into public.publicacoes (tipo, origem_id, ambiente, visibilidade)
values ('resenha', 'e1', 'dev', 'todos');
set role anon;
select teste.entrar(0);
select teste.igual('a publicada, sim',
  public.jornada_do_link(teste.codigo(), 'dev') -> 'temNotas', 'true'::jsonb);

set role authenticated;
select teste.entrar(2);
select set_config('teste.codigo', teste.codigo(), false);
select public.compartilhar_jornada('j1', 'dev', 'seguidos');
insert into public.seguindo (seguido, ambiente) values (teste.id(1), 'dev');
select teste.abre(1, 'Rap', 'quem a Ana segue abre');
select teste.abre(3, 'restrita', 'quem ela não segue, não');
set role anon;
select teste.abre(0, 'restrita', 'nem quem está sem conta');

set role authenticated;
select teste.entrar(2);
select public.compartilhar_jornada('j1', 'dev', 'so-eu');
select teste.abre(1, '', 'fechada, não existe para os outros');
select teste.abre(2, 'Rap', 'mas abre para quem criou');
select public.compartilhar_jornada('j1', 'dev', 'link');
select teste.igual('reaberta, o link é o mesmo',
  teste.codigo(), current_setting('teste.codigo'));

-- Público geral: na busca e na página do artista, com e sem conta.
reset role;
create or replace function teste.acha(n int, texto text, esperado int, o_que text)
returns void language plpgsql as $$
begin
  perform teste.entrar(n);
  perform teste.igual(o_que,
    (select count(*)::int from public.buscar_jornadas(texto, 'dev')), esperado);
end $$;
grant execute on all functions in schema teste to anon, authenticated;
update public.registros set dados = dados || jsonb_build_object(
    'descricao', 'Para entrar no gênero', 'discos', jsonb_build_array(
      jsonb_build_object('albumId', teste.disco(1), 'titulo', 'AmarElo',
        'artista', 'Émicida', 'artistaId', 'a1', 'motivo', 'Fácil.'),
      jsonb_build_object('albumId', teste.disco(2), 'titulo', 'Nó',
        'artista', 'Criolo', 'artistaId', 'a2')))
  where chave = 'j1' and ambiente = 'dev';
set role authenticated;
select teste.acha(3, 'rap', 0, 'só pelo link, fora da busca');
select teste.entrar(2);
select public.compartilhar_jornada('j1', 'dev', 'publico');
select teste.acha(3, 'rap', 1, 'para todos, pelo nome');
select teste.acha(3, 'emicida', 1, 'por um artista, sem o acento');
select teste.acha(3, 'genero', 1, 'pelo texto');
select teste.acha(3, 'samba', 0, 'só o que responde');
select teste.acha(3, 'r', 0, 'com uma letra, nada');
select teste.acha(2, 'rap', 0, 'a minha não vem do servidor');
select teste.entrar(3);
select teste.igual('na página do artista, sem os motivos',
  (select jsonb_agg(j -> 'jornada' -> 'discos' -> 0 ? 'motivo')
    from public.jornadas_do_artista('a1', 'dev') j), '[false]'::jsonb);
select teste.igual('na de outro artista, não',
  (select count(*)::int from public.jornadas_do_artista('a9', 'dev')), 0);
select teste.igual('com conta, o perfil de quem criou',
  public.jornada_do_link(teste.codigo(), 'dev') ->> 'arroba', 'ana');
-- Um registro torto de alguém não derruba a lista de todos.
reset role;
update public.registros
  set dados = jsonb_set(dados, '{discos,2}', '1') where chave = 'j1'
  and ambiente = 'dev';
set role authenticated;
select teste.acha(3, 'rap', 1, 'um disco torto fica de fora');
select teste.igual('e só ele',
  (select jsonb_array_length(j -> 'jornada' -> 'discos')
    from public.jornadas_do_artista('a1', 'dev') j), 2);
reset role;
update public.registros set dados = dados #- '{discos,2}'
  where chave = 'j1' and ambiente = 'dev';
set role anon;
select teste.acha(0, 'rap', 1, 'sem conta também');
select teste.igual('sem conta, sem o perfil',
  public.jornada_do_link(teste.codigo(), 'dev') -> 'arroba', 'null'::jsonb);
select teste.recusa('sem conta não denuncia',
  $$select public.denunciar_jornada(teste.codigo(), 'dev', 'spam')$$,
  'permission denied');

-- As denúncias: manter, denunciar de novo só se mudou, e tirar do ar.
reset role;
insert into public.papeis (user_id, ambiente, papel)
  values (teste.id(1), 'dev', 'dono') on conflict do nothing;
set role authenticated;
create or replace function pg_temp.denunciadas() returns int
language sql as $$
  select count(*)::int from public.jornadas_denunciadas('dev') $$;
select teste.entrar(2);
select teste.recusa('ninguém denuncia a sua',
  $$select public.denunciar_jornada(teste.codigo(), 'dev', 'spam')$$,
  'nao_existe');
select teste.recusa('só a pessoa dona lê as denúncias',
  $$select public.jornadas_denunciadas('dev')$$, 'sem_permissao');
select teste.recusa('e só ela decide',
  $$select public.decidir_jornada(teste.codigo(), 'dev', 'x')$$,
  'sem_permissao');
select teste.entrar(3);
select public.denunciar_jornada(teste.codigo(), 'dev', 'outro', ' Copiada ');
select teste.entrar(1);
select teste.igual('a denúncia chega, sem dizer de quem',
  (select j -> 'motivos' from public.jornadas_denunciadas('dev') j),
  '[{"motivo":"outro","detalhe":"Copiada"}]'::jsonb);
select public.decidir_jornada(teste.codigo(), 'dev');
select teste.igual('mantida, a denúncia se encerra', pg_temp.denunciadas(), 0);
select teste.entrar(3);
select public.denunciar_jornada(teste.codigo(), 'dev', 'spam');
select teste.entrar(1);
select teste.igual('sem mudança, não volta', pg_temp.denunciadas(), 0);
reset role;
update public.registros set sincronizado_em = clock_timestamp() + interval '1 s'
  where chave = 'j1' and ambiente = 'dev';
set role authenticated;
select teste.entrar(3);
select public.denunciar_jornada(teste.codigo(), 'dev', 'spam');
select teste.entrar(1);
select teste.igual('editada, volta', pg_temp.denunciadas(), 1);
select public.decidir_jornada(teste.codigo(), 'dev', ' Propaganda. ');
select teste.igual('tirada, sai da fila', pg_temp.denunciadas(), 0);
select teste.abre(3, '', 'fora do ar, ninguém mais abre');
select teste.acha(3, 'rap', 0, 'nem acha');
select teste.abre(2, 'Rap', 'quem criou ainda abre');
select teste.igual('e lê o motivo',
  public.link_da_jornada('j1', 'dev') ->> 'retirada', 'Propaganda.');
select teste.recusa('não se abre de novo',
  $$select public.compartilhar_jornada('j1', 'dev', 'link')$$,
  'jornada_retirada');
select public.compartilhar_jornada('j1', 'dev', 'so-eu');
reset role;
update public.jornadas_compartilhadas set retirada_motivo = null;
set role authenticated;
select teste.entrar(2);
select public.compartilhar_jornada('j1', 'dev', 'publico');

select teste.entrar(3);
insert into public.bloqueios (bloqueado) values (teste.id(2));
select teste.acha(3, 'rap', 0, 'com bloqueio, nem na busca');
select teste.abre(3, '', 'com bloqueio, nada');

reset role;
update public.registros set excluido = true, dados = null
  where chave = 'j1' and ambiente = 'dev';
set role anon;
select teste.abre(0, '', 'apagada a jornada, o link fecha');

set role authenticated;
select teste.entrar(2);
select public.apagar_conta('dev');
reset role;
select teste.igual('apagar os dados leva os links',
  (select count(*)::int from public.jornadas_compartilhadas), 0);
