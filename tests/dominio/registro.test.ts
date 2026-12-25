import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { Escuta, RetratoDeAlbum } from '../../src/dados/banco'
import {
  diaValido,
  escutaAtualizaSuaNota,
  escutaMaisRecente,
  escutasEmOrdem,
  hojeLocal,
  notaMedia,
  notaGuardadaValida,
  notaValida,
  resenhaValida,
  situacaoDoAlbum,
  textoDaNota,
  retratoDoDisco,
} from '../../src/dominio/registro'
import { gruposDaRadiohead } from '../fixtures/musicbrainz/discografia-radiohead-completa'

// O retrato vem da discografia gravada da Radiohead.
const okComputer = gruposDaRadiohead.find((g) => g.title === 'OK Computer')!
const RETRATO: RetratoDeAlbum = {
  albumId: okComputer.id,
  titulo: okComputer.title,
  artista: 'Radiohead',
  artistaId: 'a74b1b7f-71a5-4011-9441-d0b5e4122711',
  ano: 1997,
}

function escuta(
  id: string,
  data: string,
  criadoEm: string,
  nota?: number,
): Escuta {
  return {
    id,
    albumId: RETRATO.albumId,
    data,
    ...(nota === undefined ? {} : { nota }),
    retrato: RETRATO,
    criadoEm,
    alteradoEm: criadoEm,
  }
}

describe('retratoDoDisco', () => {
  it('guarda a data como veio, além do ano (decisão 0025)', () => {
    const retrato = (data?: string | null) =>
      retratoDoDisco({ id: 'kid-a', titulo: 'Kid A', data }, 'Radiohead', 'r')
    expect(retrato('2000-10-02')).toEqual({
      albumId: 'kid-a',
      titulo: 'Kid A',
      artista: 'Radiohead',
      artistaId: 'r',
      ano: 2000,
      data: '2000-10-02',
    })
    expect(retrato('2000')).toMatchObject({ ano: 2000, data: '2000' })
    expect(retrato()).toMatchObject({ ano: null, data: null })
  })
})

describe('situacaoDoAlbum', () => {
  it('com escuta, é Ouvido, vencendo Quero ouvir, Ouvindo e Abandonado', () => {
    expect(situacaoDoAlbum('quero-ouvir', 1)).toBe('ouvido')
    expect(situacaoDoAlbum('ouvindo', 2)).toBe('ouvido')
    expect(situacaoDoAlbum('abandonado', 1)).toBe('ouvido')
    expect(situacaoDoAlbum(undefined, 1)).toBe('ouvido')
  })

  it('sem escuta, volta a situação guardada, ou nenhuma', () => {
    expect(situacaoDoAlbum('ouvindo', 0)).toBe('ouvindo')
    expect(situacaoDoAlbum('abandonado', 0)).toBe('abandonado')
    expect(situacaoDoAlbum(undefined, 0)).toBeUndefined()
  })
})

describe('notaValida', () => {
  it('aceita os dez valores de 0,5 a 5 em meias estrelas', () => {
    const validas = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]
    expect(validas.every((n) => notaValida(n))).toBe(true)
  })

  it('recusa fora da escala, fora do passo de 0,5 e o que não é número', () => {
    for (const n of [-0.5, 0, 5.5, 3.2, 4.25, Number.NaN, Infinity, '4', null])
      expect(notaValida(n)).toBe(false)
  })

  it('o 0 de antes vale só como nota guardada', () => {
    expect(notaGuardadaValida(0)).toBe(true)
    expect(notaGuardadaValida(4.5)).toBe(true)
    expect(notaGuardadaValida(-0.5)).toBe(false)
  })
})

describe('hojeLocal', () => {
  // O CI roda em UTC, onde o erro não aparece: o teste fixa um fuso a oeste.
  beforeAll(() => {
    vi.stubEnv('TZ', 'America/Sao_Paulo')
  })
  afterAll(() => {
    vi.unstubAllEnvs()
  })

  it('é o dia do relógio do aparelho, não o do UTC', () => {
    // 23h30 em São Paulo já é o dia seguinte em UTC.
    expect(hojeLocal(new Date(2026, 11, 17, 23, 30))).toBe('2026-12-17')
    expect(hojeLocal(new Date(2026, 0, 5, 0, 5))).toBe('2026-01-05')
  })
})

describe('diaValido', () => {
  const hoje = '2026-12-17'

  it('aceita hoje, ontem e um dia de anos atrás', () => {
    expect(diaValido('2026-12-17', hoje)).toBe(true)
    expect(diaValido('2026-12-16', hoje)).toBe(true)
    expect(diaValido('1997-06-16', hoje)).toBe(true)
  })

  it('recusa o futuro, dias que não existem e outros formatos', () => {
    for (const dia of [
      '2026-12-18',
      '2027-01-01',
      '2026-02-30',
      '2026-13-01',
      '17/12/2026',
      '2026-12-17T10:00',
      '',
    ])
      expect(diaValido(dia, hoje)).toBe(false)
  })
})

describe('resenhaValida', () => {
  it('aceita até 280 caracteres, contando cada emoji como um', () => {
    expect(resenhaValida('a'.repeat(280))).toBe(true)
    expect(resenhaValida('🎸'.repeat(280))).toBe(true)
    expect(resenhaValida('')).toBe(true)
  })

  it('recusa a partir de 281', () => {
    expect(resenhaValida('a'.repeat(281))).toBe(false)
    expect(resenhaValida('🎸'.repeat(281))).toBe(false)
  })
})

describe('escutaMaisRecente', () => {
  it('é a de data mais nova, mesmo criada antes', () => {
    const antiga = escuta('e1', '2026-12-01', '2026-12-17T10:00:00.000Z')
    const nova = escuta('e2', '2026-12-10', '2026-12-11T10:00:00.000Z')

    expect(escutaMaisRecente([antiga, nova])?.id).toBe('e2')
    expect(escutaMaisRecente([nova, antiga])?.id).toBe('e2')
  })

  it('no mesmo dia, desempata pela criação', () => {
    const primeira = escuta('e1', '2026-12-17', '2026-12-17T09:00:00.000Z')
    const segunda = escuta('e2', '2026-12-17', '2026-12-17T21:00:00.000Z')

    expect(escutaMaisRecente([segunda, primeira])?.id).toBe('e2')
  })

  it('sem escutas, não há', () => {
    expect(escutaMaisRecente([])).toBeUndefined()
  })
})

describe('escutasEmOrdem', () => {
  it('a mais recente primeiro, sem mudar a lista recebida', () => {
    const lista = [
      escuta('e1', '2026-12-01', '2026-12-17T10:00:00.000Z'),
      escuta('e2', '2026-12-17', '2026-12-17T09:00:00.000Z'),
      escuta('e3', '2026-12-17', '2026-12-17T21:00:00.000Z'),
    ]
    expect(escutasEmOrdem(lista).map((e) => e.id)).toEqual(['e3', 'e2', 'e1'])
    expect(lista[0].id).toBe('e1')
  })
})

describe('escutaAtualizaSuaNota', () => {
  const ontem = escuta('e1', '2026-12-16', '2026-12-16T10:00:00.000Z', 3)

  it('a escuta mais recente com nota atualiza Sua nota', () => {
    const hoje = escuta('e2', '2026-12-17', '2026-12-17T10:00:00.000Z', 4.5)

    expect(escutaAtualizaSuaNota([ontem, hoje], hoje)).toBe(true)
  })

  it('zero também atualiza: é nota', () => {
    const hoje = escuta('e2', '2026-12-17', '2026-12-17T10:00:00.000Z', 0)

    expect(escutaAtualizaSuaNota([ontem, hoje], hoje)).toBe(true)
  })

  it('escuta sem nota não muda Sua nota', () => {
    const hoje = escuta('e2', '2026-12-17', '2026-12-17T10:00:00.000Z')

    expect(escutaAtualizaSuaNota([ontem, hoje], hoje)).toBe(false)
  })

  it('uma escuta antiga registrada agora não muda Sua nota', () => {
    const doAnoPassado = escuta(
      'e2',
      '2025-06-01',
      '2026-12-17T10:00:00.000Z',
      1,
    )

    expect(escutaAtualizaSuaNota([ontem, doAnoPassado], doAnoPassado)).toBe(
      false,
    )
  })
})

describe('notaMedia', () => {
  it('é a média com uma casa, contando o zero', () => {
    expect(notaMedia([4.5, 4, 5])).toBe(4.5)
    expect(notaMedia([5, 0])).toBe(2.5)
    expect(notaMedia([4, 4.5, 3.5, 5, 3])).toBe(4)
    expect(notaMedia([4.5, 4.5, 4])).toBe(4.3)
  })

  it('sem notas, não há média', () => {
    expect(notaMedia([])).toBeNull()
  })
})

describe('textoDaNota', () => {
  it('usa vírgula decimal e mostra o inteiro sem casa', () => {
    expect(textoDaNota(3.5)).toBe('3,5')
    expect(textoDaNota(4.3)).toBe('4,3')
    expect(textoDaNota(4)).toBe('4')
    expect(textoDaNota(0)).toBe('0')
  })
})
