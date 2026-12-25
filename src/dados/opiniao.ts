// Opinião primeiro (fase-1.md; decisão 0027): quando a crítica de um disco
// pode aparecer. Ouvido libera; antes disso, a revelação guardada do disco ou
// a configuração que libera todos.

import { useLiveQuery } from 'dexie-react-hooks'
import { useSyncExternalStore } from 'react'
import { useVisitante } from '../conta/useVisitante'
import type { BancoDoUsuario } from './banco'
import { useBanco } from './contextoBanco'

// Sem conta, nada fica no navegador (decisão 0060): a revelação vale até a
// página recarregar.
let daVisita: ReadonlySet<string> = new Set()
const ouvintes = new Set<() => void>()

function mudarVisita(mudar: (alvos: Set<string>) => void) {
  const alvos = new Set(daVisita)
  mudar(alvos)
  daVisita = alvos
  for (const avisar of ouvintes) avisar()
}

const ouvirVisita = (avisar: () => void) => {
  ouvintes.add(avisar)
  return () => void ouvintes.delete(avisar)
}

function useReveladosNaVisita(): ReadonlySet<string> {
  return useSyncExternalStore(ouvirVisita, () => daVisita)
}

const alvoDoDisco = (albumId: string) => `disco:${albumId}`
const alvoDoEstudo = (mbid: string) => `estudo-artista:${mbid}`

/** Liberada antes da escuta; undefined enquanto o banco lê. */
export function useCriticaRevelada(albumId: string): boolean | undefined {
  const banco = useBanco()
  const naVisita = useReveladosNaVisita().has(alvoDoDisco(albumId))
  const guardada = useLiveQuery(async () => {
    const [revelacao, sempre] = await Promise.all([
      banco.revelacoes.get(alvoDoDisco(albumId)),
      banco.configuracoes.get('sempreMostrarCritica'),
    ])
    return revelacao !== undefined || sempre?.valor === true
  }, [banco, albumId])
  return naVisita || guardada
}

/**
 * Os discos da lista cuja crítica já pode aparecer: os ouvidos e os revelados;
 * com a configuração ligada, todos. undefined enquanto o banco lê.
 */
export function useDiscosLiberados(
  albumIds: readonly string[],
): ReadonlySet<string> | undefined {
  const banco = useBanco()
  const naVisita = useReveladosNaVisita()
  const chave = albumIds.join(' ')
  return useLiveQuery(async () => {
    const ids = chave ? chave.split(' ') : []
    const [ouvidos, revelacoes, sempre] = await Promise.all([
      banco.escutas.where('albumId').anyOf(ids).uniqueKeys(),
      banco.revelacoes.bulkGet(ids.map(alvoDoDisco)),
      banco.configuracoes.get('sempreMostrarCritica'),
    ])
    const comEscuta = new Set(ouvidos)
    return new Set(
      sempre?.valor === true
        ? ids
        : ids.filter(
            (id, i) =>
              comEscuta.has(id) ||
              revelacoes[i] ||
              naVisita.has(alvoDoDisco(id)),
          ),
    )
  }, [banco, chave, naVisita])
}

/** Guarda a revelação; o Desfazer tranca de novo. */
async function revelar(
  banco: BancoDoUsuario,
  alvo: string,
): Promise<() => Promise<void>> {
  await banco.revelacoes.put({ alvo, criadoEm: new Date().toISOString() })
  return () => banco.revelacoes.delete(alvo)
}

async function revelarNaVisita(alvo: string): Promise<() => Promise<void>> {
  mudarVisita((alvos) => alvos.add(alvo))
  return async () => mudarVisita((alvos) => alvos.delete(alvo))
}

/** Revela a crítica de um disco ou o estudo de um artista. */
export function useRevelar() {
  const banco = useBanco()
  const visitante = useVisitante()
  const guardar = (alvo: string) =>
    visitante ? revelarNaVisita(alvo) : revelar(banco, alvo)
  return {
    critica: (albumId: string) => guardar(alvoDoDisco(albumId)),
    estudo: (mbid: string) => guardar(alvoDoEstudo(mbid)),
  }
}

export async function guardarSempreMostrar(
  banco: BancoDoUsuario,
  valor: boolean,
): Promise<void> {
  await banco.configuracoes.put({ chave: 'sempreMostrarCritica', valor })
}

/** O estudo do artista revelado antes de completar (Fase 4). */
export function useEstudoRevelado(mbid: string): boolean | undefined {
  const banco = useBanco()
  const naVisita = useReveladosNaVisita().has(alvoDoEstudo(mbid))
  const guardado = useLiveQuery(
    async () => (await banco.revelacoes.get(alvoDoEstudo(mbid))) !== undefined,
    [banco, mbid],
  )
  return naVisita || guardado
}
