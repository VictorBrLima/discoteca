# Discoteca — Fase 6: Novidades

Roteiro e ciclo em [fase-1.md](fase-1.md#roteiro). Decisões desta fase em [0035](decisoes/0035-novidades-e-em-alta-por-pais.md).

## Problema

A coluna do Início mostra o Em alta da semana e os lançamentos dos artistas que a pessoa ouviu. Ela não deixa:
- acompanhar um artista sem ouvi-lo antes;
- ver o que vem por aí;
- ver o que está em alta ou saiu em cada país;
- sair da própria bolha.

## Solução

Uma página **Novidades** (`/novidades`) e o botão **Seguir** na página do artista. A página reúne:
- o Em alta do mundo e de quatro países;
- os lançamentos e o Por vir dos seus artistas e de cada país;
- Talvez você goste;
- Saia da caixa;
- os artistas que você segue.

## Entregas

| Entrega | Conteúdo |
| --- | --- |
| F6-1 Seguir | O botão Seguir no artista e a tabela `seguidos` (versão 4) |
| F6-2 Em alta por país | O job diário que gera `dados/em-alta.json` a partir da Apple Music e do MusicBrainz |
| F6-3 Novidades | A página `/novidades` e os links no Início |

## Histórias de usuário

1. Na página de um artista, sigo e deixo de seguir, com Desfazer.
2. Nas Novidades, vejo o Em alta do mundo e de Brasil, Portugal, Estados Unidos e Reino Unido, com a data da atualização.
3. Vejo os lançamentos dos últimos quatro meses dos meus artistas, ou os do último mês num país.
4. Vejo o Por vir: os álbuns com data marcada dos meus artistas ou de um país, o mais próximo primeiro.
5. Vejo as recomendações em Talvez você goste, a partir de mais discos meus que no Início.
6. Em Saia da caixa, vejo discos das trilhas de gênero que ainda não ouvi, de épocas diferentes.
7. Vejo quem eu sigo, deixo de seguir e sigo os artistas das minhas jornadas.

## Regras

- **Seus artistas:** primeiro os seguidos, do seguido por último ao mais antigo; depois os das jornadas e os das escutas. São no máximo 25, sem repetir. Valem para os lançamentos e o Por vir, aqui e no Início.
- **Lançamentos de um país:** os álbuns oficiais com edição naquele país no último mês, pela busca de edições do MusicBrainz. Ficam de fora os tipos secundários (ao vivo, coletânea, remix), e cada álbum aparece uma vez. Junta até 3 páginas de 100 edições antes de ordenar.
- **Por vir:** do dia seguinte até um ano à frente, o mais próximo primeiro.
- **Em alta por país:** os 25 álbuns mais tocados na Apple Music em cada país, achados no MusicBrainz. Um álbum que não é achado fica de fora. O arquivo é gerado uma vez por dia, a partir do anterior, e o que faltar é tentado de novo no mesmo dia ([0105](decisoes/0105-em-alta-que-nao-para.md)); uma geração que falha mantém o do dia anterior. Sem arquivo, a seção avisa e o Em alta do mundo continua funcionando.
- **Saia da caixa:** seis discos sem escuta. Começa pela trilha menos ouvida, com um disco de cada década por vez.
- **Banco:** a tabela `seguidos` (`artistaId`, `nome`, `seguidoEm`) é a versão 4 do banco e entra no backup. Um backup antigo, sem ela, continua válido.

## Telas

- **Novidades (`/novidades`):** o título em display e uma frase. Cada seção tem o título em Headline e a frase da fonte. Os recortes ficam numa linha de chips: Mundo e os países no Em alta, e Seus artistas e os países nos lançamentos e no Por vir. Os álbuns ficam em carrossel, como nas Recomendações. A seção dos seguidos é uma lista com Deixar de seguir e, embaixo, "Seguir ‹artista›" para os artistas das jornadas.
- **Artista:** o botão Seguir (`aria-pressed`) em "Seu registro".
- **Início:** "Ver as novidades" no fim da coluna e no Início de quem ainda não registrou nada.

## Fora do escopo

- Avisos de lançamento (Fase 7).
- Outros países e o Em alta de artistas por país.
- Seguir pela busca.

## Decisões de teste

- **Domínio:** a ordem dos seus artistas, Saia da caixa e as datas.
- **Script:** o gerador com a Apple Music e o MusicBrainz falsos: a limpeza dos títulos, a escolha do álbum, o cache e a desistência depois de 5 falhas seguidas.
- **Banco:** a migração para a versão 4 e o backup sem `seguidos`.
- **Telas, com MSW:**
  - o Em alta por país, e o país sem arquivo;
  - os lançamentos de um país sem os tipos secundários;
  - Saia da caixa;
  - deixar de seguir com Desfazer;
  - o botão Seguir.
- **Ponta a ponta:** seguir um artista, chegar às Novidades pelo Início e ver o Em alta do Brasil.
