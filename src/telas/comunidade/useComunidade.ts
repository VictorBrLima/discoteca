// As consultas e as ações da comunidade (Fase 9, docs/fase-9.md), com o
// TanStack Query: cada ação invalida o que a comunidade mostra.

import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useMemo } from 'react'
import {
  POR_PAGINA_DO_FEED,
  type MotivoDaDenuncia,
  type Perfil,
  type QuemVe,
  type ServicoDaComunidade,
  type TipoDaPublicacao,
} from '../../conta/comunidade'
import { useConta } from '../../conta/useConta'
import { useBanco } from '../../dados/contextoBanco'
import { juntarAvisos } from '../../dominio/avisosDaComunidade'
import { RAIZ, useAvisosDaConversa } from './useConversa'

/** A comunidade de quem está dentro; null sem conta (os testes e o Dev). */
export function useServicoDaComunidade(): ServicoDaComunidade | null {
  return useConta()?.servico.comunidade ?? null
}

function useConsulta<T>(
  chave: readonly unknown[],
  ler: (c: ServicoDaComunidade) => Promise<T>,
  ligada = true,
) {
  const comunidade = useServicoDaComunidade()
  return useQuery({
    queryKey: [RAIZ, ...chave],
    queryFn: () => ler(comunidade!),
    enabled: ligada && comunidade !== null,
    staleTime: 30_000,
  })
}

export const useMeuPerfil = () =>
  useConsulta(['meu-perfil'], (c) => c.meuPerfil())

export const useMinhasPublicacoes = () =>
  useConsulta(['minhas'], (c) => c.minhasPublicacoes())

export const useDoDisco = (albumId: string) =>
  useConsulta(['disco', albumId], (c) => c.doDisco(albumId))

export const useEmDestaque = () =>
  useConsulta(['destaque'], (c) => c.emDestaque())

export const useNotasDaPessoa = (id: string) =>
  useConsulta(['notas', id], (c) => c.notasDaPessoa(id))

export const useMostraCincoDiscos = () =>
  useConsulta(['mostra-cinco'], (c) => c.mostraCincoDiscos())

export const useDaPessoa = (arroba: string) =>
  useConsulta(['pessoa', arroba], (c) => c.daPessoa(arroba))

export const usePublicacao = (id: string) =>
  useConsulta(['publicacao', id], (c) => c.publicacao(id))

export const useBuscaDePessoas = (texto: string) =>
  useConsulta(
    ['busca', texto.trim()],
    (c) => c.buscarPessoas(texto),
    texto.trim().length >= 2,
  )

/** O texto já passou por `normalizar`; com uma letra só, não procura. */
export const useBuscaDeListas = (texto: string) =>
  useConsulta(
    ['busca-listas', texto],
    (c) => c.buscarListas(texto),
    texto.length >= 2,
  )

export const useCurtidasRecebidas = () =>
  useConsulta(['curtidas-recebidas'], (c) => c.curtidasRecebidas())

export const useEmAltaNaDiscoteca = () =>
  useConsulta(['em-alta'], (c) => c.emAlta())

export const useBloqueados = () =>
  useConsulta(['bloqueados'], (c) => c.bloqueados())

export function useFeed() {
  const comunidade = useServicoDaComunidade()
  return useInfiniteQuery({
    queryKey: [RAIZ, 'feed'],
    queryFn: ({ pageParam }) => comunidade!.feed(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultima) =>
      ultima.length < POR_PAGINA_DO_FEED
        ? undefined
        : ultima.at(-1)?.publicadaEm,
    enabled: comunidade !== null,
    staleTime: 30_000,
  })
}

/** Os avisos, do mais novo; undefined enquanto carregam. */
export function useAvisosDaComunidade() {
  const curtidas = useCurtidasRecebidas()
  const conversa = useAvisosDaConversa()
  const avisos = useMemo(
    () =>
      // Só com os dois lados: abrir marca como visto até o mais novo, e o que
      // faltasse nunca apareceria como novo.
      curtidas.data && conversa.data
        ? juntarAvisos(curtidas.data, conversa.data)
        : undefined,
    [curtidas.data, conversa.data],
  )
  return { avisos, consultas: [curtidas, conversa] }
}

/**
 * Até onde os avisos já foram vistos. A marca (`curtidasVistasAte`)
 * sincroniza: vistos num aparelho, vistos em todos. undefined enquanto lê.
 */
export function useAvisosVistosAte(): string | undefined {
  const banco = useBanco()
  return useLiveQuery(async () => {
    const valor = (await banco.configuracoes.get('curtidasVistasAte'))?.valor
    return typeof valor === 'string' ? valor : ''
  }, [banco])
}

/** Quantos avisos chegaram desde a última vez que a pessoa os abriu. */
export function useAvisosNovos(): number {
  const { avisos } = useAvisosDaComunidade()
  const vistosAte = useAvisosVistosAte()
  if (!avisos || vistosAte === undefined) return 0
  return avisos.filter((a) => a.em > vistosAte).length
}

export function useMarcarAvisosVistos() {
  const banco = useBanco()
  return useCallback(
    (ate: string) =>
      banco.configuracoes
        .put({ chave: 'curtidasVistasAte', valor: ate })
        .catch(() => undefined),
    [banco],
  )
}

/** As ações; cada uma recarrega a comunidade depois. Null sem conta. */
export function useAcoesDaComunidade() {
  const comunidade = useServicoDaComunidade()
  const conta = useConta()
  const banco = useBanco()
  const consultas = useQueryClient()

  return useMemo(() => {
    if (!comunidade) return null
    const c = comunidade
    const recarregar = () => consultas.invalidateQueries({ queryKey: [RAIZ] })
    const depois =
      <A extends unknown[]>(acao: (...args: A) => Promise<unknown>) =>
      async (...args: A) => {
        await acao(...args)
        await recarregar()
      }
    return {
      criarPerfil: async (dados: Omit<Perfil, 'id'>) => {
        const perfil = await c.criarPerfil(dados)
        await recarregar()
        return perfil
      },
      /** Sobe o registro antes: a publicação aponta para ele no servidor. */
      publicar: depois(
        async (tipo: TipoDaPublicacao, origemId: string, quemVe: QuemVe) => {
          await conta?.sincronizador.rodadaNova()
          await c.publicar(tipo, origemId, quemVe)
        },
      ),
      /**
       * Os cinco discos do Perfil (decisão 0065): a escolha fica nos registros
       * da pessoa, sobe já e vale para o servidor. Devolve se subiu.
       */
      mostrarCincoDiscos: async (quemVe: QuemVe | undefined) => {
        // Nunca apaga: numa disputa com outro aparelho, um valor novo vence o
        // antigo, e um registro apagado pode voltar.
        await banco.configuracoes.put({
          chave: 'vitrinePublica',
          valor: quemVe ?? 'ninguem',
          // Uma escolha antiga, de um aparelho sem conexão, não vence a nova.
          alteradoEm: new Date().toISOString(),
        })
        const subiu = (await conta?.sincronizador.rodadaNova()) ?? false
        await recarregar()
        return subiu
      },
      tirar: depois((tipo: TipoDaPublicacao, origemId: string) =>
        c.tirar(tipo, origemId),
      ),
      seguir: depois((id: string) => c.seguir(id)),
      deixarDeSeguir: depois((id: string) => c.deixarDeSeguir(id)),
      curtir: depois((id: string) => c.curtir(id)),
      descurtir: depois((id: string) => c.descurtir(id)),
      bloquear: depois((id: string) => c.bloquear(id)),
      desbloquear: depois((id: string) => c.desbloquear(id)),
      denunciar: (id: string, motivo: MotivoDaDenuncia, detalhe?: string) =>
        c.denunciar(id, motivo, detalhe),
    }
  }, [comunidade, conta, consultas, banco])
}
