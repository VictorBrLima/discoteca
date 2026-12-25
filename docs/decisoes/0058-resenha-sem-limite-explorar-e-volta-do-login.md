# 0058. Resenha sem limite, Explorar no menu e o login que volta ao lugar

Data: 25/12/2026. Pedido do usuário, sobre a crítica do produto: "Arrume todos os pontos levantados, como A porta está fechada, O login esquece o destino, Resenha de 280 caracteres (Deixe o campo ilimitado para escrita e permita que o usuário aumente a caixa de texto para melhor visualizar sua resenha)."

Esta nota cobre os pontos que não dependem de escolha. Abrir o catálogo sem conta muda a [0018](0018-conta-obrigatoria-na-fase-8.md) e vem noutra entrega.

## Decisões

1. **A resenha não tem limite de tamanho.** Saem os 280 caracteres da [0019](0019-registro-na-f1-7.md), no diálogo, no registro e na validação do backup. A caixa cresce com o texto até 40% da altura da janela. "Ampliar a caixa" a deixa sozinha no diálogo, com o Salvar à vista; "Reduzir a caixa" devolve o dia e a nota. O contador diz só quantos caracteres há.
2. **Uma resenha longa abre recolhida**, em seis linhas, com "Ler mais", quando passa de 600 caracteres ou de 8 linhas. Vale em Suas escutas, na Comunidade e na Retrospectiva.
3. **O login volta para onde a pessoa estava.** O Google e o link do e-mail devolvem o endereço sem o `#`; a rota fica guardada neste navegador por até uma hora, uma por ambiente, e só vale na volta do login. Quem acabou de criar a conta passa pelas boas-vindas, cujo último botão leva à rota.
4. **"Explorar" entra no menu**, com as Trilhas, as Novidades e a Comunidade. Para caber, o Perfil sai da barra do celular e fica ao lado das Configurações, no topo, como já era no computador. Isto troca o item 8 da [0034](0034-trilhas-de-genero-curadas.md) e a barra da [0053](0053-ajustes-finais-da-critica-de-design.md). Entre 760 e 1000px, "Minhas Músicas" aparece como "Músicas".
5. **Um nome para a ação:** "Registrar escuta" no lugar de "Marcar como ouvido" e "Registrar uma escuta". Os três abriam o mesmo diálogo.
6. **O Início vazio dá o primeiro passo:** a pergunta "Qual artista você quer conhecer melhor?" e seis artistas prontos, três deles brasileiros.
7. **Uma jornada só ocupa a largura toda**, com a capa de 160px.
8. **O aviso de que o navegador pode apagar os registros some para quem tem conta:** o servidor já os guarda.

## Limites

- O servidor também não limita a resenha. Se alguém publicar textos enormes para atrapalhar, o caminho é a denúncia ou um limite só na publicação.
- Um aparelho com a versão anterior aberta mostra a resenha longa, mas não deixa salvá-la de novo sem encurtar, até atualizar.
