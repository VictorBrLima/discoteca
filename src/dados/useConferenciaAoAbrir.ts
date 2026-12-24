import { useEffect } from 'react'
import { useFontesDaBusca } from '../componentes/busca/fontes'
import { ligarConferenciaPeriodica } from '../pwa/conferenciaPeriodica'
import { conferirLancamentos } from './conferirLancamentos'
import { useSeguidos } from './consultasDosSeguidos'
import { useBanco } from './contextoBanco'

/** Espera para conferir depois que a tela carregou. */
const ESPERA_MS = 3000

/**
 * Ao abrir o app e ao seguir alguém, confere os lançamentos dos artistas
 * seguidos (no máximo a cada 6 horas, salvo um seguido novo). Os avisos
 * aparecem no Início e nas Novidades; falhar em silêncio é o certo, porque a
 * próxima vez tenta de novo.
 */
export function useConferenciaAoAbrir(): void {
  const banco = useBanco()
  const { musicbrainz } = useFontesDaBusca()
  const seguidos = useSeguidos()
  const quem = seguidos
    ?.map((s) => s.artistaId)
    .sort()
    .join(',')
  // Com a notificação ligada, pede de novo a conferência em segundo plano ao
  // abrir e ao instalar: o navegador só a permite com o app instalado, e a
  // pessoa pode ter ligado a notificação antes de instalar.
  useEffect(() => {
    const pedir = () =>
      void banco.configuracoes
        .get('notificarLancamentos')
        .then((c) => (c?.valor === true ? ligarConferenciaPeriodica() : false))
        .catch(() => undefined)
    pedir()
    window.addEventListener('appinstalled', pedir)
    return () => window.removeEventListener('appinstalled', pedir)
  }, [banco])

  useEffect(() => {
    if (!quem) return
    const espera = setTimeout(() => {
      if (!navigator.onLine) return
      void conferirLancamentos({ banco, musicbrainz }).catch(() => undefined)
    }, ESPERA_MS)
    return () => clearTimeout(espera)
  }, [banco, musicbrainz, quem])
}
