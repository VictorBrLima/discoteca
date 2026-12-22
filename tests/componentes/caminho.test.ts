import { describe, expect, it } from 'vitest'
import { avancar, type Caminho } from '../../src/componentes/caminho'

const inicio: Caminho = { chaves: ['a'], posicao: 0 }

describe('avancar (caminho percorrido, para o Voltar)', () => {
  it('PUSH acrescenta a tela e anda para ela', () => {
    expect(avancar(inicio, 'b', 'PUSH')).toEqual({
      chaves: ['a', 'b'],
      posicao: 1,
    })
  })

  it('PUSH depois de voltar corta o que estava à frente, como o navegador', () => {
    const caminho = { chaves: ['a', 'b', 'c'], posicao: 1 }
    expect(avancar(caminho, 'd', 'PUSH')).toEqual({
      chaves: ['a', 'b', 'd'],
      posicao: 2,
    })
  })

  it('REPLACE troca a tela atual sem mudar a anterior (abas do Artista)', () => {
    const caminho = { chaves: ['a', 'b'], posicao: 1 }
    expect(avancar(caminho, 'b2', 'REPLACE')).toEqual({
      chaves: ['a', 'b2'],
      posicao: 1,
    })
  })

  it('POP anda até a tela conhecida, para trás ou para a frente', () => {
    const caminho = { chaves: ['a', 'b', 'c'], posicao: 2 }
    expect(avancar(caminho, 'a', 'POP')).toEqual({ ...caminho, posicao: 0 })
    expect(avancar({ ...caminho, posicao: 0 }, 'b', 'POP')).toEqual({
      ...caminho,
      posicao: 1,
    })
  })

  it('POP para uma tela de antes do app abrir recomeça o caminho', () => {
    const caminho = { chaves: ['a', 'b'], posicao: 0 }
    expect(avancar(caminho, 'x', 'POP')).toEqual({ chaves: ['x'], posicao: 0 })
  })
})
