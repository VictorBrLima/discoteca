# Discoteca — setup, plugins e aprendizado

Dec 6, 2026 · @izabelle

Dos 12 plugins que você listou, 5 entram no projeto, 2 ficam como opcionais e 5 não fazem sentido para a Discoteca. Instale poucos, no escopo do projeto, e escolha um único fluxo de trabalho principal: plugins que se sobrepõem disputam o mesmo contexto e confundem o Claude Code.

## Roteiro para começar

O caminho até a Fase 1 publicada tem cinco etapas; marque cada item conforme avançar. Nas etapas 0 e 1 você só prepara o terreno, e o código de verdade começa na etapa 3.

**Etapa 0 — Preparar a máquina** (cerca de 1 hora)

- [x] Instalar Git, Node.js, GitHub CLI e uv, e fazer `gh auth login` (Instalação, passo 1)
- [x] Instalar o Claude Code e entrar com sua conta (passo 2)
- [x] Instalar o VS Code com a extensão do Claude Code, para ver os arquivos enquanto ele trabalha

**Etapa 1 — Criar o projeto e o contexto** (1 sessão)

- [x] Criar o projeto Vite + React + TypeScript e o repositório privado no GitHub (passo 3)
- [x] Instalar os plugins no escopo do projeto (passo 4) e rodar a primeira sessão (passo 5)
- [x] Exportar a especificação como Markdown para `docs/especificacao.md` e copiar o `discoteca.html` para `prototipo/`
- [x] Revisar o CLAUDE.md gerado pelo `/init` com o conteúdo do passo 6
- [x] Fazer o primeiro commit: “estrutura inicial”

**Etapa 2 — Planejar a Fase 1** (1 ou 2 sessões, sem código)

- [x] `/grill-me` sobre a Fase 1 da especificação, respondendo as perguntas até não sobrar dúvida
- [x] `/to-spec` para gerar `docs/fase-1.md`
- [x] `/egm:egm-review docs/fase-1.md` e decidir cada lacuna apontada
- [x] `/to-tickets` para criar as issues no GitHub, na ordem das entregas de [fase-1.md](fase-1.md) (Escopo e entrega)

**Etapa 3 — Primeira fatia vertical** (a mais importante)

- [ ] Entregas F1-1 a F1-6: base do app, cliente das APIs, regras de domínio, índice de busca, busca e página do artista
- [ ] Direção visual com o `/impeccable`, registrada em `DESIGN.md` ([#6](https://github.com/VictorBrLima/discoteca/issues/6)), depois da F1-1 e antes da F1-5
- [ ] Ao final, você digita “Radiohead” no app novo e vê a discografia, com testes passando no GitHub Actions
- [ ] `/retro` e ajustes no CLAUDE.md com o que aprendeu

**Etapa 4 — Completar a Fase 1**

- [ ] Entregas F1-7 a F1-15, uma por vez, sempre pelo ritual de sessão (marco usável ao fim da F1-9)
- [ ] `/impeccable critique` em cada tela nova

**Etapa 5 — Fechar a Fase 1**

- [ ] Rodar a auditoria `security-audit` e corrigir o que for confirmado
- [ ] Publicar no GitHub Pages e usar o app de verdade por uma semana
- [ ] Anotar o que incomodou e levar para o planejamento da Fase 2

**Entregas da Fase 1**, em resumo. A lista de referência, com histórias, dependências e o que fica provisório, é a de [fase-1.md](fase-1.md) (Escopo e entrega). “F1-n” é a posição na lista; “#n” é sempre o número de uma issue no GitHub.

| Entrega | Nome |
| --- | --- |
| F1-1 | Base do app |
| F1-2 | Cliente das APIs |
| F1-3 | Regras de domínio |
| F1-4 | Índice de busca |
| F1-5 | Busca (Artistas e Álbuns) |
| F1-6 | Página do artista |
| F1-7 | Banco local e exportação do backup |
| F1-8 | Jornada |
| F1-9 | Página do álbum |
| F1-10 | Biblioteca |
| F1-11 | Você × crítica e prêmios |
| F1-12 | Estudo do disco e “Na época” |
| F1-13 | Ouvindo agora |
| F1-14 | Diário e importação do backup |
| F1-15 | Aba Músicas da busca |

Na Fase 1, o ♥ e as listas ficam só no app. O envio para as Músicas Curtidas e as playlists no Spotify são a última fase do roteiro (ver Roteiro em [fase-1.md](fase-1.md)), porque o Spotify só libera o uso amplo para empresas com muitos usuários.

### Ritual de cada sessão

Uma issue por sessão, sempre no mesmo ciclo:

1. **Abrir:** `git switch qa` e `git pull` (as entregas partem do `qa`), depois `claude` na pasta do projeto.
2. **Planejar** (modo plano, Shift+Tab duas vezes):

   ```text
   Leia o CLAUDE.md e a issue #N. Explique o que vai fazer, quais arquivos vai mexer e quais testes vai escrever. Ainda não escreva código.
   ```

   Se a entrega usa uma lista que vem de uma API, conte os itens por tipo e abra alguns antes de escrever a regra. Os discos piratas da Radiohead estavam nas respostas gravadas desde a F1-6 e só foram notados na crítica da F1-8.
3. **Construir:** aprovado o plano, rode `/mattpocock-skills:implement #N`. Acompanhe e interrompa se ele fugir do plano. Cada parte começa com o teste vermelho: crie antes as assinaturas que lançam "não implementado", para cada caso falhar pela regra e não pelo módulo ausente. Um caso que confirma uma regra já escrita (como um caso sobre fixture gravada depois) é visto falhando com a regra desligada por um instante.
4. **Conferir:** `npm run check` e `npm run dev`; teste a tela você mesmo. Se houver tela nova, tire capturas em 320, 360, 390 e 1440px, medindo se algo passa da largura. Se a tela mostra um texto que a pessoa escreve, inclua um no tamanho máximo e uma palavra longa sem espaço: na F1-9b, foi ela que passou por cima do Desfazer. Depois, rode `/impeccable critique`. Confirme cada achado no código ou na tela antes de corrigir: na F1-9a, 5 dos 24 da avaliação de design não se confirmaram. Depois da última mudança de código, e antes de abrir o pull request, rode `npm run e2e`: ele não faz parte do GitHub Actions. Se todos os testes falharem com "Vitest failed to find the runner", o terminal abriu a pasta com a letra do disco minúscula: rode de novo a partir de `V:\`, maiúsculo.
5. **Revisar:** `git fetch` e `/mattpocock-skills:code-review origin/qa`. O `origin/qa` é o ponto de onde o branch saiu, mesmo que o `qa` local esteja velho. Revisa o branch desde ele em dois eixos: os padrões do [`CODING_STANDARDS.md`](../CODING_STANDARDS.md) e a especificação (a issue e a `fase-1.md`). Corrija os achados reais antes do pull request. O `/code-review` procura defeitos e complementa essa revisão, mas não a substitui, porque não lê a issue. Antes do pull request, confira um a um os critérios de aceite dela e diga onde cada um está provado (teste, captura ou QA).
6. **Entender:**

   ```text
   Explique este diff como se eu fosse júnior: o que cada arquivo faz e por que foi feito assim.
   ```
7. **Entregar:** peça o pull request para o `qa`, espere o GitHub Actions ficar verde, faça o merge e confira no QA. A promoção `qa → main` é sua, juntando várias entregas.
8. **Fechar:** `/mattpocock-skills:retro` e uma linha em `docs/decisoes/` se algo foi decidido.

As skills `implement`, `retro` e `handoff` só rodam quando você digita o comando: o Claude não as chama sozinho.

Se uma sessão ficar longa ou confusa, peça `/mattpocock-skills:handoff`, abra uma sessão nova e cole o resumo. Contexto limpo dá resultado melhor que insistir na mesma conversa.

## Veredito dos plugins que você listou

Os que entram cobrem planejamento, revisão de especificação, design de interface e segurança; os que ficam de fora resolvem problemas que a Discoteca não tem ou duplicam outro da lista.

| Plugin | O que é | Veredito | Como instalar (no terminal) |
| --- | --- | --- | --- |
| [Claude Code Setup](https://github.com/anthropics/claude-plugins-official) | Analisa o repositório (só leitura) e recomenda MCPs, skills, hooks e subagentes | **Entra.** Primeiro a rodar, depois que o projeto existir | `claude plugin install claude-code-setup@claude-plugins-official --scope project` |
| [Skills For Real Engineers](https://github.com/mattpocock/skills) (Matt Pocock) | 27 skills: entrevista sobre o plano, especificação, tickets, implementação com TDD, code review, ensino | **Entra como fluxo principal.** Conversa com issues do GitHub e tem a skill `teach` | `claude plugin install mattpocock-skills@claude-plugins-official --scope project`, depois `/setup-matt-pocock-skills` |
| [Elephant-Goldfish Model](https://github.com/google/elephant-goldfish-model) (Google) | Escreve a especificação e chama revisores “sem memória” para achar lacunas antes de codar | **Entra.** Use em cada fase da especificação | `claude plugin marketplace add google/elephant-goldfish-model` e `claude plugin install egm@egm --scope project` |
| [Impeccable](https://github.com/pbakaus/impeccable) | 24 comandos de design (critique, polish, typeset, layout…) e detector de visual genérico | **Entra.** É o seu kit de interface; funciona com React | `claude plugin marketplace add pbakaus/impeccable`, depois instale pelo `/plugin` e rode `/impeccable init` |
| [Security Audit](https://github.com/cloudflare/security-audit-skill) (Cloudflare) | Auditoria em seis fases com verificador que tenta derrubar cada achado | **Entra.** Rode antes de publicar e depois do login do Spotify | `npx skills add https://github.com/cloudflare/security-audit-skill --skill security-audit` |
| [Ponytail](https://github.com/DietrichGebert/ponytail) | Faz o agente escrever menos código; comandos de revisão e auditoria de excesso | **Opcional.** Bom contra código inchado; tem hooks, revise antes | `claude plugin marketplace add DietrichGebert/ponytail` e `claude plugin install ponytail@ponytail --scope project` |
| [unslop](https://github.com/heydamir/unslop) | Redesenha telas com cara de “feitas por IA” | **Opcional, mais tarde.** Sobrepõe o Impeccable; use como segunda opinião | `claude plugin install unslop --marketplace heydamir/unslop` |
| [hallmark](https://github.com/Nutlope/hallmark) | Gera páginas HTML/CSS com 50 temas e instala um hook de verificação | **Não.** Feito para páginas soltas, não para app React; duplica o Impeccable | — |
| [ECC](https://github.com/affaan-m/ECC) | Pacote gigante: 72 agentes, 328 skills, hooks e regras | **Não.** Sobrepõe tudo da lista e pesa no contexto; difícil de aprender com ele | — |
| [Agent-Reach](https://github.com/Panniantong/Agent-Reach) | CLI para o agente ler X, Reddit, YouTube e redes chinesas | **Não.** Nada a ver com o app, e copia os cookies de login do seu Chrome | — |
| [Craft Anything](https://github.com/storytold/craft-anything) | App em Rust que estuda um site e recria uma versão dele | **Não.** Não é plugin, está em alfa e clonar o Musicboard não é o objetivo | — |
| [claude-watermark-remover](https://github.com/haidrrrry/claude-watermark-remover) | Remove marcas de procedência de IA de textos, imagens e documentos | **Não.** Sem uso em código; projeto pequeno (50 estrelas) que instala scripts na sua pasta de skills | — |

Sobre o Superpowers: se ele já aparece no seu Claude Code, ele e as skills do Matt Pocock fazem o mesmo papel (planejar, implementar com TDD, revisar). Escolha um por projeto. Para a Discoteca, sugiro o Matt Pocock e desligar o Superpowers só neste repositório pelo `/plugin` › Installed.

## Outros plugins recomendados

Todos vêm do marketplace oficial da Anthropic, que já vem configurado no Claude Code, e se instalam com `claude plugin install <nome>@claude-plugins-official --scope project`. Os marcados com \* têm nome a confirmar: procure-os em `/plugin` › Discover.

| Plugin | Para que serve na Discoteca |
| --- | --- |
| `typescript-lsp` | Dá ao Claude Code os erros de tipo em tempo real, como o VS Code vê |
| `context7` \* | Documentação atual de React, Vite, Dexie e TanStack Query, em vez da memória do modelo |
| `playwright` \* | O Claude Code abre o app num navegador, clica e confere se a tela funciona |
| `github` | Cria issues, lê e comenta pull requests direto da sessão |
| `commit-commands` | Comandos para commit, push e abrir pull request |
| `security-guidance` | Avisa sobre riscos de segurança enquanto o código é editado; complementa a auditoria da Cloudflare |
| `pr-review-toolkit` | Revisão de pull request com agentes especializados (testes, tipos, erros silenciosos) |
| `explanatory-output-style` | O Claude Code explica o porquê de cada escolha enquanto trabalha; ótimo para aprender |
| `skill-creator` | Para criar suas próprias skills, como “nova tela da Discoteca”, quando um padrão se repetir |

Deixei de fora o `frontend-design` e o `feature-dev`: o Impeccable nasceu do primeiro, e o fluxo do Matt Pocock cobre o segundo.

## Fluxo de trabalho

O mesmo ciclo vale para cada linha da tabela de funcionalidades: primeiro você e o Claude fecham o que será feito, depois ele constrói em partes pequenas e testadas, e nada entra sem passar pela sua mão.

&#91;embedded content: fluxo por funcionalidade · 10 etapas\]

Na primeira linha você decide; na segunda o Claude Code trabalha e você aprova. Para funcionalidades pequenas, pule o `/egm:egm-review` e vá direto do `/to-spec` para o `/to-tickets`.

## Instalação passo a passo no Windows

São seis etapas, todas no PowerShell; da 4 em diante, rode dentro da pasta do projeto.

**1. Ferramentas base** (Git, Node.js LTS, GitHub CLI e uv para Python)

```powershell
winget install Git.Git OpenJS.NodeJS.LTS GitHub.cli astral-sh.uv
gh auth login
```

**2. Claude Code** (instalador oficial; atualiza sozinho)

```powershell
irm https://claude.ai/install.ps1 | iex
claude --version
```

**3. Projeto React com Vite e TypeScript**

```powershell
npm create vite@latest discoteca -- --template react-ts
cd discoteca
npm install
npm install react-router @tanstack/react-query dexie dexie-react-hooks tailwindcss @tailwindcss/vite
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom msw @playwright/test vite-plugin-pwa prettier
git init
gh repo create VictorBrLima/discoteca --private --source . --push
```

**4. Plugins no escopo do projeto** (ficam registrados em `.claude/settings.json`, que vai para o Git)

```powershell
claude plugin install claude-code-setup@claude-plugins-official --scope project
claude plugin install mattpocock-skills@claude-plugins-official --scope project
claude plugin install typescript-lsp@claude-plugins-official --scope project
claude plugin install github@claude-plugins-official --scope project
claude plugin install commit-commands@claude-plugins-official --scope project
claude plugin install security-guidance@claude-plugins-official --scope project
claude plugin install explanatory-output-style@claude-plugins-official --scope project
claude plugin marketplace add google/elephant-goldfish-model
claude plugin install egm@egm --scope project
claude plugin marketplace add pbakaus/impeccable
npx skills add https://github.com/cloudflare/security-audit-skill --skill security-audit
```

O Impeccable se instala pelo painel: abra `claude`, rode `/plugin`, encontre-o no Discover e escolha “Install for all collaborators on this repository”. Faça o mesmo para `context7` e `playwright`. Antes de instalar qualquer plugin de terceiros, leia o painel de detalhes: ele mostra os hooks e servidores que o plugin vai rodar.

**5. Primeira sessão**

```text
claude
/setup-matt-pocock-skills
/impeccable init
"recomende automações para este projeto"   (aciona o Claude Code Setup)
/init                                        (gera o primeiro CLAUDE.md)
```

**6. Contexto do projeto**

Exporte a especificação como Markdown para `docs/especificacao.md`, copie o `discoteca.html` para `prototipo/` e revise o CLAUDE.md gerado para que ele diga: objetivo do app, princípios, comandos (`npm run dev`, `npm test`), que toda API passa pelo cache de `src/api`, que o MusicBrainz aceita 1 requisição por segundo e que a interface é em português.

**Spotify:** crie (ou reaproveite) o app no painel de desenvolvedor do Spotify com o redirect `http://127.0.0.1:5173/callback` para desenvolvimento. Desde fevereiro de 2026, o Modo de Desenvolvimento exige Spotify Premium na conta dona do app, limita a 5 usuários e troca endpoints: curtir usa `PUT /me/library`, criar playlist usa `POST /me/playlists` e adicionar faixas usa `POST /playlists/{id}/items`. O login usa PKCE, sem segredo no código.

## Estrutura do projeto React

A regra que mantém o projeto robusto: as telas nunca chamam APIs direto. Elas pedem dados a hooks, os hooks usam os clientes de `src/api` (com cache e limite de requisições) e tudo o que é seu fica em `src/db`. Assim cada camada pode ser testada sozinha.

```text
discoteca/
  .claude/
    settings.json        plugins do projeto (vai para o Git)
  CLAUDE.md              mapa do projeto para o Claude Code
  docs/
    especificacao.md     a especificação
    decisoes/            uma nota curta por decisão (ADR)
  prototipo/
    discoteca.html       referência visual
  dados/trilhas/         trilhas de gênero em JSON
  src/
    api/                 musicbrainz.ts, wikidata.ts, wikipedia.ts, listenbrainz.ts, fila.ts (1 req/s), cache.ts (banco discoteca-cache)
    db/                  esquema Dexie: escutas, jornadas, biblioteca, favoritas, listas e demais tabelas de fase-1.md
    dominio/             regras puras: tipo de lançamento, edição original x remaster, progresso
    hooks/               useArtista, useAlbum, useJornada, useCurtir, useListas
    telas/               Inicio, Artista, Album, Biblioteca, OuvindoAgora, MinhasMusicas, Listas, Diario, Configuracoes
    componentes/         Capa, Estrelas, SeloTipo, LinhaFaixa (com ♥ e +), SeletorEdicao
    App.tsx              rotas
  tests/
    fixtures/            respostas gravadas das APIs
    e2e/                 testes Playwright das jornadas principais
```

| Camada | Biblioteca | Por quê |
| --- | --- | --- |
| Rotas | React Router | URLs para artista, álbum e lista, com voltar do navegador |
| Dados remotos | TanStack Query | Cache, recarregar em segundo plano, estados de carregando e erro prontos |
| Dados seus | Dexie (IndexedDB) | Banco no navegador com consultas e versões de esquema |
| Estilo | Tailwind CSS | Rápido de ajustar e bem conhecido pelo Impeccable e pelo Claude |
| Testes | Vitest, Testing Library, MSW, Playwright | Unidade, componente, API simulada e fluxo completo no navegador |
| Instalável | vite-plugin-pwa | Transforma o site em app do celular na fase final |

A pasta `dominio/` é a mais importante para testar: é lá que mora a regra de “o que é disco oficial” e “qual edição é a original”, que já existe no protótipo e deve ser a primeira coisa migrada, com testes.

## MarkItDown

Vale a pena, mas como ferramenta de apoio, não como parte do app. O MarkItDown, da Microsoft, converte PDF, Word, PowerPoint, Excel, HTML, EPUB e outros formatos em Markdown, que é o formato que o Claude lê melhor e gasta menos contexto.

Usos na Discoteca e fora dela:

- Converter a especificação exportada em Word para `docs/especificacao.md`.
- Transformar artigos, livros ou PDFs sobre história da música em material de base para as trilhas de gênero.
- No trabalho, converter documentos antes de pedir resumos ou análises ao Claude.

A melhor forma de instalar é como ferramenta isolada pelo uv, que cuida do Python sozinho:

```powershell
uv tool install "markitdown[all]"
markitdown arquivo.pdf -o arquivo.md
```

Cuidados: a saída prioriza estrutura para máquinas, não fidelidade visual; legenda de imagem e transcrição de áudio dependem de serviços online; e ele lê arquivos com as suas permissões, então só converta arquivos de origem confiável.

## Como aprender a criar projetos robustos

O jeito que funciona é usar o Claude Code como um engenheiro sênior que trabalha ao seu lado e explica, não como uma máquina de gerar código. Você só aprende o que lê, questiona e testa.

**Os hábitos**

1. **Uma fatia vertical por vez.** Comece por “buscar artista e listar a discografia” de ponta a ponta (API, regra, tela, teste) antes de abrir a segunda funcionalidade.
2. **Leia todo pull request antes de aprovar.** Peça “explique este diff como se eu fosse júnior” e pergunte o porquê de cada escolha que não entender.
3. **Teste primeiro, código depois.** A skill `/tdd` escreve o teste que falha, depois o código que passa. Leia os testes: eles dizem o que o código promete.
4. **Registre decisões.** Cada escolha relevante (React, Dexie, como detectar remaster) vira uma nota curta em `docs/decisoes/`. A skill `/grill-with-docs` ajuda a escrever.
5. **Feche cada sessão com `/retro`.** Ela sugere o que melhorar no CLAUDE.md e nas skills; aplique o que fizer sentido.

**Os estudos**

- **`/teach`** (Matt Pocock): peça uma trilha de aulas sobre React, TypeScript ou testes, em várias sessões, usando o próprio código da Discoteca como exemplo.
- **Modo explicativo:** com o `explanatory-output-style` ligado, o Claude Code comenta as decisões enquanto escreve.
- **Documentação oficial:** o tutorial do react.dev e o Handbook do TypeScript, 30 minutos por dia, sem IA, para ter base própria.

**O que torna o projeto robusto** (peça ao Claude Code para conferir a cada fase)

- TypeScript em modo estrito e sem `any`.
- Testes rodando em cada pull request pelo GitHub Actions.
- Erros de rede tratados na tela (sem internet, API fora, limite atingido).
- Nada de chave ou token no código; o token do Spotify só no navegador.
- Acessibilidade básica: navegação por teclado e textos alternativos nas capas.
- Auditoria da Cloudflare antes de cada publicação importante.

**Suas próprias skills:** quando perceber que repete o mesmo pedido (“crie uma tela nova seguindo o padrão”), transforme-o em skill com o `skill-creator`. Criar skills é o melhor exercício para entender como elas funcionam.

## Fontes

- [Instalação do Claude Code](https://code.claude.com/docs/en/setup)
- [Instalar e gerenciar plugins no Claude Code](https://code.claude.com/docs/en/plugins/install.md)
- [Marketplace oficial de plugins da Anthropic](https://github.com/anthropics/claude-plugins-official)
- [Spotify: guia de migração do Modo de Desenvolvimento, fevereiro de 2026](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide)
- [Spotify: atualização sobre acesso de desenvolvedores](https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security)
- [MarkItDown](https://github.com/microsoft/markitdown)
- Repositórios dos plugins avaliados: links na tabela de veredito.
