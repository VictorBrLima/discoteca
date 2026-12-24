import { describe, expect, it } from 'vitest'
import {
  AVISOS_GUARDADOS,
  avisosNaoVistos,
  hojeConfere,
  juntarAvisos,
  marcarVistos,
  textoDaNotificacao,
  textoDosNovos,
  type DiscoQueSaiu,
} from '../../src/dominio/avisos'

const AGORA = new Date('2026-12-23T15:00:00Z')
const HOJE = '2026-12-23'
const disco = (
  albumId: string,
  data: string,
  artista = 'Gal Costa',
): DiscoQueSaiu => ({
  albumId,
  titulo: `Disco ${albumId}`,
  artista,
  artistaId: `id-${artista}`,
  data,
})

describe('hojeConfere', () => {
  it('confere sem nada guardado e só depois de 6 horas', () => {
    expect(hojeConfere(undefined, AGORA)).toBe(true)
    const guardado = (horas: number) => ({
      conferidoEm: new Date(AGORA.getTime() - horas * 3_600_000).toISOString(),
      avisos: [],
    })
    expect(hojeConfere(guardado(5), AGORA)).toBe(false)
    expect(hojeConfere(guardado(6), AGORA)).toBe(true)
  })
})

describe('juntarAvisos', () => {
  it('avisa só dos discos dos últimos 14 dias, sem os do futuro', () => {
    const { guardar, novos } = juntarAvisos(
      undefined,
      [
        disco('a', '2026-12-20'),
        disco('velho', '2026-12-01'),
        disco('futuro', '2026-12-30'),
      ],
      HOJE,
      AGORA,
    )
    expect(novos.map((n) => n.albumId)).toEqual(['a'])
    expect(guardar.conferidoEm).toBe(AGORA.toISOString())
    expect(guardar.avisos[0]).toMatchObject({
      albumId: 'a',
      achadoEm: AGORA.toISOString(),
    })
  })

  it('não avisa de novo o que já foi avisado e guarda o mais novo primeiro', () => {
    const primeira = juntarAvisos(
      undefined,
      [disco('a', '2026-12-20')],
      HOJE,
      AGORA,
    )
    const segunda = juntarAvisos(
      primeira.guardar,
      [disco('a', '2026-12-20'), disco('b', '2026-12-22')],
      HOJE,
      AGORA,
    )
    expect(segunda.novos.map((n) => n.albumId)).toEqual(['b'])
    expect(segunda.guardar.avisos.map((a) => a.albumId)).toEqual(['b', 'a'])
  })

  it('guarda no máximo 30 avisos', () => {
    const muitos = Array.from({ length: 40 }, (_, i) =>
      disco(`d${i}`, `2026-12-${String(10 + (i % 13)).padStart(2, '0')}`),
    )
    expect(
      juntarAvisos(undefined, muitos, HOJE, AGORA).guardar.avisos,
    ).toHaveLength(AVISOS_GUARDADOS)
  })
})

describe('vistos', () => {
  it('marcar como visto tira os avisos da lista dos não vistos', () => {
    const { guardar } = juntarAvisos(
      undefined,
      [disco('a', '2026-12-20')],
      HOJE,
      AGORA,
    )
    expect(avisosNaoVistos(guardar)).toHaveLength(1)
    expect(avisosNaoVistos(marcarVistos(guardar, ['a'], AGORA))).toEqual([])
    expect(
      avisosNaoVistos(marcarVistos(guardar, ['outro'], AGORA)),
    ).toHaveLength(1)
    expect(avisosNaoVistos(undefined)).toEqual([])
  })
})

describe('textos', () => {
  it('a notificação de um disco e de vários', () => {
    const { novos } = juntarAvisos(
      undefined,
      [
        disco('a', '2026-12-20'),
        disco('b', '2026-12-21', 'Caetano Veloso'),
        disco('c', '2026-12-22', 'Marisa Monte'),
      ],
      HOJE,
      AGORA,
    )
    expect(textoDaNotificacao(novos.slice(0, 1))).toEqual({
      titulo: 'Disco novo de Gal Costa',
      corpo: 'Disco a',
    })
    expect(textoDaNotificacao(novos)).toEqual({
      titulo: '3 discos novos',
      corpo: 'Gal Costa, Caetano Veloso e mais 1',
    })
    expect(textoDosNovos(1)).toBe('1 disco novo')
    expect(textoDosNovos(3)).toBe('3 discos novos')
  })
})

describe('seguido novo', () => {
  it('um artista que a última conferência não viu pede outra antes das 6 horas', () => {
    const { guardar } = juntarAvisos(undefined, [], HOJE, AGORA, ['a'])
    expect(guardar.artistas).toEqual(['a'])
    expect(hojeConfere(guardar, AGORA, ['a'])).toBe(false)
    expect(hojeConfere(guardar, AGORA, ['a', 'b'])).toBe(true)
  })
})
