-- Quem vê cada publicação e os cinco discos (decisão 0065), depois de
-- correcoes.sql, que cria as funções de teste e as pessoas. Roda de novo:
-- começa limpando o que usa.
\set ON_ERROR_STOP on
set client_min_messages = warning;
reset role;

create or replace function teste.ve(n int, quantas int, o_que text)
returns void language plpgsql as $$
begin
  perform teste.entrar(n);
  perform teste.igual(o_que,
    (select count(*)::int from public.publicacoes_visiveis
      where ambiente = 'dev'), quantas);
end $$;
create or replace function teste.cinco(n int, esperado text, o_que text)
returns void language plpgsql as $$
begin
  perform teste.entrar(n);
  perform teste.igual(o_que,
    (select coalesce(string_agg(d ->> 'titulo', ',' order by i), '')
      from jsonb_array_elements(public.cinco_discos(teste.id(2), 'dev'))
        with ordinality as x(d, i)), esperado);
end $$;
grant execute on all functions in schema teste to anon, authenticated;

delete from public.publicacoes where ambiente = 'dev';
delete from public.registros where ambiente = 'dev';
delete from public.seguindo where ambiente = 'dev';
delete from public.bloqueios;

-- O teste das correções termina apagando contas: todas de volta.
insert into auth.users select teste.id(n) from generate_series(1, 3) n
  on conflict do nothing;
insert into public.perfis (user_id, arroba) values
  (teste.id(1), 'dona'), (teste.id(2), 'ana'), (teste.id(3), 'bia')
  on conflict do nothing;

-- A Ana (2): uma resenha, uma lista de discos, os cinco discos.
insert into public.registros
  (user_id, ambiente, tabela, chave, dados, alterado_em)
values
  (teste.id(2), 'dev', 'escutas', 'e1', jsonb_build_object(
    'albumId', teste.disco(1), 'nota', 4, 'resenha', 'Boa.',
    'retrato', jsonb_build_object('albumId', teste.disco(1),
      'titulo', 'Um', 'artista', 'Alguém')), now()),
  (teste.id(2), 'dev', 'escutas', 'e2', jsonb_build_object(
    'albumId', teste.disco(2),
    'retrato', jsonb_build_object('albumId', teste.disco(2),
      'titulo', 'Dois', 'artista', 'Alguém')), now()),
  (teste.id(2), 'dev', 'listas', 'l1',
    '{"nome":"Viagem","discos":[{"titulo":"Dois"}]}', now()),
  -- O disco 9 não tem escuta: não aparece.
  (teste.id(2), 'dev', 'configuracoes', 'vitrine', jsonb_build_object(
    'chave', 'vitrine', 'valor', jsonb_build_array(
      teste.disco(2), teste.disco(9), teste.disco(1))), now());

set role authenticated;
select teste.entrar(2);
insert into public.publicacoes (tipo, origem_id, ambiente)
  values ('resenha', 'e1', 'dev');
insert into public.publicacoes (tipo, origem_id, ambiente, visibilidade)
  values ('lista', 'l1', 'dev', 'seguidos');
select teste.recusa('visibilidade desconhecida',
  $$insert into public.publicacoes (tipo, origem_id, ambiente, visibilidade)
    values ('lista', 'l2', 'dev', 'amigos')$$, 'visibilidade_check');

select teste.ve(2, 2, 'o autor vê as duas');
select teste.ve(3, 1, 'quem a Ana não segue vê só a de todos');
-- Seguir a Ana não abre nada: vale quem ela segue.
insert into public.seguindo (seguido, ambiente) values (teste.id(2), 'dev');
select teste.ve(3, 1, 'seguir o autor não basta');
select teste.entrar(2);
insert into public.seguindo (seguido, ambiente) values (teste.id(3), 'dev');
select teste.ve(3, 2, 'quem a Ana segue vê as duas');
select teste.igual('a lista leva os discos',
  (select dados -> 'discos' -> 0 ->> 'titulo' from public.publicacoes_visiveis
    where tipo = 'lista' and ambiente = 'dev'), 'Dois');
select teste.ve(1, 1, 'os outros continuam sem ver');
select teste.ve(0, 0, 'sem sessão, nada');

-- Curtir segue a mesma regra.
reset role;
select set_config('teste.lista', (select id::text from public.publicacoes
  where ambiente = 'dev' and tipo = 'lista'), false);
set role authenticated;
select teste.entrar(1);
select teste.recusa('não se curte o que não se vê',
  $$insert into public.curtidas (publicacao_id)
    values (current_setting('teste.lista')::uuid)$$, 'row-level security');
select teste.entrar(3);
insert into public.curtidas (publicacao_id)
  values (current_setting('teste.lista')::uuid);

-- Só o dono muda quem vê, e nada além disso.
update public.publicacoes set visibilidade = 'todos' where ambiente = 'dev';
select teste.ve(1, 1, 'outra pessoa não abre a lista da Ana');
select teste.entrar(2);
select teste.recusa('a data da publicação não muda',
  $$update public.publicacoes set publicado_em = now()$$, 'permission denied');
update public.publicacoes set visibilidade = 'seguidos'
  where ambiente = 'dev' and tipo = 'resenha';
select teste.ve(1, 0, 'a resenha fechou para quem ela não segue');

-- A média do disco não conta a resenha restrita.
reset role;
select public.recalcular_numeros();
select teste.igual('a resenha restrita fica fora dos números',
  (select count(*)::int from public.numeros_dos_discos
    where ambiente = 'dev'), 0);
set role authenticated;
select teste.entrar(2);
update public.publicacoes set visibilidade = 'todos'
  where ambiente = 'dev' and tipo = 'resenha';
reset role;
select public.recalcular_numeros();
select teste.igual('a de todos conta',
  (select resenhas from public.numeros_dos_discos
    where ambiente = 'dev'), 1);
set role authenticated;
select teste.entrar(2);
update public.publicacoes set visibilidade = 'seguidos'
  where ambiente = 'dev' and tipo = 'resenha';
select teste.igual('fechada, sai dos números na hora',
  (select count(*)::int from public.numeros_dos_discos
    where ambiente = 'dev'), 0);

-- Os cinco discos: só com a escolha de mostrar.
select teste.cinco(2, '', 'sem escolher, nem a própria pessoa vê');
select teste.cinco(3, '', 'sem escolher, ninguém vê');
reset role;
insert into public.registros
  (user_id, ambiente, tabela, chave, dados, alterado_em)
values (teste.id(2), 'dev', 'configuracoes', 'vitrinePublica',
  '{"chave":"vitrinePublica","valor":"seguidos"}', now());
set role authenticated;
select teste.cinco(2, 'Dois,Um', 'a própria pessoa vê, na ordem dela');
select teste.cinco(3, 'Dois,Um', 'quem ela segue vê');
select teste.cinco(1, '', 'os outros não');
reset role;
update public.registros set dados = '{"valor":"todos"}'
  where chave = 'vitrinePublica';
set role authenticated;
select teste.cinco(1, 'Dois,Um', 'com todos, qualquer conta vê');
select teste.cinco(0, '', 'sem sessão, não');
select teste.entrar(1);
insert into public.bloqueios (bloqueado) values (teste.id(2));
select teste.cinco(1, '', 'com bloqueio, não');
reset role;
update public.registros set dados = '{"valor":"qualquer"}'
  where chave = 'vitrinePublica';
set role authenticated;
select teste.cinco(2, '', 'um valor desconhecido não mostra a ninguém');
reset role;
update public.registros set dados = null, excluido = true
  where chave = 'vitrinePublica';
set role authenticated;
select teste.cinco(3, '', 'apagada a escolha, ninguém vê');
set role anon;
select teste.recusa('sem conta não chama',
  $$select public.cinco_discos(teste.id(2), 'dev')$$, 'permission denied');
reset role;
