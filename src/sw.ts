// O service worker da Discoteca (Fase 7, decisão 0036):
// - guarda o app (HTML, JS, CSS, fontes e ícones) para abrir sem internet;
// - guarda as capas e fotos já vistas;
// - confere os lançamentos dos artistas seguidos em segundo plano, onde o
//   navegador deixa (Chrome do Android, com o app instalado), e avisa;
// - mostra o push do servidor (Fase 9), que avisa mesmo com o app fechado.
// Os dados das fontes continuam no cache do cliente (IndexedDB), como no app.

import { CacheableResponsePlugin } from 'workbox-cacheable-response'
import { ExpirationPlugin } from 'workbox-expiration'
import {
  createHandlerBoundToURL,
  precacheAndRoute,
  type PrecacheEntry,
} from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { StaleWhileRevalidate } from 'workbox-strategies'
import { ambienteDoModo } from './ambiente'
import { Cache } from './api/cache'
import { criarCliente } from './api/cliente'
import { Fila } from './api/fila'
import { criarMusicBrainz } from './api/musicbrainz'
import { BancoDoUsuario } from './dados/banco'
import { conferirLancamentos } from './dados/conferirLancamentos'
import { textoDaNotificacao } from './dominio/avisos'
import { ehDoAmbiente, enderecoDaRota, rotaAntiga } from './enderecos'

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: (string | PrecacheEntry)[]
}

/** A etiqueta da conferência periódica, a mesma do app. */
const CONFERENCIA = 'lancamentos'

const ambiente = ambienteDoModo(import.meta.env.MODE)

// QA e PRD dividem a origem: o escopo entra no nome dos caches.
const escopo = self.registration.scope
// Sem cleanupOutdatedCaches: ele apaga todo precache cujo nome contém o
// escopo, e o escopo do PRD (/discoteca/) está dentro do nome do cache do QA
// (/discoteca/qa/). O nome do precache não muda entre versões; o Workbox
// troca as entradas dentro dele.
precacheAndRoute(self.__WB_MANIFEST)

// Qualquer tela abre com o app guardado, também sem internet (decisão 0061).
// Um arquivo (o sitemap) e o QA, que fica dentro do endereço do PRD, não.
registerRoute(
  ({ request, url }) =>
    request.mode === 'navigate' &&
    url.origin === self.location.origin &&
    ehDoAmbiente(ambiente, url.pathname) &&
    !/\.\w+$/.test(url.pathname),
  createHandlerBoundToURL('index.html'),
)

registerRoute(
  ({ request, url }) =>
    request.destination === 'image' &&
    // A capa da imagem para compartilhar vem legível (cors); a guardada, não.
    request.mode === 'no-cors' &&
    url.origin !== self.location.origin,
  // Serve a guardada e atualiza por trás: uma capa que falhou uma vez (a
  // resposta opaca não diz o status) se corrige na visita seguinte.
  new StaleWhileRevalidate({
    cacheName: `discoteca-imagens-${escopo}`,
    plugins: [
      // Capas de outro site chegam opacas (status 0); cada uma pesa na cota
      // do navegador, por isso o limite é baixo.
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 200,
        maxAgeSeconds: 60 * 60 * 24 * 90,
        purgeOnQuotaError: true,
      }),
    ],
  }),
)

// O app pede a atualização quando a pessoa toca em "Atualizar".
self.addEventListener('message', (evento) => {
  if (evento.data?.type === 'SKIP_WAITING') void self.skipWaiting()
})

async function conferirEAvisar(): Promise<void> {
  const banco = new BancoDoUsuario(ambiente.bancoUsuario)
  try {
    const cliente = criarCliente({
      cache: new Cache(ambiente.bancoCache),
      filas: { MusicBrainz: new Fila(1000) },
    })
    const novos = await conferirLancamentos({
      banco,
      musicbrainz: criarMusicBrainz(cliente),
    })
    const ligada =
      (await banco.configuracoes.get('notificarLancamentos'))?.valor === true
    // Com o push do servidor, ele avisa: a conferência só registra.
    const pelaPush =
      (await banco.configuracoes.get('pushAtivo'))?.valor === true
    if (
      novos.length === 0 ||
      !ligada ||
      pelaPush ||
      Notification.permission !== 'granted'
    )
      return
    const { titulo, corpo } = textoDaNotificacao(novos)
    await self.registration.showNotification(titulo, {
      body: corpo,
      tag: CONFERENCIA,
      icon: `${escopo}pwa-192.png`,
      lang: 'pt-BR',
      data: { endereco: enderecoDaRota(ambiente, '/novidades') },
    })
  } finally {
    banco.close()
  }
}

interface EventoPeriodico extends ExtendableEvent {
  tag: string
}

self.addEventListener('periodicsync', (evento) => {
  const periodico = evento as EventoPeriodico
  if (periodico.tag === CONFERENCIA)
    periodico.waitUntil(conferirEAvisar().catch(() => undefined))
})

// O push do servidor (Fase 9): o título, o texto e o endereço vêm prontos.
self.addEventListener('push', (evento) => {
  let dados: { titulo?: string; corpo?: string; endereco?: string } = {}
  try {
    dados = evento.data?.json() ?? {}
  } catch {
    // Um push sem JSON ainda avisa, com o texto padrão.
  }
  // O servidor ainda manda a rota com #, que os apps antigos entendem.
  const rota = rotaAntiga(dados.endereco ?? '') ?? '/novidades'
  evento.waitUntil(
    self.registration.showNotification(dados.titulo ?? 'Discoteca', {
      body: dados.corpo ?? 'Saiu um disco novo de um artista que você segue.',
      tag: CONFERENCIA,
      icon: `${escopo}pwa-192.png`,
      lang: 'pt-BR',
      data: { endereco: enderecoDaRota(ambiente, rota) },
    }),
  )
})

// O toque na notificação abre as Novidades, numa janela já aberta se houver.
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  const endereco =
    (evento.notification.data as { endereco?: string } | null)?.endereco ??
    escopo
  evento.waitUntil(
    (async () => {
      // As do outro ambiente (QA dentro do PRD) ficam de fora.
      const janelas = await self.clients.matchAll({ type: 'window' })
      const aberta = janelas.find((j) =>
        ehDoAmbiente(ambiente, new URL(j.url).pathname),
      )
      try {
        if (aberta) {
          await aberta.focus()
          await aberta.navigate(endereco)
          return
        }
      } catch {
        // Sem poder levar a janela aberta, abre outra.
      }
      await self.clients.openWindow(endereco)
    })(),
  )
})
