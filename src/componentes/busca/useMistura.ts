// Tudo o que responde ao texto, de todos os tipos, na ordem do que mais importa
// (decisão 0103): as sugestões ao digitar e a página de resultados.

import { useQuery } from '@tanstack/react-query'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import type { ErroApi } from '../../api'
import { useBanco } from '../../dados/contextoBanco'
import { TRILHAS } from '../../dados/trilhas/catalogo'
import { casar, prepararConsulta, type Consulta } from '../../dominio/busca'
import {
  ehOProcurado,
  porRelevancia,
  qualidadeDoNome,
  type Achado,
} from '../../dominio/relevancia'
import { anoDe } from '../../dominio/datas'
import { normalizar } from '../../dominio/texto'
import {
  useBuscaDeListas,
  useBuscaDePessoas,
} from '../../telas/comunidade/useComunidade'
import type { ConsultaQueFalhou } from '../NaoCarregou'
import { useBuscaDeJornadas } from '../../telas/jornadas/useJornadasPublicas'
import {
  chaveDoAchado,
  paraOrdenar,
  semRepetir,
  type AchadoDaBusca,
} from './achados'
import {
  DISCOS_DAS_TRILHAS,
  jornadaDaBusca,
  jornadaPublicaDaBusca,
  listaDaBusca,
  listaPublicaDaBusca,
  pessoaDaBusca,
  trilhaDaBusca,
  type ColecaoDaBusca,
} from './colecoes'
import { useFontesDaBusca } from './fontes'
import { useItensDoUsuario } from './itensDoUsuario'
import {
  albumDoIndice,
  musicaParaMostrar,
  type Aba,
  type ResultadoDeAlbum,
  type ResultadoDeArtista,
  type ResultadoDeMusica,
} from './resultados'
import { PAUSA_MS, useBusca, type EstadoDaBusca } from './useBusca'

/** Com menos que isto, "r" traria os discos do primeiro artista com R. */
const LETRAS_PARA_RELACIONAR = 3
/** Quantos discos, músicas e trilhas do artista entram na lista misturada. */
const RELACIONADOS_POR_TIPO = 3
const MAXIMO_DE_LOCAIS = 25
const TODAS: readonly Aba[] = ['artistas', 'albuns', 'musicas']

export interface Mistura {
  artistas: EstadoDaBusca
  albuns: EstadoDaBusca
  musicas: EstadoDaBusca
  trilhas: readonly ColecaoDaBusca[]
  jornadas: readonly ColecaoDaBusca[]
  listas: readonly ColecaoDaBusca[]
  pessoas: readonly ColecaoDaBusca[]
  /** Tudo junto, o mais importante primeiro, sem repetir. */
  emOrdem: readonly AchadoDaBusca[]
  /** O primeiro que responde ao texto pelo nome. */
  melhor?: AchadoDaBusca
  /** O melhor se chama assim ou começa pelo texto: não vai mudar. */
  certo: boolean
  buscando: boolean
  demorando: boolean
  semInternet: boolean
  conferindoSalvos: boolean
  erro: ErroApi | null
  /** Repete só o que falhou. */
  tentarDeNovo: () => void
  /** O que vem das outras pessoas. */
  comunidade: Record<
    'listas' | 'pessoas' | 'jornadas',
    ConsultaQueFalhou & { isLoading: boolean }
  >
}

/** O texto depois da pausa na digitação; vazio enquanto se digita. */
function useTextoParado(texto: string): string {
  const [parado, setParado] = useState(texto)
  useEffect(() => {
    const relogio = setTimeout(() => setParado(texto), PAUSA_MS)
    return () => clearTimeout(relogio)
  }, [texto])
  return parado === texto ? texto : ''
}

const SEM_COLECOES = { jornadas: [], listas: [], itens: [] }

/** As jornadas e as listas da pessoa que respondem ao texto pelo nome. */
function useColecoesDaPessoa(consulta: Consulta | null, ativa: boolean) {
  const banco = useBanco()
  const { jornadas, listas, itens } = useLiveQuery(
    async () => {
      if (!ativa) return SEM_COLECOES
      const [jornadas, listas, itens] = await Promise.all([
        banco.jornadasProprias.toArray(),
        banco.listas.toArray(),
        banco.itensLista.toArray(),
      ])
      return { jornadas, listas, itens }
    },
    [banco, ativa],
    SEM_COLECOES,
  )
  return useMemo(() => {
    const responde = ({ nome }: { nome: string }) =>
      consulta !== null &&
      casar(consulta, { nome, nomeSemAcentos: normalizar(nome) }) !== null
    return {
      jornadas: jornadas.filter(responde).map(jornadaDaBusca),
      // As que começou de outra pessoa: a dela não se repete.
      comecadas: new Set(jornadas.flatMap((j) => j.de?.codigo ?? [])),
      listas: listas.filter(responde).map((l) => listaDaBusca(l, itens)),
    }
  }, [consulta, jornadas, listas, itens])
}

/** O disco 1, a música 1, a trilha 1, o disco 2… */
function intercalar<T>(grupos: ReadonlyArray<readonly T[]>): T[] {
  const maior = Math.max(...grupos.map((g) => g.length))
  return Array.from({ length: maior }, (_, i) =>
    grupos.flatMap((g) => (i < g.length ? [g[i]] : [])),
  ).flat()
}

/** Um disco de trilha, como o do índice. */
const albumDaTrilha = (d: (typeof DISCOS_DAS_TRILHAS)[number]) =>
  albumDoIndice({
    mbid: d.albumId,
    nome: d.titulo,
    nomeSemAcentos: '',
    artista: d.artista,
    artistaMbid: d.artistaId,
    ano: anoDe(d.data),
  })

type DoArtista = ResultadoDeAlbum | ResultadoDeMusica
const maisOuvidosPrimeiro = (a: DoArtista, b: DoArtista) =>
  Number(b.doUsuario ?? 0) - Number(a.doUsuario ?? 0) ||
  (a.posicao ?? Infinity) - (b.posicao ?? Infinity) ||
  0

/**
 * `ativa` liga a busca. `dispensaAFonte` diz quando o que já se conhece basta e
 * a fonte de fora não é consultada: nas sugestões, com qualquer resposta certa;
 * na página, com o nome exato de um artista, porque a obra dele vem no lugar.
 */
export function useMistura(
  texto: string,
  ativa: boolean,
  {
    dispensaAFonte,
    fontes = TODAS,
  }: {
    dispensaAFonte?: 'certo' | 'artista'
    /** Os tipos que se procuram também fora daqui. */
    fontes?: readonly Aba[]
  } = {},
): Mistura {
  const textoLimpo = texto.trim()
  const consulta = useMemo(() => prepararConsulta(texto), [texto])

  const { indice } = useFontesDaBusca()
  const { data: dadosDoIndice, isPending: lendoOIndice } = useQuery({
    queryKey: ['indice'],
    queryFn: () => indice.obter(),
    enabled: ativa,
    staleTime: Infinity,
  })

  // Quem respondeu a qual texto. A fonte espera a pausa na digitação, então
  // isto chega antes dela.
  const [respondido, setRespondido] = useState('')
  const opcoes = (aba: Aba) => ({
    semFonte:
      !fontes.includes(aba) ||
      (dispensaAFonte !== undefined &&
        textoLimpo !== '' &&
        respondido === textoLimpo),
    aguardar: dispensaAFonte !== undefined && lendoOIndice,
    maximoDeLocais: MAXIMO_DE_LOCAIS,
  })
  const artistas = useBusca(texto, 'artistas', ativa, opcoes('artistas'))
  const albuns = useBusca(texto, 'albuns', ativa, opcoes('albuns'))
  const musicas = useBusca(texto, 'musicas', ativa, opcoes('musicas'))

  const { semInternet } = artistas

  const daPessoa = useColecoesDaPessoa(consulta, ativa)
  const parado = useTextoParado(textoLimpo)
  const procurado = ativa ? normalizar(parado) : ''
  const publicas = useBuscaDeListas(procurado)
  const gente = useBuscaDePessoas(ativa ? parado : '')
  const deOutros = useBuscaDeJornadas(procurado)

  const itens = useItensDoUsuario(ativa)

  const listas = useMemo(
    () => [
      ...daPessoa.listas,
      ...(procurado ? (publicas.data ?? []) : []).map(listaPublicaDaBusca),
    ],
    [daPessoa.listas, procurado, publicas.data],
  )
  const jornadas = useMemo(
    () => [
      ...daPessoa.jornadas,
      ...(procurado ? (deOutros.data ?? []) : [])
        .filter((j) => !daPessoa.comecadas.has(j.codigo))
        .map(jornadaPublicaDaBusca),
    ],
    [daPessoa, procurado, deOutros.data],
  )
  const pessoas = useMemo(
    () => (procurado ? (gente.data ?? []) : []).map(pessoaDaBusca),
    [procurado, gente.data],
  )

  const mistura = useMemo(() => {
    if (!ativa || !consulta) return { emOrdem: [], trilhas: [] }
    // Sem internet, só o que cada tipo já conferiu que abre (decisão 0099).
    const pelaTrilha = (semInternet ? [] : DISCOS_DAS_TRILHAS)
      .filter((d) => qualidadeDoNome(consulta, { nome: d.titulo }) !== null)
      .map(albumDaTrilha)
    const trilhasPeloNome = TRILHAS.filter(
      (t) => qualidadeDoNome(consulta, t) !== null,
    )
    const porNome: AchadoDaBusca[] = [
      ...artistas.resultados,
      ...albuns.resultados,
      ...pelaTrilha,
      ...musicas.resultados,
      ...trilhasPeloNome.map((t) => trilhaDaBusca(t)),
      ...jornadas,
      ...listas,
      ...pessoas,
    ]
    const ordenar = (achados: Array<Achado & { achado: AchadoDaBusca }>) =>
      porRelevancia(consulta, achados)
    const candidatos = porNome.map((achado) => ({
      ...paraOrdenar(achado),
      achado,
    }))
    const primeiro = ordenar(candidatos).find(
      (c) => qualidadeDoNome(consulta, c) !== null,
    )
    const melhor = primeiro?.achado
    const certo =
      primeiro !== undefined &&
      ehOProcurado(consulta, primeiro) &&
      (primeiro.conhecido === true || primeiro.doUsuario === true)

    // O que é de quem se procura: "emicida" traz os discos dele, a trilha.
    let relacionados: AchadoDaBusca[] = []
    let trilhasDele: ColecaoDaBusca[] = []
    if (textoLimpo.length >= LETRAS_PARA_RELACIONAR) {
      if (melhor?.aba === 'artistas') {
        const dele = (item: { artistaMbid?: string }) =>
          !semInternet && item.artistaMbid === melhor.mbid
        const discos = [
          ...itens.albuns.map((a) => ({ ...a, doUsuario: true })),
          ...(dadosDoIndice?.albuns ?? []),
        ]
          .filter(dele)
          .map(albumDoIndice)
        const doTrilho = DISCOS_DAS_TRILHAS.filter(
          (d) => !semInternet && d.artistaId === melhor.mbid,
        ).map(albumDaTrilha)
        const faixas = [
          ...itens.musicas.map((m) => ({ ...m, doUsuario: true })),
          ...(dadosDoIndice?.musicas ?? []),
        ]
          .filter(dele)
          .map(musicaParaMostrar)
        trilhasDele = TRILHAS.filter((t) =>
          t.discos.some((d) => d.artistaId === melhor.mbid),
        ).map((t) => trilhaDaBusca(t, melhor))
        relacionados = intercalar<AchadoDaBusca>([
          semRepetir(
            [...discos, ...doTrilho].sort(maisOuvidosPrimeiro),
            chaveDoAchado,
          ).slice(0, RELACIONADOS_POR_TIPO),
          semRepetir(faixas.sort(maisOuvidosPrimeiro), (m) => m.chave).slice(
            0,
            RELACIONADOS_POR_TIPO,
          ),
          trilhasDele.slice(0, RELACIONADOS_POR_TIPO),
        ])
      } else if (melhor?.aba === 'albuns') {
        // Quem o gravou, as faixas dele e as trilhas em que ele está.
        trilhasDele = TRILHAS.filter((t) =>
          t.discos.some((d) => d.albumId === melhor.mbid),
        ).map((t) => trilhaDaBusca(t))
        relacionados = intercalar<AchadoDaBusca>([
          artistas.resultados.filter(
            (r): r is ResultadoDeArtista =>
              r.aba === 'artistas' && r.disco !== undefined,
          ),
          musicas.resultados
            .filter(
              (r): r is ResultadoDeMusica =>
                r.aba === 'musicas' && r.albumMbid === melhor.mbid,
            )
            .slice(0, RELACIONADOS_POR_TIPO),
          trilhasDele,
        ])
      }
    }
    return {
      emOrdem: ordenar([
        ...candidatos,
        ...relacionados.map((achado, i) => ({
          ...paraOrdenar(achado),
          relacionado: i,
          achado,
        })),
      ]).map((c) => c.achado),
      melhor,
      certo,
      trilhas: semRepetir(
        [...trilhasDele, ...trilhasPeloNome.map((t) => trilhaDaBusca(t))],
        chaveDoAchado,
      ),
    }
  }, [
    ativa,
    consulta,
    semInternet,
    textoLimpo,
    artistas.resultados,
    albuns.resultados,
    musicas.resultados,
    jornadas,
    listas,
    pessoas,
    itens,
    dadosDoIndice,
  ])

  const { certo = false } = mistura
  const basta =
    certo &&
    mistura.melhor !== undefined &&
    (dispensaAFonte === 'certo'
      ? // Uma lista ou uma pessoa com esse nome não diz que o artista é daqui.
        ['artistas', 'albuns', 'musicas', 'trilhas'].includes(
          mistura.melhor.aba,
        )
      : dispensaAFonte === 'artista' &&
        mistura.melhor.aba === 'artistas' &&
        // "Black" pode ser a música, e não o começo de um artista.
        consulta !== null &&
        qualidadeDoNome(consulta, mistura.melhor) === 0)
  if (basta && respondido !== textoLimpo) setRespondido(textoLimpo)

  const tipos = [artistas, albuns, musicas]
  return {
    artistas,
    albuns,
    musicas,
    jornadas,
    listas,
    pessoas,
    ...mistura,
    certo,
    buscando: tipos.some((t) => t.buscandoRemotos),
    demorando: tipos.some((t) => t.demorando),
    semInternet,
    conferindoSalvos: tipos.some((t) => t.conferindoSalvos),
    erro: tipos.find((t) => t.erroRemoto)?.erroRemoto ?? null,
    tentarDeNovo() {
      for (const tipo of tipos) if (tipo.erroRemoto) tipo.tentarDeNovo()
    },
    comunidade: { listas: publicas, pessoas: gente, jornadas: deOutros },
  }
}
