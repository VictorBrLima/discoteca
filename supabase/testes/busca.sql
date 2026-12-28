-- A busca nas listas publicadas (decisão 0103), depois de
-- perfil-e-listas.sql, que cria as pessoas. Roda de novo: começa limpando.
\set ON_ERROR_STOP on
set client_min_messages = warning;
reset role;

create or replace function teste.acha(
  n int, texto text, esperado text, o_que text)
returns void language plpgsql as $$
begin
  perform teste.entrar(n);
  perform teste.igual(o_que,
    (select coalesce(string_agg(l -> 'dados' ->> 'nome', ',' order by i), '')
      from public.buscar_listas(texto, 'dev') with ordinality as x(l, i)),
    esperado);
end $$;
grant execute on all functions in schema teste to anon, authenticated;

delete from public.publicacoes where ambiente = 'dev';
delete from public.registros where ambiente = 'dev';
delete from public.seguindo where ambiente = 'dev';
delete from public.bloqueios;

insert into public.registros
  (user_id, ambiente, tabela, chave, dados, alterado_em)
values
  (teste.id(2), 'dev', 'listas', 'b1', jsonb_build_object('nome', 'Emicida',
    'discos', '[]'::jsonb), now()),
  (teste.id(2), 'dev', 'listas', 'b2', jsonb_build_object(
    'nome', 'O melhor do rap', 'discos', jsonb_build_array(
      jsonb_build_object('titulo', 'AmarElo', 'artista', 'Emicida'))), now()),
  (teste.id(2), 'dev', 'listas', 'b3', '{"nome":"Para a estrada"}', now()),
  (teste.id(2), 'dev', 'itensLista', 'i1', jsonb_build_object('listaId', 'b3',
    'criadoEm', '1', 'retrato', jsonb_build_object('titulo', 'Não É Sério!',
      'album', jsonb_build_object('titulo', 'Tamo aí',
        'artista', 'Charlie Brown Jr.'))), now()),
  (teste.id(2), 'dev', 'listas', 'b4', '{"nome":"Emicida secreta"}', now()),
  (teste.id(2), 'dev', 'listas', 'b5', '{"nome":"Emicida guardada"}', now());

set role authenticated;
select teste.entrar(2);
insert into public.publicacoes (tipo, origem_id, ambiente, visibilidade)
values ('lista', 'b1', 'dev', 'todos'), ('lista', 'b2', 'dev', 'todos'),
  ('lista', 'b3', 'dev', 'todos'), ('lista', 'b4', 'dev', 'seguidos');

select teste.acha(1, 'emicida', 'Emicida,O melhor do rap',
  'o nome igual primeiro, depois quem tem o artista; a restrita e a que não foi publicada, não');
select teste.acha(1, 'amarelo', 'O melhor do rap', 'por um disco dela');
select teste.acha(1, 'nao e serio', 'Para a estrada', 'por uma música, sem acento');
select teste.acha(1, 'charlie brown jr', 'Para a estrada', 'pelo artista da música');
select teste.acha(1, 'estrada', 'Para a estrada', 'por uma palavra do nome');
select teste.acha(1, 'strada', '', 'do meio da palavra, não');
select teste.acha(1, 'e', '', 'uma letra só, não');
select teste.acha(1, '!!!', '', 'só pontuação, não');
select teste.acha(2, 'emicida', '', 'as da própria pessoa ficam de fora');
select teste.acha(0, 'emicida', '', 'sem sessão, nada');
select teste.entrar(1);
insert into public.bloqueios (bloqueado) values (teste.id(2));
select teste.acha(1, 'emicida', '', 'com bloqueio, nada');
set role anon;
select teste.recusa('sem conta não chama',
  $$select public.buscar_listas('emicida', 'dev')$$, 'permission denied');
reset role;
