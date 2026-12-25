# Discoteca — Fase 5: Trilhas de gênero

Roteiro e ciclo em [fase-1.md](fase-1.md#roteiro). Decisões desta fase em [0034](decisoes/0034-trilhas-de-genero-curadas.md).

## Problema

A jornada por artista ensina a obra de uma pessoa ou banda, mas não a história de um gênero: quem veio antes, o que cada década trouxe e por onde começar a ouvir.

## Solução

**Trilhas de gênero** curadas: os discos-chave de um gênero, por década e em ordem de lançamento. Cada disco tem a linha de por que importa e a fonte da escolha. O progresso sai das escutas, como na jornada por artista. Cada disco leva à jornada completa do artista ("Aprofundar"). A Fase 5 começa com duas trilhas, **Rock alternativo** e **MPB**.

## Entregas

| Entrega | Conteúdo |
| --- | --- |
| F5-1 Dados das trilhas | Os arquivos de Rock alternativo e MPB, o catálogo e a tabela `trilhas` (versão 3) |
| F5-2 Telas das trilhas | A lista (`#/trilhas`), a página de cada trilha e a seção no Início |

## Histórias de usuário

1. No Início, vejo as trilhas de gênero e abro uma.
2. Na trilha, vejo as décadas numa linha, com o progresso de cada uma, e vou direto a qualquer década.
3. Vejo o disco da vez (o primeiro ainda sem escuta) com Ouvir no Spotify, Registrar escuta e Aprofundar.
4. Em cada disco, leio por que ele importa e de onde veio a escolha.
5. Começo a trilha, e ela passa a aparecer primeiro na lista e no Início, com o progresso.
6. Tiro da trilha um disco que não quero ouvir; ele deixa de contar e posso restaurá-lo depois.
7. Paro a trilha sem perder as escutas.

## Regras

- **Arquivo da trilha:**
  - campos da trilha: `id`, `nome`, `descricao` e `fontes` (nome e endereço);
  - campos de cada disco: `albumId` (release group), `titulo`, `artista`, `artistaId`, `data` (primeiro lançamento), `decada`, `subgenero`, `porque` e `fonte`;
  - de 15 a 25 discos por trilha.
- **Ordem:** por data de lançamento e, no mesmo dia, pela ordem do arquivo. As décadas seguem a mesma ordem.
- **Progresso:** um disco conta como ouvido quando tem escuta. Os discos tirados não contam no total. O disco da vez é o primeiro sem escuta que ficou na trilha. Com todos ouvidos, aparece "Trilha completa".
- **Começar:** cria o registro da trilha em `trilhas`. Sem começar, a trilha mostra o progresso das escutas do mesmo jeito, mas não vem primeiro na lista. Tirar um disco começa a trilha.
- **Tirar e restaurar:** tirar tem Desfazer no aviso. Os tirados ficam numa seção no fim, cada um com Restaurar.
- **Parar:** apaga só o registro da trilha, com Desfazer; as escutas ficam.
- **Banco:** a tabela `trilhas` (`trilhaId`, `escondidos`, `comecadaEm`, `alteradoEm`) é a versão 3 do banco e entra no backup. Um backup antigo, sem ela, continua válido.

## Telas

- **Lista (`#/trilhas`):** título em cartaz, uma frase, os grupos Suas trilhas, Do Brasil e Do mundo ([0059](decisoes/0059-vinte-trilhas-novas.md)) e um cartão por trilha (mosaico de quatro capas, nome, descrição, "18 discos, dos anos 80 aos 2020" e, se começada, "3 de 18 ouvidos").
- **Trilha (`#/trilhas/:id`):**
  - a faixa com Voltar, o nome, a descrição, o resumo, os sulcos com o progresso e "Começar a trilha";
  - a linha das décadas, que rola na horizontal no celular;
  - o disco da vez em destaque;
  - uma seção por década com os discos;
  - os tirados, as fontes e "Parar a trilha" no fim.
- **Início:** a seção "Trilhas de gênero", com as duas primeiras e "Ver as trilhas". Aparece também no Início de quem ainda não registrou nada.

## Fora do escopo

Acrescentar discos a uma trilha, as outras trilhas sugeridas na visão original (entram como arquivos novos), trilhas montadas pela comunidade (Fase 9) e playlists da trilha no Spotify (Fase 10).

## Decisões de teste

- **Domínio:** o catálogo é válido (campos, décadas, repetidos); o progresso é agrupado por década; o disco da vez e os tirados.
- **Banco:** a migração da versão 1 para a 3 e o backup sem `trilhas`.
- **Telas, com MSW:** a lista, a página, começar, tirar e restaurar, parar e o endereço sem trilha.
- **Ponta a ponta:** do Início à trilha, começando-a.
