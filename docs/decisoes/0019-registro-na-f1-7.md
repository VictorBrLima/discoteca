# 0019 — Registro na F1-7

17 dez 2026 · aceita

A [0013](0013-regras-que-mudaram-no-mockup.md) mudou as regras do registro no mockup e deixou a atualização das histórias para a entrega afetada. A F1-7 é a primeira: ela cria o banco do usuário e o registro de escutas. Esta nota fecha o que a 0013 deixou em aberto e adapta o registro ao fato de a página do Álbum só chegar na F1-9.

**Decisão:**

- **Registro pela tabela da Discografia.** A tabela do Artista ganha as colunas Situação, Sua nota e o ♥ do álbum, como no mockup. A Situação de cada linha é um menu: Quero ouvir, Ouvindo, Abandonado, Ouvido e "Sem situação". Escolher Ouvido abre o diálogo de escuta; num disco já Ouvido, o menu oferece "Registrar reescuta" e "Editar a última escuta". O diálogo é o mesmo que a F1-9 usa no Álbum. A coluna Crítica fica para a F1-11.
- **Situação no lugar de status e marcadores.** Um valor guardado por álbum: Quero ouvir, Ouvindo ou Abandonado. Ouvido é calculado: um álbum com escuta é Ouvido e vence o guardado; apagar a última escuta devolve o guardado. Prioridade e Arquivado saem ([0013](0013-regras-que-mudaram-no-mockup.md)).
- **♥ do álbum na F1-7.** Substitui o marcador Favorito e fica na linha da tabela, com Desfazer. O ♥ das faixas continua na F1-9.
- **Sua nota guardada no álbum.** É a opinião de agora: muda no toque das estrelas, com Desfazer. Cada escuta tem a nota daquele dia. Salvar a escuta mais recente com nota também põe essa nota em Sua nota, o aviso diz a nova nota ("Sua nota agora é 4."), e o Desfazer volta as duas. Dar nota não marca o disco como ouvido. A nota média do artista é a média de Sua nota nos discos dele.
- **A escuta guarda só o dia**: hoje por padrão, ou um dia passado, nunca futuro. A resenha tem até 280 caracteres. Registrar de novo um disco Ouvido cria uma reescuta, em vez de reabrir a escuta existente.
- **Aviso com Desfazer por 6 segundos**, com o tempo parado enquanto o mouse ou o foco estão nele, como no [DESIGN.md](../../DESIGN.md). Vale para salvar e apagar escuta, dar nota e dar ♥. Cabem dois avisos, e Ctrl+Z desfaz o mais recente. Cada Desfazer volta só o que a sua ação mudou: desfazer a nota não tira um ♥ dado depois.
- **Sai da F1-7:** a bio liberada depois da primeira escuta, porque a 0013 tirou a trava da Biografia.

**Descartado:**

- **Antecipar um Álbum mínimo na F1-7.** Duas entregas mexeriam na mesma tela, e a tabela já tem lugar para a situação e a nota.
- **Escuta com dia e hora.** Quem registra uma escuta da semana passada raramente lembra a hora, e o diário agrupa por dia.
- **Sua nota independente da escuta.** O usuário daria a mesma nota duas vezes logo depois de registrar.
