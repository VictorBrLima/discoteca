// O estudo do disco (fase-1.md, Estudo do disco; decisão 0028): o artigo da
// Wikipedia organizado em contexto, gravação, recepção e legado, com o resto
// em "Mais".

import { lerArtigo, type Secao } from './artigo'
import { normalizar } from './texto'

export type IdDaParte = 'contexto' | 'gravacao' | 'recepcao' | 'legado' | 'mais'

export interface ParteDoEstudo {
  id: IdDaParte
  nome: string
  /** As seções do artigo que caíram nesta parte, com as subseções. */
  secoes: Secao[]
}

export interface Estudo {
  introducao: string[]
  /** Só as partes com texto, na ordem do estudo. */
  partes: ParteDoEstudo[]
}

/** Começos de título, em português e em inglês, já normalizados. */
const PARTES: Array<{ id: IdDaParte; nome: string; titulos: string[] }> = [
  {
    id: 'contexto',
    nome: 'Contexto',
    titulos: [
      'antecedentes',
      'contexto',
      'historico',
      'historia',
      'concepcao',
      'background',
      'history',
      'conception',
    ],
  },
  {
    id: 'gravacao',
    nome: 'Gravação',
    titulos: [
      'gravacao',
      'producao',
      'composicao',
      'recording',
      'production',
      'composition',
      'writing',
    ],
  },
  {
    id: 'recepcao',
    nome: 'Recepção',
    titulos: [
      'recepcao',
      'lancamento',
      'reception',
      'critical reception',
      'release',
    ],
  },
  {
    id: 'legado',
    nome: 'Legado',
    titulos: [
      'legado',
      'impacto',
      'influencia',
      'legacy',
      'impact',
      'influence',
    ],
  },
  { id: 'mais', nome: 'Mais', titulos: [''] },
]

/** Listas, tabelas e aparato: não são estudo. */
const FORA = [
  'lista de faixas',
  'alinhamento',
  'track listing',
  'creditos',
  'ficha tecnica',
  'pessoal',
  'personnel',
  'credits',
  'paradas',
  'desempenho nas paradas',
  'charts',
  'posicoes',
  'tabelas',
  'certificac',
  'certification',
  'historico de lancamento',
  'release history',
  'referencias',
  'references',
  'notas',
  'notes',
  'footnotes',
  'citations',
  'bibliografia',
  'bibliography',
  'leitura adicional',
  'further reading',
  'ligacoes externas',
  'external links',
  'ver tambem',
  'see also',
]
/** Só o título inteiro: "Faixas 1–6" é uma parte da análise das músicas. */
const FORA_EXATO = new Set(['faixas', 'tracks', 'fontes', 'sources'])

function fica(titulo: string): boolean {
  const t = normalizar(titulo)
  return !FORA_EXATO.has(t) && !FORA.some((comeco) => t.startsWith(comeco))
}

export function estudoDoTexto(texto: string): Estudo {
  const { introducao, secoes } = lerArtigo(texto, fica)
  const porParte = new Map(PARTES.map(({ id }) => [id, [] as Secao[]]))
  let atual = porParte.get('mais')!
  for (const secao of secoes) {
    // A subseção acompanha a seção em que está.
    if (secao.nivel <= 2) {
      const titulo = normalizar(secao.titulo)
      const parte = PARTES.find((p) =>
        p.titulos.some((comeco) => titulo.startsWith(comeco)),
      )!
      atual = porParte.get(parte.id)!
    }
    atual.push(secao)
  }
  return {
    introducao,
    partes: PARTES.flatMap(({ id, nome }) => {
      const daParte = porParte.get(id)!
      return daParte.length > 0 ? [{ id, nome, secoes: daParte }] : []
    }),
  }
}

/** O primeiro parágrafo de uma parte; undefined sem a parte. */
export function comecoDaParte(
  estudo: Estudo,
  id: IdDaParte,
): string | undefined {
  return estudo.partes
    .find((parte) => parte.id === id)
    ?.secoes.find((secao) => secao.paragrafos.length > 0)?.paragrafos[0]
}

/** O contexto do bloco "Na época": o da parte ou, sem ela, o do artigo. */
export function contextoDoEstudo(estudo: Estudo): string | undefined {
  return comecoDaParte(estudo, 'contexto') ?? estudo.introducao[0]
}
