# 0071. Cada tela chega quando é aberta

27 dez 2026 · aceita · completa a [0055](0055-abrir-na-hora-e-carregamento.md)

A crítica do QA (F12) mediu um arquivo só com o app inteiro: quem abria a página inicial baixava também o Diário, as Correções e a importação de notas.

## Decisão

- **Cada rota é um arquivo, pedido quando a tela é aberta.** No arquivo do app ficam o Layout, a busca, o banco do usuário e o Início de quem tem conta.
- **A página inicial sem conta é um arquivo à parte,** com o topo dela. Sem sessão guardada no navegador, ele é pedido logo no começo, sem esperar a biblioteca da conta.
- **O Artista e o Álbum são adiantados** 1,5 s depois da primeira tela, para continuarem abrindo na hora. Com a economia de dados do aparelho ligada, não.
- **Uma tela que não chega tem saída.** Cada publicação troca o nome dos arquivos: quem estava com o app aberto pediria um que não existe mais. A página recarrega sozinha uma vez; se não resolver, diz que a tela não abriu e oferece "Tentar de novo", com o menu à mão. Só na página inicial sem conta o menu some junto, porque vem no mesmo arquivo.
- **Se a tela demorar, uma faixa fina no alto avisa.** Antes de um quarto de segundo, nada aparece.

## Medido

JavaScript do arquivo do app, na build do QA:

| | Inteiro | Comprimido |
| --- | --- | --- |
| Antes | 1.214 KB | 369 KB |
| Depois | 786 KB | 252 KB |
| A página inicial, à parte | 41 KB | 14 KB |

## Limites

- Quem abre um disco ou um artista por um link espera um pedido a mais, que sai junto com a leitura da sessão.
- O service worker continua guardando todas as telas depois da primeira visita, para o app abrir sem rede.
- O que sobra é quase todo de bibliotecas (React, roteador, banco do navegador).
