// Seus números e a Retrospectiva (Fase 3, docs/fase-3.md): contas sobre as
// escutas do usuário. Nada da crítica entra aqui.

import type { Escuta } from '../dados/banco'
import { somarDias } from './novidades'
import { comData, type EscutaComData } from './registro'
import { compararNomes } from './texto'

/** "1 disco", "3 discos". */
export function contar(n: number, um: string, varios: string): string {
  return `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`
}

/** A duração de um disco: ms; null = o MusicBrainz não tem; 'erro' = não respondeu. */
export type Duracao = number | null | 'erro'

/** Os anos com escuta, do mais recente ao mais antigo. */
export function anosComEscuta(escutas: readonly Escuta[]): number[] {
  return [
    ...new Set(comData(escutas).map((e) => Number(e.data.slice(0, 4)))),
  ].sort((a, b) => b - a)
}

/** As escutas de um ano; sem ano, todas as que têm dia. */
export function doAno(
  escutas: readonly Escuta[],
  ano: number | null,
): EscutaComData[] {
  return ano === null
    ? comData(escutas)
    : comData(escutas).filter((e) => e.data.startsWith(`${ano}-`))
}

export interface Barra {
  /** "2026-03" num ano; "2026" no Todos. */
  chave: string
  discos: number
  escutas: number
}

function agrupar(
  escutas: readonly EscutaComData[],
  chaves: readonly string[],
  chaveDe: (e: EscutaComData) => string,
): Barra[] {
  return chaves.map((chave) => {
    const doGrupo = escutas.filter((e) => chaveDe(e) === chave)
    return {
      chave,
      discos: new Set(doGrupo.map((e) => e.albumId)).size,
      escutas: doGrupo.length,
    }
  })
}

/** Os 12 meses do ano, com os vazios. */
export function discosPorMes(escutas: readonly Escuta[], ano: number): Barra[] {
  const meses = Array.from(
    { length: 12 },
    (_, i) => `${ano}-${String(i + 1).padStart(2, '0')}`,
  )
  return agrupar(doAno(escutas, ano), meses, (e) => e.data.slice(0, 7))
}

/** Do primeiro ao último ano com escuta, com os vazios entre eles. */
export function discosPorAno(escutas: readonly Escuta[]): Barra[] {
  const anos = anosComEscuta(escutas)
  if (anos.length === 0) return []
  const todos = Array.from({ length: anos[0] - anos.at(-1)! + 1 }, (_, i) =>
    String(anos.at(-1)! + i),
  )
  return agrupar(comData(escutas), todos, (e) => e.data.slice(0, 4))
}

/** Quantas semanas o ritmo mostra. */
const SEMANAS_DO_RITMO = 12

export interface Ritmo {
  /** Uma barra por semana, com a segunda-feira na chave; a última é a atual. */
  semanas: Barra[]
  /** Discos por semana, desde a primeira escuta do período. */
  media: number
}

/** A segunda-feira da semana do dia, AAAA-MM-DD. */
function segundaDe(dia: string): string {
  const data = new Date(`${dia}T00:00:00Z`)
  return somarDias(dia, -((data.getUTCDay() + 6) % 7))
}

/** Os discos de cada uma das últimas semanas (decisão 0067), com as vazias. */
export function ritmoSemanal(escutas: readonly Escuta[], hoje: string): Ritmo {
  const atual = segundaDe(hoje)
  const chaves = Array.from({ length: SEMANAS_DO_RITMO }, (_, i) =>
    somarDias(atual, -7 * (SEMANAS_DO_RITMO - 1 - i)),
  )
  const semanas = agrupar(
    comData(escutas).filter((e) => e.data >= chaves[0]),
    chaves,
    (e) => segundaDe(e.data),
  )
  // Quem começou há três semanas não divide por doze.
  const comecou = comData(escutas).some((e) => e.data < chaves[0])
    ? 0
    : semanas.findIndex((s) => s.discos > 0)
  const contadas = comecou < 0 ? [] : semanas.slice(comecou)
  return {
    semanas,
    media:
      contadas.length === 0
        ? 0
        : contadas.reduce((soma, s) => soma + s.discos, 0) / contadas.length,
  }
}

export interface Decada {
  /** "1990" ou null para os discos sem data. */
  decada: number | null
  discos: number
}

/** Os discos distintos por década de lançamento, da mais antiga à mais nova. */
export function decadas(escutas: readonly Escuta[]): Decada[] {
  const porDecada = new Map<number | null, Set<string>>()
  for (const { albumId, retrato } of escutas) {
    const decada =
      retrato.ano === null ? null : Math.floor(retrato.ano / 10) * 10
    porDecada.set(decada, (porDecada.get(decada) ?? new Set()).add(albumId))
  }
  return [...porDecada]
    .map(([decada, albuns]) => ({ decada, discos: albuns.size }))
    .sort((a, b) => (a.decada ?? Infinity) - (b.decada ?? Infinity))
}

export interface TempoOuvido {
  ms: number
  /** Discos cuja duração ainda está chegando. */
  faltam: number
  /** Discos sem duração no MusicBrainz. */
  semDuracao: number
  /** Discos cujo pedido falhou: podem dar certo numa nova tentativa. */
  falharam: number
}

/**
 * A duração da edição original de cada disco, vezes as escutas dele. Na
 * duração, undefined = ainda não chegou.
 */
export function tempoOuvido(
  escutas: readonly Escuta[],
  duracoes: ReadonlyMap<string, Duracao | undefined>,
): TempoOuvido {
  const porDisco = new Map<string, number>()
  for (const { albumId } of escutas)
    porDisco.set(albumId, (porDisco.get(albumId) ?? 0) + 1)
  let ms = 0
  let faltam = 0
  let semDuracao = 0
  let falharam = 0
  for (const [albumId, vezes] of porDisco) {
    const duracao = duracoes.get(albumId)
    if (duracao === undefined) faltam++
    else if (duracao === null) semDuracao++
    else if (duracao === 'erro') falharam++
    else ms += duracao * vezes
  }
  return { ms, faltam, semDuracao, falharam }
}

/** "37 horas", "1 hora e 12 minutos", "48 minutos". */
export function formatarTempo(ms: number): string {
  const minutos = Math.round(ms / 60000)
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  const h = `${horas.toLocaleString('pt-BR')} ${horas === 1 ? 'hora' : 'horas'}`
  const m = `${resto} ${resto === 1 ? 'minuto' : 'minutos'}`
  if (horas === 0) return m
  if (horas >= 10 || resto === 0) return h
  return `${h} e ${m}`
}

export interface ArtistaDoAno {
  artistaId: string
  nome: string
  discos: number
  /** A média das notas das escutas do ano; null sem nenhuma. */
  media: number | null
}

export interface Retrospectiva {
  ano: number
  discos: number
  escutas: number
  /** Artistas sem nenhuma escuta antes deste ano. */
  artistasNovos: string[]
  /** A maior nota do ano; no empate, a mais recente. */
  melhor: Escuta | null
  artistaDoAno: ArtistaDoAno | null
  /** O mês com mais escutas; no empate, o primeiro. */
  mesMaisAtivo: { mes: string; escutas: number } | null
  primeira: Escuta | null
  ultima: Escuta | null
  /** As 3 resenhas mais longas. */
  resenhas: Escuta[]
}

function media(notas: readonly number[]): number | null {
  return notas.length === 0
    ? null
    : notas.reduce((a, b) => a + b, 0) / notas.length
}

export function retrospectiva(
  todas: readonly Escuta[],
  ano: number,
): Retrospectiva {
  const doAnoEmOrdem = doAno(todas, ano).sort(
    (a, b) =>
      a.data.localeCompare(b.data) || a.criadoEm.localeCompare(b.criadoEm),
  )
  // Um disco já conhecido, sem data, também é de antes.
  const antes = new Set(
    todas
      .filter((e) => (e.data ?? '') < `${ano}-01-01`)
      .map((e) => e.retrato.artistaId),
  )

  const porArtista = new Map<
    string,
    { nome: string; albuns: Set<string>; notas: number[] }
  >()
  for (const { albumId, nota, retrato } of doAnoEmOrdem) {
    const artista = porArtista.get(retrato.artistaId) ?? {
      nome: retrato.artista,
      albuns: new Set<string>(),
      notas: [],
    }
    artista.albuns.add(albumId)
    if (nota !== undefined) artista.notas.push(nota)
    porArtista.set(retrato.artistaId, artista)
  }
  const artistas = [...porArtista].map(([artistaId, a]) => ({
    artistaId,
    nome: a.nome,
    discos: a.albuns.size,
    media: media(a.notas),
  }))
  const artistaDoAno =
    artistas.sort(
      (a, b) =>
        b.discos - a.discos ||
        (b.media ?? -1) - (a.media ?? -1) ||
        compararNomes(a.nome, b.nome),
    )[0] ?? null

  const comNota = doAnoEmOrdem.filter((e) => e.nota !== undefined)
  const melhor =
    comNota.reduce<Escuta | null>(
      (topo, e) => (!topo || e.nota! >= topo.nota! ? e : topo),
      null,
    ) ?? null

  const porMes = new Map<string, number>()
  for (const { data } of doAnoEmOrdem)
    porMes.set(data.slice(0, 7), (porMes.get(data.slice(0, 7)) ?? 0) + 1)
  const mesMaisAtivo =
    [...porMes]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([mes, escutas]) => ({ mes, escutas }))[0] ?? null

  return {
    ano,
    discos: new Set(doAnoEmOrdem.map((e) => e.albumId)).size,
    escutas: doAnoEmOrdem.length,
    artistasNovos: [
      ...new Set(
        doAnoEmOrdem
          .filter((e) => !antes.has(e.retrato.artistaId))
          .map((e) => e.retrato.artistaId),
      ),
    ],
    melhor,
    artistaDoAno,
    mesMaisAtivo,
    primeira: doAnoEmOrdem[0] ?? null,
    ultima: doAnoEmOrdem.at(-1) ?? null,
    resenhas: doAnoEmOrdem
      .filter((e) => e.resenha?.trim())
      .sort(
        (a, b) =>
          b.resenha!.trim().length - a.resenha!.trim().length ||
          b.data.localeCompare(a.data),
      )
      .slice(0, 3),
  }
}
