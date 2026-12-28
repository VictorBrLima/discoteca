import { describe, expect, it } from 'vitest'
import {
  casarDisco,
  discosDoTexto,
  prepararConsulta,
} from '../../src/dominio/busca'
import { normalizar } from '../../src/dominio/texto'

const casar = (texto: string, nome: string, artista: string) =>
  casarDisco(prepararConsulta(texto)!, {
    nome,
    nomeSemAcentos: normalizar(nome),
    artista,
  })

describe('o texto é o nome de um disco (0078)', () => {
  it.each([
    ['No na orelha', 'Nó na orelha', 'Criolo'],
    ['nó na ore', 'Nó na orelha', 'Criolo'],
    ['dark side of', 'The Dark Side of the Moon', 'Pink Floyd'],
    ['no na orelha criolo', 'Nó na orelha', 'Criolo'],
    ['michael jackson bad', 'Bad', 'Michael Jackson'],
    ['nevermind', 'Nevermind', 'Nirvana'],
    ['÷', '÷', 'Ed Sheeran'],
  ])('“%s” é o disco “%s”, de %s', (texto, nome, artista) => {
    expect(casar(texto, nome, artista)).not.toBeNull()
  })

  it.each([
    ['black', 'Back to Black', 'Amy Winehouse'],
    ['in the', 'In the Court of the Crimson King', 'King Crimson'],
    ['michael jackson', 'Bad', 'Michael Jackson'],
    ['bad bunny', 'Bad', 'Michael Jackson'],
  ])('“%s” não é o disco “%s”, de %s', (texto, nome, artista) => {
    expect(casar(texto, nome, artista)).toBeNull()
  })

  it('escolhe até três discos, o de título igual primeiro', () => {
    const nomes = [
      'Nó na orelha 2',
      'Outro',
      'Nó na orelha',
      'Nó na orelha 3',
      'Nó na orelha 4',
    ]
    expect(
      discosDoTexto(prepararConsulta('nó na orelha')!, nomes, (nome) => ({
        nome,
      })),
    ).toEqual(['Nó na orelha', 'Nó na orelha 2', 'Nó na orelha 3'])
  })

  it('o título igual vale mais que o trecho', () => {
    expect(casar('nó na orelha', 'Nó na orelha', 'Criolo')).toBeLessThan(
      casar('nó na orelha', 'Nó na orelha ao vivo', 'Criolo')!,
    )
  })
})
