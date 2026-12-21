import { useQuery } from '@tanstack/react-query'
import { extratoPreferido, type Idioma } from '../../api/wikipedia'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { useJornada } from '../../dados/consultasDaJornada'
import {
  discoAnterior,
  faltamDatas,
  formacaoNaData,
  mudancasDesde,
  type DiscoComData,
  type Mudancas,
} from '../../dominio/epoca'
import { estudoDoTexto, type Estudo } from '../../dominio/estudo'
import { TIPOS_PADRAO, filtrarPorTipos } from '../../dominio/discografia'
import { useDiscografia } from '../artista/useDiscografia'

export interface DiscoDoEstudo extends DiscoComData {
  /** O primeiro artista do crédito. */
  artistaId: string
}

export interface EstudoDoDisco {
  idioma: Idioma
  /** O título do artigo, para o crédito e o link. */
  titulo: string
  estudo: Estudo
}

/**
 * O artigo do disco na Wikipedia, dividido em partes; null sem artigo. Montar
 * o componente é que faz a consulta: só com a crítica liberada.
 */
export function useEstudo({ id, titulo }: { id: string; titulo?: string }) {
  const { wikidata, wikipedia } = useFontesDaBusca()
  return useQuery({
    queryKey: ['estudo', id],
    enabled: titulo !== undefined,
    queryFn: async ({ signal }): Promise<EstudoDoDisco | null> => {
      const { dado } = await wikidata.artigosDoDisco(id, titulo!, { signal })
      const extrato = await extratoPreferido(wikipedia, dado, { signal })
      return (
        extrato && {
          idioma: extrato.idioma,
          titulo: extrato.titulo,
          estudo: estudoDoTexto(extrato.texto),
        }
      )
    },
  })
}

export interface Epoca {
  formacao: string[]
  /** Falta gente na formação, por não ter datas no MusicBrainz. */
  incompleta: boolean
  anterior?: { titulo: string } & Mudancas
}

/**
 * A formação na data do disco e o que mudou desde o anterior: o do modo da
 * jornada ou, sem jornada, o álbum de estúdio de antes. undefined enquanto
 * lê; o que falhar só deixa a parte dele de fora.
 */
export function useEpoca(disco: DiscoDoEstudo): Epoca | undefined {
  const { artistaId, data } = disco
  const { musicbrainz } = useFontesDaBusca()
  const jornada = useJornada(artistaId)
  // A mesma chave da página do artista: uma consulta só.
  const artista = useQuery({
    queryKey: ['artista', artistaId],
    queryFn: ({ signal }) => musicbrainz.artista(artistaId, { signal }),
  })
  const discografia = useDiscografia(artistaId, jornada === null)
  if (
    jornada === undefined ||
    artista.isPending ||
    (jornada === null && discografia.isPending)
  )
    return undefined
  if (!data) return { formacao: [], incompleta: false }

  const relacoes = artista.data?.dado.relations ?? []
  const anterior = discoAnterior(
    jornada
      ? jornada.linha.map((item) => item.disco)
      : filtrarPorTipos(discografia.data?.discos ?? [], TIPOS_PADRAO),
    disco,
  )
  return {
    formacao: formacaoNaData(relacoes, data),
    incompleta: faltamDatas(relacoes),
    ...(anterior?.data
      ? {
          anterior: {
            titulo: anterior.titulo,
            ...mudancasDesde(relacoes, anterior.data, data),
          },
        }
      : {}),
  }
}
