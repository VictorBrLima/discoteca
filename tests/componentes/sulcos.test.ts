import { describe, expect, it } from 'vitest'
import { agruparSulcos, type EstadoNaJornada } from '../../src/dominio/jornada'

const varios = (n: number, estado: EstadoNaJornada) =>
  Array<EstadoNaJornada>(n).fill(estado)

describe('agruparSulcos: um anel por disco, ou por grupo quando não cabem', () => {
  it('cabendo, cada disco tem o seu anel, na ordem', () => {
    const estados: EstadoNaJornada[] = [
      'ouvido',
      'abandonado',
      'ouvido',
      'atual',
      'falta',
    ]
    expect(agruparSulcos(estados, 20)).toEqual(estados)
  })

  it('não cabendo, o número de anéis é o máximo e o atual nunca some', () => {
    const estados = [
      ...varios(50, 'ouvido'),
      'atual' as const,
      ...varios(49, 'falta'),
    ]
    const aneis = agruparSulcos(estados, 10)
    expect(aneis).toEqual([
      ...varios(5, 'ouvido'),
      'atual',
      ...varios(4, 'falta'),
    ])
  })

  it('um grupo é ouvido quando mais da metade dele foi ouvida', () => {
    const estados: EstadoNaJornada[] = [
      'ouvido',
      'ouvido',
      'falta',
      'ouvido',
      'falta',
      'falta',
    ]
    expect(agruparSulcos(estados, 2)).toEqual(['ouvido', 'falta'])
  })
})
