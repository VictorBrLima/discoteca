# 0070. O login conclui o que a pessoa tocou, e os textos falam em nome da Discoteca

27 dez 2026 · aceita · muda em parte a [0058](0058-resenha-sem-limite-explorar-e-volta-do-login.md) e a [0060](0060-catalogo-aberto-sem-conta.md)

A crítica do QA achou dois problemas graves para quem chega sem conta. O usuário escolheu corrigir os vinte achados, começando por estes, e pediu que nenhum texto cite APIs nem consultas externas.

## Concluir depois do login

Quem tocava em Registrar escuta criava a conta, passava por três páginas de boas-vindas e voltava ao disco sem nada registrado.

- **O toque fica guardado neste navegador, junto da tela em que nasceu,** por até uma hora e uma vez só. "Agora não", o botão Entrar e outra tela o esquecem. Depois do login, a tela tem um minuto para concluir; com duas abas abertas, conclui a que está à vista.
- **Depois da primeira sincronização, a tela conclui o toque.** O que abre uma janela (a escuta, a anotação, as listas, o link, a correção, os discos conhecidos) volta com ela aberta, e nada é salvo sem a pessoa salvar. A nota, o ♥, a situação, seguir, a jornada e a trilha são gravados, porque o toque já era a escolha, com o mesmo aviso e o mesmo Desfazer de sempre. Isto troca o "a ação não se repete sozinha" da 0060. O princípio "nada de marcação automática" continua: só vale o que a pessoa tocou.
- **Quem já tinha conta não perde nada:** o ♥ ou o Seguir que já existia continua, em vez de ser alternado, e um disco já ouvido abre como reescuta.
- **Com um toque para concluir, as boas-vindas ficam para a próxima visita.**

No código: `src/conta/intencao.ts` guarda, `useDepoisDoLogin` entrega, e quem chama `useExigirConta` conclui com `useAoEntrar`.

## Os textos

- **Quem fala é a Discoteca.** Numa falha, ela não conseguiu acessar a informação; numa falta, ela não tem a informação. Nenhuma tela cita MusicBrainz, ListenBrainz, Wikidata, Cover Art Archive nem "o servidor".
- **Os créditos que a licença pede continuam perto do conteúdo:** o artigo da Wikipedia, as fotos do Commons na página inicial, e os gêneros, as tags e as notas do público do MusicBrainz.
- **A página "De onde vêm os dados" (`/fontes`) reúne todos,** sem conta. A Privacidade também nomeia as fontes, porque diz para onde vão os pedidos do navegador.
- **O que não abre tem "Tentar de novo" no lugar** (`NaoCarregou`), sem mandar conferir a conexão, que pode estar boa.

## Descartado

- **Gravar a escuta sem abrir a janela:** a pessoa ainda não disse o dia, a nota nem a resenha.
- **Boas-vindas mais curtas depois do toque:** ainda ficariam entre a pessoa e o que ela queria fazer.
- **Tirar os créditos de perto do conteúdo:** a licença dos gêneros e das notas (CC BY-NC-SA) e a dos artigos (CC BY-SA) pedem atribuição.
