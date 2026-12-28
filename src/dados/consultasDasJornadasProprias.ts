// Leitura das jornadas criadas pela pessoa (decisão 0089): como na de artista,
// o próximo e o progresso saem das escutas de agora, sem rede.

import { useLiveQuery } from 'dexie-react-hooks'
import {
  progressoDaJornadaPropria,
  type ProgressoDaJornadaPropria,
} from '../dominio/jornadasProprias'
import { hojeLocal } from '../dominio/registro'
import type { BancoDoUsuario, JornadaPropria } from './banco'
import { useBanco } from './contextoBanco'

export interface JornadaPropriaLida {
  jornada: JornadaPropria
  progresso: ProgressoDaJornadaPropria
  /** A última mexida: criada, editada ou com uma escuta registrada. */
  mexidaEm: string
}

async function calcular(
  banco: BancoDoUsuario,
  jornada: JornadaPropria,
  hoje: string,
): Promise<JornadaPropriaLida> {
  const ids = jornada.discos.map((d) => d.albumId)
  const [escutas, itens] = await Promise.all([
    banco.escutas.where('albumId').anyOf(ids).toArray(),
    banco.biblioteca.bulkGet(ids),
  ])
  return {
    jornada,
    progresso: progressoDaJornadaPropria(jornada, {
      comEscuta: new Set(escutas.map((e) => e.albumId)),
      abandonados: new Set(
        itens.flatMap((item) =>
          item?.situacao === 'abandonado' ? [item.albumId] : [],
        ),
      ),
      hoje,
    }),
    mexidaEm: escutas.reduce(
      (maior, e) => (e.criadoEm > maior ? e.criadoEm : maior),
      jornada.alteradoEm,
    ),
  }
}

/** Todas, a mexida por último primeiro; undefined enquanto o banco lê. */
export function useJornadasProprias(): JornadaPropriaLida[] | undefined {
  const banco = useBanco()
  return useLiveQuery(async () => {
    const hoje = hojeLocal(new Date())
    const lidas = await Promise.all(
      (await banco.jornadasProprias.toArray()).map((j) =>
        calcular(banco, j, hoje),
      ),
    )
    return lidas.sort((a, b) => b.mexidaEm.localeCompare(a.mexidaEm))
  }, [banco])
}

/** Ao vivo: undefined enquanto o banco lê, null quando não existe. */
export function useJornadaPropria(
  id: string,
): JornadaPropriaLida | null | undefined {
  const banco = useBanco()
  return useLiveQuery(async () => {
    const jornada = await banco.jornadasProprias.get(id)
    return jornada ? calcular(banco, jornada, hojeLocal(new Date())) : null
  }, [banco, id])
}
