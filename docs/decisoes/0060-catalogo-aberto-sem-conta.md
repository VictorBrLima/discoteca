# 0060. O catálogo abre sem conta

Data: 25/12/2026. Escolha do usuário no cartão "Escolha o que abrir primeiro para quem não tem conta": "Só o catálogo, primeiro". Substitui em parte a [0018](0018-conta-obrigatoria-na-fase-8.md), que exigia conta em todo uso.

O link de um disco caía na tela Entrar, e quem chegava não via o que a Discoteca é.

## Decisões

1. **Abrem para todos:** Início, busca, Explorar, artistas, discos, estudos, trilhas e Novidades. Os dados dessas telas vêm de fontes públicas; o servidor da conta não muda.
2. **Continuam com conta:** Biblioteca, Diário, Minhas Músicas, Listas, Perfil, Números, Retrospectiva, Ouvindo agora, Configurações e toda a Comunidade. Sem conta, o endereço delas mostra Entrar no lugar da tela.
3. **Guardar pede a conta.** Os botões de registrar continuam à vista. Ao tocar, um diálogo diz para quê ("Crie a conta para guardar sua nota") e traz as duas formas de entrar. Depois do login, a pessoa volta à mesma tela ([0058](0058-resenha-sem-limite-explorar-e-volta-do-login.md)). A ação não se repete sozinha: nada é marcado sem um toque. (Mudou na [0070](0070-concluir-depois-do-login-e-textos-da-discoteca.md): a tela conclui o que a pessoa tocou.)
4. **Nada fica no navegador sem conta.** Continua a existir um só caminho para os dados, que era a preocupação da 0018. Duas coisas valem só na visita: a crítica ou o estudo revelados, até a página recarregar, e a edição escolhida, que vai para o endereço (`?edicao=`).
5. **A opinião continua vindo primeiro.** A crítica fica trancada também sem conta, com o mesmo "Revelar agora".
6. **O menu sem conta** tem Início, Explorar, Trilhas e Novidades, e o botão Entrar no lugar do Perfil e das Configurações.

## Limites

- O link ainda não mostra capa e título no WhatsApp, e o Google não acha os discos: isso depende dos endereços sem `#` ([0002](0002-rotas-com-hash.md)).
- As resenhas e os perfis publicados ficam para uma segunda etapa, com a permissão de quem publicou e uma página de privacidade.
- O Início sem conta era a apresentação que já existia, até a página da [0069](0069-pagina-inicial-sem-conta.md), que tem o topo dela no lugar do menu do item 6.
- Sem nada guardado no navegador, a primeira abertura depende da fila de 1 pedido por segundo do MusicBrainz. Falta medir no QA.
