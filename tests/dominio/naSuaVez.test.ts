import { describe, expect, it } from 'vitest'
import { naSuaVez } from '../../src/dominio/naSuaVez'
import { retratoDoDisco } from '../../src/dominio/registro'

const caminho = (nome: string, disco: string | null, mexidaEm: string) => ({
  nome,
  mexidaEm,
  proximo:
    disco === null
      ? null
      : retratoDoDisco({ id: disco, titulo: disco }, 'A', 'a'),
})
const textos = (...entrada: Parameters<typeof naSuaVez>) =>
  naSuaVez(...entrada).map((d) => `${d.retrato.albumId}: ${d.motivo}`)
const jornadas = (n: number) =>
  Array.from({ length: n }, (_, i) =>
    caminho(`J${i}`, `d${i}`, `2026-01-0${9 - i}`),
  )

describe('os discos na vez de registrar', () => {
  it('traz as jornadas antes das trilhas, a mexida por último primeiro', () => {
    expect(
      textos(
        [
          caminho('Björk', 'Post', '2026-01-01'),
          caminho('Radiohead', 'Kid A', '2026-01-02'),
        ],
        [caminho('MPB', 'Tropicália', '2026-01-03')],
      ),
    ).toEqual([
      'Kid A: Próximo da jornada · Radiohead',
      'Post: Próximo da jornada · Björk',
      'Tropicália: Trilha · MPB',
    ])
  })

  it('não repete o disco nem mostra o que já acabou', () => {
    expect(
      textos(
        [
          caminho('Radiohead', 'Kid A', '2026-01-02'),
          caminho('Björk', null, '2026-01-01'),
        ],
        [caminho('Rock', 'Kid A', '2026-01-03')],
      ),
    ).toEqual(['Kid A: Próximo da jornada · Radiohead'])
  })

  it('mostra até quatro, com lugar para uma trilha', () => {
    const trilha = [caminho('MPB', 'Tropicália', '2026-01-03')]
    expect(textos(jornadas(5), trilha)).toHaveLength(4)
    expect(textos(jornadas(5), trilha).at(-1)).toBe('Tropicália: Trilha · MPB')
    expect(textos(jornadas(5), [])).toHaveLength(4)
  })
})
