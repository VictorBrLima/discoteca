# Discoteca — Corrigir em comunidade

Entrega 4 do plano. Decisões na [0063](decisoes/0063-correcoes-da-comunidade.md); o servidor se configura por [conta-no-supabase.md](conta-no-supabase.md#as-correções-da-comunidade).

## O caminho de uma correção

1. No fim da página do disco, em Informações do disco, a pessoa toca em **Sugerir correção**, escolhe o campo, escreve o valor certo e cola um link que prove. Sem conta, o botão pede a conta; sem @, pede o @.
2. A sugestão entra na **Fila**, que só os adms veem. Quem sugeriu a acompanha em **Correções** e pode retirá-la enquanto espera.
3. Um adm aceita, ou recusa com um motivo.
4. A aceita vale para todos na hora em que cada um abre o app, com o @ de quem sugeriu. Um adm pode desfazê-la, com um motivo.
5. A resposta aparece no bloco Comunidade do Início e na Comunidade, e fica marcada como vista ao abrir Correções.

## Completar um artista

Decisão [0083](decisoes/0083-completar-o-artista.md). A página de um artista sem foto, sem biografia ou com discos da loja sem data confirmada termina, em todas as abas, com um convite. Ele leva a `/completar/:mbid`, a lista do que falta; cada parte abre uma tela curta (`/completar/:mbid/:parte`) e é enviada sozinha, com o link que a prova, para a mesma Fila. A pessoa pode ir de uma parte à outra com Pular.

| Parte | O que se envia | Onde aparece |
| --- | --- | --- |
| Foto | O arquivo, quem fotografou e de quem ela é: de quem enviou ou com licença livre, com a página que a mostra | O LP e as listas de artistas, com o crédito no fim da página |
| Biografia | De 80 a 1.500 letras | A aba Biografia, quando não há artigo |
| Nascimento ou formação, origem e gênero | O valor | A Ficha |
| Data original dos discos | Uma data por disco da loja, menos os singles | A ordem da discografia, da jornada e a página do disco |

Na Fila, o que uma pessoa enviou de um artista fica junto, e o adm aceita ou recusa cada informação.

## O efeito de cada campo

| Campo | Onde aparece |
| --- | --- |
| Gênero e tags | Ficha, em Informações do disco |
| Link do Spotify | O botão Ouvir no Spotify, na edição corrigida |
| Edição original | A edição exibida por padrão |
| Crítica com link | A aba Crítica: a fonte leva à página, e a nota com escala entra na média |
| Fora de lugar numa trilha | O disco sai da trilha e do progresso; o fim da página diz quais saíram |

## Telas

- **Correções (`/correcoes`):** As suas; para adms, Fila; para a pessoa dona, Adms e Denúncias.
- **Regras (`/regras`) e Privacidade (`/privacidade`):** abertas, sem conta.

## Limites

Até 50 sugestões à espera por pessoa e ambiente; uma por disco e campo (na crítica, por link; no Spotify, por edição; na trilha, por trilha). O QA e a produção têm filas e adms separados.

## Testes

- `bash scripts/testar-sql.sh` roda os scripts do Supabase num Postgres temporário e confere as regras com pessoas de mentira. Não faz parte do `npm run check`, porque precisa do Postgres instalado: rode ao mexer em `supabase/`.
- As telas usam `tests/dados/correcoesFalsas.ts`.
