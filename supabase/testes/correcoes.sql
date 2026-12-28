-- As regras das correções (docs/correcoes.md), uma pessoa por vez. Cada
-- checagem para tudo se falhar. Rode com scripts/testar-sql.sh.
\set ON_ERROR_STOP on
set client_min_messages = warning;

create schema teste;
grant usage on schema teste to anon, authenticated;
create function teste.igual(o_que text, veio anyelement, esperado anyelement)
returns void language plpgsql as $$
begin
  if veio is distinct from esperado then
    raise exception 'FALHOU: % (veio %, esperava %)', o_que, veio, esperado;
  end if;
end $$;
create function teste.recusa(o_que text, comando text, codigo text)
returns void language plpgsql as $$
begin
  begin
    execute comando;
  exception when others then
    if sqlerrm not like '%' || codigo || '%' then
      raise exception 'FALHOU: % (deu "%", esperava "%")', o_que, sqlerrm, codigo;
    end if;
    return;
  end;
  raise exception 'FALHOU: % (passou, esperava "%")', o_que, codigo;
end $$;
-- As pessoas: 1 a dona, 2 a Ana, 3 a Bia, 4 sem @.
create function teste.id(n int) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-8000-00000000000' || n)::uuid
$$;
create function teste.disco(n int) returns text language sql immutable as $$
  select 'aaaaaaaa-0000-4000-8000-0000000000' || lpad(n::text, 2, '0')
$$;
create function teste.entrar(n int) returns void language sql as $$
  select set_config('request.jwt.claim.sub',
    case when n = 0 then '' else teste.id(n)::text end, false)
$$;
create function teste.sugerir(
  disco int, campo text default 'genero', valor jsonb default '{"nome":"MPB"}',
  prova text default 'https://exemplo.com/prova', ambiente text default 'qa'
) returns uuid language sql as $$
  select public.sugerir_correcao(ambiente, teste.disco(disco),
    '{"titulo":"Um disco","artista":"Alguém"}', campo, valor, prova, 'porque sim')
$$;
grant execute on all functions in schema teste to anon, authenticated;

insert into auth.users select teste.id(n) from generate_series(1, 4) n;
insert into public.perfis (user_id, arroba) values
  (teste.id(1), 'dona'), (teste.id(2), 'ana'), (teste.id(3), 'bia');
select privado.definir_dono('@Dona');
select teste.igual('dona nos três ambientes', count(*)::int, 3)
  from public.papeis where papel = 'dono';

set role authenticated;

-- Sugerir.
select teste.entrar(4);
select teste.recusa('sem @ não sugere', 'select teste.sugerir(1)', 'sem_perfil');
select teste.entrar(2);
select teste.sugerir(1) as ana1 \gset
select teste.recusa('repetida', 'select teste.sugerir(1)', 'repetida');
select teste.recusa('prova sem https',
  $$select teste.sugerir(2, prova => 'javascript:alert(1)')$$, 'invalida');
select teste.recusa('sem prova', 'select teste.sugerir(2, prova => null)', 'invalida');
select teste.recusa('Spotify de outro site', $$select teste.sugerir(2, 'spotify',
  '{"edicaoId":"aaaaaaaa-0000-4000-8000-000000000001","edicao":"CD","url":"https://mau.com/album/x"}')$$, 'invalida');
select teste.recusa('crítica sem https', $$select teste.sugerir(2, 'critica',
  '{"fonte":"Revista","url":"http://a.com"}')$$, 'invalida');
select teste.recusa('nota sem escala', $$select teste.sugerir(2, 'critica',
  '{"fonte":"Revista","url":"https://a.com/b","nota":"8"}')$$, 'invalida');
select teste.recusa('campo desconhecido', $$select teste.sugerir(2, 'nome')$$, 'invalida');
select teste.recusa('tags demais', $$select teste.sugerir(2, 'tags',
  '{"nomes":["aa","bb","cc","dd","ee","ff","gg","hh","ii"]}')$$, 'invalida');
select teste.recusa('valor vazio', $$select teste.sugerir(2, 'genero', 'null')$$, 'invalida');
select teste.igual('vejo a minha', count(*)::int, 1) from public.minhas_correcoes;
select teste.igual('não sou adm: fila vazia', count(*)::int, 0) from public.fila_de_correcoes;
select teste.igual('nada aceito ainda', count(*)::int, 0) from public.correcoes_aceitas;

-- Nada se grava por fora das funções.
select teste.recusa('ler a tabela', 'select * from public.correcoes', 'permission denied');
select teste.recusa('gravar na tabela', 'update public.papeis set papel = ''adm''', 'permission denied');
select teste.recusa('gravar pela view', 'update public.minhas_correcoes set estado = ''aceita''', 'permission denied');
select teste.recusa('apagar pela view', 'delete from public.minhas_correcoes', 'permission denied');
select teste.recusa('virar dona', $$select privado.definir_dono('ana')$$, 'permission denied');
select teste.recusa('ver o papel dos outros',
  $$select privado.papel_de(teste.id(1), 'qa')$$, 'permission denied');

-- Decidir.
select teste.recusa('quem não é adm não decide',
  format('select public.decidir_correcao(%L, true)', :'ana1'), 'sem_permissao');
select teste.entrar(1);
select teste.igual('a dona vê a fila', na_fila, 1) from public.eu_nas_correcoes('qa');
select teste.igual('o PRD é à parte', na_fila, 0) from public.eu_nas_correcoes('prd');
select teste.recusa('recusar sem motivo',
  format('select public.decidir_correcao(%L, false)', :'ana1'), 'sem_motivo');
select public.decidir_correcao(:'ana1', true);
select teste.recusa('decidir duas vezes',
  format('select public.decidir_correcao(%L, false, ''x'')', :'ana1'), 'ja_decidida');
select teste.sugerir(1) as minha \gset
select teste.recusa('ninguém aprova a própria',
  format('select public.decidir_correcao(%L, true)', :'minha'), 'propria');
select teste.recusa('id que não existe',
  $$select public.decidir_correcao(gen_random_uuid(), true)$$, 'sem_permissao');
select public.retirar_correcao(:'minha');
select teste.igual('retirada some', count(*)::int, 0) from public.minhas_correcoes;

-- Aceita: todos veem, e o @ só com conta.
select teste.igual('com o @', arroba, 'ana') from public.correcoes_aceitas;
set role anon;
select teste.entrar(0);
select teste.igual('sem conta, sem o @', arroba, null) from public.correcoes_aceitas;
select teste.igual('sem conta, o valor', valor ->> 'nome', 'MPB') from public.correcoes_aceitas;
select teste.recusa('sem conta não sugere', 'select teste.sugerir(3)', 'permission denied');
select teste.recusa('sem conta, sem fila', 'select * from public.fila_de_correcoes', 'permission denied');
set role authenticated;

-- A mais nova vale; desfazer traz a anterior.
select teste.entrar(3);
select teste.sugerir(1, valor => '{"nome":"  Samba   de roda "}') as bia1 \gset
select teste.entrar(1);
select public.decidir_correcao(:'bia1', true);
select teste.igual('vale a última', valor ->> 'nome', 'Samba de roda') from public.correcoes_aceitas;
select teste.recusa('desfazer sem motivo',
  format('select public.desfazer_correcao(%L, '''')', :'bia1'), 'sem_motivo');
select public.desfazer_correcao(:'bia1', 'a prova não diz isso');
select teste.igual('volta a anterior', valor ->> 'nome', 'MPB') from public.correcoes_aceitas;

-- Virar adm: cinco aceitas.
select teste.entrar(2);
select teste.igual('com uma, não pede', pode_pedir, false) from public.eu_nas_correcoes('qa');
select teste.recusa('pedir cedo', $$select public.pedir_para_ser_adm('qa')$$, 'sem_permissao');
select teste.sugerir(n) from generate_series(2, 5) n;
select teste.entrar(1);
select public.decidir_correcao(id, true) from public.fila_de_correcoes where estado = 'pendente';
select teste.entrar(2);
select teste.igual('com cinco, pede', pode_pedir, true) from public.eu_nas_correcoes('qa');
select public.pedir_para_ser_adm('qa');
select teste.recusa('um pedido por vez', $$select public.pedir_para_ser_adm('qa')$$, 'sem_permissao');
select teste.recusa('só a dona vê os pedidos',
  $$select * from public.pessoas_das_correcoes('qa')$$, 'sem_permissao');
select teste.entrar(1);
select pedido from public.pessoas_das_correcoes('qa') \gset
select teste.igual('o histórico', aceitas, 5) from public.pessoas_das_correcoes('qa');
select teste.entrar(2);
select teste.recusa('ninguém aceita o próprio pedido',
  format('select public.decidir_pedido_de_adm(%L, true)', :'pedido'), 'sem_permissao');
select teste.entrar(1);
select public.decidir_pedido_de_adm(:'pedido', true);
select teste.entrar(3);
select teste.sugerir(6) as bia6 \gset
select teste.entrar(2);
select teste.igual('agora é adm', papel, 'adm') from public.eu_nas_correcoes('qa');
select teste.igual('só no QA', papel, null) from public.eu_nas_correcoes('prd');
select public.decidir_correcao(:'bia6', false, 'O link não abre.');
select teste.recusa('adm não mexe nos papéis',
  $$select public.retirar_adm(teste.id(1), 'qa')$$, 'sem_permissao');
select teste.recusa('adm não vê denúncias',
  $$select * from public.denuncias_abertas('qa')$$, 'sem_permissao');
select teste.entrar(3);
select teste.igual('o motivo chega', motivo, 'O link não abre.')
  from public.minhas_correcoes where id = :'bia6';
select teste.entrar(1);
select public.retirar_adm(teste.id(2), 'qa');
select public.retirar_adm(teste.id(1), 'qa');
select teste.igual('a dona continua', papel, 'dono') from public.eu_nas_correcoes('qa');
select teste.entrar(2);
select teste.igual('deixou de ser adm', papel, null) from public.eu_nas_correcoes('qa');

-- Completar o artista (decisão 0083).
reset role;
create function teste.completar(campo text, valor jsonb, foto text default null,
  prova text default 'https://exemplo.com/prova', disco text default null)
returns uuid language sql as $$
  select public.sugerir_correcao('dev', coalesce(disco, teste.disco(90)),
    '{"titulo":"Alguém","artista":"Alguém"}', campo, valor, prova, null,
    teste.disco(90), foto)
$$;
grant execute on all functions in schema teste to anon, authenticated;
set role authenticated;
select teste.entrar(3);
select teste.recusa('biografia curta', $$select teste.completar('artista_bio', '{"texto":"curta"}')$$, 'invalida');
reset role;
select teste.igual('biografia no limite, com parágrafos', char_length(
  privado.paragrafos(repeat(repeat('a', 9) || E'\n', 149) || repeat('a', 10), 80, 1500)), 1649);
set role authenticated;
select teste.entrar(3);
select teste.completar('artista_bio', jsonb_build_object('texto',
  repeat('a  b ', 20) || E'\r\n \n\n' || 'fim ')) as bio \gset
select teste.igual('biografia com parágrafos', valor ->> 'texto',
  trim(repeat('a b ', 20)) || E'\n\nfim') from public.minhas_correcoes where id = :'bio';
select teste.igual('de quem são', artista_id, teste.disco(90)) from public.minhas_correcoes where id = :'bio';
select teste.recusa('data que não existe', $$select teste.completar('artista_inicio', '{"data":"1980-02-30"}')$$, 'invalida');
select teste.recusa('mês que não existe', $$select teste.completar('artista_inicio', '{"data":"1980-13"}')$$, 'invalida');
select teste.recusa('data que não chegou', $$select teste.completar('artista_inicio', '{"data":"2999"}')$$, 'invalida');
select teste.completar('artista_inicio', '{"data":"1980-02"}') as inicio \gset
select teste.recusa('data de disco que não é da loja', $$select teste.completar('disco_data', '{"data":"2014"}', disco => teste.disco(1))$$, 'invalida');
select teste.completar('disco_data', '{"data":"2014-05-10"}', disco => 'a991e000-0001-4000-8000-000000000001') as data \gset
select teste.recusa('campo do disco com artista', $$select teste.completar('genero', '{"nome":"MPB"}')$$, 'invalida');
select teste.recusa('foto sem arquivo', $$select teste.completar('artista_foto', '{"origem":"propria","credito":"Bia"}')$$, 'invalida');
select teste.recusa('foto que não é JPEG', $$select teste.completar('artista_foto', '{"origem":"propria","credito":"Bia"}', 'R0lGODlh')$$, 'invalida');
select teste.recusa('foto que não é base64', $$select teste.completar('artista_foto', '{"origem":"propria","credito":"Bia"}', '***')$$, 'invalida');
select teste.recusa('licença sem página', $$select teste.completar('artista_foto', '{"origem":"livre","credito":"Bia"}', '/9j/4AAQ')$$, 'invalida');
select teste.recusa('foto em outro campo', $$select teste.completar('artista_origem', '{"nome":"Brasília"}', '/9j/4AAQ')$$, 'invalida');
select teste.completar('artista_foto', '{"origem":"propria","credito":"Bia"}', '/9j/4AAQ', null) as foto \gset
select teste.igual('quem enviou vê a foto', public.foto_da_correcao(:'foto'), '/9j/4AAQ');
select teste.recusa('a tabela das fotos é fechada', 'select * from public.fotos_de_artistas', 'permission denied');
select teste.entrar(2);
select teste.igual('os outros ainda não', public.foto_da_correcao(:'foto'), null);
select teste.entrar(1);
select teste.igual('o adm confere a foto', public.foto_da_correcao(:'foto'), '/9j/4AAQ');
select public.decidir_correcao(:'foto', true);
set role anon;
select teste.entrar(0);
select teste.igual('aceita, vale sem conta', public.foto_da_correcao(:'foto'), '/9j/4AAQ');
set role authenticated;
select teste.entrar(1);
select public.desfazer_correcao(:'foto', 'Não é o artista.');
select teste.igual('desfeita, a foto some', public.foto_da_correcao(:'foto'), null);
select teste.entrar(3);
select teste.completar('artista_foto', '{"origem":"livre","credito":"Rui","url":"https://exemplo.com/foto"}', '/9j/4AAQ', null) as livre \gset
select teste.igual('a licença é a prova', prova, 'https://exemplo.com/foto') from public.minhas_correcoes where id = :'livre';
select teste.entrar(1);
select public.decidir_correcao(:'livre', false, 'Sem licença.');
select teste.igual('recusada, a foto some', public.foto_da_correcao(:'livre'), null);
select teste.entrar(3);
select teste.completar('artista_foto', '{"origem":"propria","credito":"Bia"}', '/9j/4AAQ', null) as foto \gset
select teste.entrar(1);
select public.decidir_correcao(:'foto', true);
select public.decidir_correcao(:'bio', true);
select teste.entrar(3);
select public.apagar_conta('dev');
select teste.igual('a foto de quem saiu vai junto', public.foto_da_correcao(:'foto'), null);
select teste.igual('a biografia fica', count(*)::int, 1) from public.correcoes_aceitas where ambiente = 'dev';
reset role;
delete from public.correcoes where ambiente = 'dev';
set role authenticated;

-- O limite.
select teste.entrar(3);
select teste.sugerir(n) from generate_series(10, 59) n;
select teste.recusa('cinquenta à espera', 'select teste.sugerir(60)', 'limite');

-- Denúncias.
insert into public.registros (ambiente, tabela, chave, dados, alterado_em)
  values ('qa', 'escutas', 'e1', '{"albumId":"x","resenha":"ruim"}', now());
insert into public.publicacoes (tipo, origem_id, ambiente) values ('resenha', 'e1', 'qa');
select id as pub from public.publicacoes \gset
select teste.entrar(2);
insert into public.denuncias (publicacao_id, motivo) values (:'pub', 'ofensivo');
select teste.recusa('marcar a denúncia como vista',
  'insert into public.denuncias (publicacao_id, motivo, resolvida_em) select id, ''spam'', now() from public.publicacoes_visiveis', 'permission denied');
select teste.entrar(1);
select teste.igual('denúncia aberta', denuncias, 1) from public.eu_nas_correcoes('qa');
select teste.igual('com o conteúdo', dados ->> 'resenha', 'ruim') from public.denuncias_abertas('qa');
select public.decidir_denuncia(:'pub', false);
select teste.igual('mantida sai da lista', count(*)::int, 0) from public.denuncias_abertas('qa');
select teste.entrar(2);
insert into public.denuncias (publicacao_id, motivo) values (:'pub', 'spam');
-- Tirar e publicar de novo não apaga a denúncia; a escuta apagada a esconde.
select teste.entrar(3);
delete from public.publicacoes;
insert into public.publicacoes (tipo, origem_id, ambiente) values ('resenha', 'e1', 'qa');
select id as pub from public.publicacoes \gset
update public.registros set excluido = true where chave = 'e1';
select teste.entrar(1);
select teste.igual('escuta apagada não conta', denuncias, 0) from public.eu_nas_correcoes('qa');
select teste.entrar(3);
update public.registros set excluido = false where chave = 'e1';
select teste.entrar(1);
select teste.igual('a denúncia continua', denuncias, 1) from public.eu_nas_correcoes('qa');
select teste.entrar(1);
select public.decidir_denuncia(:'pub', true, 'Ofende uma pessoa.');
select teste.entrar(3);
select teste.igual('saiu do ar', count(*)::int, 0) from public.publicacoes;
select teste.igual('com o motivo', motivo, 'Ofende uma pessoa.') from public.publicacoes_retiradas;
select teste.recusa('não volta',
  $$insert into public.publicacoes (tipo, origem_id, ambiente) values ('resenha', 'e1', 'qa')$$, 'publicacao_retirada');

-- Apagar a conta.
select teste.entrar(2);
select public.apagar_conta('prd');
select teste.entrar(1);
select teste.igual('as aceitas ficam', count(*)::int, 5) from public.correcoes_aceitas;
select teste.igual('sem o nome', count(arroba)::int, 0) from public.correcoes_aceitas;
select teste.entrar(3);
select public.apagar_conta('qa');
select teste.igual('as à espera saem', count(*)::int, 0) from public.minhas_correcoes;
select teste.entrar(1);
select public.apagar_conta('qa');
select teste.igual('a dona continua dona', papel, 'dono') from public.eu_nas_correcoes('qa');
reset role;
select teste.igual('o comentário sai', count(comentario)::int, 0) from public.correcoes;
select 'Tudo certo' as correcoes;
