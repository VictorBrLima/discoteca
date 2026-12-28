// A busca em duas camadas (decisão 0007, fase-1.md, Busca): a camada local
// responde a cada tecla; o MusicBrainz entra depois de 0,2 s sem digitação,
// só para a aba ativa e só para o texto mais recente, abaixo dos locais. Na aba
// Artistas, quem a Discoteca já conhece dispensa essa consulta (decisão 0098).

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ErroApi } from '../../api'
import {
  acrescentarRemotos,
  LIMITE_REMOTOS,
  nomeIgual,
  nomeResponde,
  prepararConsulta,
  resultadosLocais,
} from '../../dominio/busca'
import { normalizar } from '../../dominio/texto'
import { chaveDaMusica, ordenarMusicas } from '../../dominio/musicas'
import { useConectado } from '../../pwa/conexao'
import {
  repetirUmaVez,
  useFontesDaBusca,
  type AlbumDoUsuario,
  type ArtistaDoUsuario,
  type MusicaDoUsuario,
} from './fontes'
import { useItensDoUsuario } from './itensDoUsuario'
import {
  albumDoIndice,
  albunsDoMusicBrainz,
  artistaDoIndice,
  artistasDoMusicBrainz,
  musicaParaMostrar,
  resultadoDoCatalogo,
  type Aba,
  type ResultadoDaBusca,
  type ResultadoDeArtista,
} from './resultados'
import { useDiscosDaBusca } from './useDiscosDaBusca'

interface RespostaRemota {
  resultados: ResultadoDaBusca[]
  /** Sem as escutas: a próxima busca do mesmo texto tenta de novo. */
  provisoria?: boolean
}

/** A música com o que a comparação e a repetição pedem, uma vez por item. */
const paraComparar = <T extends MusicaDoUsuario>(musica: T) => ({
  ...musica,
  chave: chaveDaMusica(musica),
  comArtista: true,
})

/** A página que a linha abre: a de uma música é a do disco. */
const paginaDe = (r: ResultadoDaBusca) =>
  r.aba === 'musicas' ? r.albumMbid : r.mbid

/** Pausa na digitação antes de consultar o MusicBrainz. */
export const PAUSA_MS = 200
/** O texto depois da pausa na digitação; vazio enquanto se digita. */
export function useTextoParado(texto: string): string {
  const [parado, setParado] = useState(texto)
  useEffect(() => {
    const relogio = setTimeout(() => setParado(texto), PAUSA_MS)
    return () => clearTimeout(relogio)
  }, [texto])
  return parado === texto ? texto : ''
}

/** Resultados locais por aba; os do MusicBrainz vêm abaixo, até 25. */
export const LIMITE_LOCAIS = 8
/** Sem resposta do MusicBrainz depois disto, o aviso diz que está demorando. */
export const AVISO_DE_DEMORA_MS = 6000

export interface EstadoDaBusca {
  resultados: ResultadoDaBusca[]
  /** O MusicBrainz ainda não respondeu para o texto atual. */
  buscandoRemotos: boolean
  /** A camada do MusicBrainz falhou; os locais continuam. */
  erroRemoto: ErroApi | null
  /** O MusicBrainz passou do tempo do aviso de demora sem responder. */
  demorando: boolean
  /**
   * O aparelho está sem conexão (decisão 0099): só aparece o que abre sem ela,
   * e a busca não diz que está esperando nem que falhou.
   */
  semInternet: boolean
  /** Ainda não se sabe o que abre sem internet: não é hora de dizer "nada". */
  conferindoSalvos: boolean
  /** Repete o que falhou para o texto atual. */
  tentarDeNovo: () => void
  /**
   * Os artistas que a Discoteca conhece responderam, e os de fora esperam a
   * pessoa pedir; ausente quando não há o que pedir.
   */
  procurarOutros?: () => void
}

/**
 * Os resultados da aba para o texto digitado. `ativa` liga o download do
 * índice, que acontece ao entrar no campo, antes da primeira tecla.
 */
export function useBusca(
  texto: string,
  aba: Aba,
  ativa: boolean,
  {
    semFonte = false,
    aguardar = false,
    soNomeIgual = false,
    maximoDeLocais = LIMITE_LOCAIS,
  }: {
    /** Outro tipo já respondeu ao texto: a fonte de fora não é consultada. */
    semFonte?: boolean
    /** Ainda não se sabe se a fonte de fora é precisa. */
    aguardar?: boolean
    /**
     * Só interessa o artista com o nome igual ao texto: um parecido não
     * dispensa a fonte, e nem o disco com esse nome nem as fotos se procuram.
     */
    soNomeIgual?: boolean
    maximoDeLocais?: number
  } = {},
): EstadoDaBusca {
  const {
    indice,
    musicbrainz,
    listenbrainz,
    wikidata,
    catalogo,
    salvos,
    avisoDeDemoraMs = AVISO_DE_DEMORA_MS,
    esperaDaRepeticaoMs,
  } = useFontesDaBusca()
  const semInternet = !useConectado()
  // Sem internet, o corte vem depois de saber quais estão salvos.
  const limite = semInternet ? Infinity : maximoDeLocais
  const itensDoUsuario = useItensDoUsuario(ativa)
  const consulta = useMemo(() => prepararConsulta(texto), [texto])
  const textoLimpo = texto.trim()

  const { data: dadosDoIndice, isPending: lendoOIndice } = useQuery({
    queryKey: ['indice'],
    queryFn: () => indice.obter(),
    enabled: ativa,
    // null é um download que falhou: tenta de novo quando a conexão volta.
    staleTime: (lida) => (lida.state.data ? Infinity : 0),
  })

  // O item do usuário que também está no índice ganha os dados de lá (país,
  // tipo, foto, posição): sozinho, um Quero ouvir só tem o nome.
  const doUsuario = useMemo(() => {
    const artistas = new Map(dadosDoIndice?.artistas.map((a) => [a.mbid, a]))
    const albuns = new Map(dadosDoIndice?.albuns.map((a) => [a.mbid, a]))
    return {
      artistas: itensDoUsuario.artistas.map((a) => ({
        ...artistas.get(a.mbid),
        ...a,
        doUsuario: true,
      })),
      albuns: itensDoUsuario.albuns.map((a) => ({
        ...albuns.get(a.mbid),
        ...a,
        doUsuario: true,
      })),
      musicas: itensDoUsuario.musicas.map((m) => ({
        ...paraComparar(m),
        doUsuario: true,
      })),
    }
  }, [itensDoUsuario, dadosDoIndice])
  const musicasDoIndice = useMemo(
    () => (dadosDoIndice?.musicas ?? []).map(paraComparar),
    [dadosDoIndice],
  )

  const locais = useMemo<ResultadoDaBusca[]>(() => {
    if (!consulta) return []
    if (aba === 'artistas')
      return resultadosLocais<ArtistaDoUsuario & { doUsuario?: boolean }>(
        consulta,
        doUsuario.artistas,
        dadosDoIndice?.artistas ?? [],
        limite,
      ).map(artistaDoIndice)
    if (aba === 'musicas')
      return resultadosLocais<MusicaDoUsuario & { doUsuario?: boolean }>(
        consulta,
        doUsuario.musicas,
        musicasDoIndice,
        limite,
      ).map(musicaParaMostrar)
    return resultadosLocais<AlbumDoUsuario & { doUsuario?: boolean }>(
      consulta,
      doUsuario.albuns,
      dadosDoIndice?.albuns ?? [],
      limite,
    ).map(albumDoIndice)
  }, [consulta, aba, dadosDoIndice, doUsuario, musicasDoIndice, limite])

  // O texto só vai ao MusicBrainz depois da pausa.
  const [textoEstavel, setTextoEstavel] = useState(textoLimpo)
  useEffect(() => {
    const relogio = setTimeout(() => setTextoEstavel(textoLimpo), PAUSA_MS)
    return () => clearTimeout(relogio)
  }, [textoLimpo])

  // O que a Discoteca já guardou no servidor chega antes do MusicBrainz e fica
  // acima dele (decisão 0077). Falhou: a busca segue sem isto.
  const textoDoCatalogo = normalizar(textoEstavel)
  const guardada = useQuery({
    queryKey: ['busca-guardada', aba, textoDoCatalogo],
    queryFn: async () =>
      (
        await catalogo!.buscar(
          aba === 'artistas' ? 'artista' : 'album',
          textoDoCatalogo,
        )
      ).map(resultadoDoCatalogo),
    // Sem internet, viria vazia, e o vazio ficaria valendo depois da volta.
    enabled:
      ativa &&
      !semInternet &&
      catalogo !== undefined &&
      aba !== 'musicas' &&
      textoDoCatalogo.length >= 2,
    staleTime: Infinity,
  })

  // Resposta de um texto anterior não entra: só a do texto da tela.
  const emDia = textoEstavel === textoLimpo
  const guardados = emDia ? guardada.data : undefined
  const daDiscoteca = useMemo(
    () => (guardados ? acrescentarRemotos(locais, guardados) : locais),
    [locais, guardados],
  )

  // A fonte de fora fica para os nomes raros: um artista daqui que responde ao
  // texto a dispensa, até a pessoa pedir os outros (decisão 0098).
  const [pediuOutros, setPediuOutros] = useState<string | null>(null)
  const conhecido = useMemo(
    () =>
      aba === 'artistas' &&
      consulta !== null &&
      daDiscoteca.some((r) =>
        (soNomeIgual ? nomeIgual : nomeResponde)(consulta, r.nome),
      ),
    [aba, consulta, daDiscoteca, soNomeIgual],
  )
  const dispensada = semFonte || (conhecido && pediuOutros !== textoLimpo)

  const remota = useQuery({
    ...repetirUmaVez(esperaDaRepeticaoMs),
    queryKey: ['busca', aba, textoEstavel],
    queryFn: async ({ signal }): Promise<RespostaRemota> => {
      if (aba === 'artistas') {
        const r = await musicbrainz.buscarArtistas(textoEstavel, { signal })
        return { resultados: artistasDoMusicBrainz(r.dado) }
      }
      if (aba === 'musicas') {
        const daBusca = prepararConsulta(textoEstavel)!
        const { dado: musicas } = await musicbrainz.buscarMusicas(
          textoEstavel,
          { signal },
        )
        // As parecidas do índice dizem se a do MusicBrainz é a famosa.
        const doIndice = resultadosLocais(
          daBusca,
          [],
          ((await indice.obter())?.musicas ?? []).map(paraComparar),
          LIMITE_LOCAIS,
        )
        let provisoria = false
        const escutas = await listenbrainz
          .escutasDasGravacoes(
            [
              ...doIndice.map((m) => m.mbid),
              ...musicas.flatMap((m) => m.gravacoes),
            ],
            { signal },
          )
          .then((r) => r.dado)
          // Sem o ListenBrainz, fica a ordem do MusicBrainz.
          .catch((erro: unknown) => {
            if (erro instanceof ErroApi) {
              provisoria = true
              return new Map<string, number>()
            }
            throw erro
          })
        return {
          resultados: ordenarMusicas(daBusca, musicas, escutas, doIndice).map(
            musicaParaMostrar,
          ),
          provisoria,
        }
      }
      const r = await musicbrainz.buscarAlbuns(textoEstavel, { signal })
      return { resultados: albunsDoMusicBrainz(r.dado) }
    },
    // Só o índice lido diz se o artista já é conhecido.
    enabled:
      ativa &&
      textoEstavel !== '' &&
      !dispensada &&
      !aguardar &&
      !(aba === 'artistas' && lendoOIndice),
    staleTime: (consultada) =>
      consultada.state.data?.provisoria ? 0 : Infinity,
  })

  const remotos = emDia ? remota.data?.resultados : undefined

  // O texto também pode ser o nome de um disco (decisão 0078). Um disco que a
  // Discoteca não conhece custa mais um pedido à fonte: só depois da resposta
  // pelo nome, e só se nada daqui se chama exatamente assim.
  const artistasDoIndice = useMemo(
    () => new Map(dadosDoIndice?.artistas.map((a) => [a.mbid, a])),
    [dadosDoIndice],
  )
  const nomeDoArtista = useCallback(
    (mbid: string) => artistasDoIndice.get(mbid)?.nome,
    [artistasDoIndice],
  )
  const albunsConhecidos = useMemo(
    () => [...doUsuario.albuns, ...(dadosDoIndice?.albuns ?? [])],
    [doUsuario, dadosDoIndice],
  )
  const discos = useDiscosDaBusca({
    aba,
    // As faixas do disco também vêm da fonte.
    texto:
      ativa && emDia && !soNomeIgual && !(semFonte && aba === 'musicas')
        ? textoEstavel
        : '',
    albuns: albunsConhecidos,
    nomeDoArtista,
    procurarNaFonte:
      remotos !== undefined &&
      consulta !== null &&
      !daDiscoteca.some((r) => nomeIgual(consulta, r.nome)),
  })

  // Os primeiros da fonte que respondem ao texto pelo nome. Do primeiro que é
  // só parecido em diante, esperam: o disco entra entre os dois grupos, sem
  // empurrar o que já foi mostrado (história 6).
  const [pelosNomes, parecidos] = useMemo(() => {
    if (!remotos || !consulta) return [[], []]
    const responde = aba === 'artistas' ? nomeResponde : nomeIgual
    const corte = remotos.findIndex((r) => !responde(consulta, r.nome))
    return corte < 0
      ? [remotos, []]
      : [remotos.slice(0, corte), remotos.slice(corte)]
  }, [remotos, consulta, aba])

  const semFotos = useMemo(() => {
    const doDisco: readonly ResultadoDaBusca[] =
      aba === 'musicas'
        ? discos.faixas
        : discos.discos.flatMap((disco) =>
            disco.artistas.map(({ mbid, nome }): ResultadoDeArtista => {
              const doIndice = artistasDoIndice.get(mbid)
              const remoto = remotos?.find(
                (r): r is ResultadoDeArtista =>
                  r.aba === 'artistas' && r.mbid === mbid,
              )
              return {
                ...(doIndice
                  ? artistaDoIndice(doIndice)
                  : (remoto ?? { aba: 'artistas', mbid, nome, meta: '' })),
                disco: disco.nome,
              }
            }),
          )
    // As faixas entram todas: um disco duplo passa do limite dos remotos.
    const comDisco = (lista: readonly ResultadoDaBusca[]) =>
      acrescentarRemotos(lista, doDisco, Infinity)
    // Quem chegou primeiro fica acima: nada do que está na tela muda de lugar.
    const comNomes =
      discos.chegouEm <= remota.dataUpdatedAt
        ? acrescentarRemotos(comDisco(daDiscoteca), pelosNomes)
        : comDisco(acrescentarRemotos(daDiscoteca, pelosNomes))
    return discos.buscando
      ? comNomes
      : acrescentarRemotos(
          comNomes,
          parecidos,
          Math.max(0, LIMITE_REMOTOS - pelosNomes.length),
        )
  }, [
    aba,
    daDiscoteca,
    discos,
    artistasDoIndice,
    remotos,
    pelosNomes,
    parecidos,
  ])

  // Depois que o MusicBrainz responde, com o disco já achado, uma consulta ao Wikidata busca a foto
  // dos artistas que não a têm. Falhou: ficam as iniciais, sem aviso. Dispensada
  // a fonte, os do índice sem foto já foram procurados ao gerá-lo.
  const mbidsSemFoto = useMemo(
    () =>
      !soNomeIgual && emDia && (remotos || dispensada) && !discos.buscando
        ? semFotos.flatMap((r) =>
            r.aba === 'artistas' &&
            !r.foto &&
            (remotos || !artistasDoIndice.has(r.mbid))
              ? [r.mbid]
              : [],
          )
        : [],
    [
      soNomeIgual,
      emDia,
      remotos,
      dispensada,
      discos.buscando,
      semFotos,
      artistasDoIndice,
    ],
  )
  const { data: fotos } = useQuery({
    queryKey: ['fotos', mbidsSemFoto],
    queryFn: async ({ signal }) =>
      (await wikidata.fotosDosArtistas(mbidsSemFoto, { signal })).dado,
    enabled: mbidsSemFoto.length > 0,
    staleTime: Infinity,
  })
  const comFotos = useMemo(
    () =>
      fotos
        ? semFotos.map((r) => {
            const foto = r.aba === 'artistas' && !r.foto && fotos.get(r.mbid)
            return foto ? { ...r, foto } : r
          })
        : semFotos,
    [semFotos, fotos],
  )

  const { data: abremAgora, isPlaceholderData: abriamAntes } = useQuery({
    queryKey: ['salvos', aba, comFotos.map(paginaDe)],
    queryFn: () =>
      salvos!(aba === 'artistas' ? 'artista' : 'album', comFotos.map(paginaDe)),
    enabled: semInternet && salvos !== undefined && comFotos.length > 0,
    // A lista não pisca a cada letra.
    placeholderData: keepPreviousData,
  })
  const conferindoSalvos =
    semInternet &&
    salvos !== undefined &&
    comFotos.length > 0 &&
    (abremAgora === undefined || abriamAntes)
  const resultados = useMemo(() => {
    if (!semInternet || !salvos) return comFotos
    // O que a fonte respondeu fica: o aparelho pode ter errado sobre a conexão.
    const daFonte = new Set(remotos?.map((r) => r.mbid))
    return comFotos
      .filter((r) => daFonte.has(r.mbid) || abremAgora?.has(paginaDe(r)))
      .slice(0, LIMITE_REMOTOS)
  }, [semInternet, salvos, comFotos, remotos, abremAgora])

  // Um pedido tirado da fila por um mais novo não é erro para a tela.
  const erroDaBusca =
    emDia && !dispensada && remota.error instanceof ErroApi
      ? remota.error
      : null
  // A falha do disco só aparece quando nada respondeu ao texto pelo nome.
  const erroRemoto =
    erroDaBusca ??
    (daDiscoteca.length === 0 && pelosNomes.length === 0 ? discos.erro : null)

  const buscandoRemotos =
    !semInternet &&
    ativa &&
    textoLimpo !== '' &&
    !dispensada &&
    (discos.buscando || (!erroRemoto && (!emDia || !remota.data)))

  // O relógio do aviso recomeça a cada texto ou aba: a chave guarda para qual
  // busca ele venceu, e uma busca nova não herda o aviso da anterior.
  const chave = aba + '\n' + textoLimpo
  const [demorouEm, setDemorouEm] = useState<string | null>(null)
  useEffect(() => {
    if (!buscandoRemotos) return
    const relogio = setTimeout(() => setDemorouEm(chave), avisoDeDemoraMs)
    return () => clearTimeout(relogio)
  }, [buscandoRemotos, chave, avisoDeDemoraMs])

  return {
    resultados,
    buscandoRemotos,
    erroRemoto: semInternet ? null : erroRemoto,
    demorando: buscandoRemotos && demorouEm === chave,
    semInternet,
    conferindoSalvos,
    tentarDeNovo() {
      if (erroDaBusca) void remota.refetch()
      if (discos.erro) discos.tentarDeNovo()
    },
    ...(dispensada &&
      !semFonte &&
      !semInternet &&
      !remotos && {
        procurarOutros: () => setPediuOutros(textoLimpo),
      }),
  }
}
