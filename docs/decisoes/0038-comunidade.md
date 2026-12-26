# 0038 — Comunidade: publicar uma a uma, ponteiros e push pelo servidor

Data: 24/12/2026. Fase 9 ([fase-9.md](../fase-9.md)). A [0065](0065-perfil-publico-listas-de-discos-e-quem-ve.md) acrescenta quem vê cada publicação e os cinco discos no perfil público. Completa a [0018](0018-conta-obrigatoria-na-fase-8.md) (a comunidade é opcional) e a [0037](0037-conta-no-supabase.md) (o servidor).

## Decisões

- **Publicar uma a uma.** Nada fica público por padrão, nem o perfil. Cada escuta com opinião e cada lista tem o seu Publicar, e o @ é escolhido na primeira publicação. Alternativas descartadas: um perfil público com tudo, que expõe o diário inteiro; e uma chave geral, que publica de uma vez o que a pessoa escreveu achando que era privado.
- **A publicação é um ponteiro.** A tabela `publicacoes` guarda só o tipo e o id da escuta ou da lista; o conteúdo vem dos `registros` sincronizados, pela view `publicacoes_visiveis`. Editar no app muda a publicação, e apagar a tira, sem uma segunda cópia para manter em dia. Antes de publicar, o app sincroniza, para o registro já estar no servidor.
- **Visibilidade no servidor.** As tabelas da comunidade só abrem para quem tem conta (RLS). A view roda com os direitos do dono, e por isso lê os `registros` de outras pessoas, mas só os publicados e nunca os de quem bloqueou ou foi bloqueado. O conteúdo de uma escuta publicada vai inteiro (data, nota, resenha, disco).
- **Uma comunidade por ambiente.** O QA e o PRD dividem o projeto do Supabase (0037); publicações, seguimentos e números levam o ambiente. O perfil (@, nome, foto) é da pessoa, o mesmo nos dois.
- **Números do site pelo pg_cron.** `recalcular_numeros()` roda de hora em hora e grava `numeros_dos_discos` e `em_alta_na_discoteca`, para a tela não somar a base inteira a cada visita. Em alta na Discoteca conta pessoas distintas nos últimos 7 dias, com o mínimo de 2 no PRD.
- **Push pelo servidor.** Uma Edge Function (`conferir-lancamentos`, Deno) chamada pelo pg_cron via pg_net, de hora em hora, com um segredo no cabeçalho, confere os lançamentos no MusicBrainz (1 consulta por segundo, até 25 artistas por consulta, a mesma identificação do app) e envia com Web Push (VAPID). A chave pública vai no build (`VAPID_PUBLICA`, variável do repositório); a privada e o segredo da tarefa ficam só nos segredos do Supabase e no Vault. Sem a chave no build, o push fica de fora, e a conferência da Fase 7 continua.
- **A lógica da função fica à parte.** `logica.ts` não importa nada do Deno nem de `src/`, porque a função é publicada sozinha pelo painel; o Vitest do app a testa.
- **A entrada pela coluna do Início e pelo Perfil.** O topo já tem cinco ícones no celular de 320px; um sexto não cabe. O título do bloco Comunidade no Início leva à página, como a [0032](0032-inicio-em-duas-colunas.md) previa.
- **O que cada um vê.** Quem segue quem e quem curtiu o quê só aparecem para os envolvidos; as contagens vêm pelas views e por `numeros_da_pessoa()`. As checagens que precisam enxergar os bloqueios do outro lado (seguir, curtir) ficam em funções `security definer` no esquema `privado`, que a API não publica. Bloquear desfaz os seguimentos e as curtidas entre os dois.
- **Nada do navegador entra cru no servidor.** A foto do perfil só vale se é a do Google; a inscrição do push, só nos serviços de push dos navegadores (no banco e de novo na função, que usa a chave de serviço); os ids de artista, só no formato do MusicBrainz; as notas, só de 0 a 5, uma por pessoa e disco.
- **Moderação mínima.** Denunciar grava a denúncia; bloquear tira a pessoa da sua vista e desfaz os seguimentos. A revisão das denúncias era feita no painel do Supabase; desde a [0063](0063-correcoes-da-comunidade.md), numa tela.

## Limites aceitos

- O Vitest não roda o SQL: as políticas, a view e o pg_cron são validados no QA, depois de rodar `comunidade.sql`.
- O push depende do navegador: no iPhone, só com o app instalado na tela de início (iOS 16.4 ou mais novo).
- A função lê o banco de mil em mil linhas e faz no máximo 60 consultas ao MusicBrainz por rodada; com mais artistas que isso, as rodadas se revezam, e um aviso pode atrasar algumas horas. Um lote que falha fica para a hora seguinte.
- A busca de pessoas traz as 20 primeiras; paginar fica para quando houver gente para isso.
