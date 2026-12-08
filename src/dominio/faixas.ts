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
      faixas: [...midia.tracks]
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
}
