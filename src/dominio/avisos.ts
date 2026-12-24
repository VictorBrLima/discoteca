// Avisos de lançamento (Fase 7, docs/fase-7.md): os discos novos dos artistas
// seguidos, achados ao abrir o app ou, no Android com o app instalado, pela
// conferência em segundo plano. Tudo sem rede: as fontes ficam com quem chama.

import { somarDias } from './novidades'

/** Um disco novo de um artista seguido. */
export interface AvisoDeLancamento {
  albumId: string
  titulo: string
  artista: string
  artistaId: string
  /** AAAA-MM-DD do lançamento. */
  data: string
  /** Instante ISO em que a Discoteca achou o disco. */
  achadoEm: string
  /** Instante ISO em que a pessoa viu o aviso nas Novidades. */
  vistoEm?: string
}

/** O que a última conferência guardou (configuração `lancamentosAvisados`). */
export interface LancamentosAvisados {
  conferidoEm: string
  /** Os artistas conferidos; um seguido novo pede outra conferência. */
  artistas?: string[]
  avisos: AvisoDeLancamento[]
}

/** Quantos dias para trás um lançamento ainda conta como novo. */
export const DIAS_DE_AVISO = 14
/** Quantos avisos ficam guardados, os mais novos. */
export const AVISOS_GUARDADOS = 30
/** Intervalo mínimo entre duas conferências, em horas. */
export const HORAS_ENTRE_CONFERENCIAS = 6

/** Um disco que saiu, como a conferência o recebe da fonte. */
export interface DiscoQueSaiu {
  albumId: string
  titulo: string
  artista: string
  artistaId: string
  data: string
}

/**
 * Confere agora? Sim, se nunca conferiu, se passou o intervalo ou se há um
 * artista seguido que a última conferência não viu.
 */
export function hojeConfere(
  guardado: LancamentosAvisados | undefined,
  agora: Date,
  artistas: readonly string[] = [],
): boolean {
  if (!guardado) return true
  const vistos = new Set(guardado.artistas ?? [])
  if (artistas.some((a) => !vistos.has(a))) return true
  const desde = agora.getTime() - new Date(guardado.conferidoEm).getTime()
  return desde >= HORAS_ENTRE_CONFERENCIAS * 3_600_000
}

/**
 * Junta os discos achados aos avisos guardados. Conta como novo o disco que
 * ainda não tinha aviso, saiu nos últimos 14 dias e não é do futuro. Devolve
 * a lista a guardar e só os novos, para a notificação.
 */
export function juntarAvisos(
  guardado: LancamentosAvisados | undefined,
  discos: readonly DiscoQueSaiu[],
  hoje: string,
  agora: Date,
  artistas: readonly string[] = [],
): { guardar: LancamentosAvisados; novos: AvisoDeLancamento[] } {
  const antes = guardado?.avisos ?? []
  const conhecidos = new Set(antes.map((a) => a.albumId))
  const desde = somarDias(hoje, -DIAS_DE_AVISO)
  const novos: AvisoDeLancamento[] = []
  for (const disco of discos) {
    if (conhecidos.has(disco.albumId)) continue
    if (disco.data < desde || disco.data > hoje) continue
    conhecidos.add(disco.albumId)
    novos.push({ ...disco, achadoEm: agora.toISOString() })
  }
  const avisos = [...novos, ...antes]
    .sort(
      (a, b) =>
        b.data.localeCompare(a.data) || b.achadoEm.localeCompare(a.achadoEm),
    )
    .slice(0, AVISOS_GUARDADOS)
  return {
    guardar: {
      conferidoEm: agora.toISOString(),
      artistas: [...artistas],
      avisos,
    },
    novos: novos.filter((n) => avisos.includes(n)),
  }
}

/** Os avisos que a pessoa ainda não viu. */
export function avisosNaoVistos(
  guardado: LancamentosAvisados | undefined,
): AvisoDeLancamento[] {
  return (guardado?.avisos ?? []).filter((a) => !a.vistoEm)
}

/** Marca como vistos os discos mostrados; os que chegaram depois esperam. */
export function marcarVistos(
  guardado: LancamentosAvisados,
  albuns: readonly string[],
  agora: Date,
): LancamentosAvisados {
  const quando = agora.toISOString()
  const vistos = new Set(albuns)
  return {
    ...guardado,
    avisos: guardado.avisos.map((a) =>
      a.vistoEm || !vistos.has(a.albumId) ? a : { ...a, vistoEm: quando },
    ),
  }
}

/** O título e o texto da notificação do sistema. */
export function textoDaNotificacao(novos: readonly AvisoDeLancamento[]): {
  titulo: string
  corpo: string
} {
  if (novos.length === 1) {
    const [disco] = novos
    return { titulo: `Disco novo de ${disco.artista}`, corpo: disco.titulo }
  }
  const artistas = [...new Set(novos.map((n) => n.artista))]
  return {
    titulo: `${novos.length} discos novos`,
    corpo:
      artistas.length <= 2
        ? artistas.join(' e ')
        : `${artistas.slice(0, 2).join(', ')} e mais ${artistas.length - 2}`,
  }
}

/** "1 disco novo", "3 discos novos". */
export function textoDosNovos(quantos: number): string {
  return quantos === 1 ? '1 disco novo' : `${quantos} discos novos`
}
