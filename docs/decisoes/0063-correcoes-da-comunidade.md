# 0063 — Correções da comunidade e adms de informações

Data: 25/12/2026 · aceita · completa a [0038](0038-comunidade.md)

## Contexto

Os dados dos discos vêm de fontes abertas e às vezes erram: falta o link do Spotify, a edição original é outra, uma crítica não aparece. Quem usa a Discoteca percebe primeiro, e não tinha onde dizer. Na pergunta sobre quem aprova, a escolha foi "Adms aprovam, você nomeia".

## Decisão

- **Três papéis.** Quem tem conta e @ sugere. O adm de informações aceita ou recusa. A pessoa dona da Discoteca aceita e retira adms e responde às denúncias.
- **Ninguém aprova a própria sugestão**, nem a pessoa dona.
- **Virar adm:** com cinco correções aceitas, a pessoa pode pedir. Um pedido recusado pode ser refeito depois de 30 dias.
- **Toda sugestão leva um link que prove**, e toda recusa, um motivo.
- **O que se corrige aqui:** gênero, tags, link do Spotify, edição original, crítica com link e disco fora de lugar numa trilha. Nome, data, faixas, créditos e capa se corrigem no MusicBrainz, e a tela leva à página certa.
- **Uma camada por cima das fontes.** A correção aceita não muda o que veio do MusicBrainz ou do Wikidata: vale a última aceita de cada disco e campo, e desfazer traz de volta a anterior. O link que a pessoa colou para si continua vencendo o da comunidade.
- **A ordem de lançamento não muda.** Corrigir a edição original troca a edição exibida, não a data do disco.
- **Opinião própria primeiro.** A página do disco diz que há uma crítica nova, sem a nota, que só aparece na aba Crítica. Na fila, os adms também só a veem a pedido.
- **As aceitas valem sem conta** ([0060](0060-catalogo-aberto-sem-conta.md)), mas o @ de quem sugeriu só aparece para quem entrou.
- **O servidor confere tudo.** Ninguém grava nas tabelas: cada passo é uma função de `supabase/correcoes.sql`, que confere o papel e o formato do valor. Só o SQL Editor define a pessoa dona, pelo @, sem o e-mail no repositório.
- **Denúncias pela tela.** A pessoa dona mantém ou tira do ar, com um motivo. O que saiu não volta com um novo Publicar. A tela não mostra quem denunciou.
- **Apagar a conta** apaga as sugestões à espera, as recusadas e as desfeitas. As aceitas ficam, sem o nome e sem o comentário.
- **Regras e Privacidade** são páginas abertas (`/regras`, `/privacidade`).

## Limites aceitos

- As aceitas vêm todas de uma vez, uma vez por visita. Com muitos milhares, será preciso buscar por disco.
- O tempo ouvido dos Seus números e as faixas levadas ao Spotify conectado ainda usam a edição e o link das fontes.
- Enquanto só a pessoa dona responde à fila, as sugestões dela esperam o primeiro adm.
- O contato é a página de pedidos do repositório no GitHub, que é pública. Um e-mail próprio fica para quando a comunidade abrir para mais gente.

## Descartado

- **Votação para aceitar.** Com pouca gente, nada passaria; com muita, um grupo combinado passaria qualquer coisa.
- **Editar direto, com histórico.** O erro ficaria no ar até alguém ver.
- **Copiar os dados do MusicBrainz para corrigir aqui.** (A [0088](0088-completar-o-artista.md) passou a aceitar o que falta num artista.) A Discoteca ficaria com uma versão só dela, que ninguém mais aproveita.
