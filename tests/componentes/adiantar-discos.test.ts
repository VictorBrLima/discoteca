import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import type { EdicaoMB } from '../../src/api/musicbrainz'
import { adiantarDiscos } from '../../src/componentes/useAdiantarDiscos'
import edicoesOkComputer from '../fixtures/musicbrainz/edicoes-ok-computer.json'

const edicoes = edicoesOkComputer.releases as EdicaoMB[]

function musicbrainzFalso() {
  return {
    edicoes: vi.fn((_id: string) =>
      Promise.resolve({ dado: edicoes, vencido: false }),
    ),
    faixas: vi.fn((id: string) =>
      Promise.resolve({ dado: { id, title: '', media: [] }, vencido: false }),
    ),
  }
}

describe('adiantar os discos da tela (0055)', () => {
  it('pede as edições e as faixas da original, com prioridade ociosa', async () => {
    const mb = musicbrainzFalso()
    const { signal } = new AbortController()
    await adiantarDiscos(
      new QueryClient(),
      mb,
      [{ id: 'd1', data: '1997-05-21' }],
      signal,
    )

    const opcoes = { prioridade: 'ociosa' }
    expect(mb.edicoes).toHaveBeenCalledExactlyOnceWith('d1', opcoes)
    expect(mb.faixas).toHaveBeenCalledExactlyOnceWith(
      expect.any(String),
      opcoes,
    )
  })

  it('para quando a tela fecha', async () => {
    const mb = musicbrainzFalso()
    const cancelamento = new AbortController()
    mb.faixas.mockImplementation((id) => {
      cancelamento.abort()
      return Promise.resolve({
        dado: { id, title: '', media: [] },
        vencido: false,
      })
    })
    await expect(
      adiantarDiscos(
        new QueryClient(),
        mb,
        [{ id: 'd1' }, { id: 'd2' }],
        cancelamento.signal,
      ),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect(mb.edicoes).toHaveBeenCalledTimes(1)
  })
})
