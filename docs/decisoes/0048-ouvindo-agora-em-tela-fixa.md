# 0048. Ouvindo agora em tela fixa

Data: 25/12/2026. Pedido do usuário, ao testar a [0047](0047-nota-e-anotacao-da-faixa.md) no QA.

## Decisão

- **No computador, a página não rola: só a lista de faixas.** O topo, a capa, Ouvir no Spotify, Sua nota e "Registrar escuta" ficam sempre no lugar.
- **A capa ocupa o que sobra,** de 360 até 120px, para o resto da coluna caber.
- **A página volta a rolar** até 760px de largura ou com menos de 600px de altura. No celular, a capa e a nota tomariam metade da tela, e sobrariam poucas faixas à vista.

## Como

A rota pede `telaFixa` pelo `handle`, e o Layout prende a tela à janela; as classes usam a variante `tela-fixa` de `src/index.css`.
