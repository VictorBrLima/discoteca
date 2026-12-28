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

select teste.entrar(3);
insert into public.bloqueios (bloqueado) values (teste.id(2));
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
