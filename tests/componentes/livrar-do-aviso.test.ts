import { describe, expect, it } from 'vitest'
import { quantoRolar } from '../../src/componentes/useLivrarDoAviso'

describe('quantoRolar (decisão 0083)', () => {
  // Medido em 390 × 844, ao salvar uma reescuta do alto do álbum.
  it('rola até Sua nota ficar inteira acima do aviso', () => {
    const suaNota = { top: 727, bottom: 850 }
    const aviso = { top: 660, bottom: 768 }
    const rolagem = quantoRolar(suaNota, aviso)
    expect(suaNota.bottom - rolagem).toBeLessThan(aviso.top)
  })

  it('não rola quando o aviso não cobre nada', () => {
    const aviso = { top: 660, bottom: 768 }
    expect(quantoRolar({ top: 283, bottom: 406 }, aviso)).toBe(0)
    expect(quantoRolar({ top: 800, bottom: 920 }, aviso)).toBe(0)
  })
})
