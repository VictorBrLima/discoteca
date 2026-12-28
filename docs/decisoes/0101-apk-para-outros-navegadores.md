# 0101. O .apk para outros navegadores

28 dez 2026 · aceita · completa a [0036](0036-app-instalavel-e-avisos-locais.md) e a [0099](0099-aplicativo-instalado.md)

A pessoa dona do projeto escolheu instalar pelo site e pediu um .apk para quem usa outro navegador, como o Firefox.

## Decidido

- **Instalar pelo site continua sendo o caminho principal.** No Android, o Chrome cria e instala um app de verdade, sem alerta de fonte desconhecida; no iPhone, são os três passos.
- **O .apk aparece só no Android sem o pedido de instalação** (`onbeforeinstallprompt`): no convite e em Configurações.
- **Ele é uma casca (Trusted Web Activity)** que abre o site publicado num navegador do aparelho. O conteúdo se atualiza com o site. Um WebView próprio, como o do Capacitor, ficou de fora porque o Google recusa o login dentro dele.
- **Um para o QA e um para a produção,** em `public/app/`, assinados com a mesma chave, que fica fora do repositório.

## Limites

- **A barra de endereço aparece no alto do app** até `https://victorbrlima.github.io/.well-known/assetlinks.json` existir. Esse endereço é da raiz do domínio e pede um repositório `victorbrlima.github.io`, que este não alcança.
- **Sem um navegador que aceite esse tipo de app no aparelho,** ele abre como uma aba do navegador padrão, onde o convite do .apk ainda pode aparecer.
- **O login não passa do Firefox para o app:** quem abre o app entra de novo.
- **O Google vai exigir o cadastro de quem publica .apk fora da loja** no mundo todo em 2027. A conta gratuita vale para até 50 aparelhos; a completa custa US$ 25 ([perguntas do Google](https://developer.android.com/developer-verification/guides/faq)).
