# 0057. Um disco de vários artistas conta na média de cada um

Data: 25/12/2026. Pedido do usuário: "Se for um disco que vá aparecer na Jornada do Artista, então ele tem que contar na média do Artista também."

## Decisão

- **Sua média conta todo disco com Sua nota que aparece na jornada do artista em algum dos modos**, mesmo quando a nota foi dada na página de outro nome do crédito. A [0019](0019-registro-na-f1-7.md) contava só os guardados no nome dele. A comparação com a crítica e o público segue os mesmos discos.
- **Não depende de ter começado a jornada:** a página do artista usa a discografia; sem rede, vale a lista guardada na jornada.
- **Artistas favoritos, no Perfil, seguem a mesma regra** para os artistas com jornada, os únicos com a lista guardada.
- **Nada muda no que está guardado:** a conta é feita na leitura, e as notas já dadas entram sozinhas.

## Limites

- Um disco que não entra em modo nenhum (coletânea, trilha sonora) conta só para o artista em cujo nome está guardado.
- Sem jornada, a média pode mudar uns instantes depois de a página abrir, quando a discografia chega.
- Seus números e a Biblioteca continuam com o disco num nome só, o do retrato, para não contá-lo duas vezes.
