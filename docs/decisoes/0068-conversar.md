# 0068 — Comentários por disco, avisos, destaque e gosto em comum

26 dez 2026 · aceita · entrega 9 do plano · muda em parte a [0038](0038-comunidade.md)

A comunidade deixava publicar e curtir, mas não conversar. A 0038 deixou os comentários de fora por causa da moderação; com as denúncias respondidas pela pessoa dona ([0063](0063-correcoes-da-comunidade.md)), eles já cabem.

## Decisão

- **A conversa é do disco, e não de cada resenha.** Fica na aba Comunidade do álbum, depois das resenhas. Assim ela junta quem ouviu o mesmo disco, mesmo sem ninguém ter escrito uma resenha, e segue a mesma trava: abre depois da escuta ou do Revelar.
- **Respostas num nível só.** Responder a uma resposta entra na mesma conversa, com o @ da pessoa no começo do texto. Mais níveis não cabem no celular.
- **Todos os que têm conta leem.** Um comentário não tem a escolha de quem vê ([0065](0065-perfil-publico-listas-de-discos-e-quem-ve.md)): metade de uma conversa escondida não se entende. O campo diz isso.
- **Não se edita, se apaga.** Uma resposta não pode ficar embaixo de um texto que mudou, e uma denúncia vale para o que foi lido. Apagar um comentário com respostas tira o texto e o autor, e as respostas dos outros ficam.
- **Bloquear esconde a conversa.** Os comentários de quem foi bloqueado e as conversas que essa pessoa começou somem para os dois lados.
- **Denúncias como nas publicações,** em Correções › Denúncias. O que sai do ar vira um aviso com o motivo para quem escreveu.
- **Até 20 comentários por hora e mil caracteres em cada um,** conferidos no servidor.
- **Avisos numa aba da Comunidade,** com o número dos novos também no Início. As curtidas na mesma coisa viram um aviso só. Avisa quem começou a conversa e quem já tinha respondido nela. Abrir a aba marca tudo como visto, em todos os aparelhos.
- **Resenhas em destaque são as mais curtidas** dos últimos três meses, sem escolha à mão nem cálculo escondido. Na Comunidade, a resenha de um disco que a pessoa ainda não ouviu chega sem a nota e sem o texto. No álbum, as três mais curtidas vêm primeiro, e um toque abre as outras.
- **A compatibilidade usa só as notas publicadas** que a pessoa que olha já podia ver. Um número tirado das notas privadas deixaria descobri-las com uma conta de teste. A conta é feita no navegador: cada meia estrela de diferença num disco tira 20 pontos dele, e o resultado é a média. Precisa de cinco discos em comum.
- **O backup leva uma cópia dos comentários da pessoa,** que só existem no servidor. A importação não os lê.

## Limites aceitos

- Nenhum aviso chega com o app fechado: o push continua só para os lançamentos.
- Cada disco traz os 500 comentários mais novos, contando as respostas.
- O limite por hora conta só o que não foi apagado.
- Sem o `supabase/conversar.sql`, a conversa não aparece. As resenhas em destaque, os avisos de curtida e o gosto em comum não dependem dele.
- Bloquear não apaga o que foi dito; desbloquear mostra de novo. Quem respondeu continua vendo a própria resposta, para poder apagá-la. Se quem foi bloqueado apaga o começo de uma conversa, as respostas das outras pessoas voltam a aparecer: nada guarda de quem era.

## Descartado

- **Comentar em cada resenha.** Espalha a conversa por muitos lugares quase vazios.
- **Comentar sem ter ouvido,** fora da trava. Contraria a opinião própria primeiro.
