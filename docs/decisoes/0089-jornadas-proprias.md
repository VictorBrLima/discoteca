# 0089. Jornadas criadas pelas pessoas

28 dez 2026 · aceita · abre uma exceção ao princípio "Ordem de lançamento original, sempre" · completa a [0021](0021-jornada-na-f1-8.md) e a [0032](0032-inicio-em-duas-colunas.md)

Uma jornada seguia só a obra de um artista. O usuário pediu que cada pessoa possa criar a sua, com discos de vários artistas, para seguir e para mandar a alguém. As telas foram desenhadas antes do código, em opções lado a lado, e aprovadas na versão 2.

## O que foi decidido

- **Criar em três passos:** nome, discos e ordem. Precisa de um nome e de pelo menos dois discos. Só grava no fim, em Guardar jornada; sair antes disso pergunta.
- **A ordem começa na de lançamento.** Ao arrastar uma capa, digitar o número dela ou usar as setas do teclado, a ordem passa a ser a da pessoa. "Pôr na ordem de lançamento" volta à original sem perder a outra: o botão vira "Voltar à minha ordem".
- **A ordem própria é sempre dita.** A página mostra "Ordem escolhida por você", com a frase que a pessoa escreveu, e "Ver na ordem de lançamento" ao lado. O princípio continua valendo para artistas, trilhas e para o começo de toda jornada.
- **Um disco novo** entra no ano dele ou, se já há uma ordem própria, no fim.
- **O motivo de cada disco** é opcional.
- **Editar é a mesma tela**, aberta no passo da ordem.
- **No Início**, a jornada criada entra no mesmo carrossel das de artista, com "Criada por você". O próximo é o primeiro da ordem sem escuta, fora dos abandonados e dos ainda não lançados. Ouvir continua sendo registrado só pela pessoa.
- **Em Explorar**, "Suas jornadas" reúne as criadas e tem o botão Nova jornada.

## Como fica guardada

Numa tabela própria (`jornadasProprias`, versão 8 do banco), que vai com a conta e com o backup. A `jornadas` continua uma por artista: a chave dela é o artista, e o progresso sai dos modos, que aqui não existem. `discos` guarda a ordem da pessoa, `ordem` diz qual das duas mostrar, e `montada`, que há uma dela para voltar. Na versão 8, a sincronização recebe tudo de novo, como na 7: a versão anterior do app pulava as jornadas vindas de outro aparelho.

## Fica para depois

1. Compartilhar: o link, a página de quem recebe sem conta e a imagem. Feito na [0107](0107-link-das-jornadas.md).
2. O Público geral, na busca e na página dos artistas, com Denunciar. Feito na [0110](0110-jornadas-para-todos.md).

## Descartado

- **Usar as listas de discos (0065).** Elas não têm próximo, motivo nem ordem de lançamento para voltar, e toda lista passaria a aparecer no Início.
- **Uma fileira só delas no Início.** O usuário preferiu junto das outras.
