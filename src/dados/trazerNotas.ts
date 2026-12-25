// Trazer as notas do Rate Your Music e do Last.fm (decisão 0066). Achar cada
// disco leva minutos num arquivo grande: o estado fica fora da tela, para a
// pessoa sair dela e voltar sem perder o andamento. Aqui nada é gravado; quem
// grava é registro.trazerDiscos, depois que a pessoa confere.

import { useSyncExternalStore } from 'react'
import type { Indice } from '../api/indice'
import type { MusicBrainz } from '../api/musicbrainz'
import {
  acharNoIndice,
  candidatoDaBusca,
  escolher,
  TOLERANCIA_EM_ANOS,
  lerArquivo,
  porTitulo,
  textoDoArquivo,
  tituloParaBuscar,
  type Achado,
  type Candidato,
  type DiscoDoArquivo,
  type Origem,
} from '../dominio/importacao'
import type { BancoDoUsuario, RetratoDeAlbum } from './banco'
import type { Registro } from './registro'

export interface DependenciasDaVinda {
  banco: BancoDoUsuario
  indice: Pick<Indice, 'obter'>
  musicbrainz: Pick<MusicBrainz, 'albunsPorNome'>
}

/** Um disco do arquivo com o do MusicBrainz ao lado, à espera da pessoa. */
export interface DiscoAchado {
  disco: DiscoDoArquivo
  retrato: RetratoDeAlbum
  certo: boolean
}

export interface Conferencia {
  origem: Origem
  achados: DiscoAchado[]
  naoAchados: DiscoDoArquivo[]
  /** O MusicBrainz não respondeu: dá para tentar de novo só estes. */
  semResposta: DiscoDoArquivo[]
  /** Já têm escuta aqui (ou, os da lista de desejos, uma situação). */
  jaEstavam: number
  ignorados: number
}

export type EstadoDaVindaDasNotas =
  | { fase: 'parada' }
  | { fase: 'lendo' }
  | { fase: 'procurando'; feitos: number; total: number }
  | {
      fase: 'conferir'
      conferencia: Conferencia
      /** Os discos marcados, pelo release group. */
      marcados: ReadonlySet<string>
      /** Gravando: até acabar, nada muda. */
      guardando?: true
    }
  | {
      fase: 'trazida'
      ouvidos: number
      queroOuvir: number
      desfazer: () => Promise<void>
    }
  | { fase: 'erro'; erro: unknown }

export type EmConferencia = Extract<EstadoDaVindaDasNotas, { fase: 'conferir' }>

/**
 * Quantos discos por pedido. O MusicBrainz devolve até 100 lançamentos: com
 * mais discos juntos, um de nome comum tomaria o lugar dos outros.
 */
const POR_PEDIDO = 8
/** Pedidos seguidos sem resposta para desistir do resto. */
const DESISTIR_APOS = 3

/** Tira os que já estão aqui e junta as linhas que são o mesmo disco. */
async function separar(
  banco: BancoDoUsuario,
  achados: readonly DiscoAchado[],
): Promise<{
  achados: DiscoAchado[]
  jaEstavam: number
  /** De outro ano que o do disco que ficou: podem ser outro disco. */
  sobraram: DiscoDoArquivo[]
}> {
  const [comEscuta, itens] = await Promise.all([
    banco.escutas.orderBy('albumId').uniqueKeys(),
    banco.biblioteca.toArray(),
  ])
  const ouvidos = new Set(comEscuta as string[])
  const comSituacao = new Set(
    itens.flatMap((i) => (i.situacao ? [i.albumId] : [])),
  )
  const porDisco = new Map<string, DiscoAchado>()
  const jaAqui = new Set<string>()
  const sobraram: DiscoDoArquivo[] = []
  for (const achado of achados) {
    const { albumId } = achado.retrato
    if (
      ouvidos.has(albumId) ||
      (achado.disco.desejo && comSituacao.has(albumId))
    ) {
      jaAqui.add(albumId)
      continue
    }
    const outro = porDisco.get(albumId)
    if (!outro) {
      porDisco.set(albumId, achado)
      continue
    }
    const { fica, sai } = melhorDosDois(outro, achado)
    porDisco.set(albumId, fica)
    if (sai.disco.ano !== fica.disco.ano) sobraram.push(sai.disco)
  }
  return {
    achados: [...porDisco.values()],
    jaEstavam: jaAqui.size,
    sobraram,
  }
}

/** Duas edições do mesmo disco: fica a que tem nota e, depois, a certa. */
function melhorDosDois(a: DiscoAchado, b: DiscoAchado) {
  const peso = ({ disco, certo }: DiscoAchado) =>
    (disco.nota === undefined ? 0 : 4) +
    (certo ? 2 : 0) +
    (disco.resenha ? 1 : 0)
  const [fica, sai] = peso(b) > peso(a) ? [b, a] : [a, b]
  const { resenha } = sai.disco
  const mesmoAno = sai.disco.ano === fica.disco.ano
  if (fica.disco.resenha || !resenha || !mesmoAno) return { fica, sai }
  return { fica: { ...fica, disco: { ...fica.disco, resenha } }, sai }
}

/** Procura cada disco: primeiro no índice do app, depois no MusicBrainz. */
export async function procurarDiscos(
  { indice, musicbrainz }: Omit<DependenciasDaVinda, 'banco'>,
  discos: readonly DiscoDoArquivo[],
  aoAvancar?: (feitos: number, total: number) => void,
  signal?: AbortSignal,
): Promise<Pick<Conferencia, 'achados' | 'naoAchados' | 'semResposta'>> {
  const achados = new Map<DiscoDoArquivo, Achado>()
  const semResposta: DiscoDoArquivo[] = []
  const doIndice = porTitulo((await indice.obter())?.albuns ?? [])
  const faltam: DiscoDoArquivo[] = []
  for (const disco of discos) {
    const achado = acharNoIndice(disco, doIndice)
    if (achado) achados.set(disco, achado)
    else faltam.push(disco)
  }

  let feitos = discos.length - faltam.length
  let falhas = 0
  aoAvancar?.(feitos, discos.length)

  const perguntar = async (
    grupo: readonly DiscoDoArquivo[],
    comAno: boolean,
  ) => {
    signal?.throwIfAborted()
    if (falhas >= DESISTIR_APOS) return null
    try {
      const resposta = await musicbrainz.albunsPorNome(
        grupo.map(({ titulo, artistas, ano }) => ({
          titulo: tituloParaBuscar(titulo),
          artistas,
          ...(comAno &&
            ano !== null && {
              anos: [ano - TOLERANCIA_EM_ANOS, ano + TOLERANCIA_EM_ANOS],
            }),
        })),
        { prioridade: 'baixa', signal },
      )
      falhas = 0
      return {
        completo: resposta.completo,
        candidatos: resposta.grupos
          .map(candidatoDaBusca)
          .filter((c): c is Candidato => c !== null),
      }
    } catch {
      signal?.throwIfAborted()
      falhas++
      return null
    }
  }

  /** Pergunta em grupos; devolve os que o MusicBrainz não tem. */
  const procurar = async (
    lista: readonly DiscoDoArquivo[],
    comAno: boolean,
  ) => {
    const semNenhum: DiscoDoArquivo[] = []
    for (let i = 0; i < lista.length; i += POR_PEDIDO) {
      const grupo = lista.slice(i, i + POR_PEDIDO)
      const doGrupo = await perguntar(grupo, comAno)
      for (const disco of grupo) {
        let resposta = doGrupo
        let achado = resposta && escolher(disco, resposta.candidatos)
        // Vieram menos lançamentos do que há, e o disco certo pode ser um dos
        // que faltaram: só o do ano exato dispensa perguntar sozinho.
        const exato = achado?.certo && achado.retrato.ano === disco.ano
        if (resposta && !resposta.completo && grupo.length > 1 && !exato) {
          resposta = await perguntar([disco], comAno)
          achado = resposta && escolher(disco, resposta.candidatos)
        }
        if (achado) achados.set(disco, achado)
        else if (resposta) {
          semNenhum.push(disco)
          // Ainda vai de novo, sem o ano.
          if (comAno) continue
        } else semResposta.push(disco)
        feitos++
      }
      aoAvancar?.(feitos, discos.length)
    }
    return semNenhum
  }

  // Com o ano no pedido, os de nome comum não tomam o lugar dos outros. Os que
  // o MusicBrainz data de outro jeito vão de novo, sem ele.
  const deOutroAno = await procurar(
    faltam.filter((d) => d.ano !== null),
    true,
  )
  await procurar(
    [...deOutroAno, ...faltam.filter((d) => d.ano === null)],
    false,
  )

  const pendentes = new Set(semResposta)
  return {
    // Na ordem do arquivo, e não na ordem em que foram achados.
    achados: discos.flatMap((disco) => {
      const achado = achados.get(disco)
      return achado ? [{ disco, ...achado }] : []
    }),
    naoAchados: discos.filter((d) => !achados.has(d) && !pendentes.has(d)),
    semResposta,
  }
}

const PARADA: EstadoDaVindaDasNotas = { fase: 'parada' }

/** De quem é o arquivo: outra conta neste navegador não o vê. */
let dono: string | undefined
let estado: EstadoDaVindaDasNotas = PARADA
let emCurso: AbortController | undefined
/** A conferência de onde saiu o Procurar de novo: parar volta a ela. */
let deVolta: EmConferencia | undefined
const ouvintes = new Set<() => void>()

function mudar(novo: EstadoDaVindaDasNotas) {
  estado = novo
  ouvintes.forEach((avisar) => avisar())
}

/** Uma vinda por vez; começar outra para a que estava em curso. */
async function correr(
  deQuem: string,
  volta: EmConferencia | undefined,
  fazer: (signal: AbortSignal) => Promise<EstadoDaVindaDasNotas>,
): Promise<void> {
  emCurso?.abort()
  const controle = new AbortController()
  emCurso = controle
  dono = deQuem
  deVolta = volta
  mudar({ fase: 'lendo' })
  let novo: EstadoDaVindaDasNotas
  try {
    novo = await fazer(controle.signal)
  } catch (erro) {
    novo = volta ?? { fase: 'erro', erro }
  }
  if (controle.signal.aborted) return
  deVolta = undefined
  mudar(novo)
}

/**
 * Já vêm marcados os discos do Rate Your Music com nota ou resenha que a
 * Discoteca reconheceu com certeza: a pessoa os avaliou lá. O Last.fm só diz
 * que faixas tocaram, então ali a pessoa marca.
 */
const marcadosDeInicio = (
  origem: Origem,
  achados: readonly DiscoAchado[],
): string[] =>
  origem === 'rym'
    ? achados
        .filter(({ disco, certo }) => certo && !disco.desejo)
        .map(({ retrato }) => retrato.albumId)
    : []

export function comecarVinda(
  deps: DependenciasDaVinda,
  arquivo: Blob,
  deQuem: string,
): Promise<void> {
  return correr(deQuem, undefined, async (signal) => {
    const { origem, discos, ignorados } = lerArquivo(
      textoDoArquivo(await arquivo.arrayBuffer()),
    )
    const procurados = await procurarDiscos(
      deps,
      discos,
      (feitos, total) => {
        if (!signal.aborted) mudar({ fase: 'procurando', feitos, total })
      },
      signal,
    )
    const { achados, jaEstavam, sobraram } = await separar(
      deps.banco,
      procurados.achados,
    )
    return {
      fase: 'conferir',
      conferencia: {
        origem,
        ignorados,
        achados,
        jaEstavam,
        naoAchados: [...procurados.naoAchados, ...sobraram],
        semResposta: procurados.semResposta,
      },
      marcados: new Set(marcadosDeInicio(origem, achados)),
    }
  })
}

/** De novo, só os que ficaram sem resposta. */
export function tentarDeNovo(
  deps: DependenciasDaVinda,
  volta: EmConferencia,
  deQuem: string,
): Promise<void> {
  const { conferencia: antes, marcados } = volta
  return correr(deQuem, volta, async (signal) => {
    const procurados = await procurarDiscos(
      deps,
      antes.semResposta,
      (feitos, total) => {
        if (!signal.aborted) mudar({ fase: 'procurando', feitos, total })
      },
      signal,
    )
    const { achados, jaEstavam, sobraram } = await separar(deps.banco, [
      ...antes.achados,
      ...procurados.achados,
    ])
    return {
      fase: 'conferir',
      conferencia: {
        ...antes,
        achados,
        naoAchados: [
          ...antes.naoAchados,
          ...procurados.naoAchados,
          ...sobraram,
        ],
        semResposta: procurados.semResposta,
        jaEstavam: antes.jaEstavam + jaEstavam,
      },
      marcados: new Set([
        ...marcados,
        ...marcadosDeInicio(antes.origem, procurados.achados),
      ]),
    }
  })
}

/**
 * Para a procura em curso e volta ao começo. No meio do Procurar de novo,
 * volta à conferência, com o que a pessoa já tinha marcado.
 */
export function pararVinda(): void {
  emCurso?.abort()
  emCurso = undefined
  const volta = deVolta
  deVolta = undefined
  mudar(volta ?? PARADA)
}

/** Marca ou desmarca de uma vez os discos dados. */
export function marcarDiscos(ids: readonly string[], marcar: boolean): void {
  if (estado.fase !== 'conferir' || estado.guardando) return
  const marcados = new Set(estado.marcados)
  for (const id of ids)
    if (marcar) marcados.add(id)
    else marcados.delete(id)
  mudar({ ...estado, marcados })
}

/** Grava os marcados. Se falhar, lança, e a conferência fica como estava. */
export async function trazerMarcados(
  registro: Pick<Registro, 'trazerDiscos'>,
  antes: EmConferencia,
): Promise<void> {
  // Outra gravação em curso, ou a tela já é outra.
  if (estado !== antes || antes.guardando) return
  mudar({ ...antes, guardando: true })
  const escolhidos = antes.conferencia.achados.filter(({ retrato }) =>
    antes.marcados.has(retrato.albumId),
  )
  const { ouvidos, queroOuvir, desfazer } = await registro
    .trazerDiscos(
      escolhidos
        .filter(({ disco }) => !disco.desejo)
        .map(({ retrato, disco: { nota, resenha } }) => ({
          retrato,
          nota,
          resenha,
        })),
      escolhidos
        .filter(({ disco }) => disco.desejo)
        .map(({ retrato }) => retrato),
    )
    .catch((falha: unknown) => {
      mudar(antes)
      throw falha
    })
  const trazida: EstadoDaVindaDasNotas = {
    fase: 'trazida',
    ouvidos,
    queroOuvir,
    desfazer: async () => {
      await desfazer()
      // Se a pessoa já começou outra, fica a outra.
      if (estado === trazida) mudar(antes)
    },
  }
  mudar(trazida)
}

function assinar(avisar: () => void) {
  ouvintes.add(avisar)
  return () => {
    ouvintes.delete(avisar)
  }
}

export function useVindaDasNotas(deQuem: string): EstadoDaVindaDasNotas {
  return useSyncExternalStore(assinar, () =>
    dono === deQuem ? estado : PARADA,
  )
}
