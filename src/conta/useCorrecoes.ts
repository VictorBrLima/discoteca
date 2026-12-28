// As correções da comunidade nas telas (decisão 0063), com o TanStack Query.
// As aceitas vêm todas de uma vez, uma vez por visita: são poucas, e assim
// nenhum disco espera por elas. Sem servidor, ou se ele falhar, a Discoteca
// mostra só o que veio das fontes.

import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useMemo } from 'react'
import { useBanco } from '../dados/contextoBanco'
import {
  correcoesDoDisco,
  foraDasTrilhas,
  SEM_CORRECOES,
  trilhaCorrigida,
  type CorrecaoAceita,
  type CorrecoesDoDisco,
} from '../dominio/correcoes'
import {
  dadosDoArtista,
  NADA_DA_COMUNIDADE,
  type DadosDaComunidade,
} from '../dominio/completarArtista'
import type { Trilha } from '../dominio/trilhas'
import type { ServicoDeCorrecoes } from './correcoes'
import { useConta } from './useConta'
import { useVisitante } from './useVisitante'

const RAIZ = 'correcoes'

/** Com ou sem conta; null sem servidor configurado. */
export function useServicoDeCorrecoes(): ServicoDeCorrecoes | null {
  const conta = useConta()
  const visitante = useVisitante()
  return (conta?.servico ?? visitante?.servico)?.correcoes ?? null
}

interface MapaDeCorrecoes {
  /** O servidor respondeu: dá para sugerir. */
  ligado: boolean
  doDisco(albumId: string): CorrecoesDoDisco
  /** O que a comunidade completou de um artista (decisão 0088). */
  doArtista(mbid: string): DadosDaComunidade
  fora: ReadonlyMap<string, ReadonlySet<string>>
}

function mapaDe(aceitas: readonly CorrecaoAceita[]): MapaDeCorrecoes {
  const porDisco = new Map<string, CorrecaoAceita[]>()
  for (const c of aceitas) {
    const doDisco = porDisco.get(c.albumId)
    if (doDisco) doDisco.push(c)
    else porDisco.set(c.albumId, [c])
  }
  const prontas = new Map(
    [...porDisco].map(([id, lista]) => [id, correcoesDoDisco(lista)]),
  )
  const artistas = new Map(
    [...porDisco]
      .filter(([, lista]) => lista[0].campo.startsWith('artista_'))
      .map(([id, lista]) => [id, dadosDoArtista(lista)]),
  )
  return {
    ligado: true,
    doArtista: (id) => artistas.get(id) ?? NADA_DA_COMUNIDADE,
    doDisco: (id) => prontas.get(id) ?? SEM_CORRECOES,
    fora: foraDasTrilhas(aceitas),
  }
}

const VAZIO: MapaDeCorrecoes = { ...mapaDe([]), ligado: false }

/** A leitura das aceitas, para a tela que não anda sem elas. */
export function useCorrecoesAceitas() {
  const servico = useServicoDeCorrecoes()
  // O @ de quem sugeriu só vem com a conta: entrar busca de novo.
  const usuario = useConta()?.usuario.id ?? null
  return useQuery({
    queryKey: [RAIZ, 'aceitas', usuario],
    queryFn: () => servico!.aceitas(),
    select: mapaDe,
    enabled: servico !== null,
    staleTime: 5 * 60_000,
  })
}

export const useMapaDeCorrecoes = (): MapaDeCorrecoes =>
  useCorrecoesAceitas().data ?? VAZIO

export const useCorrecoesDoDisco = (albumId: string): CorrecoesDoDisco =>
  useMapaDeCorrecoes().doDisco(albumId)

const consultaDaFoto = (servico: ServicoDeCorrecoes | null, id: string) => ({
  queryKey: ['foto-da-correcao', id],
  queryFn: async () => {
    const jpeg = await servico!.foto(id)
    return jpeg && `data:image/jpeg;base64,${jpeg}`
  },
  enabled: servico !== null && id !== '',
  staleTime: Infinity,
  retry: false,
})

/** A foto de uma sugestão, para quem a enviou e para os adms. */
export const useFotoDaCorrecao = (id: string) =>
  useQuery(consultaDaFoto(useServicoDeCorrecoes(), id))

/** As fotos que a comunidade enviou, das que já chegaram, por artista. */
export function useFotosDaComunidade(
  ids: readonly string[],
): ReadonlyMap<string, string> {
  const servico = useServicoDeCorrecoes()
  const { doArtista } = useMapaDeCorrecoes()
  const comFoto = ids.flatMap((id) => {
    const foto = doArtista(id).foto
    return foto ? [{ artista: id, foto: foto.id }] : []
  })
  const lidas = useQueries({
    queries: comFoto.map((c) => consultaDaFoto(servico, c.foto)),
  })
  return new Map(
    comFoto.flatMap(({ artista }, i) => {
      const foto = lidas[i].data
      return foto ? [[artista, foto] as const] : []
    }),
  )
}

/** Sem os discos tirados; a mesma trilha (ou lista) se nada mudou. */
export function useTrilhasCorrigidas<T extends Trilha | readonly Trilha[]>(
  trilhas: T,
): T {
  const { fora } = useMapaDeCorrecoes()
  return useMemo(() => {
    if (fora.size === 0) return trilhas
    return (
      Array.isArray(trilhas)
        ? trilhas.map((t: Trilha) => trilhaCorrigida(t, fora))
        : trilhaCorrigida(trilhas as Trilha, fora)
    ) as T
  }, [trilhas, fora])
}

/** Uma leitura que só faz sentido com alguém dentro. */
function useLeitura<T>(
  nome: string,
  ler: (s: ServicoDeCorrecoes) => Promise<T>,
  ativa = true,
) {
  const conta = useConta()
  return useQuery({
    queryKey: [RAIZ, nome, conta?.usuario.id],
    queryFn: () => ler(conta!.servico.correcoes),
    enabled: conta !== null && ativa,
    staleTime: 30_000,
  })
}

export const useEuNasCorrecoes = () => useLeitura('eu', (s) => s.eu())
export const useMinhasCorrecoes = () => useLeitura('minhas', (s) => s.minhas())
export const useFilaDeCorrecoes = () => useLeitura('fila', (s) => s.fila())
export const useCorrecoesDecididas = () =>
  useLeitura('decididas', (s) => s.decididas())
export const usePessoasDasCorrecoes = () =>
  useLeitura('pessoas', (s) => s.pessoas())
export const useDenuncias = () => useLeitura('denuncias', (s) => s.denuncias())

/**
 * Quantas respostas chegaram desde a última visita às Correções. A marca
 * (`correcoesVistasAte`) sincroniza entre os aparelhos.
 */
export function useRespostasNovas(): number {
  const banco = useBanco()
  const { data } = useMinhasCorrecoes()
  const vistasAte = useLiveQuery(
    async () =>
      (await banco.configuracoes.get('correcoesVistasAte'))?.valor ?? '',
    [banco],
  )
  if (!data || typeof vistasAte !== 'string') return 0
  return data.filter((c) => c.decididaEm && c.decididaEm > vistasAte).length
}

export function useMarcarRespostasVistas() {
  const banco = useBanco()
  return useCallback(
    (ate: string) =>
      banco.configuracoes
        .put({ chave: 'correcoesVistasAte', valor: ate })
        .catch(() => undefined),
    [banco],
  )
}

/** Uma ação e, depois dela, tudo o que as correções mostram de novo. */
export function useAcaoNasCorrecoes() {
  const servico = useConta()?.servico.correcoes
  const consultas = useQueryClient()
  return useCallback(
    async (acao: (s: ServicoDeCorrecoes) => Promise<void>) => {
      if (!servico) return
      try {
        await acao(servico)
      } finally {
        // Também depois de um erro: outra pessoa pode ter decidido antes.
        await consultas.invalidateQueries({ queryKey: [RAIZ] })
      }
    },
    [servico, consultas],
  )
}
