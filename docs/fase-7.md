# Discoteca — Fase 7: App instalável, sem internet e avisos

Roteiro e ciclo em [fase-1.md](fase-1.md#roteiro). Decisões desta fase em [0036](decisoes/0036-app-instalavel-e-avisos-locais.md).

## Problema

A Discoteca só abre com internet e pelo navegador, e um disco novo de quem a pessoa segue só aparece se ela for procurar.

## Solução

- **App instalável (PWA):** ícone na tela inicial, abre em tela cheia, sem loja de apps.
- **Sem internet:** o app abre do aparelho, e tudo o que já foi aberto (discografias, álbuns, capas, a busca) continua disponível.
- **Avisos de lançamento:** os discos novos dos artistas seguidos aparecem no Início e nas Novidades. A pessoa pode ligar a notificação do sistema.

## Entregas

| Entrega | Conteúdo |
| --- | --- |
| F7-1 App instalável | O manifesto, os ícones, o service worker e o aviso de versão nova |
| F7-2 Sem internet | O app guardado no aparelho, as capas já vistas e o cliente que serve o que está salvo |
| F7-3 Avisos | A conferência dos lançamentos, o selo no Início, "Saiu desde sua última visita" e a notificação |

## Histórias de usuário

1. Instalo a Discoteca pelo botão em Configurações, ou pelo menu do navegador, e ela abre em tela cheia pelo ícone.
2. Sem internet, abro o app e vejo o que já tinha aberto, com uma faixa que explica a falta de conexão.
3. Quando sai uma versão nova, vejo "Há uma versão nova da Discoteca" e atualizo com um toque.
4. Quando um artista que sigo lança um disco, vejo "1 disco novo" ao lado de "Ver as novidades" no Início.
5. Nas Novidades, os discos novos que ainda não vi aparecem no topo, em "Saiu desde sua última visita".
6. Ligo a notificação do sistema em Configurações e recebo o aviso do disco novo.

## Regras

- **Conferência:**
  - Usa os lançamentos dos artistas seguidos (até 25), dos últimos 14 dias.
  - Roda ao abrir o app e ao seguir alguém, no máximo a cada 6 horas, salvo quando há um seguido novo.
  - No Chrome com o app instalado e a notificação ligada, roda também em segundo plano, quando o navegador deixar.
- **Aviso:**
  - Um disco vira aviso uma vez só, com data completa, dos últimos 14 dias e não do futuro.
  - Ficam guardados os 30 mais novos.
  - Abrir as Novidades marca como vistos os discos mostrados; a lista fica na tela até a pessoa sair dela, e um disco achado durante a visita espera a próxima.
- **Notificação:**
  - Só com a permissão do navegador e a opção ligada.
  - Um disco: "Disco novo de ‹artista›"; vários: "3 discos novos".
  - O toque abre as Novidades.
- **Dados:** os avisos e a escolha da notificação ficam em `configuracoes` (`lancamentosAvisados` e `notificarLancamentos`). São do navegador: entram no backup, mas a importação não os troca.
- **Sem internet:**
  - O cliente das APIs serve na hora o que está guardado, mesmo vencido, com a faixa de aviso de dado antigo. Sem nada guardado, ainda tenta a rede, uma vez só, porque o navegador às vezes se diz sem internet com a conexão funcionando.
  - Uma tela que não foi salva diz isso logo e abre sozinha quando a conexão volta; a busca mostra o que está salvo ([0099](decisoes/0099-aplicativo-instalado.md)).
  - O convite para instalar aparece também nas boas-vindas do primeiro login ([0100](decisoes/0100-foto-de-perfil-icones-e-avisos.md)), e o Android sem o botão de instalar, como o Firefox, baixa um .apk ([0101](decisoes/0101-apk-para-outros-navegadores.md); como refazê-lo: [android/LEIA-ME.md](../android/LEIA-ME.md)).
  - O app guarda as capas e fotos já vistas (até 200, por 90 dias), servindo a guardada e atualizando por trás.
  - Uma conferência com a rede falhando não conta: a próxima tentativa não espera as 6 horas.
- **Versão nova:** o app só troca de versão quando a pessoa toca em "Atualizar agora".

## Telas

- **Faixas no topo de toda tela:** "Sem internet…" (`aria-live="polite"`) e "Há uma versão nova da Discoteca", com "Atualizar agora".
- **Configurações › App e avisos:**
  - "Instalar a Discoteca", quando o navegador oferece, ou como instalar pelo menu;
  - a caixa "Avisar dos lançamentos com notificação", com a explicação e a mensagem do resultado.
- **Início:** "Ver as novidades", com o selo "1 disco novo"; depois da segunda escuta, no celular, o convite para instalar.
- **Ícone do app:** segurar abre Registrar escuta ou Buscar.
- **Novidades:** "Saiu desde sua última visita", antes do Em alta.

## Fora do escopo

- Notificação push com o app fechado em qualquer aparelho: exige servidor, Fase 8.
- Baixar discografias inteiras para ouvir sem internet; o Spotify continua sendo onde se ouve.

## Decisões de teste

- **Domínio:** quando conferir, quais discos viram aviso, o limite, os vistos e os textos.
- **Dados:**
  - a conferência com a fonte falsa: sem seguidos, a janela e o intervalo;
  - o backup com os avisos;
  - o cliente sem internet.
- **Telas, com MSW:**
  - App e avisos, com a permissão concedida e negada;
  - o selo no Início e "Saiu desde sua última visita".
- **Ponta a ponta:** seguir um artista com disco novo, ver o selo e a seção.
- **Manual:** a build do QA com o service worker, aberta e recarregada sem rede no Chrome. O service worker não roda no Vitest nem no servidor de desenvolvimento.
