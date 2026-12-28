// @vitest-environment node
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { descricaoDoArtistaNaBusca as emPortugues } from '../../src/dominio/descricaoDoArtista.ts'

// Com um índice refeito, a frase nova entra em descricoesProntas.ts ou, se
// for um nome que não se traduz, aqui.
it('nenhuma descrição do índice publicado fica em inglês', () => {
  const NOMES = [
    'BTS',
    'Cyrus',
    'Dallon Weekes',
    'Marcus Füreder',
    'The Beatles',
    'Vocaloid',
    'Willow Smith',
    'indie rock',
    'rapper',
    'ska punk',
  ]
  const { arquivo } = JSON.parse(
    readFileSync('src/api/indice-atual.json', 'utf8'),
  ) as { arquivo: string }
  const { artistas } = JSON.parse(
    readFileSync(`public/${arquivo}`, 'utf8'),
  ) as { artistas: { desambiguacao?: string }[] }
  const iguais = artistas.flatMap(({ desambiguacao: d }) =>
    d && emPortugues(d) === d ? [d] : [],
  )
  expect(iguais.filter((d) => !NOMES.includes(d))).toEqual([])
})
