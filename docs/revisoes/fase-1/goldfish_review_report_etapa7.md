# Relatório de resolução da Etapa 7

**Status: resolved**

## O que foi aplicado

- **Correções de texto:** todas as 25 (PROPOSE FIX).
- **Decisões do usuário (ESCALATE):**

  | Item | Decisão |
  | --- | --- |
  | 7 | O protótipo é simples, quase uma cópia do Letterboxd. O texto deixou de dizer que ele "provou" a ideia. |
  | 12 | "Disco original" = primeiro lançamento de cada álbum de estúdio, sem deluxe, ao vivo ou remaster. Substitui "disco oficial". |
  | 14, 29, 30, 31, 33, 34, 35, 37, 38 | Recomendação aceita. |
  | 32 | Recomendação **recusada**. A bio também fica oculta, com revelação item a item num pop-up ou tudo pela configuração. |
  | 36 | O Musicboard mostra a média dos usuários. |
  | 39 | Alternativa considerada: sites como o Metacritic. |

- **Contestado e mantido:** Item 40.
- **Nits sem correção:** os 13 registrados como DECLINE.

## Arquivos alterados

- `docs/fase-1.md`
- `CLAUDE.md`: linhas 5 e 10
- `docs/setup-inicial.md`: entregas 7 e 14
- `docs/decisoes/0006` e `docs/decisoes/0007`: numeração das entregas
- `docs/decisoes/0010-decisoes-da-revisao-da-fase-1.md`: nota nova

**Alvo:** `docs/fase-1.md` (FeatureRange, linhas 1–170)
**Origem dos achados:** [critic_report.md](critic_report.md), rodada 1.

## Como ler este relatório

Cada achado recebe uma de quatro categorias:

- **PROPOSE FIX:** a crítica procede, e a correção é texto que pode ser aplicado com "auto accept".
- **ESCALATE:** a correção depende de uma decisão de produto ou de um fato que só você sabe. Nada é aplicado sem a sua resposta. Em cada item há uma recomendação, mas ela não entra automaticamente.
- **CONTEST:** a crítica não procede, e a evidência citada é algo que o revisor podia ler.
- **DECLINE:** um Nit registrado e não corrigido agora. Os que tratam de detalhe de implementação voltam na Etapa 9.

**Numeração:** algumas correções mudam a numeração das entregas para **F1-1 a F1-14**, para separar a posição na lista do número de uma issue do GitHub (`#2`). Isso também exige editar as linhas 175, 176, 251, 262 e 273, que ficam fora do FeatureRange. Essas edições estão incluídas para o documento não ficar incoerente.

## Totais

| Categoria | Quantidade |
| --- | ---: |
| PROPOSE FIX | 25 |
| ESCALATE | 14 |
| CONTEST | 1 |
| DECLINE | 13 |

---

## 🔴 Blockers

### [Item 1] [`egm-design`, `egm-structural`]: Falta a seção "Alternativas consideradas"
- **Escopo:** linhas 1–170.
- **Descrição:** a especificação propõe um único caminho. As alternativas descartadas estão espalhadas pelas notas 0001 a 0009, e algumas escolhas não têm alternativa registrada.
- **Motivo:** a regra de alternativas do `feature-spec-standard` reprova o documento sem essa seção.
- **Sugestão:** **PROPOSE FIX**.
- **Justificativa:** quase todas as alternativas e motivos já estão escritos nas notas de decisão e na `especificacao.md`, então a correção é reunir o que existe. A única linha sem motivo registrado é a das notas da crítica, que fica para você no Item 39.
- **Edição proposta:** inserir uma nova seção antes de `## Decisões de implementação`:

  ```markdown
  ## Alternativas consideradas

  | Decisão | Alternativa descartada | Motivo | Registro |
  | --- | --- | --- | --- |
  | Site estático no GitHub Pages, repositório público | GitHub Pro para Pages privado; serviço externo de previews | Custo; mais uma conta para manter | [0001](decisoes/0001-ambientes-e-github-pages.md) |
  | Rotas com `#` | `404.html` que redireciona para o app | Mais frágil | [0002](decisoes/0002-rotas-com-hash.md) |
  | Dados só no navegador até a Fase 8 | Servidor próprio desde a Fase 1 | O app continua estático e gratuito; o primeiro servidor só se justifica com conta e sincronização | Roteiro; [0008](decisoes/0008-hub-roteiro-e-opiniao-primeiro.md) |
  | Cada escuta é um registro próprio | Campos ouvido, nota e resenha por álbum, como no protótipo | Não sustenta diário por data, data retroativa nem re-escutas sem migração | [0003](decisoes/0003-escutas-e-ids-do-musicbrainz.md) |
  | Cache das APIs persistente no IndexedDB | Cache só em memória, como no protótipo | Com 1 req/s, cada recarga refaria todas as consultas | [0004](decisoes/0004-cache-persistente.md) |
  | ListenBrainz para Primeiras impressões e popularidade | Last.fm | O Last.fm exige chave de API; o ListenBrainz não, e já usa IDs do MusicBrainz | [0005](decisoes/0005-listenbrainz-no-lugar-do-lastfm.md) |
  | Busca em duas camadas (local e MusicBrainz) | Mínimo de 3 letras com espera; buscar os três tipos a cada pausa | Pouco fluido; cerca de 3 s de fila | [0007](decisoes/0007-busca-em-duas-camadas.md) |
  | Conta opcional | Comunidade ou login obrigatórios | Contraria “os dados são seus” | [0008](decisoes/0008-hub-roteiro-e-opiniao-primeiro.md) |
  | Spotify conectado só na Fase 10 | Playlists do Spotify como prioridade | Cota de 5 usuários em Modo de Desenvolvimento | [0008](decisoes/0008-hub-roteiro-e-opiniao-primeiro.md) |
  | Ouvido calculado a partir das escutas | Ouvido marcado à mão; status “Na biblioteca” | Biblioteca e diário divergiriam; com streaming não existe “ter o disco” | [0009](decisoes/0009-status-e-marcadores.md) |
  | Estudo do disco direto da Wikipedia | Estudos gerados pelo Claude | Custo por uso da API | [especificacao.md](especificacao.md), Fontes |
  | Notas da crítica só do Wikidata | *(a definir, Item 39)* | *(a definir)* | — |
  ```

### [Item 2] [`egm-design`, `egm-structural`]: Falta a seção "Riscos e mitigações"
- **Escopo:** linhas 1–170.
- **Descrição:** os riscos conhecidos (503 do MusicBrainz, bloqueio antibot do ListenBrainz, cobertura de dados, regra de reedição, despejo do IndexedDB, segurança) não aparecem na especificação.
- **Motivo:** o padrão exige que a especificação declare seus modos de falha, a segurança e os limites de escala, cada um com uma mitigação.
- **Sugestão:** **PROPOSE FIX**.
- **Justificativa:** quase todos os riscos já estão medidos ou registrados em 0005, 0006, 0007 e na `especificacao.md`. A linha de perda de dados fica incompleta até você decidir o Item 29.
- **Edição proposta:** inserir uma nova seção logo depois de "Alternativas consideradas":

  ```markdown
  ## Riscos e mitigações

  | Risco | Efeito | Mitigação | Onde |
  | --- | --- | --- | --- |
  | MusicBrainz ocupado: em 6 dez 2026, metade das tentativas voltou 503, e o limite é 1 req/s ([0007](decisoes/0007-busca-em-duas-camadas.md)) | Telas lentas ou com erro | Camada local na busca; cache persistente; nova tentativa em 503 | F1-2, F1-5 |
  | Rankings de artistas e músicas do ListenBrainz devolveram página antirrobô ([0007](decisoes/0007-busca-em-duas-camadas.md)) | O índice local pode sair só com álbuns | Confirmar o acesso no início da F1-4; se falhar, o índice usa os 1000 álbuns e os artistas desses álbuns | F1-4 |
  | Cobertura fraca do ListenBrainz e do Wikidata para artistas brasileiros e menores ([0005](decisoes/0005-listenbrainz-no-lugar-do-lastfm.md)) | Primeiras impressões e crítica ausentes | Cada bloco some sem erro (histórias 31 e 59) | F1-8, F1-11 |
  | Cobertura de notas da crítica no Wikidata nunca medida | “Sem notas da crítica” pode ser o caso comum | Levantamento sobre os 1000 álbuns mais ouvidos, como o de [0006](decisoes/0006-levantamento-links-do-spotify.md), antes da F1-11 | Antes da F1-11 |
  | Regra de reedição por data ([0006](decisoes/0006-levantamento-links-do-spotify.md)) | Aviso falso de “reedição” em 21,7% do top 1000 | Pendência [#2](https://github.com/VictorBrLima/discoteca/issues/2) | Antes da F1-3 |
  | O navegador apaga o IndexedDB por falta de espaço, ou o Safari após 7 dias sem visita | Perda de todos os dados | Backup JSON; *(complemento a definir, Item 29)* | F1-14 |
  | Texto da Wikipedia inserido como HTML | Execução de código na página (XSS) | Mostrar só texto, ou HTML sanitizado | F1-6, F1-12 |
  | Importar um arquivo inválido | Apaga os dados e não restaura nada | Validar formato e versão antes de apagar; trocar tudo numa única transação; backup automático antes | F1-14 |
  | Repositório público | Vazamento de segredo | Não há segredo no código: ListenBrainz sem chave, Spotify futuro via PKCE ([0001](decisoes/0001-ambientes-e-github-pages.md)) | — |
  | Resenhas e buscas num domínio público, com QA e PRD na mesma origem | Exposição de dados pessoais | Aceito: os dados ficam só no navegador, em bancos separados por ambiente | — |
  ```

---

## 🟡 Majors

### [Item 3] [`egm-structural`, `egm-design`]: Falta dizer qual documento prevalece
- **Escopo:** [linha 3](../../fase-1.md#L3).
- **Descrição:** a `especificacao.md` contradiz este documento em vários pontos, e nada diz qual vale.
- **Sugestão:** **PROPOSE FIX**. Isso também resolve E-1-N14 (`/grill-me` sem explicação) e parte de S-1-N9 (falta data e status).
- **Edição proposta:** substituir as linhas 1 a 3 por:

  ```markdown
  # Discoteca — Fase 1: jornada por artista e biblioteca

  6 dez 2026 · em revisão

  Especificação da Fase 1, derivada de [especificacao.md](especificacao.md) e das decisões tomadas numa sessão de perguntas e respostas sobre o plano (`/grill-me`) em 6 dez 2026. **Onde os dois documentos divergem, valem este documento e as notas de [decisoes/](decisoes/)**; a `especificacao.md` fica como registro da visão original. Problema, Solução e Roteiro descrevem o produto inteiro; o restante do documento vale só para a Fase 1. O que ainda está aberto vira issue no GitHub com a etiqueta `pendência`. Neste documento, “F1-n” é a posição de uma entrega na lista da Fase 1, e “#n” é sempre o número de uma issue no GitHub.
  ```

### [Item 4] [`egm-structural`, `egm-design`, `egm-style`]: Faltam objetivos e critério de pronto; resumo da Fase 1 incompleto e repetido
- **Escopo:** linhas 24 e 32. Junta S-1-M2, S-1-N2, S-1-N4, E-1-N18, E-1-N19 e D-1-N8.
- **Sugestão:** **PROPOSE FIX**.
- **Justificativa:** os critérios de pronto vêm do próprio projeto. O fluxo de aceite do marco está na linha 261, e a semana de uso real está em `setup-inicial.md`, Etapa 5.
- **Edição proposta:**
  1. Apagar o parágrafo da linha 24 ("A Fase 1 entrega a base desse hub…").
  2. Na linha 32, trocar a coluna Entrega por: `Hub pessoal: busca, jornada, álbum, registro, crítica revelada, contexto e estudo do disco, biblioteca, Minhas Músicas e listas, Ouvindo agora, diário e backup`.
  3. Inserir esta seção entre o Roteiro e `## Histórias de usuário`:

     ```markdown
     ## Objetivos da Fase 1

     A Fase 1 entrega a base do hub em 14 entregas, de F1-1 a F1-14 (lista em [Decisões de implementação](#decisões-de-implementação)).

     - **Marco usável ao fim da F1-9 (página do álbum):** publicado em PRD e usado de verdade antes das entregas F1-10 a F1-14. Está pronto quando, no PRD, dá para buscar um artista, começar a jornada, abrir o próximo disco no Spotify, marcar como ouvido com nota, ver o próximo disco e reabrir o app no dia seguinte com tudo lá.
     - **Fim da Fase 1:** as histórias abaixo atendidas, testes passando no GitHub Actions e uma semana de uso real em PRD.
     - **Não objetivos:** tudo o que está em [Fora do escopo](#fora-do-escopo).
     ```

  4. Mover a seção `## Fora do escopo` inteira, sem mudar o texto, para logo depois de "Objetivos da Fase 1". Assim quem lê só a especificação vê o que a Fase 1 exclui.

### [Item 5] [`egm-structural`, `egm-design`]: Duas numerações de issue
- **Escopo:** linhas 24, 175, 176, 251, 262, 273.
- **Sugestão:** **PROPOSE FIX**. Depende da convenção F1-n definida no Item 3.
- **Edição proposta:**
  - Linha 175: "Ordem: F1-1 base do app; F1-2 cliente do MusicBrainz; F1-3 regras de domínio; …; F1-14 diário e backup."
  - Linha 176: "ao fim da F1-9", "antes das F1-10 a F1-14".
  - Linha 251: "antes da F1-5".
  - Linha 262: "a F1-1 cria".
  - Linha 273: "a resolver antes da F1-3".

### [Item 6] [`egm-style`]: Formulação do problema imprecisa (linha 7)
- **Descrição:** "de verdade" soa como filtro de quem pode participar, e "não tem um lugar" é absoluto. O Letterboxd é de filmes. O Musicboard mostra a média dos usuários, não a nota da crítica.
- **Sugestão:** **PROPOSE FIX**.
- **Edição proposta:** substituir a linha 7 por:

  > Quem leva música a sério não tem onde conhecer uma obra com método e guardar o que viveu com ela. O Spotify mistura remasters, edições de luxo, coletâneas e singles na mesma página, fora de ordem, e não guarda o que você achou de cada disco. O Musicboard registra notas, mas não conduz a escuta: não diz qual é o próximo disco nem quanto falta, mostra a média dos outros ouvintes antes de você formar a sua opinião e não ensina nada sobre o disco (por que ele importa, o que acontecia na época, como foi gravado). O Letterboxd, que serve de modelo de diário, é só de filmes. Notas, listas e descobertas ficam espalhadas em vários apps.

### [Item 7] [`egm-style`]: "O protótipo provou a ideia" (linha 9)
- **Sugestão:** **ESCALATE**.
- **Justificativa:** a crítica procede, porque o documento não mostra como a ideia foi provada. Mas só você sabe quanto o protótipo foi usado.
- **Edição proposta, se você confirmar:** "O protótipo `discoteca.html`, usado por [quanto tempo / em quantos artistas], mostrou que a jornada funciona no uso pessoal, mas é um arquivo único…"

### [Item 8] [`egm-style`]: "Uma fase por funcionalidade" (linha 28)
- **Sugestão:** **PROPOSE FIX**.
- **Edição proposta:** "Uma área do produto por fase, para publicar, usar e ajustar antes de seguir."

### [Item 9] [`egm-style`]: Justificativa circular da Fase 6 (linha 37)
- **Sugestão:** **PROPOSE FIX**.
- **Edição proposta:** na coluna "Por que nesta posição", trocar o texto por: "Começa por “seguir artista”, que é a base dos lançamentos dos seus artistas; vem antes dos avisos da Fase 7".

### [Item 10] [`egm-style`, `egm-design`]: Cota do Spotify sem a ressalva da data (linha 41)
- **Sugestão:** **PROPOSE FIX**.
- **Edição proposta:** na coluna "Por que nesta posição", trocar o texto por: "Por último e condicional: em Modo de Desenvolvimento o Spotify aceita no máximo 5 usuários; a cota ampliada, pelas regras divulgadas em 2025, exige empresa registrada, serviço lançado e 250 mil usuários ativos por mês ([0008](decisoes/0008-hub-roteiro-e-opiniao-primeiro.md))".
- **A outra parte de D-1-N2:** o revisor também questiona se o dono poderia conectar a própria conta antes. Ver o Item 47, registrado como DECLINE.

### [Item 11] [`egm-style`]: "Sem espera visível" não é testável (história 2, linha 48)
- **Sugestão:** **PROPOSE FIX**.
- **Edição proposta:** "2. Como ouvinte, quero ver resultados desde a primeira letra digitada, sem aviso de mínimo de letras: os resultados locais aparecem em até 100 ms após cada tecla, para a busca parecer instantânea."
- **Atenção:** o número 100 ms é sugestão minha, não uma decisão sua. É o limite costumeiro de "resposta imediata". Se preferir outro, use "Discutir".

### [Item 12] [`egm-structural`, `egm-style`]: "Discos oficiais" tem dois sentidos
- **Escopo:** histórias 9, 22 e 23 (linhas 55, 71, 72); linha 200; `CLAUDE.md` linha 10.
- **Sugestão:** **ESCALATE**.
- **Justificativa:** as fontes discordam entre si, e só você pode decidir:
  - na aba Álbuns da busca, a linha 200 inclui estúdio, EP e ao vivo;
  - na discografia, a história 23 põe EP e ao vivo atrás de filtro;
  - o `CLAUDE.md` põe ao vivo atrás de filtro e não fala de EP;
  - no MusicBrainz, "Official" é o status do lançamento.
- **Recomendação:** abandonar a palavra "oficiais" e dizer o conjunto explicitamente em cada lugar. Por exemplo:
  - discografia: "só álbuns de estúdio por padrão";
  - aba Álbuns da busca: "álbuns de estúdio, EPs e ao vivo".

  O `CLAUDE.md` também precisaria ser ajustado.

### [Item 13] [`egm-style`, `egm-design`, `egm-structural`]: O que "Revelar crítica" revela
- **Escopo:** linha 17; histórias 52–54 (linhas 113–115).
- **Sugestão:** **PROPOSE FIX**.
- **Justificativa:** a nota 0008 e a linha 232 dizem que o conteúdo oculto é a crítica, os prêmios e o estudo. A correção só aplica o mesmo termo nos quatro lugares. Se o bloco "Na época" também fica oculto antes da escuta é outra decisão, tratada no Item 33.
- **Edição proposta:**
  - **Linha 17:** "- **Opinião própria primeiro:** a crítica (notas da crítica, prêmios e estudo do disco) fica oculta até você marcar o disco como ouvido. Dá para revelar disco a disco ou mandar mostrar sempre, nas configurações."
  - **História 52:** "52. Como ouvinte, quero que a crítica de um disco (notas da crítica, prêmios e estudo) fique escondida até eu marcar o disco como ouvido, para não ser influenciado."
  - **História 53:** "53. Como ouvinte, quero revelar a crítica de um disco específico antes de ouvi-lo, quando eu decidir." (Também tira a palavra sobrando "com um toque", E-1-N27.)
  - **História 54:** "54. Como ouvinte, quero uma configuração para sempre mostrar a crítica, para não precisar esperar a escuta." (Também volta à primeira pessoa, E-1-N30.)

### [Item 14] [`egm-style`]: Ordem e ocultação das versões nas músicas (histórias 11–12, linhas 57–58)
- **Sugestão:** **ESCALATE**.
- **Justificativa:** a leitura do revisor ("se tudo que não é original fica escondido, o que vem depois?") ignora um caso. A história 12 só esconde as regravações **de outros artistas**, então as regravações do próprio artista (por exemplo, as "Taylor's Version") continuariam visíveis, depois das originais. Não sei se é essa a sua intenção.
- **Edição proposta, se for essa a intenção:**
  - "11. Como ouvinte, quero que as versões originais das músicas venham primeiro, das mais ouvidas para as menos ouvidas, e que regravações do próprio artista venham depois."
  - "12. Como ouvinte, quero que versões ao vivo, remixes, demos e regravações de outros artistas fiquem escondidas nos resultados de músicas."

### [Item 15] [`egm-style`, `egm-design`]: Status depois da escuta (histórias 50–51, linhas 108–109)
- **Sugestão:** **PROPOSE FIX**.
- **Justificativa:** a nota 0009 diz que Ouvido é calculado e que apagar a última escuta devolve o status guardado. O texto atual sugere que o status guardado é apagado.
- **Edição proposta:**
  - "50. Como ouvinte, quero que, ao registrar uma escuta, o álbum apareça como Ouvido no lugar de Quero ouvir ou Ouvindo, e que o status anterior volte se eu apagar a última escuta."
  - "51. Como ouvinte, quero que nenhuma escuta, nota ou ♥ seja registrada sem uma ação minha, para que o registro reflita só o que eu fiz."

### [Item 16] [`egm-style`]: "Abram rápido na segunda vez" (história 88, linha 164)
- **Sugestão:** **PROPOSE FIX**.
- **Edição proposta:** "88. Como ouvinte, quero que discografias já carregadas abram sem esperar a rede enquanto o cache estiver válido (7 dias), para não depender do MusicBrainz a cada visita."

### [Item 17] [`egm-design`]: As histórias do Spotify ignoram o caso mais comum (histórias 34–36)
- **Descrição:** 21,7% do top 1000 tem link só numa edição posterior, e nenhuma história cobre isso.
- **Sugestão:** **PROPOSE FIX**. A história 34 junta também E-1-N28 ("o álbum certo" não está definido).
- **Edição proposta:**
  - "34. Como ouvinte, quero um botão que abra no Spotify a edição escolhida no seletor (por padrão, a original), nunca uma busca, para começar a ouvir com um toque."
  - "36. Como ouvinte, quero saber quando o link do Spotify vem de uma edição diferente da original, sem aviso quando for o mesmo disco relançado em digital (pendência [#2](https://github.com/VictorBrLima/discoteca/issues/2)), e poder colar o link manualmente quando o MusicBrainz não tiver nenhum, para não ficar sem ouvir."

### [Item 18] [`egm-design`]: Segurança nos critérios de aceite (histórias 61 e 85)
- **Sugestão:** **PROPOSE FIX**. Complementa o Item 2.
- **Edição proposta:**
  - **História 85:** "85. Como ouvinte, quero importar um backup, sabendo que ele substitui todos os meus dados (o cache não entra), com confirmação antes e sem apagar nada se o arquivo for inválido." (Também resolve parte de E-1-N32.)
  - **História 61:** acrescentar "…, mostrado como texto, sem executar nada do artigo."

### [Item 19] [`egm-design`]: Faltam histórias para editar e apagar uma escuta
- **Escopo:** histórias 47 e 81. Junta S-1-N8, a parte que trata de apagar uma escuta.
- **Descrição:** a linha 223 depende de "apagar a última escuta", e a história 47 promete "avaliar depois", mas nenhuma história permite editar ou apagar.
- **Sugestão:** **PROPOSE FIX**.
- **Edição proposta:** "81. Como ouvinte, quero ver minhas escutas por data, da mais recente para a mais antiga, com capa, nota e trecho da resenha, e poder editar ou apagar cada uma, para dar a nota depois ou corrigir um registro."

---

## 🟡 Majors que dependem de você (ESCALATE)

### [Item 29] [`egm-design`]: Os dados podem ser perdidos antes de existir backup (D-1-M1)
- **Decisão:** o marco da F1-9 vai para PRD "usado de verdade", mas o backup só chega na F1-14.
- **Recomendação:**
  - Trazer a **exportação** JSON para a F1-7 (banco local), deixando a importação na F1-14.
  - Pedir `navigator.storage.persist()` na primeira gravação.
  - Exigir migrações versionadas do Dexie com teste a partir da F1-7.
  - Acrescentar a história: "Como ouvinte, quero que o app peça ao navegador para não apagar meus dados e me lembre de exportar um backup de tempos em tempos."

### [Item 30] [`egm-design`]: Os registros guardam só IDs (D-1-M2)
- **Decisão:** sem metadados guardados junto dos registros, uma Biblioteca de 300 álbuns sem cache leva cerca de 5 minutos para montar, inclusive depois de restaurar um backup.
- **Recomendação:** guardar em cada registro um retrato pequeno (título, artista, ano original, ID da capa) no momento da gravação, e incluí-lo no backup. O retrato é só para exibir; o MusicBrainz continua sendo a fonte.

### [Item 31] [`egm-design`]: O ♥ entre edições (D-1-M3, história 39)
- **Decisão:** o que fazer quando o remaster usa gravações novas, e o que significa um ♥ numa faixa bônus.
- **Recomendação:**
  - casar as faixas pela gravação em comum; se não houver, pela posição e pelo título normalizado;
  - o ♥ numa faixa bônus fica na gravação dessa edição e aparece só quando ela está selecionada.

### [Item 32] [`egm-design`]: A bio da Visão geral vaza a opinião da crítica (D-1-M4, história 20)
- **Decisão:** aceitar o vazamento como limitação ou cortar a bio.
- **Recomendação:** aceitar e registrar nos Riscos. A bio é do artista, não do disco, e cortá-la empobrece a Visão geral.

### [Item 33] [`egm-design`]: "Na época" antes da escuta (linha 240)
- **Decisão:** o bloco "Na época" fica oculto antes da escuta, como sugere a linha 240, ou é sempre visível? Ele traz contexto e formação, não opinião.
- **Recomendação:** oculto antes da escuta, porque faz parte do momento de revelação definido em 0008. Nesse caso, ajustar a história 55 para "…ao registrar a escuta (ou ao revelar a crítica)…".

### [Item 34] [`egm-design`]: O próximo disco ignora os marcadores (D-1-M7)
- **Decisão:** o que acontece com discos Abandonados e Arquivados na jornada.
- **Recomendação:**
  - Abandonado e Arquivado são pulados na escolha do próximo disco e continuam contando no total do modo, então o progresso não chega a 100% até você ouvi-los ou trocar de modo.
  - Acrescentar à história 29: "…o mais antigo ainda não ouvido do modo, pulando os Abandonados e Arquivados."

### [Item 35] [`egm-design`]: Preparar a Fase 8 já na F1-7 (D-1-M9)
- **Decisão:** adotar já na F1-7 IDs globalmente únicos, datas de criação e de alteração e marcas de exclusão.
- **Recomendação:** adotar. Custa quase nada agora e sustenta a promessa "sem perda" do Roteiro.

### [Item 36] [`egm-style`]: A comparação com o Musicboard (Item 6)
- **Fato a confirmar:** o Item 6 troca "nota da crítica" por "média dos outros ouvintes". Confirme se é isso que o Musicboard mostra na prática, ou se você quis dizer outra coisa.

### [Item 37]: Arquivos fora do alvo
- **Fato:** o `CLAUDE.md` (linha 5) aponta a `especificacao.md` como a especificação completa. As notas 0006 (linha 19, "issue 8") e 0007 (linha 14, "13 issues") estão desatualizadas.
- **Recomendação:**
  - fazer o `CLAUDE.md` apontar para o `fase-1.md` como referência da fase atual;
  - atualizar 0006 e 0007 para F1-9 e 14 entregas.

  Ficam fora do `fase-1.md` e só serão editados com o seu "sim".

### [Item 38] [`egm-design`]: Começar a jornada sem tê-la (história 18)
- **Decisão:** a história diz "nunca abriu um artista", mas a linha 239 decide pela existência de jornada.
- **Recomendação:** "18. Como ouvinte que ainda não tem jornada com um artista, quero cair na Visão geral…"
- **Por que ESCALATE e não correção automática:** muda o comportamento para quem já abriu o artista mas não começou a jornada.

### [Item 39]: Alternativa às notas da crítica (linha da tabela do Item 1)
- **Fato a confirmar:** houve outra fonte considerada para as notas da crítica, como Metacritic ou AOTY? Se houve, qual foi o motivo para descartar? Se não houve, a linha diz "nenhuma outra fonte aberta e sem chave cobre notas de várias publicações", desde que você confirme.

---

## Contestado

### [Item 40] [`egm-style`]: "Hub" é vago (E-1-M4, linhas 13 e 32)
- **Sugestão:** **CONTEST**.
- **Evidência:**
  - "Hub de quem gosta de música" é a visão registrada em `CLAUDE.md` linha 3 e na nota 0008, linha 7.
  - As linhas 15 a 22, logo abaixo, definem o termo item por item.
- A parte vaga ("guardar tudo o que marcou") é coberta pelas mesmas linhas.

---

## 🟢 Nits corrigidos (PROPOSE FIX)

### [Item 20] [`egm-structural`]: Grupos de histórias em negrito
- **Edição proposta:** trocar os 12 títulos em negrito das linhas 45 a 161 (`**Busca**` e os demais) por `### Busca` e assim por diante.

### [Item 21] [`egm-structural`, `egm-style`]: Histórias do Início no grupo errado; Biblioteca e arquivados
- **Edição proposta:**
  - Criar o grupo `### Início` antes da história 79, com as histórias 79 e 80.
  - História 73: "…com todos os álbuns que têm status, marcador ou escuta, exceto os arquivados, em grade de capas ou em lista."

### [Item 22] [`egm-style`]: Exemplo do Beyoncé invertido; limite da tolerância
- **Edição proposta:** "3. Como ouvinte, quero que a busca tolere erros de digitação e acentos, para achar “Beyoncé” digitando “Beyonce” ou “Beyonse”. Nos resultados do MusicBrainz, vale a tolerância da busca dele."

### [Item 23] [`egm-style`]: "Enquanto olho" (história 6)
- **Edição proposta:** "6. Como ouvinte, quero que os resultados do MusicBrainz entrem abaixo dos que já estão na tela, sem que os itens já mostrados pulem de lugar."

### [Item 24] [`egm-style`]: "A jornada valendo" (história 14)
- **Edição proposta:** "14. Como ouvinte, quero que clicar num álbum abra a página do álbum, com atalho para o artista, e que uma escuta registrada ali conte na minha jornada com esse artista, se eu tiver uma."
- **Atenção:** confira se era isso que você quis dizer.

### [Item 25] [`egm-style`]: "A principal" (história 17)
- **Edição proposta:** "17. Como ouvinte, quero que a aba Jornada venha primeiro e em destaque na página do artista, para que o método de escuta seja o centro do app."

### [Item 26] [`egm-style`]: Palavras sobrando
- **Edição proposta:**
  - história 31: tirar "simplesmente";
  - história 45: "…em meias estrelas, para expressar minha opinião com nuance" → "…em meias estrelas.";
  - história 30, "Ritual do disco": ver o Item 27.

### [Item 27] [`egm-style`]: "Ritual do disco" (história 66)
- **Edição proposta:** "66. Como ouvinte, quero um botão “Terminei” que abra a nota e a resenha, para registrar a escuta assim que o disco acabar."

### [Item 28] [`egm-style`, `egm-structural`]: Nomes, maiúsculas e edição preferida
- **Edição proposta:**
  - Linha 20: "em alta, lançamentos e próximos lançamentos" → "Em alta, Lançamentos e Por vir".
  - Linha 22: "só no fim" → "na Fase 10".
  - Linha 35: "Ranking da discografia e Ramificações ao completar".
  - História 35: acrescentar "…e lembrar a edição escolhida da próxima vez." (S-1-N8)
  - História 55: "a formação da banda" → "a formação (quando for banda)". (E-1-N30)

---

## 🟢 Nits registrados sem correção (DECLINE)

| # | Achado | Motivo |
| --- | --- | --- |
| 41 | S-1-N3: itens da Solução não correspondem às linhas do Roteiro | A Solução descreve o produto; o Roteiro, a ordem. Forçar a correspondência duplicaria texto. |
| 42 | S-1-N5: histórias sem a cláusula "para…" | Quando o benefício é óbvio, a cláusula vira enchimento. |
| 43 | E-1-N15: "analytics" | É o nome da Fase 3 em 0008; trocar só aqui criaria duas palavras para a mesma fase. |
| 44 | E-1-N20, E-1-N23, E-1-N26, E-1-N29 (resenha curta, segundos do Desfazer, faixas das Primeiras impressões, Arqueólogo e bootlegs) | Detalhe de implementação: volta na Etapa 9. |
| 45 | D-1-N7: nota média do artista | Detalhe de implementação: Etapa 9. |
| 46 | D-1-N3: fonte das tendências "por país" | Fase 6, fora do escopo da Fase 1. |
| 47 | D-1-N2: o dono poderia conectar o Spotify antes da Fase 10 | Prioridade decidida em 0008 ("playlists do Spotify como prioridade" foi descartado). Reabra se quiser mudar. |
| 48 | ZO-8 / E-1-N32: distribuição das notas no Diário sobrepõe a Fase 3 | O Diário mostra só o ano filtrado; a Fase 3 traz as estatísticas completas. |
| 49 | E-1-N32: "ordem cronológica" em Minhas Músicas | Detalhe de implementação: Etapa 9. |
| 50 | E-1-N30: arredondamento das estrelas da crítica | Já definido na linha 211. |
| 51 | D-1-N9: tolerância a erros no MusicBrainz | Coberto pelo Item 22. |
| 52 | S-1-N9: fonte das regras de cota do Spotify | A nota 0008 é a fonte registrada. |
| 53 | Nits de formatação não listados acima | Baixo impacto. |
