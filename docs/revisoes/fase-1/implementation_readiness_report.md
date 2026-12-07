# Etapa 9: prontidão para implementação de `docs/fase-1.md` (rodada 1)

- **Alvo:** DetailedRange, linhas 221–322. As linhas 1–220 foram lidas só como contexto.
- **Contexto:** `CLAUDE.md`, `especificacao.md`, `setup-inicial.md`, `decisoes/0001` a `0010`. O Codebase Details leu também `prototipo/discoteca.html`, `package.json`, `vite.config.ts`, `tsconfig.app.json`, `.oxlintrc.json` e `scripts/levantamento-spotify.mjs`.
- **Revisores:**
  - `egm-implementation-readiness`, com o padrão `implementation-readiness-standard`: concluído;
  - `egm-codebase-details`, com o padrão `implementation-readiness-standard`: concluído;
  - `egm-style`: concluído.
- **Revisores que falharam:** nenhum.
- **Identificadores:** R = Readiness, C = Codebase, E = Style.

## Resumo

| | 🔴 Blocker | 🟡 Major | 🟢 Nit |
| --- | --- | --- | --- |
| Readiness | 4 | 12 | 5 |
| Codebase | 1 | 17 | 10 |
| Style | 0 | 10 | 14 |
| **Depois de juntar duplicatas** | **5** | **~22** | **~20** |

**Veredito dos dois revisores técnicos: ainda não está pronto.** O padrão exige que nenhuma decisão fique para quem implementa. Hoje o plano registra bem as decisões de produto, mas deixa de fora:
- o esquema dos dados;
- os arquivos e o critério de pronto de cada entrega;
- as regras da aba Músicas;
- a extração do estudo da Wikipedia.

**Observação sobre o processo:** o ritual do `setup-inicial.md` já prevê, a cada issue, uma etapa de "Planejar" em modo plano, que diz arquivos e testes antes de codar. Parte dos achados (arquivos por entrega, casos de teste) pode ser resolvida no `/to-tickets` e no plano de cada sessão, em vez de entrar neste documento. Outros não podem esperar, porque cruzam entregas e precisam ser iguais em todas as sessões. São eles: o esquema dos dados e o formato do backup, a regra da reedição, o `User-Agent` no navegador e o mapa de dependências entre entregas.

---

## 🔴 Blockers

### R-1-B1 / C-1-M11: Não há esquema dos dados do usuário nem formato do backup
- **Onde:** linhas 263–281, 285.
- **O que existe:** as tabelas aparecem só em prosa, e só `escutas` tem nome que vira código.
- **O que falta:**
  - campos e tipos;
  - chaves e índices do Dexie;
  - como o ID único é gerado (por exemplo, `crypto.randomUUID()`);
  - os nomes dos campos de criação, alteração e exclusão;
  - o formato das datas;
  - os campos do retrato.
- **Dado citado sem tabela:** a edição preferida, o estado "revelado" de cada disco e artista, as buscas anteriores e a data da última exportação (de que o lembrete depende).
- **Backup:** não há forma do JSON nem exemplo.
- **Por que bloqueia:** a F1-7 grava, a F1-14 valida em outra sessão e a Fase 8 depende do mesmo formato. Sem esquema escrito, cada sessão inventa o seu.

### R-1-B2 / C-1-M17: As entregas não têm escopo, arquivos nem critério de pronto, e dependem de entregas posteriores
- **Onde:** linhas 225, 239, 289–299.
- **Problema:** nada liga as 93 histórias às entregas F1-n nem diz que arquivos cada entrega cria.
- **Dependências invertidas:**
  - **F1-5 (busca):** põe "itens do usuário" primeiro, mas o banco chega na F1-7, as jornadas na F1-8 e o ♥ na F1-9.
  - **F1-6 (artista):** esconde a bio, mas a revelação é da F1-11. O botão "Começar jornada" precisa da F1-8, e a nota média e o progresso precisam das F1-7 e F1-8.
  - **F1-7:** inclui desfazer o ♥, mas o ♥ só existe na F1-9. Não se sabe de que tela se marca "ouvido" antes da F1-9.
- **Telas sem entrega dona:** Configurações, Minhas Músicas, Listas, as duas fileiras do Início e as mensagens de erro (história 89).
- **Conflito com o `setup-inicial.md`:** a árvore de pastas de lá ainda lista `lastfm.ts`, `spotify.ts`, as tabelas `notas/minhasMusicas/estudos` e a tela Perfil.

### R-1-B3 / C-1-M14: As regras da aba Músicas não estão definidas
- **Onde:** linha 251 (F1-4, F1-5).
- **O que falta definir:**
  - a chave de agrupamento das gravações (ID da obra no MusicBrainz? título normalizado mais artista?);
  - como achar o "álbum original" a partir da resposta da busca, e o desempate;
  - como detectar as regravações do próprio artista, como as "Taylor's Version";
  - como detectar ao vivo, remix e demo;
  - o que é "regravação de outro artista" numa busca livre;
  - qual endpoint do ListenBrainz devolve a popularidade em lote.
- **Por que bloqueia:** essas escolhas são o núcleo da aba.

### R-1-B4 / C-1-M7: A extração do estudo da Wikipedia e a forma de exibi-lo não estão definidas
- **Onde:** linhas 241, 286–287, 293 (F1-12).
- **O que falta definir:**
  - como achar o artigo do disco (o protótipo usa SPARQL com `P436`);
  - qual API devolve as seções (o `page/summary` do protótipo não devolve);
  - como mapear os títulos de seção em português e em inglês para contexto, gravação, recepção e legado;
  - qual seção alimenta o "Na época";
  - qual parte do artigo é a "bio".
- **Lado do Wikidata:** os rótulos de prêmios e notas vêm filtrados em inglês (`FILTER(LANG(?label)="en")`, protótipo L351), mas a interface é em pt-BR.
- **Decisão de segurança aberta:** a tabela de riscos (linha 216) ainda diz "texto **ou** HTML sanitizado", e não há biblioteca de sanitização instalada.

### C-1-B1 / R-1-M1 / E-1-M1: A regra de reedição dá instruções opostas
- **Onde:** linha 257 × linhas 213 e 320; protótipo L251–257.
- **Problema:** a linha 257 diz "migrada sem mudança, correções depois"; a linha 320 diz "#2 a resolver antes da F1-3". Quem implementa a F1-3 não sabe se porta a regra atual (`y>rgYear+1` vira "Reedição") ou a corrigida. O mesmo vale para o aviso "link aponta para uma reedição" na F1-9.
- **Sugestão do revisor:** "a F1-3 trava o comportamento atual em testes; a correção da #2 entra como mudança própria antes da F1-9", dito igual nos dois lugares.
- **Também falta:** um desempate da edição original quando várias edições não têm marca de reedição. Ver C-1-M2.

---

## 🟡 Majors

### Fontes de dados e cliente das APIs

**C-1-M5 / R-1-M4: O `User-Agent` pode não funcionar no navegador**
- **Onde:** linhas 240, 313; `CLAUDE.md`.
- **Problema:** o Chrome e o Safari ignoram o `User-Agent` definido no `fetch`. O protótipo nunca o envia; só o script em Node envia. O teste da linha 313 passaria no MSW e não faria nada em produção.
- **Correção:** antes da F1-2, verificar na documentação atual do MusicBrainz e da Wikimedia como um cliente de navegador se identifica (por exemplo, o cabeçalho `Api-User-Agent` na Wikimedia).
- **Identificador já existente:** `Discoteca/0.1 (https://github.com/VictorBrLima/discoteca)`, em `scripts/levantamento-spotify.mjs` L14.

**C-1-M4 / R-1-M4: A nova tentativa em 503 está indefinida**
- **Problema:** o código existente faz isso de duas formas diferentes:
  - o protótipo tenta mais uma vez, depois de 2500 ms, fora da fila, e pode furar o limite de 1 req/s;
  - o script tenta até 4 vezes, esperando 3000×i ms, e trata 503, 429, 5xx e erros de rede.
- **Correção:**
  - definir o número de tentativas, a espera, se a nova tentativa volta à fila e se o `Retry-After` é respeitado;
  - definir como fica o erro final;
  - configurar `retry: false` no TanStack Query, porque o padrão dele (3 tentativas) multiplica a carga sobre as tentativas do próprio cliente.

**C-1-M3: Uma consulta paginada no lugar de até 5 consultas extras por álbum (código reaproveitável)**
- **Problema:** o protótipo faz até 5 consultas `release/{id}?inc=url-rels` por álbum, cerca de 5 s.
- **Solução já existente:** o script usa uma consulta paginada (`release?release-group=…&inc=url-rels+release-groups&limit=100&offset=…`), já validada em 1000 álbuns na nota 0006. Basta somar uma consulta `inc=recordings` só para a edição escolhida.

**R-1-M4 / C-1-M14 / N10: Limites e validade do cache das outras APIs**
- **Problema:** não há limite de requisições nem validade de cache para ListenBrainz, Cover Art Archive, consultas de artista (ficha e integrantes) e índice local. Também não se diz se a fila de 1 req/s é compartilhada com Wikipedia e Wikidata, nem se o dado vencido é servido quando o MusicBrainz está fora.

**C-1-M6: Não há fonte para a foto do artista**
- **Onde:** linhas 241, 249, 292; histórias 8 e 16.
- **Problema:** nenhuma das fontes listadas tem foto de artista.
- **Opção:** a imagem P18 do Wikidata, servida pelo Commons, com validade de cache definida.

**C-1-M15 / R-1-M3: O índice local não tem formato e se contradiz**
- **Onde:** linha 246.
- **Problemas:**
  - não há caminho do script, caminho e formato do arquivo, nem os campos de cada item;
  - "embutido" (vem no pacote) contradiz "guardado no navegador após o primeiro download";
  - não se diz como o arquivo é buscado no caminho `/qa/`;
  - não há algoritmo ou biblioteca de comparação tolerante, embora exista um orçamento de 100 ms;
  - não há regra para descartar resultados remotos que repetem os locais;
  - não se diz quantos resultados cada aba mostra.
- **Código reaproveitável:** a função `topAlbuns()` do script já pagina o ranking do ListenBrainz até o limite de 1000.

### Regras de domínio

**C-1-M1 / R-1-M2: A prioridade do link do Spotify é atribuída ao protótipo, que faz outra coisa**
- **Onde:** linha 260; protótipo L396–412.
- **O que o protótipo faz:** pega qualquer edição sem marca de reedição que tenha link, olhando só a edição base mais até 4 digitais.
- **O que o plano omite:** a edição escolhida no seletor, que pela história 34 decide o botão.
- **O que falta definir:**
  - o que acontece quando a edição escolhida não tem link;
  - se o link colado vale por álbum ou por edição;
  - qual "outra edição" vence quando várias têm link.

**C-1-M2: Falta definir como se escolhe a edição original**
- **Por que importa:** a edição original define as faixas, a âncora do ♥ e o link padrão.
- **O que o protótipo faz:**
  - busca só as edições `status=official` e, se não houver nenhuma, todas;
  - escolhe a mais antiga sem marca de reedição, ou então a mais antiga de todas;
  - remove duplicatas e fica com no máximo 30.
- **Correção:** dizer o que se mantém.

**C-1-M8 / R-1-M7: A média da crítica**
- **Onde:** linha 261; protótipo L258–264, L369.
- **O que falta definir:**
  - se a média é tirada antes ou depois de arredondar;
  - o que fazer com as notas que o `normScore` não converte, como "4 stars", "3½/5" e "4 out of 5".
- **Erro concreto:** o "A−" da história 58 usa o sinal de menos Unicode (U+2212), que a tabela do protótipo não reconhece. E "1.2.3/10" vira NaN, não null.

**C-1-M9: Datas parciais e ausentes na jornada**
- **Onde:** linhas 258–259.
- **O que falta definir:**
  - a ordem entre "1997" e "1997-05-21";
  - o desempate entre discos com a mesma data;
  - se discos sem data e discos ainda não lançados contam no total (o protótipo tem `isFuture` e `isNew`);
  - um limite de paginação para artistas enormes (o protótipo para em 600, 6 s de fila).

**C-1-M10 / R-1-M8 / E-1-N1: A "nota atual"**
- **Onde:** linha 272.
- **O que falta definir:**
  - se "escuta mais recente" é pela data da escuta (que pode ser retroativa) ou pela data do registro;
  - se uma escuta nova sem nota esconde a nota de uma escuta anterior;
  - o que acontece ao marcar "ouvido" num disco que já está Ouvido;
  - a granularidade da data e se datas futuras são aceitas.
- **Alcance:** a mesma regra alimenta a nota média do artista e a ordenação da Biblioteca.

### Dados do usuário

**C-1-M12 / R-1-N5: O retrato é magro demais, e a afirmação sobre o Início não se sustenta**
- **Onde:** linha 269; protótipo L655.
- **Problemas:**
  - Minhas Músicas precisa do ID do artista, do título e da data do álbum e da posição da faixa. O registro de ♥ do protótipo já tem esses campos: `title, pos, rg, album, date, artist, artistId, sp`.
  - Não se diz se o "ID da capa" é do release group ou da edição escolhida.
  - O "próximo disco" do Início depende da discografia. Este é o N-1 da Etapa 8.

**C-1-M13 / R-1-M8: As marcas de exclusão não foram pensadas até o fim**
- **Onde:** linhas 270, 276, 280.
- **O que falta:**
  - dizer que toda consulta ignora os registros marcados: Ouvido, contagens, distribuição de notas, a regra da última escuta;
  - dizer se a exportação os inclui;
  - definir o que o Desfazer faz com eles.
- **Ligação:** junta-se ao N-2 da Etapa 8, que recomenda adiar as marcas para a Fase 8.

**R-1-M9: O ♥ entre edições**
- **Onde:** linha 267.
- **O que falta definir:**
  - a regra do "título normalizado": maiúsculas, acentos, sufixos como "- Remastered 2011", pontuação;
  - se os itens de lista usam a mesma chave do ♥.
- **Dependência:** a edição original que serve de âncora depende da regra de reedição.
- **Ligação:** N-3 da Etapa 8.

**R-1-M11: Lembrete de backup e `persist()` sem gatilho**
- **O que falta definir:**
  - o intervalo, o gatilho, a interface e o adiamento do lembrete;
  - quando o `navigator.storage.persist()` é chamado;
  - o que acontece se o navegador recusar.

### Telas, ambiente e testes

**R-1-M10: O "disco atual" do Ouvindo agora**
- **Onde:** linha 295.
- **O que falta definir:** como se chega à tela, qual disco ela mostra e se abri-la muda o status. Pelo princípio "nada de marcação automática", não deveria mudar.

**R-1-M5 / C-1-M16: Build e ambientes não estão especificados**
- **Build:**
  - o `vite.config.ts` só tem `react()`: falta o `base` (`/discoteca/` e `/discoteca/qa/`), o plugin do Tailwind e o bloco `test` com jsdom;
  - falta a variável que escolhe o nome do banco e liga a faixa de QA;
  - faltam os gatilhos do workflow;
  - falta a tabela completa de rotas com `#`.
- **Testes:** faltam `fake-indexeddb` (sem ele o Dexie não roda no jsdom) e `@testing-library/user-event`.
- **Tipos:**
  - o `.oxlintrc.json` não proíbe `any`;
  - o `tsconfig.app.json` não declara `"strict": true` explicitamente.

**R-1-M6: Não há estratégia de erro**
- **Onde:** história 89.
- **O que falta definir:** como detectar ficar sem rede, API fora e limite atingido; onde avisar; as mensagens em português; o que cada tela mostra quando todas as tentativas falham.

**R-1-M12: O plano de testes lista áreas, não casos, e deixa de fora as partes arriscadas**
- **Sem teste previsto:**
  - sanitização do conteúdo da Wikipedia (XSS);
  - mapeamento das seções do estudo;
  - ♥ entre edições;
  - importação rejeitada sem mexer nos dados;
  - migrações do Dexie;
  - marcas de exclusão;
  - "Na época" com dados parciais.
- **Também falta:** associar os testes às entregas e dizer se o Playwright roda no CI.

### Redação (Style)

**E-1-M2: "Original" tem quatro sentidos**
- **Os quatro sentidos:**
  - "disco original", o filtro padrão (linha 250);
  - "edição original", uma edição no MusicBrainz (linha 260);
  - "álbum original" de uma música, com outra regra (linha 251);
  - "versões originais" de uma música (linha 251).
- **Correção:** um termo para cada conceito, ou cada um definido uma vez.

**E-1-M3: Conflito sobre a referência visual**
- **Onde:** linha 304 × `CLAUDE.md` linha 5.
- **Problema:** a linha 304 diz que o visual do protótipo deixa de ser a base, mas o `CLAUDE.md` ainda chama o protótipo de "Referência visual". O documento de design do `/impeccable` não tem caminho definido.

**E-1-M4: Duas listas de entregas já divergem**
- **Onde:** linha 225.
- **Problemas:**
  - o `setup-inicial.md` usa "#" de 1 a 14;
  - os nomes divergem;
  - a árvore de pastas está desatualizada.
- **Correção:** manter uma só lista e fazer a outra apontar para ela.

**E-1-M5: Prazos sem número**
- **Onde:** linhas 246, 279, 280.
- **Quais:** a atualização do índice ("de tempos em tempos"), o Desfazer ("alguns segundos", contra 2400 ms no protótipo) e o lembrete ("periódico").

**E-1-M6: Comparação tolerante sem regra**
- **Onde:** linha 246.
- **Correção:** definir a regra, por exemplo remover acentos e aceitar uma distância de edição máxima, ou ao menos usar o exemplo "Beyonse" → "Beyoncé" como caso de aceite.

**E-1-M7: A ordem da importação está invertida no texto**
- **Onde:** linha 280.
- **Correção:** escrever os passos na ordem em que acontecem: confirmar → baixar o backup → validar → substituir numa transação.

**E-1-M8: "Retrato para exibição" e "não substitui a fonte"**
- **Onde:** linha 269.
- **Problema:** a frase não diz quando a cópia é usada, quando a fonte é consultada de novo nem qual valor vence quando os dois divergem.

**E-1-M9: "Seção de contexto" pode não existir**
- **Onde:** linha 287.
- **Problema:** os artigos de disco não têm uma seção de contexto padronizada.

**E-1-M10: "Ordem cronológica" em Minhas Músicas**
- **Onde:** linha 296.
- **Problema:** não se diz se é a ordem de lançamento dos álbuns, a data do ♥ ou a posição da faixa.

---

## 🟢 Nits (agrupados)

### Código reaproveitável do protótipo (Codebase)
- **C-1-N4:** `cover`, `hue` e `initials` (capa gerada e iniciais), `fmtDate` (datas parciais em pt-BR), `starsHTML` (meias estrelas), a ordenação de `favList` e o tratamento dos integrantes com datas (para o "Na época").
- **C-1-N5:** o mapeamento de faixas do protótipo descarta o ID da gravação, e o ♥ precisa dele.
- **C-1-N6 (não portar):** no protótipo, dar nota ou salvar resenha marca o disco como ouvido. Isso viola a história 51.
- **C-1-N2 e C-1-N3:** documentar a ordem dos tipos secundários no `kindOf` (mixtapes viram "outros" e saem do Essencial) e o comportamento do `cleanSpotify`, que aceita `?si=` e só `intl-` de duas letras.
- **C-1-N8:** a cópia de Minhas Músicas no protótipo inclui "(Álbum, ano)"; a história 77 pede "Artista — Faixa".
- **C-1-N9:** dizer que se usa `createHashRouter` do react-router e `useLiveQuery` do dexie-react-hooks, e que o `vite-plugin-pwa` fica para a Fase 7.
- **C-1-N10:** a saída do levantamento 0006 (`scripts/saida/`) já tem casos reais para os fixtures da regra de reedição.

### Definições pequenas (Readiness)
- **R-1-N1:** no "Na época", "disco anterior" não diz de qual lista; faltam as regras para datas parciais de integrantes.
- **R-1-N2:** na Biblioteca, como os filtros se combinam e onde ficam os discos sem nota. Não se diz se o Início mostra os discos Ouvindo.
- **R-1-N3:** a nota média do artista.
- **R-1-N4:** o caminho do documento de design; a F1-1 monta o "layout escuro" antes de ele existir.
- **R-1-N5:** o número de itens das Primeiras impressões e os parâmetros de busca do MusicBrainz.

### Redação (Style)
- **E-1-N2:** "marca" de exclusão se confunde com "marcadores".
- **E-1-N3:** na linha 232, "usuário" deveria ser "dono do app".
- **E-1-N4 / N-8 da Etapa 8:** a linha 226 repete a 47.
- **E-1-N5:** a justificativa da linha 278 já está na tabela de alternativas.
- **E-1-N6 e E-1-N7:** "pausa curta" ao lado do número; "relevância do texto" × "relevância"; falta a fonte da popularidade de artistas e álbuns.
- **E-1-N8:** "Nunca busca." não tem sujeito.
- **E-1-N9:** "fica guardado" sem sujeito; "duas saídas".
- **E-1-N10 a E-1-N13:** "em destaque", "estrutura e sensação", "Um bom teste…", "pontos de teste"; e "resultado local imediato" deveria dizer 100 ms.
- **E-1-N14:**
  - "um ou dois fluxos" no Playwright;
  - a frase "ainda não há testes" vai envelhecer;
  - "TypeScript estrito" não é decisão de teste;
  - a pendência #2 é explicada em quatro lugares;
  - "roteiro" com dois sentidos;
  - títulos em negrito sem âncora;
  - "Começa do zero" sem sujeito.

---

## Estado da rodada

- **Rodada limpa?** Não. Há 5 bloqueios e cerca de 22 Majors em aberto.
- **Achados resolvidos (contestados ou aceitos):** nenhum ainda.
- **Ligação com a Etapa 8:** N-1 (Início), N-2 (marcas de exclusão), N-3 (♥) e ZO-4 (reedição) foram confirmados de novo por revisores independentes.
