# 0021 — Jornada na F1-8

19 dez 2026 · aceita; ajustada no mesmo dia, depois da crítica

A issue #11 (F1-8) ainda descrevia a jornada de antes do mockup: a página abrindo na aba Jornada e os discos arquivados. A [0013](0013-regras-que-mudaram-no-mockup.md) e a [0017](0017-pagina-do-artista.md) já tinham mudado isso. Esta nota fecha o que faltava decidir.

**Decisão:**

- **Ouvir no Spotify já na F1-8,** no disco da vez: no Início, no cabeçalho do artista e na aba Jornada. Na aba Jornada, o cabeçalho não repete o botão. O link do disco seguinte é buscado logo depois do atual, para já estar pronto ao marcar como ouvido. O link sai da regra da [0020](0020-original-e-reedicao.md). Quando vem de outra edição, a tela diz qual. Disco sem link no MusicBrainz mostra isso em texto, sem botão e sem busca; colar o link e escolher a edição continuam na F1-9.
- **Marcar como ouvido na aba Jornada,** com o mesmo diálogo de escuta da Discografia. Salvar mostra o próximo disco.
- **Primeiras impressões na aba Jornada,** entre o disco da vez e a linha do tempo. A Visão geral não mostra ranking do público.
- **A jornada guarda a lista de discos do artista,** e não só o retrato do próximo. O próximo disco, a posição e o progresso são calculados na leitura, com as escutas e as situações daquele momento. Assim eles ficam certos sem rede, depois de registrar, desfazer, abandonar, apagar uma escuta ou trocar de modo. A lista é atualizada quando a discografia recarrega. A jornada guarda também o nome do artista.
- **Trocar de modo, com Desfazer.** O aviso diz quantos discos a jornada passa a ter.
- **Parar jornada, com Desfazer.** Fica junto da troca de modo e apaga só a jornada: escutas, notas, situações e ♥ continuam. Começar de novo retoma o progresso, porque ele vem das escutas.
- **Jornada completa** é a que não tem próximo disco. O artista sai do "Continue sua jornada" e passa para a lista "Jornadas completas" do Início; antes, o Início voltava à explicação para quem está começando. A aba Jornada oferece um modo maior, se houver disco a mais nele. Se só restam abandonados, a tela diz quantos.
- **Uma resposta que não é JSON vira `ErroApi` no cliente.** A verificação antirrobô do ListenBrainz responde 200 com uma página HTML. O bloco some sem erro, e as outras telas mostram "Tentar de novo".

**Descartado:**

- **Guardar só o retrato do próximo disco,** como a `fase-1.md` previa. Cada ação que muda o próximo (escuta, Desfazer, Abandonado, modo) teria de lembrar de recalculá-lo, e algumas acontecem com a discografia fora da tela.
- **Músicas e discos mais populares na Visão geral,** como no mockup. Poria o ranking do público na primeira tela de quem ainda não ouviu nada.
- **"Resenhas nesta jornada" na aba Jornada,** como no mockup. Nenhuma história da F1-8 pede; volta a ser avaliada com o Diário (F1-14).
