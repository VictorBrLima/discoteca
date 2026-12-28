-- Os comentários por disco (decisão 0068), depois de correcoes.sql, que cria
-- as funções de teste e as pessoas. Roda de novo: começa limpando o que usa.
\set ON_ERROR_STOP on
set client_min_messages = warning;
reset role;

create or replace function teste.comentar(
  texto text, resposta uuid default null, disco int default 1,
  ambiente text default 'qa'
) returns uuid language sql as $$
  select public.comentar(ambiente, teste.disco(disco),
    '{"titulo":"Um disco","artista":"Alguém","nota":5}', texto, resposta)
$$;
create or replace function teste.ve_comentarios(n int, esperado text, o_que text)
returns void language plpgsql as $$
begin
  perform teste.entrar(n);
  perform teste.igual(o_que,
    (select coalesce(string_agg(coalesce(texto, '-'), ',' order by criado_em), '')
      from public.comentarios_visiveis where ambiente = 'qa'), esperado);
end $$;
create or replace function teste.avisos(n int, esperado text, o_que text)
returns void language plpgsql as $$
begin
  perform teste.entrar(n);
  perform teste.igual(o_que,
    (select coalesce(string_agg(tipo || ':' || coalesce(arroba, '-') || ':' || texto,
        ',' order by em), '')
      from public.avisos_da_conversa('qa')), esperado);
end $$;
grant execute on all functions in schema teste to anon, authenticated;

delete from public.comentarios;
delete from public.comentarios_retirados;
delete from public.bloqueios;
insert into auth.users select teste.id(n) from generate_series(1, 4) n
  on conflict do nothing;
insert into public.perfis (user_id, arroba) values
  (teste.id(1), 'dona'), (teste.id(2), 'ana'), (teste.id(3), 'bia')
  on conflict do nothing;

set role anon;
select teste.recusa('sem conta não lê',
  'select * from public.comentarios_visiveis', 'permission denied');
select teste.recusa('sem conta não comenta', $$select public.comentar(
  'qa', teste.disco(1), '{}', 'oi')$$, 'permission denied');
set role authenticated;

-- Comentar e responder.
select teste.entrar(4);
select teste.recusa('sem @ não comenta', $$select teste.comentar('oi')$$, 'sem_perfil');
select teste.entrar(2);
select teste.recusa('vazio', $$select teste.comentar(E'  \n ')$$, 'invalido');
select teste.recusa('longo demais', $$select teste.comentar(repeat('a', 1001))$$, 'invalido');
select teste.recusa('sem disco', $$select public.comentar('qa', 'x', '{"titulo":"a","artista":"b"}', 'oi')$$, 'invalido');
select teste.recusa('sem título', $$select public.comentar('qa', teste.disco(1), '{}', 'oi')$$, 'invalido');
select teste.recusa('direto na tabela',
  $$insert into public.comentarios (ambiente, album_id, retrato, texto)
    values ('qa', teste.disco(1), '{}', 'oi')$$, 'permission denied');
select teste.comentar('  A1 ') as a1 \gset
select teste.entrar(3);
select teste.comentar('B1', :'a1') as b1 \gset
select teste.entrar(1);
select teste.comentar('D1', :'b1') as d1 \gset
select teste.igual('a resposta da resposta fica na mesma conversa',
  resposta_a, :'a1'::uuid) from public.comentarios_visiveis where id = :'d1';
select teste.recusa('responder em outro disco',
  format($$select teste.comentar('x', %L, 2)$$, :'a1'), 'nao_existe');
select teste.recusa('responder em outro ambiente',
  format($$select teste.comentar('x', %L, 1, 'dev')$$, :'a1'), 'nao_existe');
select teste.recusa('responder ao que não existe',
  $$select teste.comentar('x', teste.id(9))$$, 'nao_existe');
select teste.ve_comentarios(4, 'A1,B1,D1', 'quem tem conta lê tudo');
select teste.ve_comentarios(0, '', 'sem sessão, nada');

-- Curtir: uma vez, e nunca o próprio.
select teste.entrar(3);
select public.curtir_comentario(:'a1', true);
select public.curtir_comentario(:'a1', true);
select teste.igual('uma curtida', curtidas, 1), teste.igual('minha', curti, true)
  from public.comentarios_visiveis where id = :'a1';
select teste.recusa('curtir o próprio',
  format('select public.curtir_comentario(%L, true)', :'b1'), 'nao_existe');
select teste.recusa('quem curtiu não se lê',
  'select * from public.curtidas_de_comentarios', 'permission denied');

-- Os avisos.
select teste.avisos(2, 'resposta:bia:B1,resposta:dona:D1,curtida:bia:A1',
  'a Ana sabe das respostas e da curtida');
select teste.avisos(3, 'resposta:dona:D1', 'a Bia sabe de quem respondeu depois dela');
select teste.avisos(1, '', 'a dona, por último, de nada');
select teste.avisos(4, '', 'quem não comentou, de nada');

-- O bloqueio esconde os dois lados e a conversa de quem foi bloqueado.
select teste.entrar(3);
insert into public.bloqueios (bloqueado) values (teste.id(2));
select teste.ve_comentarios(3, 'B1', 'a conversa da Ana some para a Bia, menos o que é dela');
select teste.ve_comentarios(2, 'A1,D1', 'e a Bia some para a Ana');
select teste.avisos(2, 'resposta:dona:D1', 'os avisos da Bia também');
select teste.igual('a curtida saiu', curtidas, 0)
  from public.comentarios_visiveis where id = :'a1';
select teste.entrar(3);
select teste.recusa('bloqueada não responde',
  format($$select teste.comentar('x', %L)$$, :'a1'), 'nao_existe');
select teste.recusa('nem pela resposta de outra pessoa',
  format($$select teste.comentar('x', %L)$$, :'d1'), 'nao_existe');
select teste.recusa('nem curte',
  format('select public.curtir_comentario(%L, true)', :'d1'), 'nao_existe');
delete from public.bloqueios;

-- Denunciar e decidir.
select public.denunciar_comentario(:'a1', 'ofensivo', ' ');
select public.denunciar_comentario(:'a1', 'spam');
select teste.recusa('denunciar o próprio',
  format($$select public.denunciar_comentario(%L, 'spam')$$, :'b1'), 'nao_existe');
select teste.recusa('só a dona lê as denúncias',
  $$select * from public.comentarios_denunciados('qa')$$, 'sem_permissao');
select teste.recusa('só a dona decide',
  format($$select public.decidir_comentario(%L, true, 'x')$$, :'a1'), 'sem_permissao');
select teste.entrar(1);
select teste.igual('uma por pessoa', jsonb_array_length(motivos), 1),
  teste.igual('com o texto', texto, 'A1')
  from public.comentarios_denunciados('qa');
select public.decidir_comentario(:'a1', false);
select public.decidir_comentario(teste.id(9), true, 'Já saiu.');
select teste.igual('mantido sai da lista', count(*)::int, 0)
  from public.comentarios_denunciados('qa');
select teste.recusa('tirar pede o motivo',
  format($$select public.decidir_comentario(%L, true, ' ')$$, :'b1'), 'sem_motivo');
select public.decidir_comentario(:'b1', true, 'Fora do assunto.');
select teste.ve_comentarios(2, 'A1,D1', 'saiu do ar');
select teste.avisos(3, 'retirado:-:Fora do assunto.', 'a Bia lê o motivo');

-- Apagar: com respostas, fica o lugar; a última leva a conversa.
select teste.entrar(3);
select teste.recusa('só o próprio',
  format('select public.apagar_comentario(%L)', :'a1'), 'nao_existe');
select teste.entrar(2);
select public.apagar_comentario(:'a1');
select teste.ve_comentarios(3, '-,D1', 'a resposta da dona fica');
select teste.recusa('não se responde ao que saiu',
  format($$select teste.comentar('x', %L)$$, :'a1'), 'nao_existe');
select teste.comentar('B2', :'d1');
select teste.ve_comentarios(3, '-,D1,B2', 'mas a conversa segue');

-- Apagar a conta: some o que a pessoa disse, e as respostas dos outros ficam.
select teste.entrar(3);
select teste.comentar('B3') as b3 \gset
select teste.comentar('B4', :'b3');
select teste.comentar('B5', null, 2) as b5 \gset
select teste.entrar(1);
select teste.comentar('D5', :'b5', 2);
select teste.entrar(3);
select public.apagar_conta('qa');
select teste.ve_comentarios(1, '-,D1,-,D5', 'no QA');
select teste.avisos(3, '', 'e os avisos dela');
reset role;
delete from public.comentarios;
set role authenticated;
select teste.entrar(3);
select teste.comentar('B6') as b6 \gset
select teste.entrar(1);
select teste.comentar('D6', :'b6') as d6 \gset
select teste.entrar(3);
select public.apagar_conta('prd');
select teste.ve_comentarios(1, '-,D6', 'e a conta inteira');
select public.apagar_comentario(:'d6');
select teste.ve_comentarios(1, '', 'a conversa vazia sai');

-- O limite.
select teste.entrar(2);
select teste.comentar('m' || n) from generate_series(1, 20) n;
select teste.recusa('vinte por hora', $$select teste.comentar('m21')$$, 'limite');
reset role;
