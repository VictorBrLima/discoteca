# Etapa 5: revisão de visão geral (Zoom Out) de `docs/fase-1.md`

- **Alvo:** `docs/fase-1.md`, arquivo inteiro (FeatureRange 1–170, DetailedRange 171–276)
- **Contexto dos revisores:** `CLAUDE.md`, `docs/especificacao.md`, `docs/setup-inicial.md`, `docs/decisoes/0001` a `0009`. A issue #2 do GitHub ficou de fora, por decisão do usuário.
- **Revisores:** `egm-zoom-out` (padrão `zoom-out-standard`) e `egm-inventive-catalyst` (modo REVIEW). Os dois rodaram isolados, sem o histórico da conversa.

## Resumo

Ninguém achou bloqueio. Os dois revisores consideram o contexto suficiente, o objetivo claro e o roteiro em fases um bom jeito de adiar o que é especulativo.

Os problemas de verdade são três:

1. **Escopo antes do marco.** A busca completa e o estudo do disco são as partes mais caras da Fase 1, e a busca inteira vem antes do marco da issue 9.
2. **Infraestrutura refeita à mão.** O cache e o descarte de buscas antigas reconstroem o que o TanStack Query já oferece, e a fila única não tem prioridade.
3. **Contradições internas.** A regra original × reedição é "sem mudança" na linha 207 e "corrigida antes da issue 3" na linha 273. Além disso, a numeração das issues do plano colide com a do GitHub.

O Inventive Catalyst também aponta um risco que o documento não trata: perda de dados por despejo do armazenamento do navegador antes da Fase 8.

| Severidade | Zoom Out | Inventive Catalyst |
| --- | --- | --- |
| 🟡 Major | 5 | 4 |
| 🟢 Nit | 7 | 4 |

---

## Parte A: Zoom Out (simplicidade e escopo)

O revisor confirmou duas afirmações no repositório:
- As funções do protótipo existem (`prototipo/discoteca.html`, linhas 238–258).
- `src/` ainda é só o esqueleto do Vite, então não há código do app para reaproveitar.

### 🟡 ZO-1: A busca é a parte mais cara da Fase 1 e vem inteira antes do marco usável
- **Onde:** linhas 24, 45–62, 175–176, 193–202.
- **Problema:** as issues 4 e 5 colocam muita coisa antes da página do artista (issue 6) e do marco (issue 9):
  - índice embutido de cerca de 3000 itens, gerado por script;
  - comparação tolerante a erros de digitação e acentos;
  - mesclagem dos resultados remotos sem deslocar os locais, com linhas de esqueleto;
  - fila que descarta buscas antigas;
  - três abas;
  - agrupamento de gravações em uma linha por música;
  - cálculo do "álbum original" de cada música;
  - ocultação de versões ao vivo, remixes, demos e regravações;
  - consulta de popularidade em lote no ListenBrainz.
- **Por que importa:**
  - O app tem um único usuário, que quase sempre busca um artista para começar a jornada. O protótipo faz isso com uma chamada ao MusicBrainz (linha 287 do protótipo).
  - A aba Músicas exige dados que a busca do MusicBrainz não entrega barato com o limite de 1 req/s: o álbum original de cada música e se a gravação é regravação de outro artista.
- **Alternativa:** publicar o marco só com a aba Artistas (ou Artistas e Álbuns), usando o MusicBrainz e uma camada local feita dos dados do usuário e do cache. A aba Músicas e o índice embutido dos 1000 mais ouvidos ficam para depois da issue 9 ou para outra fase.
- **Inconsistência relacionada:** a linha 35 de `setup-inicial.md` diz que, depois das issues 1 a 5, você digita "Radiohead" e vê a discografia. Mas a discografia é a issue 6 (linha 175), então a primeira fatia vertical não termina mais em algo usável.

### 🟡 ZO-2: O índice de busca depende de uma fonte não confirmada, e o documento não diz isso
- **Onde:** linhas 191, 196.
- **Problema:** a decisão 0007, na linha 18, registra que os rankings globais de artistas e de gravações do ListenBrainz devolveram uma página antibot pela linha de comando. Só o ranking de álbuns funcionou. Mesmo assim, o `fase-1.md` apresenta o índice 1000/1000/1000 como decidido. A decisão 0005 ainda lembra que a cobertura é fraca para artistas brasileiros e menores.
- **Correção:** registrar o risco nas Notas, ao lado da outra pendência, e definir a alternativa já na especificação, por exemplo um índice só de álbuns mais os artistas desses álbuns. Não deixar essa decisão para a issue 4.

### 🟡 ZO-3: Cache persistente e descarte de buscas antigas feitos à mão, quando o TanStack Query já oferece
- **Onde:** linha 190; testes na linha 260.
- **Problema:** o documento adota o TanStack Query, mas o limita a "carregando e erro em memória". Depois especifica um cache próprio no IndexedDB, com validade por tipo, e uma fila que descarta buscas antigas.
- **O que o TanStack Query já oferece:**
  - `staleTime` e `gcTime` por consulta, que cobrem a validade por tipo;
  - um persistidor (`persistQueryClient` com armazenamento no IndexedDB e `maxAge`);
  - cancelamento de consultas via `AbortSignal`, que cobre o descarte de buscas antigas.
- **O que precisa ser próprio:** só a fila com limite do MusicBrainz (1 req/s, `User-Agent`, nova tentativa em 503).
- **Recomendação:**
  - usar a persistência e o cancelamento do TanStack Query;
  - manter `src/api` como uma camada fina de fetch com limite de taxa;
  - rever a decisão 0004.
- **Ressalva do revisor:** ele não conferiu a API atual de persistência do TanStack Query na documentação. É preciso conferir na implementação.

### 🟡 ZO-4: A regra original × reedição é descrita de dois jeitos contraditórios
- **Onde:** linhas 207, 210, 273; decisão 0006.
- **A contradição:**
  - A linha 207 diz que `reissueTag` migra "sem mudança" e que as correções vêm depois, um caso real por vez.
  - A linha 273 diz que a correção (issue #2) precisa ser resolvida antes da issue 3, que é justamente a da migração.
  - Quem lê não sabe se a issue 3 entrega a regra antiga ou a corrigida.
- **Causa provável:** a medição da decisão 0006 já aponta a causa. Marcar "reedição" só pela data está errado para os lançamentos digitais da era do streaming (21,7% do top 1000, 37% do top 100). Os marcadores no título (remaster, deluxe, anniversary) continuam válidos.
- **Alternativa:** uma correção estrutural é mais simples que uma série de remendos por fixture. Parar de usar só a data como sinal de reedição para o aviso do link, manter os marcadores no título e suavizar ou tirar o aviso de "link de outra edição" (linha 210).
- **Correção:** decidir isso antes de criar os tickets e fazer as linhas 207 e 273 dizerem a mesma coisa.

### 🟡 ZO-5: O estudo do disco e o bloco "Na época" são heurística pesada no caminho crítico
- **Onde:** linhas 55–63, 175 (issue 12), 233–234.
- **O que o documento pede:**
  - encaixar os títulos de seção da Wikipedia, que variam por artigo e por idioma, em quatro partes fixas, com as sobras em "Mais";
  - montar a formação na data do disco a partir das relações de integrante do MusicBrainz, que muitas vezes não têm data;
  - comparar com o disco anterior: anos de intervalo, quem entrou e quem saiu.
- **Por que importa:** é análise frágil para uma camada que é um extra. Além disso, sobrepõe a Fase 4 (Artista a fundo).
- **Alternativa para a Fase 1:**
  - mostrar as seções do próprio artigo na ordem em que aparecem, no idioma disponível, com link para o artigo;
  - no "Na época", mostrar só o ano e o primeiro parágrafo de contexto;
  - levar a comparação de formação para a Fase 4.

### 🟢 ZO-6: Os números das issues colidem
- **Onde:** linhas 175, 273.
- **Problema:** "issue 2" na lista da Fase 1 é o cliente do MusicBrainz, mas "issue #2" na linha 273 é a pendência no GitHub. Isso piora quando o `/to-tickets` criar os números reais.
- **Correção:** chamar os itens do plano por nome ou com um prefixo como "F1-n" e reservar "#n" para o GitHub.

### 🟢 ZO-7: Documentos antigos contradizem o `fase-1.md`
- **Onde:** linha 24, comparada com a decisão 0007 (linha 14, que fala em "13 issues") e a decisão 0006 (linha 19, que chama de "issue 8" o que agora é a issue 9).
- **O caso mais sério:** `especificacao.md`, que o `CLAUDE.md` manda ler primeiro, ainda põe na Fase 1 o Last.fm, Minhas Músicas sincronizada com o Spotify, o Perfil e a nota por faixa.
- **Correção:** dizer explicitamente que o `fase-1.md` e as decisões prevalecem sobre o `especificacao.md`.

### 🟢 ZO-8: A Fase 1 inclui analytics que pertencem à Fase 3
- **Onde:** linhas 83 e 245 (distribuição das notas no ano, no Diário), comparadas com a linha 34 (a Fase 3 tem a distribuição de notas).
- **Correção:** tirar da Fase 1 ou reconhecer a sobreposição.

### 🟢 ZO-9: A Biblioteca tem mais formas de organizar do que uma primeira versão precisa
- **Onde:** linhas 70–75, 222–225, 241.
- **Problema:** são quatro marcadores combináveis sobre três status, e algumas combinações dizem pouco:
  - Prioridade só faz sentido junto com Quero ouvir;
  - Abandonado se sobrepõe ao status Ouvindo.
- **Alternativa:** status, Favorito e Arquivado provavelmente bastam antes do uso real. Prioridade e Abandonado podem entrar se o marco mostrar que fazem falta.

### 🟢 ZO-10: O status "Ouvindo" e a tela "Ouvindo agora" têm nomes parecidos
- **Onde:** linhas 64–68.
- **Problema:** os nomes levam a perguntar se abrir a tela muda o status. A linha 109 diz que nada é marcado automaticamente.
- **Correção:** uma frase que esclareça evita que a implementação derive.

### 🟢 ZO-11: A lista do que reaproveitar do protótipo está incompleta
- **Onde:** linhas 204–211.
- **O que falta:** o protótipo já tem duas consultas prontas que não estão listadas:
  - a consulta SPARQL ao Wikidata para notas da crítica (P444) e prêmios (perto da linha 350);
  - a busca do artigo da Wikipedia que prefere o português (linhas 330–336).
- **Correção:** listar as duas como origem da migração, para as issues 11 e 12 partirem de consultas já testadas.

### 🟢 ZO-12: Detalhe de implementação e processo de ambientes poderiam ser mais leves
- **Onde:** linhas 180–185, 190, 197, 211.
- **Detalhes no corpo da especificação:** prazos do cache, pausa de 0,2 s e regra de arredondamento. Estão bem como decisões registradas, mas caberiam nas notas de decisão e nos testes, não no corpo da especificação.
- **Ambientes:** Dev, QA e PRD são escolha deliberada (decisão 0001, história 92). Para um app de um usuário só, porém, dois branches com um workflow que gera os dois builds é a parte mais pesada de processo do plano. A recomendação é manter, com um workflow mínimo.

### O que o Zoom Out recomenda manter
- O roteiro em fases, com o Spotify por último e condicional (linhas 30–41).
- O status Ouvido calculado a partir das escutas (linha 223).
- As escutas como registros próprios, ligados aos IDs do MusicBrainz (linhas 215–219).
- As fronteiras entre as camadas (linha 189).
- A estratégia de testes centrada em telas e sem rede (linhas 253–263).

---

## Parte B: Inventive Catalyst (falsos meios-termos)

Dois pontos já resolvem bem uma contradição e não viraram achados:
- a busca em duas camadas (linhas 195–197, decisão 0007);
- o status Ouvido calculado (linha 223, decisão 0009).

Três restrições são reais e não meios-termos: o limite de 1 req/s, o GitHub Pages servir um único site por repositório e as regras de cota do Spotify.

### 🟡 IC-1: "É a edição original?" respondido só pela data
- **Onde:** linhas 207, 210, 273.
- **Falso meio-termo:** o documento aceita avisos errados em 21,7% do top 1000 e trava esse comportamento em testes. Mas mistura duas perguntas diferentes:
  - **(a) Onde o lançamento fica na linha do tempo?** A data responde, e a regra funciona.
  - **(b) A música por trás do link do Spotify é a mesma do original?** A data não responde.
- **Solução (separação):** manter a regra de data e título só para agrupar e ordenar. Para decidir o aviso do link, comparar os IDs das gravações na lista de faixas da edição do link com os da edição original. Se forem iguais, ou quase, é o mesmo master e não há aviso. Os marcadores no título continuam podendo disparar o aviso.
- **Custos:**
  - mais chamadas ao MusicBrainz na primeira visita, amenizadas pelo cache de 30 dias para edições e faixas;
  - o MusicBrainz às vezes dá IDs novos a reedições digitais, então ainda é preciso um limiar de semelhança e a regra de data como recurso;
  - uma função de domínio a mais para testar com fixtures reais.
- **Contradição também apontada:** as linhas 207 e 273 se contradizem (o mesmo problema de ZO-4).

### 🟡 IC-2: Fila única sem prioridade
- **Onde:** linha 190; Início (linhas 80, 238).
- **Falso meio-termo:** uma fila FIFO para tudo é tratada como o único jeito de respeitar 1 req/s.
- **Exemplo de falha:** com 10 jornadas e o cache de 7 dias vencido, o Início recarrega as discografias e ocupa cerca de 10 s de fila. Uma busca digitada nesse momento espera atrás delas, e isso quebra a promessa de "sem espera visível" (linhas 48, 197).
- **Solução:**
  - Manter um só limitador, com faixas de prioridade. Primeiro a tela visível e a busca; por último a pré-carga e a revalidação em segundo plano. Pedidos de telas que o usuário já deixou são cancelados.
  - Ao registrar uma escuta, guardar um retrato pequeno do próximo disco de cada jornada (ID, título, capa). Assim o Início desenha "continuar" sem rede.
- **Custos:**
  - o trabalho de fundo pode ficar sem vez, então precisa de uma espera máxima;
  - a fila fica mais difícil de testar;
  - o retrato pode ficar desatualizado.

### 🟡 IC-3: Validade rígida do cache com 503 frequente
- **Onde:** linha 190; histórias 88–89.
- **Falso meio-termo:** o próprio documento mediu 503 em metade das tentativas (linha 195). Com o cache vencido e o MusicBrainz ocupado, o usuário vê erro em vez de dados que já tinha. Só a busca tem um plano para quando a fonte falha; discografia, álbum, Wikipedia e Wikidata não têm.
- **Solução:**
  - tratar os prazos como "atualizar depois de", não "apagar depois de": servir o dado vencido na hora, revalidar em segundo plano com prioridade baixa e manter o dado se a revalidação falhar;
  - novas tentativas com espera crescente e um pouco de aleatoriedade, sem repetir pedidos abandonados.
- **Custos:**
  - dados possivelmente desatualizados, talvez com um aviso "atualizado em…";
  - o cache precisa de um teto de tamanho ou de despejo dos itens menos usados;
  - testes dos dois caminhos, dado novo e dado vencido.

### 🟡 IC-4: O IndexedDB é a única cópia dos dados até a Fase 8
- **Onde:** linhas 213–228, 21; roteiro, Fases 3, 7 e 8.
- **Falso meio-termo:** a Fase 3 precisa de meses de dados, mas o documento não trata o despejo do armazenamento pelo navegador:
  - sites sem armazenamento persistente são apagáveis quando o disco enche;
  - o Safari limita o armazenamento de sites que não são visitados em cerca de 7 dias;
  - o PWA, que reduz esse risco, só chega na Fase 7.
- **Solução:**
  - chamar `navigator.storage.persist()` na primeira gravação e registrar o resultado;
  - lembrete discreto quando o último backup tiver mais de N dias ou N escutas novas;
  - exportação com um toque.
- **Custos:**
  - o navegador pode recusar a persistência sem avisar, então o lembrete continua necessário;
  - um pouco mais de ruído na interface;
  - não substitui a sincronização, é só uma ponte até a Fase 8.

### 🟢 IC-5: Abas múltiplas furam o limite de 1 req/s
- **Onde:** linhas 190, 167.
- **Problema:** links compartilháveis estimulam abrir várias abas, ou QA e PRD ao mesmo tempo, e a fila de cada aba é independente.
- **Solução:** coordenar as abas com a Web Locks API ou com BroadcastChannel, para que uma só aba seja dona da fila.
- **Custos:** mais código de coordenação, testes mais difíceis e um pequeno atraso quando a aba dona fecha.

### 🟢 IC-6: Cache no mesmo banco Dexie dos dados do usuário
- **Onde:** linhas 183, 190.
- **Problema:** toda mudança no esquema do cache sobe a versão do banco do usuário.
- **Solução:** um banco separado para o cache (`discoteca-cache` e `discoteca-qa-cache`), que pode ser apagado e recriado à vontade.

### 🟢 IC-7: A camada local fica limitada ao top 1000
- **Onde:** linha 196.
- **Problema:** com metade das chamadas ao MusicBrainz falhando, a camada local muitas vezes é a única que responde.
- **Solução:** acrescentar ao índice local todo resultado remoto visto ou aberto e todo artista em cache. Também deixar claro se "buscas anteriores" significa os textos digitados ou os resultados.
- **Custo:** o índice cresce e precisa de pesos para que itens raros não empurrem os populares para baixo.

### 🟢 IC-8: Fixtures congeladas não detectam mudança nas APIs
- **Onde:** linhas 256, 259.
- **Solução:** um job agendado no GitHub Actions, separado dos pull requests, que baixa de novo alguns fixtures canônicos e aponta diferenças de formato.
- **Custos:** falsos alarmes por ruído das APIs, e o job também precisa respeitar o limite de 1 req/s e o `User-Agent`.

### Observação extra
A colisão de números de issue (o mesmo problema de ZO-6) foi apontada pelos dois revisores.

---

## Achados em que os dois revisores concordam

| Tema | Zoom Out | Inventive Catalyst |
| --- | --- | --- |
| Contradição da regra de reedição (linhas 207 × 273) | ZO-4 | IC-1 |
| Cache e fila do cliente das APIs mal resolvidos | ZO-3 | IC-2, IC-3, IC-6 |
| Colisão da numeração das issues | ZO-6 | observação extra |
| Fonte e cobertura da camada local de busca | ZO-2 | IC-7 |
