import { describe, expect, it } from 'vitest'
import { jornadaRecebidaDe } from '../../src/conta/supabaseJornadas'

const disco = { albumId: 'd1', titulo: 'Post', artista: 'Björk', ano: 1995 }
const outro = { ...disco, albumId: 'd2', titulo: 'Homogenic' }
const linha = (jornada: object) => ({
  codigo: 'c',
  autor: 'Bia',
  origem: null,
  temNotas: false,
  jornada: { nome: 'Björk', ordem: 'propria', ...jornada },
})

describe('jornadaRecebidaDe', () => {
  it('deixa de fora o disco torto e o repetido', () => {
    const recebida = jornadaRecebidaDe(
      linha({
        discos: [
          disco,
          null,
          { ...disco, titulo: 7, albumId: 'd3' },
          { ...disco, albumId: '../perfil' },
          disco,
          {
            ...outro,
            ano: 1990.5,
            artistaId: 'a/..',
            motivo: 3,
            data: 'ontem',
          },
        ],
      }),
    )
    expect(recebida?.jornada.discos).toEqual([
      { ...disco, artistaId: '' },
      { ...outro, artistaId: '', ano: null },
    ])
    expect(recebida?.origem).toBeUndefined()
  })

  it('sem dois discos ou sem nome, não é uma jornada', () => {
    expect(jornadaRecebidaDe(linha({ discos: [disco] }))).toBeNull()
    expect(jornadaRecebidaDe(linha({ nome: 3, discos: [disco, outro] }))).toBe(
      null,
    )
    expect(jornadaRecebidaDe({})).toBeNull()
  })
})
