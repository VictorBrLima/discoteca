# O .apk da Discoteca

Uma casca que abre o site publicado em tela cheia ([decisão 0101](../docs/decisoes/0101-apk-para-outros-navegadores.md)). Publicar o site já atualiza o app: só refaça o .apk ao mudar o nome, o ícone ou o endereço, e aumente o `versionCode` em `app/build.gradle`.

## Refazer

Precisa do Java 17 ou mais novo, do Gradle 8.13 ou mais novo (não o 9) e do Android SDK 36. A chave e a senha ficam com a pessoa dona do projeto, nunca no repositório. Sem a mesma chave, o Android recusa a atualização, e cada pessoa precisa desinstalar o app antes.

```sh
cd android
CHAVE_DO_APK=/caminho/discoteca.jks SENHA_DO_APK=... ANDROID_HOME=/caminho/sdk gradle assembleRelease
cp app/build/outputs/apk/prd/release/app-prd-release.apk ../public/app/discoteca.apk
cp app/build/outputs/apk/qa/release/app-qa-release.apk ../public/app/discoteca-qa.apk
```

## Tirar a barra de endereço

O conteúdo de [assetlinks.json](assetlinks.json) precisa estar em `https://victorbrlima.github.io/.well-known/assetlinks.json`, publicado por um repositório público chamado `victorbrlima.github.io`, com um arquivo vazio `.nojekyll` na raiz, porque o GitHub Pages esconde pastas que começam com ponto.
