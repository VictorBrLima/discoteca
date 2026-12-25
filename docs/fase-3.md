# Discoteca — Fase 3: Analytics

Roteiro e ciclo em [fase-1.md](fase-1.md#roteiro). Decisões desta fase em [0033](decisoes/0033-fases-2-a-4-em-modo-automatico.md).

## Problema

O usuário registra escutas há meses, mas só as vê como lista (Diário). Ele não sabe quantos discos ouve por mês, como distribui as notas, de que décadas e gêneros são os discos nem quanto tempo passou ouvindo, e não tem um fechamento do ano.

## Solução

Duas telas lidas do banco local: **Seus números** (`#/numeros`), com filtro de ano, e a **Retrospectiva** (`#/retrospectiva/:ano`). A Fase 3 entra agora, mesmo com poucos dados: cada gráfico tem estado vazio que diz o que falta, e quem importou o histórico já tem meses de escutas.

## Entregas

| Entrega | Conteúdo |
| --- | --- |
| F3-1 Seus números | Filtro de ano; discos por mês; distribuição das notas; décadas; gêneros; tempo ouvido |
| F3-2 Retrospectiva | O ano em uma página: totais, destaques, meses, gêneros e décadas, navegação entre anos |

## Histórias de usuário

1. No Perfil, "Ver seus números" abre Seus números com o ano atual (ou o mais recente com escutas); posso escolher outro ano ou "Todos".
2. Vejo os discos ouvidos por mês (12 barras no ano; no "Todos", por ano), com o total em cada barra.
3. Vejo a distribuição das minhas notas de 0,5 a 5, em meias, e a média.
4. Vejo de que décadas são os discos que ouvi e quais gêneros dominam.
5. Vejo quanto tempo passei ouvindo, somando a duração de cada escuta.
6. Abro a Retrospectiva de um ano: total de discos, escutas, horas, artistas novos, o disco mais bem avaliado, o artista do ano, o mês mais ativo, a primeira e a última escuta, as resenhas mais longas e gêneros e décadas do ano. Passo para o ano anterior ou o seguinte.

## Regras

- **Unidade.** Uma escuta conta uma vez no mês da sua data; a sem data, de um disco já conhecido, fica de fora ([0051](decisoes/0051-proximo-disco-e-discos-ja-conhecidos.md)). "Discos" conta os álbuns distintos e "escutas" conta tudo, reescutas incluídas.
- **Notas.** Usam a nota da escuta (o retrato da época), como o Diário (`distribuicaoDasNotas`). Escutas sem nota ficam fora da média e aparecem como "sem nota".
- **Décadas.** Vêm do ano do retrato do disco; sem ano, "sem data".
- **Gêneros.** A mesma regra dos gêneros favoritos (Fase 2), restrita às escutas do período.
- **Tempo ouvido.** É a duração da edição original de cada disco (`duracaoDaEdicao`), vezes o número de escutas. As durações vêm da consulta de faixas que o Álbum já usa, em cache, pela fila de 1 req/s. Os discos ainda sem duração mostram "Calculando: faltam 12 discos de 80" e ficam fora da soma até chegarem. Um disco sem faixas no MusicBrainz fica fora e é contado à parte ("3 discos ficaram de fora"); um pedido que falhou também, à parte, com "Tentar de novo".
- **Retrospectiva.**
  - Artista do ano: o que tem mais discos ouvidos no ano, com a média como desempate.
  - Disco mais bem avaliado: a maior nota do ano; no empate, a escuta mais recente.
  - Artistas novos: os que não tinham nenhuma escuta antes desse ano.
  - Resenhas: as 3 mais longas.
  - Só existem os anos com escutas.
- **Opinião primeiro.** Nada da crítica aparece aqui; os números são só do usuário.

## Telas

- Os gráficos seguem a skill de visualização (barras simples com rótulos diretos e uma cor de destaque) e os tokens do DESIGN.md, nos dois temas. Cada gráfico tem uma tabela equivalente para leitores de tela.
- Seus números: o seletor de ano (chips) no alto, depois uma grade de cartões (duas colunas a partir de 1000px, uma abaixo).
- Retrospectiva: o ano em display grande, uma fileira de totais, os destaques em cards (com capa) e as setas "Ano anterior" e "Próximo ano".
- Links: no Perfil ("Ver seus números"), no Diário (a retrospectiva do ano escolhido) e em Seus números (a retrospectiva do ano do filtro).

## Fora do escopo

Comparação com outros usuários (Fase 9), cartão para compartilhar e gráficos de faixas ♥ por tempo.

## Decisões de teste

Domínio em testes de unidade, com datas fixas: meses, décadas, artista do ano, artistas novos e soma de durações com e sem faixas. Telas com MSW e as fixtures `faixas-ok-computer` e `edicoes-ok-computer`.
