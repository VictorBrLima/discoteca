// @vitest-environment node
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { descricaoDoArtistaNaBusca as emPortugues } from '../../src/dominio/descricaoDoArtista.ts'
import { DESCRICOES_PRONTAS } from '../../src/dominio/descricoesProntas.ts'

// A frase que a Discoteca não sabe traduzir fica escondida (decisão 0098).
it('nenhuma descrição do índice publicado aparece em inglês', () => {
  const { arquivo } = JSON.parse(
    readFileSync('src/api/indice-atual.json', 'utf8'),
  ) as { arquivo: string }
  const { artistas } = JSON.parse(
    readFileSync(`public/${arquivo}`, 'utf8'),
  ) as { artistas: { desambiguacao?: string }[] }
  const iguais = artistas.flatMap(({ desambiguacao: d }) =>
    d && emPortugues(d) === d && !Object.hasOwn(DESCRICOES_PRONTAS, d)
      ? [d]
      : [],
  )
  // Os gêneros e ofícios que o português escreve igual, e o que já veio nele.
  const EM_PORTUGUES = [
    'indie rock',
    'rapper',
    'ska punk',
    'dupla sertaneja',
    'brasileira',
  ]
  expect(iguais.filter((d) => !EM_PORTUGUES.includes(d.toLowerCase()))).toEqual(
    [],
  )
})
