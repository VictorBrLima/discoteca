# Etapa 8: revisão intermediária de visão geral de `docs/fase-1.md`

- **Alvo:** arquivo inteiro, depois das edições da Etapa 7 (FeatureRange 1–220, DetailedRange 221–322).
- **Revisor:** `egm-zoom-out`, com o padrão `zoom-out-standard`. Ele recebeu os relatórios das Etapas 5 e 7 para auditar o que foi acrescentado.
- **Contexto:** `CLAUDE.md`, `especificacao.md`, `setup-inicial.md`, `decisoes/0001` a `0010`.

## Veredito

Não há bloqueio. Ficaram mais fáceis de achar o contexto, os objetivos, o marco e o que fica fora do escopo. Foram bons acréscimos:
- a seção Objetivos;
- "Fora do escopo" subir para perto do começo;
- a tabela de riscos;
- a numeração F1-n;
- a exportação do backup na F1-7.

As edições também trouxeram custos:
- **Uma contradição nova:** o Início não se monta sem rede, ao contrário do que o documento diz.
- **Dois acréscimos que a Fase 1 não precisa:** marcas de exclusão e um casamento do ♥ em três passos.
- **Uma regra pela metade:** quando a bio oculta é liberada.
- **Mais trabalho antes do marco:** a F1-7 cresceu.
- **Achados da Etapa 5 ainda abertos:** o escopo da busca, o cache feito à mão, a regra de reedição e o peso do estudo e do "Na época".

---

## Achados novos nas edições da Etapa 7

### 🟡 N-1: O retrato não resolve o Início
- **Onde:** linha 269; história 80; linha 291.
- **Problema:** a linha 269 diz que o Início se monta sem consultar o MusicBrainz. Mas a fileira principal do Início é o próximo disco de cada jornada, e ele não é um registro do usuário: sai da discografia, que fica em cache por 7 dias.
- **Consequência:** com o cache vencido, 10 jornadas ocupam cerca de 10 s de fila antes de qualquer busca. É o problema do IC-2, que o texto dá como resolvido.
- **Correção:** tirar o Início da lista, ou guardar na jornada um retrato do próximo disco, atualizado a cada escuta.
- **Lacuna menor:**
  - Os campos do retrato (título, artista, ano, capa) descrevem um álbum. Minhas Músicas precisa também do título da faixa e do nome do álbum.
  - "Cada registro do usuário" inclui listas e configurações, que não precisam de retrato.
  - A correção é dizer, por tipo de registro, o que a tela que o lista precisa.

### 🟡 N-2: As marcas de exclusão não são necessárias na Fase 1 e conflitam com a regra de IDs
- **Onde:** linha 270; comparar com as linhas 265, 276 e 280.
- **Custo:** IDs únicos e datas são baratos e podem ficar. Já as marcas de exclusão obrigam toda leitura a filtrá-las: contagens da Biblioteca, a regra "apagar a última escuta devolve o status", o Diário, Minhas Músicas e o Desfazer.
- **O motivo declarado não as exige:** a primeira subida dos dados para uma conta manda o estado atual. As marcas só importam para juntar dados de vários aparelhos, e isso é problema de desenho da Fase 8.
- **Conflito com a regra de IDs:** status, ♥ e links colados existem um por álbum ou por gravação. Com ID único e marcas de exclusão, apagar e recriar o mesmo item deixa duas linhas para o mesmo ID do MusicBrainz.
- **A importação desfaz o controle:** a importação substitui tudo, inclusive as marcas e as datas.
- **Recomendação:**
  - manter os IDs únicos e as datas;
  - adiar as marcas de exclusão para a Fase 8, o que é uma migração normal do Dexie;
  - tratar isso como estreitamento do Item 35, não como reversão.

### 🟡 N-3: O ♥ entre edições ficou pesado e pela metade
- **Onde:** linha 267; histórias 39 e 76.
- **Problemas:**
  - **Falta o lado da gravação:** quando o ♥ é dado num remaster, o app precisa mapear a faixa de volta para a gravação da edição original no momento do clique.
  - **A posição é frágil:** faixas bônus no meio, discos múltiplos e remasters com outra ordem quebram o casamento.
  - **Minhas Músicas fica ambígua:** ela lista todos os ♥ e não depende de edição, então não se sabe o que acontece com o "aparece só quando a edição está selecionada".
- **Alternativa mais simples:**
  - guardar o ♥ na gravação efetivamente clicada, junto com o álbum;
  - mostrá-lo em qualquer edição que tenha a mesma gravação;
  - se não houver, usar só o título normalizado dentro do álbum como recurso;
  - abandonar o casamento por posição;
  - Minhas Músicas mostra todos os ♥, inclusive de faixas bônus.

### 🟡 N-4: A bio oculta não tem regra de liberação e esvazia a história 18
- **Onde:** linhas 19, 81 (história 18), 83 (história 20), 128–129, 285, 299.
- **Problemas** (a decisão de ocultar a bio não está sendo reaberta, só o que decorre dela):
  1. A crítica de um disco é liberada pela escuta. A bio não pertence a um disco, então só sai pela revelação manual ou pela configuração geral. Falta dizer se ouvir algum disco, terminar a jornada ou nada disso libera a bio.
  2. A história 18 manda quem não tem jornada para a Visão geral "para entender quem ele é". Com a bio oculta por padrão, essa aba fica quase vazia.
- **Texto aberto demais:** "qualquer texto que traga opinião" (linha 19) deixa o implementador esconder outros textos. Trocar por uma lista fechada.
- **Divergência:** o `CLAUDE.md`, na linha 13, ainda lista só "Crítica, prêmios e estudo".

### 🟡 N-5: Mais trabalho antes do marco
- **Onde:** linhas 47, 225, 269–271, 280.
- **O que a F1-7 passou a carregar:**
  - escutas, status e marcadores;
  - desfazer;
  - exportação;
  - `persist()`;
  - lembrete de backup;
  - migrações testadas;
  - IDs únicos, datas e marcas de exclusão;
  - retratos de todos os registros.
- **Consequência:** somado ao escopo da busca, que não mudou (ZO-1), o caminho até o primeiro uso real cresceu.
- **Recomendação:** manter na F1-7 só o que é barato e protege os dados (exportação e `persist()`). As marcas de exclusão, os retratos de quem não precisa e o lembrete podem ir para a F1-10 ou depois.

### 🟢 N-6: As tabelas deixaram pontas soltas
- **Linha 212:** o levantamento do Wikidata é um trabalho novo, sem entrega nem pendência, e sem regra para o caso de a cobertura sair ruim.
- **Linha 216:** "texto ou HTML sanitizado" deixa a escolha aberta, mas a história 61 já escolheu texto.
- **Linha 203:** o registro da alternativa do Metacritic diz "Esta revisão"; deveria citar a nota 0010.
- **Linha 196:** a tabela aprova o cache feito à mão sem citar a alternativa óbvia, o persistidor do TanStack Query (ZO-3).

### 🟢 N-7: Só discos originais na busca torna EPs e discos ao vivo impossíveis de achar
- **Onde:** história 9, linha 250.
- **Problema:** a aba Álbuns nunca mostra EP, ao vivo ou trilha, e não tem filtro. Esses discos só são alcançáveis pela página do artista, embora o modo Completo os inclua. Pode ser intencional, mas precisa estar escrito.

### 🟢 N-8: O marco aparece duas vezes
- **Onde:** linhas 47 e 226.
- **Correção:** a linha 226 não acrescenta nada além do link e pode sair.

---

## Situação dos achados da Etapa 5

| ID | Situação | Observação |
| --- | --- | --- |
| ZO-1 | **Aberto** | O escopo da busca (F1-4 e F1-5) não mudou e a F1-7 cresceu. O `setup-inicial.md`, nas linhas 34 e 35, ainda diz que depois das entregas 1 a 5 a discografia aparece, mas ela é a F1-6. |
| ZO-2 | **Quase resolvido** | O risco e a alternativa estão na linha 210. A linha 246 ainda dá 1000/1000/1000 como certo, e a nota 0007 (linha 18) ainda diz "issue 4". |
| ZO-3 | **Aberto** | A linha 196 agora aprova o cache feito à mão. |
| ZO-4 | **Parcial** | A história 36 descreve o comportamento, mas a linha 257 ("sem mudança") ainda contradiz as linhas 213 e 320. |
| ZO-5 | **Aberto** | Ocultar o "Na época" acrescenta uma regra e não reduz a análise dos artigos. |
| ZO-6 | **Parcial** | Corrigido dentro do `fase-1.md`. Fora dele, o `setup-inicial.md` usa "#" de 1 a 14 e "issue #N" no ritual, e a nota 0009 (linha 12) diz "issue 7" e "issue 10". |
| ZO-7 | **Resolvido** | Resta a linha 13 do `CLAUDE.md`. A árvore de pastas do `setup-inicial.md` ainda cita `lastfm.ts` e Perfil. |
| ZO-8 | **Descartado (Item 48)** | O motivo é aceitável. |
| ZO-9 | **Aberto e pior** | Abandonado e Arquivado agora também mudam a escolha do próximo disco. |
| ZO-10 | **Aberto** | Nada diz que abrir o Ouvindo agora não muda o status. |
| ZO-11 | **Aberto** | A consulta SPARQL ao Wikidata e a busca da Wikipedia em português do protótipo continuam fora da lista. |
| ZO-12 | **Aberto (Etapa 9)** | Há mais detalhe de implementação nas linhas 267 e 269–271. |
| IC-1 | **Parcial** | O comportamento está na história 36; o método fica para a pendência #2. |
| IC-2 | **Parcial** | O retrato não resolve o Início (N-1), e a fila continua sem prioridade. |
| IC-3 | **Aberto** | A história 88 fixou a validade de 7 dias e não serve o dado vencido quando o MusicBrainz está ocupado. |
| IC-4 | **Resolvido** | |
| IC-5 | **Aberto** | Aceitável para um único usuário. |
| IC-6 | **Aberto e mais relevante** | Com migrações testadas, cada mudança no cache vira migração dos dados do usuário. |
| IC-7 | **Aberto** | Não se sabe se "buscas anteriores" significa o texto digitado ou os resultados abertos. |
| IC-8 | **Aberto** | Pode esperar. |

## Prioridade antes do `/to-tickets`

1. N-1: a contradição do Início.
2. ZO-4: alinhar as linhas 257 e 320.
3. N-2: decidir se as marcas de exclusão ficam.
4. N-3: definir o lado da gravação do ♥.
5. N-4: a regra de liberação da bio.
6. ZO-1 e N-5: decidir se o que vem antes do marco é enxugado.
7. ZO-3, IC-3 e IC-6: repensar o cache de uma vez.
