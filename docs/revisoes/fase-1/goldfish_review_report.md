# Relatório de resolução da Etapa 9

**Status: resolved**

## Decisões do usuário

| Item | Decisão |
| --- | --- |
| E-1 | Opção B: a aba Músicas vira a F1-15, depois do marco. A Fase 1 passa a ter 15 entregas. |
| E-2 | Sim: as marcas de exclusão ficam para a Fase 8. |
| E-3 | Sim: ♥ na gravação clicada, com o título normalizado como reserva; o casamento por posição sai. |
| E-4 | Sim: a bio é liberada na primeira escuta de um disco do artista. |

Todas as correções foram aplicadas, inclusive as escolhas listadas em "Escolhas minhas que valem conferir".

## Arquivos alterados

- `docs/fase-1.md`: linhas 221 em diante substituídas pela proposta; ajustes nas linhas 19 e 45–47, na história 20 e nas tabelas de alternativas e riscos.
- `CLAUDE.md`: referência visual, link do Spotify, opinião primeiro, identificação do app.
- `docs/setup-inicial.md`: etapas 2 a 4, a lista de entregas (agora um resumo que aponta para `fase-1.md`) e a árvore de pastas.
- `docs/decisoes/0007`, `0009` e `0010`: numeração e as decisões desta etapa.

**Alvo:** `docs/fase-1.md`, DetailedRange (linhas 221–322)
**Origem dos achados:** [implementation_readiness_report.md](implementation_readiness_report.md), rodada 1, e os itens N-1 a N-5 da [Etapa 8](intermediate_zoom_out_report.md), confirmados de novo nesta etapa.
**Proposta de texto:** [proposta-decisoes-de-implementacao.md](proposta-decisoes-de-implementacao.md). Ela substitui as linhas 221–322 inteiras.

## Como a proposta foi pensada

Os achados técnicos se cruzam: esquema, cache, edições, ♥ e backup dependem uns dos outros. Por isso a correção é uma versão inteira da parte de implementação, e não dezenas de remendos. O critério para decidir o que entra no documento:

- **Decisões compartilhadas, que precisam ser iguais em todas as sessões:** entram no documento. São o esquema, o formato do backup, as regras de domínio, o cliente das APIs, as rotas, os termos e o mapa das entregas.
- **Decisões locais de uma sessão:** ficam para o plano da sessão, no passo "Planejar" do ritual de `setup-inicial.md`. São a lista de arquivos de cada entrega e os casos de teste detalhados.

A proposta usa caminhos de link relativos à pasta `revisoes/fase-1/` (`../../decisoes/…`). Ao aplicar no `fase-1.md`, eles voltam a ser `decisoes/…`.

## Totais

| Categoria | Quantidade |
| --- | ---: |
| PROPOSE FIX (resolvido na proposta ou em edição listada) | 41 |
| ESCALATE (decisão sua) | 4 |
| CONTEST | 2 |
| DECLINE | 9 |

---

## 🔴 Blockers

### [Item 1] [`egm-implementation-readiness`, `egm-codebase-details`]: Não há esquema nem formato do backup
- **Sugestão:** **PROPOSE FIX**.
- **Onde fica na proposta:** "Dados do usuário".
  - Tabela do esquema: 11 tabelas, com chave e campos.
  - Regra de IDs: UUID para registros que se repetem; MBID como chave para os que existem um por item. Isso resolve o conflito apontado no N-2 da Etapa 8.
  - Retratos por tipo de registro.
  - Formato JSON do backup, com versão e nome do arquivo.
  - Os dados que não tinham tabela ganham uma: `revelacoes`, `buscasAbertas`, `edicaoPreferida` (dentro de `biblioteca`), `linksSpotify` por edição, e `ultimaExportacao` e `lembreteAdiadoAte` em `configuracoes`.

### [Item 2] [`egm-implementation-readiness`, `egm-codebase-details`]: As entregas não têm escopo e dependem de entregas posteriores
- **Sugestão:** **PROPOSE FIX** para o mapa e **CONTEST** para a lista de arquivos.
- **Onde fica na proposta:** a tabela "Escopo e entrega" passa a dizer, para cada F1-n, o conteúdo, as histórias, as dependências e o que fica provisório:
  - **F1-5:** a camada "itens do usuário" começa vazia, e cada entrega seguinte registra sua fonte.
  - **F1-6:** mostra a bio oculta desde já; revelar a bio vem na F1-11.
  - **F1-7:** desfaz escuta e nota; o desfazer do ♥ vem na F1-9. Ganha um painel de registro aberto pela discografia, que a F1-9 reaproveita.
  - **Telas que não tinham dona:** Configurações na F1-7; Minhas Músicas e Listas na F1-9; "Continuar" no Início na F1-8; a fileira Quero ouvir na F1-10; as mensagens de erro na F1-2.
- **CONTEST da lista de arquivos por entrega:** o ritual em `setup-inicial.md`, passo 2 ("Planejar"), já exige em cada sessão "quais arquivos vai mexer e quais testes vai escrever", antes de qualquer código. Repetir isso no documento envelheceria na primeira sessão.
- **Atenção:** o painel de registro aberto pela discografia, na F1-7, é escolha minha. Sem ele, não haveria onde marcar "ouvido" antes da página do álbum.

### [Item 3] [`egm-implementation-readiness`, `egm-codebase-details`]: As regras da aba Músicas
- **Sugestão:** **ESCALATE** (Item E-1, abaixo).

### [Item 4] [`egm-implementation-readiness`, `egm-codebase-details`]: O estudo da Wikipedia e a forma de exibi-lo
- **Sugestão:** **PROPOSE FIX**.
- **Onde fica na proposta:** a seção nova "Estudo do disco (F1-12)":
  - o artigo é achado pelo Wikidata;
  - o texto vem da API de extratos em **texto puro**, o que resolve também a escolha "texto ou HTML" da tabela de riscos;
  - uma tabela leva os títulos de seção em português e em inglês às quatro partes, com uma lista do que é ignorado e o resto em "Mais".
- **Também resolvido:**
  - O "Na época" usa a parte Contexto e, se ela não existir, o primeiro parágrafo do artigo.
  - Os rótulos do Wikidata vêm em português, com o inglês como reserva.
- **Edição extra no `fase-1.md`:** na tabela de riscos, a mitigação de XSS passa a dizer "Texto puro da API de extratos; nenhum HTML do artigo é inserido".
- **Atenção:** a lista de títulos de seção é proposta minha. A existência da API de extratos com títulos de seção em texto puro deve ser conferida no planejamento da F1-12.

### [Item 5] [todos]: A regra de reedição se contradiz
- **Sugestão:** **PROPOSE FIX**.
- **Justificativa:** a nota [0006](../../decisoes/0006-levantamento-links-do-spotify.md), decisão sua, diz que a regra "precisa ser corrigida antes de ir para a interface". O problema é o aviso de link, que aparece primeiro na F1-9. O agrupamento das reedições na linha do tempo (F1-6) não é afetado, porque as edições digitais posteriores são de fato o mesmo disco.
- **Edição proposta:**
  - a F1-3 migra a regra sem mudança e com testes;
  - a correção da #2 entra antes da F1-9;
  - as Notas passam a dizer "antes da F1-9".
- **Edição extra no `fase-1.md`:** na tabela de riscos, "Antes da F1-3" vira "Antes da F1-9".

---

## 🟡 Majors resolvidos na proposta (PROPOSE FIX)

| # | Achado | Onde fica na proposta |
| --- | --- | --- |
| 6 | C-1-M5 / R-1-M4: `User-Agent` no navegador | Camadas › Identificação. A F1-2 começa verificando o mecanismo na documentação atual e ajusta o `CLAUDE.md`. Identificador: o do script do levantamento. |
| 7 | C-1-M4: nova tentativa em 503 | Camadas › Nova tentativa. Política do script do levantamento; `retry: false` no TanStack Query. |
| 8 | C-1-M3: uma consulta paginada para as edições | Camadas › Edições de um álbum. |
| 9 | R-1-M4, C-1 N10, IC-2, IC-3 (Etapa 5): fila, prioridade, outras APIs, validade, dado vencido | Camadas: duas prioridades, cancelamento, outras APIs fora da fila de 1 req/s, tabela de validade completa, dado vencido servido sem rede. |
| 10 | IC-6 (Etapas 5 e 8): cache no banco do usuário | Banco de cache próprio (`discoteca-cache`). É compatível com a nota 0004, que já pedia o cache separado dos dados do usuário. |
| 11 | C-1-M6: foto do artista | Fontes: P18 do Wikidata, com iniciais quando não houver foto. |
| 12 | C-1-M15 / R-1-M3 / E-1-M6: índice local e comparação tolerante | Busca › Índice local e Comparação tolerante: caminho, formato, atualização, download em `/qa/`, regra de tolerância com caso de aceite e sem biblioteca. Resolve também "embutido × baixado". |
| 13 | R-1-M3, E-1-N7: relevância, popularidade, duplicatas, quantidade | Busca › Ordem dos resultados e Camada MusicBrainz (até 25 resultados, MBID repetido descartado). |
| 14 | IC-7: o que são "buscas anteriores" | Os resultados abertos, guardados em `buscasAbertas`. |
| 15 | C-1-M1 / R-1-M2: prioridade do link do Spotify | Regras de domínio › Link do Spotify: a edição exibida decide; o link colado fica por edição. |
| 16 | C-1-M2: escolha da edição original | Regras de domínio › Edição original (algoritmo do protótipo, com desempate). |
| 17 | C-1-M8 / R-1-M7: média da crítica, "A−" Unicode, NaN | Regras de domínio › Nota da crítica. |
| 18 | C-1-M9: datas parciais, desempate, discos futuros, paginação | Regras de domínio › Datas. |
| 19 | C-1-M10 / R-1-M8 / E-1-N1: nota atual, data da escuta, disco já ouvido | Dados › Nota e escutas. |
| 20 | C-1-M12 / N-1 (Etapa 8): retrato magro; Início sem rede | Dados › Retratos: por tipo de registro, com o retrato do próximo disco na jornada. |
| 21 | R-1-M11 / E-1-M5: lembrete e `persist()` | Dados › Armazenamento persistente e Lembrete de backup (o lembrete passa para a F1-14, o que alivia a F1-7, N-5). |
| 22 | E-1-M7: ordem da importação | Dados › Backup: cinco passos em ordem, com a validação antes da confirmação. |
| 23 | E-1-M8: "o retrato não substitui a fonte" | Dados › Retratos: diz quando a cópia é gravada e atualizada e qual valor vence. |
| 24 | R-1-M10 / ZO-10: Ouvindo agora | Telas › Ouvindo agora: aberta pelo álbum, não muda status. |
| 25 | R-1-M5 / C-1-M16: build e ambientes | Ambientes: `base`, modo do Vite, nomes dos bancos, workflow, tabela de rotas. F1-1: `fake-indexeddb`, `user-event`, `strict` e regra contra `any`. |
| 26 | R-1-M6: estratégia de erro | Camadas › Erros: tipos, comportamento das telas e mensagens. |
| 27 | R-1-M12: testes das partes arriscadas | Decisões de teste › Casos obrigatórios; Playwright local antes da promoção. Os testes de cada entrega ficam no plano da sessão (ver Item 2). |
| 28 | E-1-M2: "original" com quatro sentidos | Seção nova "Termos", com quatro termos distintos. "Álbum original" de uma música vira "álbum de origem". |
| 29 | E-1-M10: ordem de Minhas Músicas | Telas › Minhas Músicas. **Escolha minha:** artistas em ordem alfabética e, dentro de cada um, a ordem de lançamento. |
| 30 | E-1-M5: duração do Desfazer | 5 segundos. **Escolha minha**; o protótipo usava 2,4 s. |
| 31 | E-1-M9: "seção de contexto" | Opinião primeiro › Na época, com reserva quando a seção não existe. |
| 32 | R-1-N1: "disco anterior" e integrantes sem data | Opinião primeiro › Na época. |
| 33 | R-1-N2: filtros e ordenação da Biblioteca | Telas › Biblioteca: filtros combinados com "e", itens sem nota no fim. |
| 34 | C-1-N4, N5, N6, N9: o que reaproveitar e o que não portar do protótipo; bibliotecas | Regras de domínio, no fim da seção; Camadas › Fluxo de dados. |
| 35 | C-1-N2, N3: ordem do `kindOf`; comportamento do `cleanSpotify` | Regras de domínio. |
| 36 | C-1-N10: fixtures da reedição | Regras de domínio › Original × reedição. |
| 37 | Style, vários Nits: "Nunca busca", "usuário" × "dono do app", "pontos" × "níveis", 100 ms, "um ou dois fluxos", "ainda não há testes", TypeScript como decisão de teste, títulos em negrito, "Começa do zero", "Próximos passos", o marco repetido na linha 226 | Corrigidos no texto da proposta. |

## Edições fora das linhas 221–322 (PROPOSE FIX)

| # | Arquivo | Edição |
| --- | --- | --- |
| 38 | `fase-1.md`, linha 19 (Solução) | A lista do que fica oculto passa a ser fechada: "(notas da crítica, prêmios, estudo e bloco “Na época” de cada disco, e a bio do artista)". Resolve o "qualquer texto que traga opinião" (N-4). |
| 39 | `fase-1.md`, tabela de riscos | XSS: "Texto puro da API de extratos" (Item 4). Reedição: "Antes da F1-9" (Item 5). Alternativas: o registro do Metacritic passa a apontar para a nota 0010 (N-6). |
| 40 | `CLAUDE.md` | Linha 5: a referência visual passa a ser o `DESIGN.md` (gerado antes da F1-5), e o protótipo serve para regras e fluxos (E-1-M3). Linha 13: incluir a bio e o "Na época" na lista do que fica oculto (N-4). |
| 41 | `setup-inicial.md` | Na tabela de entregas: coluna "Entrega" com F1-n e a nota "a lista de referência é a de `fase-1.md`" (E-1-M4). Linhas 34–35: "Entregas F1-1 a F1-6 … vê a discografia" (ZO-1). Árvore de pastas: tirar `lastfm.ts` e `spotify.ts`; tabelas e telas conforme a Fase 1, sem Perfil (C-1 N1). |

---

## Decisões suas (ESCALATE)

### [Item E-1]: A aba Músicas
- **Por que é sua:** definir bem a aba exige escolhas de produto. Sem consultas extras (a 1 req/s), a busca do MusicBrainz não diz se uma gravação é regravação de outro artista, e agrupar por "título + artista" junta as regravações do próprio artista na mesma linha, o que contradiz a história 11, que você aprovou.
- **Opção A, regras simples com limitações declaradas:**
  - uma linha por título normalizado + artista;
  - álbum de origem: o álbum de estúdio mais antigo entre os lançamentos que a busca devolve;
  - ao vivo, remix e demo detectados pelos tipos secundários e pela desambiguação;
  - regravações de outros artistas **não** são escondidas (aparecem com o próprio artista, ordenadas pela popularidade);
  - "Taylor's Version" e afins aparecem como linhas próprias, depois das originais quando a popularidade for menor;
  - as histórias 11 e 12 seriam ajustadas para essa realidade.
- **Opção B, adiar:** a F1-5 entrega Artistas e Álbuns. A aba Músicas vira uma entrega depois do marco (F1-15) ou fica para outra fase. O caminho até o primeiro uso real encurta (ZO-1 e N-5).
- **Minha recomendação:** B. O marco fica mais perto, e as regras da aba podem ser decididas com o app já em uso.

### [Item E-2]: Marcas de exclusão (o Item 35 da Etapa 7, estreitado)
- **O problema:** as Etapas 8 (N-2) e 9 (C-1-M13) mostraram que as marcas de exclusão:
  - obrigam toda consulta a filtrá-las;
  - não são necessárias para a primeira subida dos dados a uma conta;
  - são desfeitas pela importação.
- **Recomendação:** manter os IDs únicos e as datas de criação e alteração, como você aprovou, e adiar as marcas de exclusão para a Fase 8, que fará uma migração normal.

### [Item E-3]: Casamento do ♥ entre edições (o Item 31 da Etapa 7, simplificado)
- **O problema:** a regra que recomendei (gravação, depois posição, depois título) não define o momento do clique e quebra com remasters que mudam a ordem das faixas (N-3, R-1-M9).
- **Recomendação:**
  - o ♥ fica na gravação clicada e aparece em qualquer edição com a mesma gravação;
  - sem gravação em comum, casa pelo título normalizado;
  - a posição sai da regra;
  - Minhas Músicas mostra todos os ♥.

### [Item E-4]: Quando a bio do artista é liberada
- **O problema:** a bio não pertence a um disco, então hoje só sai pela revelação manual ou pela configuração geral (N-4).
- **Recomendação:** liberar na primeira escuta de qualquer disco do artista.
- **Efeito colateral:** quem cai na Visão geral sem jornada (história 18) vê a ficha (origem, início, integrantes, gêneros) e o botão "Revelar bio".

---

## Contestados

| # | Achado | Evidência |
| --- | --- | --- |
| C1 | R-1-B2 / C-1-M17: lista de arquivos por entrega no documento | Passo 2 do ritual em `setup-inicial.md`: o plano de cada sessão lista arquivos e testes antes do código. |
| C2 | R-1-M12: testes associados a cada entrega no documento | Mesmo motivo: o plano da sessão define os testes da entrega. Os casos obrigatórios das partes arriscadas entraram na proposta. |

## Registrados sem correção (DECLINE)

| # | Achado | Motivo |
| --- | --- | --- |
| D1 | R-1-N3: nota média do artista | Decisão local da F1-7: média das notas atuais dos discos do modo; ver no plano da sessão. |
| D2 | R-1-N4: F1-1 monta o layout antes do `DESIGN.md` | Aceito: o layout da F1-1 está marcado como provisório. |
| D3 | R-1-N5: parâmetros da busca, itens das Primeiras impressões | Decisão local das F1-5 e F1-8. |
| D4 | C-1-N8: formato da cópia de Minhas Músicas | A história 77 já decide: "Artista — Faixa". |
| D5 | E-1-N5: justificativa repetida | Saiu na proposta, junto com o resto do texto de status. |
| D6 | E-1-N9, N10, N11: metáforas e juízos de valor | Reescritos onde o texto foi refeito; o resto é de baixo impacto. |
| D7 | ZO-3 (Etapa 5): persistidor do TanStack Query | O cache em banco próprio resolve o acoplamento (IC-6). Trocar pelo persistidor fica como opção no plano da F1-2, sem mudar o documento. |
| D8 | ZO-5 (Etapa 5): peso do estudo e do "Na época" | Decidido no Item 4 com regras concretas; o peso foi aceito. |
| D9 | ZO-11 (Etapa 5): consultas do protótipo | Já listadas em "O que reaproveitar do protótipo". |

## Escolhas minhas que valem conferir

São números ou critérios que não vieram de você nem de uma nota de decisão:
- 100 ms para os resultados locais (história 2, aprovado na Etapa 7);
- tolerância de 1 erro em termos de 4 a 7 letras e 2 a partir de 8;
- até 25 resultados do MusicBrainz;
- 5 s de Desfazer;
- lembrete de backup depois de 30 dias, adiável por 7;
- até 30 edições no seletor e até 600 álbuns por artista (números do protótipo);
- painel de registro na discografia (F1-7);
- ordem de Minhas Músicas;
- a tabela de títulos de seção da Wikipedia.
