import { anoDe } from '../dominio/datas'
import type { EdicaoDoAlbum } from '../dominio/edicoes'

const ARTIGOS = {
  Remaster: 'o remaster',
  'Edição especial': 'uma edição especial',
  Reedição: 'uma reedição',
} as const

/** "O link abre o remaster de 2007." */
export function avisoDaEdicao({ edicao, marca }: EdicaoDoAlbum): string {
  const ano = anoDe(edicao.date)
  const qual = marca ? ARTIGOS[marca] : 'outra edição'
  return `O link abre ${qual}${ano === null ? '' : ` de ${ano}`}.`
}
