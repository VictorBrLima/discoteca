# 0093. A navegação do celular

28 dez 2026 · aceita · muda, só no celular, a [0025](0025-listas-e-minhas-musicas.md), a [0032](0032-inicio-em-duas-colunas.md), a [0058](0058-resenha-sem-limite-explorar-e-volta-do-login.md) e a [0084](0084-acabamento-da-critica-final.md)

A pessoa dona do projeto escolheu, num protótipo clicável, como o app se navega no celular (até 760px). O computador fica como está. As telas (Início, artista, jornada, trilha e Ouvindo agora) vêm na entrega seguinte.

## Decidido

- **Barra de cinco:** Início, Buscar, Registrar (no centro), Diário e Biblioteca. A busca sai do topo, que fica com o logotipo, o Perfil e as Configurações numa linha só.
- **Buscar junta a busca e o Explorar,** no mesmo endereço, `/explorar`. O campo fica preso no alto e, aberto, ocupa a tela, com as últimas buscas da pessoa. Embaixo vêm Novidades, Em alta, Gêneros e Décadas e as trilhas que ela ainda não começou. Tocar de novo na lupa abre o campo.
- **Registrar abre um pop-up em qualquer tela.** Ele pergunta o disco e já sugere até quatro: o próximo de cada jornada e de cada trilha começada. O disco com um + no selo é o símbolo de registrar uma escuta em todo o app no celular.
- **Num disco ou em Ouvindo agora, Registrar já abre nele.** "Trocar" escolhe outro sem perder o que foi escrito, e desistir da troca volta ao disco de antes.
- **A Biblioteca tem quatro abas:** Discos, Músicas, Listas e Trilhas. Cada uma no endereço que já existia (`/biblioteca`, `/minhas-musicas`, `/listas`); a de Trilhas é nova (`/biblioteca/trilhas`) e destaca as duas mexidas por último, com "Ver todas" (`/biblioteca/trilhas/todas`).

## O que o protótipo não mostrava

- **As jornadas criadas pela pessoa** ([0089](0089-jornadas-proprias.md)) ficam na aba Trilhas, embaixo das trilhas: as duas são caminhos que ela segue.
- **A Comunidade** é uma faixa em Buscar, e o número de avisos novos aparece na lupa.
- **Sem conta,** a barra é Início, Buscar, Registrar, Trilhas e Novidades. Registrar pede a conta depois da escolha do disco e continua nele ao voltar.
- **O botão Registrar escuta do Início** some no celular, porque está na barra.

## Limite aceito

- Um celular que passa de 760px deitado muda para a navegação do computador. Um diálogo aberto dentro da Biblioteca, como Nova lista, fecha ao virar; o registro de escuta continua aberto.
