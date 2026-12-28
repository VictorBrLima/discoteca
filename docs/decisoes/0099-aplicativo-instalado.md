# 0099. O aplicativo instalado

28 dez 2026 · aceita · completa a [0036](0036-app-instalavel-e-avisos-locais.md) e a [0014](0014-identificacao-no-navegador.md)

A crítica por aplicação deu 28 de 40 ao aplicativo instalado. A pessoa dona do projeto pediu a correção dos achados F18 a F22.

## Decidido

- **Uma tentativa só quando o aparelho se diz sem conexão.** Antes eram quatro, e a tela carregava por 11 segundos. Continua havendo uma, porque o aparelho às vezes erra sobre a conexão.
- **As consultas rodam também sem internet.** O padrão do TanStack Query as deixa paradas, com a tela carregando. Quando a conexão volta, as que falharam se refazem sozinhas, também para quem abriu o app já sem ela.
- **A busca sem internet mostra o que abre sem ela:** os artistas e discos com a página salva no aparelho. A lista própria da Discoteca tem muitos mais, mas tocar neles daria numa tela de erro.
- **O convite para instalar fica no Início, depois da segunda escuta,** no iPhone, no iPad e no Android, abaixo do primeiro bloco e nunca junto do lembrete de backup. O Android ganha o botão; o iPhone, três passos, porque lá nenhum site abre a instalação. "Agora não", ou recusar o pedido do navegador, vale para sempre naquele aparelho; o caminho em Configurações continua.
- **Dois atalhos no ícone,** Registrar escuta e Buscar, que abrem com `?atalho=` no endereço. O iPhone não mostra atalhos de app instalado pelo site.
- **As imagens da instalação são capturas do app,** feitas por `scripts/imagens-do-app.mjs`. Ficam fora do app guardado no aparelho.

## Descartado

- **Confiar de todo em `navigator.onLine`** e nem tentar a rede: um engano dele fecharia o app para quem está conectado.
- **Convite no computador:** o Chrome já mostra o botão de instalar na barra de endereço.
- **Convite logo na chegada:** antes de registrar algo, a pessoa ainda não sabe se vai voltar.
