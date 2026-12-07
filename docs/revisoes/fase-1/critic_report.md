# Etapa 7: revisão crítica de `docs/fase-1.md` (rodada 1)

- **Alvo:** FeatureRange, linhas 1–170. As linhas 171–276 foram lidas só para não acusar como ausente algo que está no plano de implementação.
- **Contexto dos revisores:** `CLAUDE.md`, `docs/especificacao.md`, `docs/setup-inicial.md`, `docs/decisoes/0001` a `0009`.
- **Revisores:**
  - `egm-design`, com o padrão `feature-spec-standard`: concluído;
  - `egm-structural`, com o padrão `feature-spec-standard`: concluído;
  - `egm-style`, sem padrão: concluído.
- **Revisores que falharam:** nenhum.
- **Identificadores:** `<revisor>-1-<n>`, onde D é Design, S é Structural e E é Style.

## Resumo

| | 🔴 Blocker | 🟡 Major | 🟢 Nit |
| --- | --- | --- | --- |
| Design | 2 | 9 | 10 |
| Structural | 1 | 5 | 9 |
| Style | 0 | 13 | 18 |
| **Depois de juntar duplicatas** | **2** | **20** | **~25** |

**A rodada não está limpa.** Há dois bloqueios, e os dois são de forma. O padrão `feature-spec-standard` exige duas seções que o documento não tem:

1. **Alternativas consideradas.** As alternativas descartadas existem, mas estão espalhadas pelas notas de decisão, e algumas escolhas grandes não têm alternativa registrada em lugar nenhum.
2. **Riscos e mitigações.** Os riscos conhecidos estão nas notas de decisão e não aparecem na especificação.

Os achados Major de conteúdo mais importantes são estes. Os quatro primeiros não tinham aparecido nas Etapas 5 e 6:
- os registros do usuário guardam só IDs, então a Biblioteca depende do cache e do limite de 1 req/s (D-1-M2);
- o marco da issue 9 é "usado de verdade" sem backup, que só chega na issue 14 (D-1-M1);
- a bio da Visão geral vaza a opinião da crítica antes da escuta (D-1-M4);
- a cobertura de notas da crítica no Wikidata nunca foi medida (D-1-M5);
- o próximo disco da jornada ignora os marcadores Abandonado e Arquivado (D-1-M7).

---

## 🔴 Blockers

### D-1-B1 / S-1-B1: Falta a seção "Alternativas consideradas"
- **Onde:** o FeatureRange inteiro. A linha 3 só aponta para a pasta `decisoes/`.
- **Regra do padrão:** a especificação "falha se propõe um único caminho sem provar que outros desenhos viáveis foram considerados e descartados por motivos documentados".
- **O que existe, espalhado pelas notas de decisão:**
  - 0001: GitHub Pro e serviços de preview;
  - 0002: o truque do `404.html`;
  - 0007: mínimo de 3 letras e consultar as três abas;
  - 0008: comunidade obrigatória e playlists do Spotify primeiro;
  - 0009: status "Na biblioteca" e Ouvido manual.
- **O que não tem alternativa registrada em lugar nenhum:**
  - armazenamento só local durante toda a Fase 1;
  - escutas como registros próprios (0003);
  - cache persistente (0004);
  - Wikidata como única fonte de notas da crítica;
  - Wikipedia como única fonte do estudo;
  - a regra de ordem da jornada.
- **Correção:** criar uma seção "Alternativas consideradas", talvez uma tabela por decisão, com a opção descartada, o motivo concreto e o link para a nota.

### D-1-B2 / S-1-M1: Falta a seção "Riscos e mitigações"
- **Onde:** o FeatureRange inteiro. O único risco escrito é a pendência da reedição, na linha 273, fora do intervalo revisado.
- **Riscos conhecidos que estão fora da especificação:**
  - cerca de 50% das chamadas ao MusicBrainz voltaram 503 (0007);
  - os rankings de artistas e músicas do ListenBrainz devolveram uma página antibot, o que ameaça o índice da busca instantânea (0007, linha 18: "a verificar na issue 4");
  - a cobertura de Wikidata e ListenBrainz é fraca para artistas brasileiros e menores (`especificacao.md` linha 143, 0005);
  - só 65% do top 1000 tem link do Spotify na edição que a regra atual chama de original (0006).
- **Riscos que não aparecem em lugar nenhum:**
  - despejo do IndexedDB pelo navegador;
  - segurança (ver D-1-M8);
  - escala da Biblioteca (ver D-1-M2).
- **Correção:** criar a seção, com uma mitigação e uma issue dona para cada risco.
- **Severidade:** o Structural deu Major e o Design deu Blocker. Mantenho Blocker, porque o padrão trata a ausência como reprovação.

---

## 🟡 Majors

### Conteúdo e produto

**D-1-M1: Os dados podem ser perdidos antes de existir backup**
- **Onde:** linhas 21, 24; histórias 84–86 e 92.
- **Problema:**
  - O navegador pode apagar o IndexedDB: armazenamento "best-effort" sob pressão de disco, e o Safari depois de 7 dias sem visita para sites não instalados.
  - O marco da issue 9 vai para produção "usado de verdade", mas exportar e importar só chegam na issue 14. São cinco issues acumulando histórico real sem backup.
  - As issues 10 a 14 mudam o esquema do Dexie em cima desses dados reais, e nada fala de migração versionada.
- **Correção:**
  - pedir `navigator.storage.persist()`;
  - trazer ao menos a exportação para antes do marco;
  - exigir migrações do Dexie com testes a partir da issue 7;
  - lembrete periódico de backup.
- **Concorda com:** IC-4 da Etapa 5.

**D-1-M2: Os registros do usuário guardam só IDs**
- **Onde:** histórias 73–77 e 79–81; modelo nas linhas 215–221.
- **Problema:** para mostrar capa, título, artista e ano, e para ordenar por artista ou ano, cada registro depende de metadados que estão num cache que expira (7 a 30 dias) e que fica fora do backup (linha 227).
- **Consequências:**
  - uma biblioteca de 300 álbuns exige cerca de 300 consultas, uns 5 minutos a 1 req/s;
  - um backup restaurado em outro aparelho bate no mesmo muro;
  - ordenar e filtrar só funciona depois de tudo carregado;
  - copiar Minhas Músicas como texto também depende dos nomes.
- **Correção:** guardar um retrato pequeno (título, artista, ano original, referência da capa) em cada registro, no momento da gravação, e incluí-lo no backup.

**D-1-M3: O ♥ entre edições**
- **Onde:** história 39; linha 217.
- **Problema:** remasters podem ter IDs de gravação novos, e faixas bônus não existem no original.
- **Correção:** definir como casar faixas entre edições (primeiro a gravação em comum; se não houver, posição e título normalizado), definir o que significa um ♥ numa faixa bônus e criar fixtures dos dois casos.
- **Concorda com:** C-6 da Etapa 6.

**D-1-M4: A bio da Visão geral vaza a opinião da crítica**
- **Onde:** histórias 20 e 52; linha 17.
- **Problema:** o primeiro parágrafo dos artigos da Wikipedia costuma trazer veredito e prêmios ("widely regarded as one of the greatest…"). O princípio "opinião própria primeiro" esconde notas, prêmios e estudo, mas não esse canal.
- **Correção:** aceitar e documentar o vazamento como limitação, ou mostrar só um parágrafo factual.

**D-1-M5: A cobertura de notas da crítica no Wikidata nunca foi medida**
- **Onde:** histórias 52–59.
- **Problema:** "você × crítica" é destaque da Fase 1, mas depende só do Wikidata, e a `especificacao.md` (linha 143) já admite cobertura fraca. Se ela for de 20 a 30%, "sem notas da crítica" vira o caso comum.
- **Correção:** repetir o levantamento da decisão 0006 para notas e prêmios antes da issue 11.

**D-1-M6: As histórias do Spotify ignoram o caso mais comum**
- **Onde:** histórias 34–37; linha 22.
- **Problema:** a história 36 cobre só o caso sem link nenhum, que é 3,1% do top 1000. O caso de link só numa edição digital posterior ou num remaster (21,7%, e 37% do top 100) não tem história. A regra existe só na linha 210 e depende da pendência #2.
- **Correção:** criar uma história para "link só em edição posterior" e amarrar seu critério de aceite ao resultado da pendência.

**D-1-M7: O próximo disco ignora os marcadores**
- **Onde:** histórias 29, 70–71 e 80.
- **Problema:** um disco Abandonado ou Arquivado trava a jornada e fica para sempre no Início. Isso contradiz a história 71, segundo a qual Arquivado sai do Início.
- **Correção:** definir se o disco é pulado, se conta no progresso e se aparece no Início.
- **Concorda com:** C-12 da Etapa 6.

**D-1-M8: Segurança não aparece em lugar nenhum**
- **Problemas:**
  - O conteúdo da Wikipedia (bio, estudo, "Na época") pode virar XSS se o HTML for inserido na página. A especificação precisa dizer que o HTML é sanitizado ou que o texto é mostrado sem formatação.
  - A importação (história 85) apaga tudo sem exigir validação do esquema e da versão nem troca transacional.
  - O histórico de busca e as resenhas ficam num domínio público compartilhado por QA e PRD. Provavelmente é aceitável, mas precisa estar escrito.
- **Correção:** levar para a seção de riscos e para os critérios de aceite das histórias 61, 85 e 86.

**D-1-M9: A Fase 1 decide se a promessa "sem perda" da Fase 8 é possível**
- **Onde:** linhas 21, 39.
- **Problema:** juntar escutas de dois aparelhos depois exige três coisas que custam quase nada na issue 7 e caro depois:
  - IDs globalmente únicos, não autoincremento;
  - datas de criação e de alteração;
  - marcas de exclusão.
- **Correção:** registrar como restrição da Fase 1 ou reduzir a promessa.

### Termos e consistência

**S-1-M4 / E-1-M10: "Discos oficiais" tem dois sentidos**
- **Onde:** histórias 9, 22–23; linha 200.
- **Problema:**
  - Na busca, "oficial" significa estúdio, EP e ao vivo.
  - Na discografia, EP e ao vivo ficam atrás do filtro, então ali "oficial" parece significar só estúdio.
  - No MusicBrainz, "Official" é o status do lançamento e inclui singles e coletâneas.
- **Correção:** uma definição única, ou dois nomes diferentes.
- **Concorda com:** C-4 da Etapa 6.

**E-1-M5 / D-1-N4 / S-1-N7: O que "Revelar crítica" revela**
- **Onde:** linhas 17, 113–115, 240.
- **Problema:** a história 52 esconde três coisas (nota, prêmios e estudo), mas o botão e a configuração falam só em "crítica".
- **Correção:** um termo único para esse conjunto, usado nos quatro lugares.
- **Concorda com:** C-10 da Etapa 6.

**S-1-M5 / D-1-N1: Duas numerações de issue**
- **Onde:** linhas 24, 273.
- **Problema:** "issue 9" é uma posição na lista; "#2" é um número do GitHub.
- **Correção:** usar "entrega 2" ou "F1-2", e reservar "#2" para o GitHub.
- **Concorda com:** ZO-6 e C-1.

**S-1-M3 / D-1-N10: Falta dizer qual documento prevalece**
- **Onde:** linha 3; `CLAUDE.md` linha 5.
- **Problema:** a `especificacao.md` está desatualizada e contradiz o `fase-1.md` em vários pontos:
  - a crítica é revelada depois da nota, e não depois da escuta;
  - Minhas Músicas sincroniza com o Spotify;
  - o Last.fm ainda é fonte de dados;
  - são 4 fases, não 10;
  - fala em sete telas.
- **Correção:** dizer na linha 3 que o `fase-1.md` e as notas de decisão prevalecem, e apontar o `CLAUDE.md` para o `fase-1.md`.
- **Concorda com:** ZO-7.

**S-1-M2: Faltam Objetivos e Não objetivos**
- **Onde:** linhas 11–24.
- **Problema:** a Solução é uma lista de funcionalidades, não de objetivos. O marco da issue 9 não tem critério de pronto, e o "Fora do escopo" só aparece na linha 265, depois do intervalo revisado.
- **Correção:** criar a seção depois da Solução, ou subir o "Fora do escopo".
- **Relacionado:** D-1-N8, que pede um fluxo de aceite do marco, por exemplo: buscar Radiohead, começar a jornada, marcar como ouvido e ver o próximo disco.

### Redação (Style)

**E-1-M1 e E-1-M2: O problema está formulado de forma imprecisa (linha 7)**
- "De verdade" soa como filtro de quem pode participar, e "não tem um lugar" é uma afirmação absoluta.
- O Letterboxd é de filmes, não de música.
- O Musicboard mostra a média da comunidade, não a nota da crítica.

**E-1-M3: Validação não demonstrada (linha 9)**
- "O protótipo provou a ideia" afirma uma validação que o documento não mostra. Sugestão: "usado pelo autor, mostrou que a jornada funciona no uso pessoal".

**E-1-M4: "Hub" é vago (linhas 13 e 32)**
- "Hub de quem gosta de música" soa como marketing. Trocar por uma frase concreta sobre o que o produto é e o que guarda.

**E-1-M6: "Uma fase por funcionalidade" (linha 28)**
- Contradiz a Fase 1, que tem cerca de dez funcionalidades. Sugestão: "uma área do produto por fase".

**E-1-M7: Justificativa circular (linha 37)**
- A Fase 6 "precisa de seguir artista", mas seguir artista é entregue nessa mesma fase.

**E-1-M8 / D-1-N2: Cota do Spotify (linha 41)**
- O texto perdeu a ressalva "pelas regras divulgadas em 2025" da decisão 0008.
- "CNPJ" troca por um rótulo brasileiro a exigência genérica de "empresa registrada".
- O Design acrescenta: o limite de 5 usuários não impede o próprio dono de conectar a conta dele. A posição da Fase 10 precisa de outra justificativa.

**E-1-M9: Critério não testável (linha 48)**
- "Sem espera visível" e "parecer instantânea" não podem ser testados. Dar um limite, por exemplo "resultados locais em até N ms após cada tecla".

**E-1-M11: Ordenação e ocultação das versões (histórias 57–58)**
- "Antes de qualquer outra" implica que as outras versões aparecem; "não poluam" é subjetivo. Dizer "ficam escondidas".
- **Concorda com:** C-5.

**E-1-M12 / D-1-N5: Status depois da escuta (histórias 50–51)**
- "Saia de Quero ouvir e Ouvindo" sugere que o status guardado é apagado, o que contradiz a decisão 0009.
- A história 51 ("nada automático") fica ao lado de uma mudança de status que o próprio app faz.
- **Correção:** reescrever as duas conforme a 0009.

**E-1-M13: "Abram rápido na segunda vez" (linha 164)**
- Ignora a validade do cache. Sugestão: "dentro da validade do cache (7 dias), a discografia abre sem chamada de rede".

---

## 🟢 Nits (agrupados)

### Estrutura
- **S-1-N1:** os grupos de histórias usam negrito em vez de `###`, então não aparecem no sumário e não podem receber link.
- **S-1-N2 / E-1-N18 / S-1-N4:** o parágrafo da linha 24 só vale para a Fase 1 e quebra a regra da linha 3. Ele repete a linha 32 e as duas cópias omitem Ouvindo agora, Minhas Músicas e listas.
- **S-1-N3:** os itens da Solução não correspondem às linhas do Roteiro. Faltam as Fases 4, 7 e 8, e Perfil e Analytics dividem um item.
- **S-1-N5:** muitas histórias não têm a cláusula "para…", e as histórias 92–93 descrevem operação, não uma necessidade do ouvinte.
- **S-1-N6 / E-1-N32:** as histórias 79–80 são do Início, mas estão em "Coleção". A história 73 precisa de "exceto arquivados".
- **S-1-N8:** há comportamento sem história: apagar uma escuta e lembrar a edição preferida.
- **S-1-N9:** falta uma linha de data, autor e status. As notas 0006 e 0007 estão desatualizadas (13 issues em vez de 14; issue 8 em vez de 9).

### Definições que faltam
- **D-1-N6:** a história 18 fala em "nunca abriu um artista", mas a regra real depende de existir jornada.
- **D-1-N7 / C-13:** a "nota média" do artista não está definida.
- **D-1-N9:** a tolerância a erros de digitação só vale por completo no índice local.
- **D-1-N3:** não há fonte de dados para as tendências "por país" da Fase 6.
- **E-1-N26:** não se sabe se o modo Arqueólogo inclui bootlegs, nem quantas faixas as Primeiras impressões mostram (a `especificacao.md` diz 5).
- **E-1-N29 / C-17:** faltam limites para "ontem ou semana passada", para "resenha curta" e para "alguns segundos".
- **E-1-N30:** "formação da banda" não se aplica a artistas solo, a seção da Wikipedia que serve de contexto não está definida e falta a regra de arredondamento das estrelas.
- **E-1-N32:** "ordem cronológica" em Minhas Músicas pode ser a data de lançamento ou a data do ♥. "Substitui tudo" deveria dizer que o cache não entra.

### Redação
- **E-1-N14 / C-16:** `/grill-me` e os outros comandos aparecem sem explicação.
- **E-1-N15:** "analytics" é anglicismo; considerar "estatísticas".
- **E-1-N16:** as seções das Novidades têm nomes e maiúsculas diferentes nas linhas 20 e 37.
- **E-1-N17:** "só no fim" deveria ser "na Fase 10".
- **E-1-N19:** "issue 9" não pode ser resolvida lendo só este documento.
- **E-1-N20:** "alguns meses de dados" é vago.
- **E-1-N21:** as maiúsculas na linha 35 são inconsistentes.
- **E-1-N22 / S-1-N9:** o exemplo do Beyoncé está invertido. O certo é achar "Beyoncé" digitando "Beyonce".
- **E-1-N23:** "rápido", "enquanto olho", "faixas grandes" e "mensagens claras" não definem comportamento.
- **E-1-N24:** "a jornada valendo se eu já tiver uma" não está claro.
- **E-1-N25:** "a principal" (Jornada) contradiz cair primeiro na Visão geral.
- **E-1-N27:** palavras sobrando: "simplesmente", "com precisão", "com um toque, quando eu decidir".
- **E-1-N28:** "o álbum certo" não está definido.
- **E-1-N30:** a história 54 troca a primeira pessoa por "para quem não quer esperar".
- **E-1-N31:** "ritual do disco" só é definido na `especificacao.md`.

### Sobreposição de fases
- **ZO-8 / E-1-N32:** a distribuição das notas no Diário sobrepõe a Fase 3.

---

## Estado da rodada

- **Rodada limpa?** Não. Há 2 bloqueios e cerca de 20 Majors em aberto.
- **Achados resolvidos (contestados ou aceitos como risco):** nenhum até agora.
- **Próximo passo:** resolver os achados (`egm-resolve`) ou editar o documento manualmente.
