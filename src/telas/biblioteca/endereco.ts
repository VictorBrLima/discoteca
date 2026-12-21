// Os filtros e a ordem no endereço (decisão 0026):
// #/biblioteca?situacao=ouvido&favoritos=sim&ordem=nota. O que está no padrão
// fica de fora, e um valor desconhecido vale o padrão.

import {
  SITUACOES,
  type FiltroDaBiblioteca,
  type OrdemDaBiblioteca,
} from '../../dominio/biblioteca'

export interface EscolhasDaBiblioteca extends FiltroDaBiblioteca {
  ordem: OrdemDaBiblioteca
}

/** As ordens, como o seletor as mostra; a primeira é a inicial. */
export const ORDENS: readonly { ordem: OrdemDaBiblioteca; nome: string }[] = [
  { ordem: 'escuta', nome: 'Última escuta' },
  { ordem: 'nota', nome: 'Sua nota' },
  { ordem: 'artista', nome: 'Artista' },
  { ordem: 'ano', nome: 'Ano de lançamento' },
]

export function lerEscolhas(parametros: URLSearchParams): EscolhasDaBiblioteca {
  const situacao = parametros.get('situacao')
  const ordem = parametros.get('ordem')
  return {
    situacao: SITUACOES.find((s) => s === situacao),
    soFavoritos: parametros.get('favoritos') === 'sim',
    ordem: ORDENS.find((o) => o.ordem === ordem)?.ordem ?? 'escuta',
  }
}

export function escreverEscolhas({
  situacao,
  soFavoritos,
  ordem,
}: EscolhasDaBiblioteca): URLSearchParams {
  const parametros = new URLSearchParams()
  if (situacao) parametros.set('situacao', situacao)
  if (soFavoritos) parametros.set('favoritos', 'sim')
  if (ordem !== 'escuta') parametros.set('ordem', ordem)
  return parametros
}
