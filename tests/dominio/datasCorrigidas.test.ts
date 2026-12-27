import { describe, expect, it } from 'vitest'
import { criarMusicBrainz } from '../../src/api/musicbrainz'
import type { Cliente } from '../../src/api/cliente'
import type { EdicaoMB } from '../../src/api/musicbrainz'
import { comDataCerta } from '../../src/dominio/datasCorrigidas'
import { discosDaDiscografia } from '../../src/dominio/discografia'
import { edicoesDoAlbum } from '../../src/dominio/edicoes'
import discografiaGravada from '../fixtures/musicbrainz/discografia-radiohead.json'

const THE_BENDS = 'b8048f24-c026-3398-b23a-b5e50716cbc7'

describe('datas corrigidas (decisão 0072)', () => {
  it('The Bends sai em 1995, e não na data da promocional (F14)', async () => {
    const gravado = discografiaGravada['release-groups'].find(
      (g) => g.id === THE_BENDS,
    )
    expect(gravado?.['first-release-date']).toBe('1994-11-29')

    const cliente = {
      obter: async () => ({
        dado: { ...discografiaGravada, 'release-group-count': 100 },
        vencido: false,
      }),
    } as unknown as Cliente
    const { dado } = await criarMusicBrainz(cliente).discografia('radiohead')
    const disco = discosDaDiscografia(dado.grupos).find(
      (d) => d.id === THE_BENDS,
    )
    expect(disco).toMatchObject({ data: '1995-03-13', ano: 1995 })
  })

  it('os outros álbuns ficam como vieram', () => {
    const grupo = { id: 'outro', 'first-release-date': '1997-05-21' }
    expect(comDataCerta(grupo)).toBe(grupo)
  })

  it('a edição original de The Bends é a britânica, com as 12 faixas do disco', () => {
    const edicao = (
      id: string,
      date: string,
      faixas: number,
      status = 'Official',
    ) =>
      ({
        id,
        title: 'The Bends',
        date,
        status,
        media: [{ format: 'CD', 'track-count': faixas }],
      }) as unknown as EdicaoMB
    const { original } = edicoesDoAlbum(
      [
        edicao('promocional', '1994-11-29', 14, 'Promotion'),
        edicao('sem-dia', '1995', 12),
        edicao('japonesa', '1995-03-08', 14),
        edicao('britanica', '1995-03-13', 12),
      ],
      comDataCerta({ id: THE_BENDS, 'first-release-date': '1994-11-29' })[
        'first-release-date'
      ],
    )
    expect(original?.edicao.id).toBe('britanica')
  })
})
