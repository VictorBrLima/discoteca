import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import type { MusicBrainz } from '../api/musicbrainz'
import { edicaoExibida, edicoesDoAlbum } from '../dominio/edicoes'
import { ehDaLoja } from '../dominio/loja'
import { useFontesDaBusca } from './busca/fontes'

/** Quantos discos cada tela adianta: até dois pedidos por disco. */
const QUANTOS = 12
/** A tela aberta vem primeiro; só depois, o que talvez se abra. */
const ESPERA = 1500

const OCIOSA = { prioridade: 'ociosa' } as const

interface Disco {
  id: string
  data?: string | null
}

/** Quem pediu para gastar menos dados não paga pelo que talvez não abra. */
export const economiza = () =>
  (navigator as { connection?: { saveData?: boolean } }).connection
    ?.saveData === true || navigator.onLine === false

/**
 * Guarda no cache as edições e as faixas da original, um pedido por vez e
 * atrás de todos os outros da fila. O que já está no cache não vai à rede. O
 * `signal` para antes do próximo pedido e deixa terminar o que já saiu, porque
 * a tela que abriu pode ser a do mesmo disco, com a mesma consulta.
 */
export async function adiantarDiscos(
  consultas: QueryClient,
  musicbrainz: Pick<MusicBrainz, 'edicoes' | 'faixas'>,
  discos: readonly Disco[],
  signal: AbortSignal,
): Promise<void> {
  for (const { id, data } of discos.slice(0, QUANTOS)) {
    signal.throwIfAborted()
    const edicoes = (
      await consultas.fetchQuery({
        queryKey: ['edicoes', id],
        queryFn: () => musicbrainz.edicoes(id, OCIOSA),
        staleTime: Infinity,
      })
    ).dado
    signal.throwIfAborted()
    const original = edicaoExibida(edicoesDoAlbum(edicoes, data), null)
    if (!original) continue
    const edicao = original.edicao.id
    await consultas.fetchQuery({
      queryKey: ['faixas', edicao],
      queryFn: () => musicbrainz.faixas(edicao, OCIOSA),
      staleTime: Infinity,
    })
  }
}

/**
 * Adianta os discos que esta tela mostra, na ordem dada, para abrirem na hora
 * (decisão 0055). Sair da tela cancela o que falta, e um erro também para:
 * nada disso é urgente.
 */
export function useAdiantarDiscos(discos: readonly Disco[] | undefined) {
  const consultas = useQueryClient()
  const { musicbrainz } = useFontesDaBusca()
  // Uma chave de texto: a lista nova a cada render não recomeça.
  const chave = (discos ?? [])
    // A Apple aceita poucos pedidos por minuto (decisão 0080).
    .filter((d) => !ehDaLoja(d.id))
    .slice(0, QUANTOS)
    .map((d) => `${d.id} ${d.data ?? ''}`)
    .join('|')
  useEffect(() => {
    if (!chave || economiza()) return
    const lista = chave.split('|').map((item) => {
      const [id, data] = item.split(' ')
      return { id, data }
    })
    const cancelamento = new AbortController()
    const relogio = setTimeout(() => {
      adiantarDiscos(consultas, musicbrainz, lista, cancelamento.signal).catch(
        () => {},
      )
    }, ESPERA)
    return () => {
      clearTimeout(relogio)
      cancelamento.abort()
    }
  }, [consultas, musicbrainz, chave])
}
