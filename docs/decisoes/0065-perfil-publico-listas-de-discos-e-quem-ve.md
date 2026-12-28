# 0065 — Cinco discos no perfil público, listas de discos e quem vê

25 dez 2026 · aceita · entrega 6 do plano · muda em parte a [0038](0038-comunidade.md)

Os cinco discos, a parte que mais diz quem a pessoa é, só apareciam para ela mesma. As listas só aceitavam faixas, na ordem em que entraram. E publicar era tudo ou nada: ou só a pessoa via, ou todo mundo que tem conta.

## Decisão

- **Quem vê, em cada registro.** Publicar abre três opções: Só você, Quem você segue e Todos. Vale para cada resenha, cada lista e para os cinco discos. O padrão continua Só você, e o que já estava publicado continua de todos.
- **"Quem você segue", e não "seus seguidores".** Qualquer pessoa pode seguir qualquer uma, então mostrar aos seguidores seria mostrar a quem quisesse. Quem a pessoa escolheu seguir é ela que controla; deixar de seguir fecha na hora.
- **O servidor garante.** A regra está na view das publicações e nas curtidas (`privado.pode_ver`), e não só na tela. A média e a contagem de um disco usam só as resenhas de todos, para não entregarem uma restrita; fechar uma resenha tira o disco dos números na hora, até a próxima conta.
- **Os cinco discos na página da pessoa.** A escolha de mostrar é um registro da própria pessoa (`vitrinePublica`), que sincroniza e some com os dados dela. Importar um backup não muda essa escolha. O servidor entrega só o título, o artista e o ano dos discos escolhidos, na ordem dela, e nunca a nota nem a escuta.
- **Listas de discos.** Um tipo à parte das de faixas, porque uma faixa e um disco se ordenam, copiam e vão ao Spotify de jeitos diferentes. A ordem é da pessoa: subir, descer e tirar em cada linha. O disco entra pelo botão de listas na página dele ou por Pôr discos, que traz os da Biblioteca; não precisa ter sido ouvido.
- **Os discos ficam dentro da lista.** É um registro só, como os discos da jornada, e a ordem muda inteira de uma vez. Não pede tabela nova nem versão nova do banco do navegador, e publicar funciona sem mudar o servidor.

## Limites aceitos

- Duas mudanças na mesma lista, em dois aparelhos sem conexão: vale a última. Uma lista tem até 300 discos.
- Quem já leu uma publicação antes de ela fechar já leu; as curtidas que ela tinha ficam.
- As listas de discos não viram playlist no Spotify.
- Sem o `supabase/perfil-e-listas.sql`, publicar para todos segue como antes. Quem você segue avisa que o servidor ainda não sabe fazer isso e não publica nada, e a opção de mostrar os cinco discos não aparece.

## Descartado

- **Aprovar seguidores.** Traz pedidos, espera e recusa para uma comunidade que ainda é pequena.
- **Uma chave geral de privacidade.** A [0038](0038-comunidade.md) já a descartou: publica ou esconde de uma vez o que a pessoa não reviu.
