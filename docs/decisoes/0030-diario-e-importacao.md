# 0030 — Diário e importação

21 dez 2026 · aceita

**Decisão:**

- **O Diário abre com todos os anos,** agrupado por mês, e o filtro de ano fica no endereço (`#/diario?ano=2026`). Suas notas mostram a distribuição do que está filtrado.
- **Editar e excluir passam pelo diálogo de sempre,** o mesmo do Álbum. O link do disco abre o Álbum.
- **O Diário entra no topo,** entre a Biblioteca e Minhas Músicas. No celular, é um calendário.
- **A importação confere o arquivo inteiro antes de perguntar,** e a mensagem diz a tabela, o registro e o campo com problema. Links têm de ser de álbum do Spotify, porque viram o endereço de um botão.
- **A cópia de segurança sai com o nome `…-antes-de-importar.json`,** para não se confundir com o backup do dia. Sem registros no navegador, não há o que copiar.
- **O que é do navegador não vem do arquivo:** a resposta sobre guardar os dados fica como estava. A última exportação passa a ser a data do arquivo importado, que é uma cópia fiel do que ficou.
- **Quem nunca exportou é lembrado 30 dias depois do primeiro registro.** A regra só falava da última exportação, e quem nunca fez uma é quem mais precisa do lembrete.

**Descartado:**

- **Juntar o backup com os dados atuais:** exige resolver conflitos, e fica para a Fase 8, com a sincronização.
- **"Resenhas nesta jornada",** que a [0021](0021-jornada-na-f1-8.md) deixou para rever aqui: o Diário já mostra as resenhas, e nenhuma história da Fase 1 pede a lista por jornada.
