// Faixas de uma edição, por disco. O mapeamento do protótipo descartava o
// ID da gravação; aqui ele fica, porque o ♥ e as listas são da gravação
// (decisão 0003).

import type { EdicaoComFaixasMB } from '../api/musicbrainz'

export interface Faixa {
  /** A faixa nesta edição (track). */
  faixaId: string
  /** A gravação (recording), a mesma em todas as edições que a trazem. */
  gravacaoId: string
  /** Como a edição numera a faixa: "1", "A1". */
  numero: string
  posicao: number
  titulo: string
  /** Em milissegundos. */
  duracao: number | null
}

export interface DiscoDaEdicao {
  disco: number
  formato: string | null
  faixas: Faixa[]
}

export function faixasDaEdicao(edicao: EdicaoComFaixasMB): DiscoDaEdicao[] {
  return [...edicao.media]
    .sort((a, b) => a.position - b.position)
    .map((midia) => ({
      disco: midia.position,
      formato: midia.format ?? null,
      faixas: [...(midia.tracks ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((t) => ({
          faixaId: t.id,
          gravacaoId: t.recording.id,
          numero: t.number,
          posicao: t.position,
          titulo: t.title,
          duracao: t.length,
        })),
    }))
    .filter((disco) => disco.faixas.length > 0)
}

const dois = (n: number) => String(n).padStart(2, '0')

/** A duração de uma faixa: "4:44"; a partir de uma hora, "1:02:03". */
export function formatarDuracao(ms: number): string {
  const segundos = Math.round(ms / 1000)
  const horas = Math.floor(segundos / 3600)
  const minutos = Math.floor(segundos / 60) % 60
  const resto = dois(segundos % 60)
  return horas > 0
    ? `${horas}:${dois(minutos)}:${resto}`
    : `${minutos}:${resto}`
}

/** A soma das faixas; null se falta a duração de alguma. */
export function duracaoDaEdicao(
  discos: readonly DiscoDaEdicao[],
): number | null {
  let total = 0
  for (const { duracao } of discos.flatMap((d) => d.faixas)) {
    if (duracao === null) return null
    total += duracao
  }
  return total
}

/** A duração de uma edição: "53 min", "1h", "1h13min". */
export function formatarDuracaoTotal(ms: number): string {
  const minutos = Math.round(ms / 60000)
  const horas = Math.floor(minutos / 60)
  if (horas === 0) return `${minutos} min`
  const resto = minutos % 60
  return resto === 0 ? `${horas}h` : `${horas}h${dois(resto)}min`
}
