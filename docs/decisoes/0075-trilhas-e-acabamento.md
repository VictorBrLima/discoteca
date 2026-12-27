# 0075. Trilhas mais enxutas e o acabamento da crítica do QA

27 dez 2026 · aceita · muda em parte a [0034](0034-trilhas-de-genero-curadas.md) e a [0035](0035-novidades-e-em-alta-por-pais.md)

Os seis últimos achados da crítica do QA (F11, F15, F16, F17, F18 e F20). O usuário pediu para corrigir todos e ver no fim, sem escolher cada um.

## Decisão

- **Na trilha, cada disco mostra só Registrar escuta** (F11). "Aprofundar em ‹artista›" e "Tirar da trilha" ficam no menu "···" ao lado (`MenuDeAcoes`). O disco da vez continua com Aprofundar à vista.
- **O cabeçalho do Álbum cabe em 320 px** (F15): até 340 px, o botão da situação diz só "Situação". O nome acessível não muda.
- **As décadas têm uma forma só** (F16): "Anos 90" no século 20 e "Anos 2010" depois, também em Seus números e na prévia dos links. O intervalo diz "dos anos 50 aos anos 2010".
- **O Perfil mostra os três primeiros gêneros, sem barras** (F17), e "Ver todos" leva a Seus números, que tem o gráfico inteiro, com os nomes sem corte e os links na tabela.
- **Lançamentos e Por vir abrem em Brasil** enquanto a pessoa não tem artistas (F18). "Seus artistas" continua como primeira opção.
- **As descrições da busca ficam em português** (F20). A fonte as escreve em inglês e quase sempre na mesma fórmula, que `dominio/descricaoDoArtista.ts` traduz na hora de mostrar. O que não segue a fórmula fica como veio, nunca meio traduzido. Quem canta, compõe ou produz aparece pelo verbo ("canta e compõe folk"), porque a fonte não diz o gênero da pessoa.
- **Os links da Ficha têm pelo menos 24 px de altura** (F20).
- **A página do artista credita a foto**, no fim, com o link para a página que diz o autor e a licença.

## Descartado

- **Quebrar os botões do Álbum em duas linhas a 320 px:** sobraria um botão sozinho e o cabeçalho cresceria 46 px.
- **Trocar as descrições pelas do Wikidata:** pediria mais uma consulta por busca, e muitos artistas não têm a descrição em português.
- **"Anos 1990" em tudo:** as trilhas já escrevem "anos 90", que é como se fala.
