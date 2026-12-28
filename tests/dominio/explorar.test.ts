import { describe, expect, it } from 'vitest'
import {
  emTrechos,
  generosNaPagina,
  haQuantosAnos,
  idDoGenero,
  lancadosNesteDia,
  type DiscoDoExplorar,
} from '../../src/dominio/explorar'

const disco = (
  id: string,
  data: string,
  generos: string[] = [],
): DiscoDoExplorar => ({
  id,
  titulo: id,
  artista: 'Alguém',
  artistaId: 'a',
  data,
  generos,
})

describe('páginas de gênero e de década (decisão 0067)', () => {
  it('o id do gênero cabe no endereço', () => {
    expect(['r&b', 'drum and bass', 'tropicália'].map(idDoGenero)).toEqual([
      'r-and-b',
      'drum-and-bass',
      'tropicalia',
    ])
  })

  it('os gêneros da página: os que se repetem, sem o dela', () => {
    const discos = [
      disco('1', '1970', ['rock', 'folk', 'jazz']),
      disco('2', '1970', ['rock', 'folk', 'jazz']),
      disco('3', '1970', ['rock', 'folk', 'blues']),
      disco('4', '1970', ['rock', 'folk', 'blues', 'jazz']),
    ]
    expect(generosNaPagina(discos, 'rock')).toEqual([
      { id: 'folk', discos: 4 },
      { id: 'jazz', discos: 3 },
    ])
  })

  it('separa por década ou por ano, na ordem que recebe', () => {
    const discos = [
      disco('1', '1969-09-26'),
      disco('2', '1970'),
      disco('3', '1973-03'),
    ]
    const resumo = (por: 'decada' | 'ano') =>
      emTrechos(discos, por).map((t) => [t.inicio, t.discos.length])
    expect(resumo('decada')).toEqual([
      [1960, 1],
      [1970, 2],
    ])
    expect(resumo('ano')).toEqual([
      [1969, 1],
      [1970, 1],
      [1973, 1],
    ])
  })

  it('neste dia: o mesmo dia e mês, só de outros anos', () => {
    const discos = [
      disco('sim', '1973-12-26'),
      disco('outro dia', '1973-12-25'),
      disco('só o mês', '1973-12'),
      disco('hoje', '2026-12-26'),
    ]
    expect(lancadosNesteDia(discos, '2026-12-26').map((d) => d.id)).toEqual([
      'sim',
    ])
    expect(haQuantosAnos('1973-12-26', '2026-12-26')).toBe('há 53 anos')
    expect(haQuantosAnos('2025-12-26', '2026-12-26')).toBe('há 1 ano')
  })
})
