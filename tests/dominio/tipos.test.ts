import { describe, expect, it } from 'vitest'
import { gruposDaRadiohead } from '../fixtures/musicbrainz/discografia-radiohead-completa'
import { estaNoModo, tipoDeLancamento } from '../../src/dominio/tipos'

const grupo = (primario: string | null, ...secundarios: string[]) => ({
  'primary-type': primario,
  'secondary-types': secundarios,
})

const doRadiohead = (titulo: string) => {
  const achado = gruposDaRadiohead.find((g) => g.title === titulo)
  if (!achado) throw new Error(`"${titulo}" não está no fixture`)
  return achado
}

describe('tipoDeLancamento (história 22)', () => {
  it('sem tipo secundário, segue o primário', () => {
    expect(tipoDeLancamento(grupo('Album'))).toBe('estudio')
    expect(tipoDeLancamento(grupo('EP'))).toBe('ep')
    expect(tipoDeLancamento(grupo('Single'))).toBe('single')
    expect(tipoDeLancamento(grupo('Broadcast'))).toBe('outros')
    expect(tipoDeLancamento(grupo(null))).toBe('outros')
    expect(tipoDeLancamento({})).toBe('outros')
  })

  it('o tipo secundário vence o primário', () => {
    expect(tipoDeLancamento(doRadiohead('Hail to the Thief'))).toBe('estudio')
    expect(
      tipoDeLancamento(doRadiohead('27 5 94: The Astoria London Live')),
    ).toBe('ao-vivo')
    expect(tipoDeLancamento(doRadiohead('The Best Of'))).toBe('coletanea')
    expect(tipoDeLancamento(grupo('Album', 'Soundtrack'))).toBe('trilha')
    expect(
      tipoDeLancamento(doRadiohead('Greenhouse Effect vs. Radiohead')),
    ).toBe('remix')
    expect(tipoDeLancamento(grupo('Album', 'DJ-mix'))).toBe('remix')
    expect(tipoDeLancamento(grupo('EP', 'Demo'))).toBe('demo')
  })

  it('entre secundários, vale a ordem Live, Compilation, Soundtrack, Remix/DJ-mix, Demo', () => {
    expect(tipoDeLancamento(grupo('Album', 'Compilation', 'Live'))).toBe(
      'ao-vivo',
    )
    expect(tipoDeLancamento(doRadiohead('TKOL RMX 1 2 3 4 5 6 7'))).toBe(
      'coletanea',
    )
    expect(tipoDeLancamento(doRadiohead('MINIDISCS [HACKED]'))).toBe(
      'coletanea',
    )
    expect(tipoDeLancamento(grupo('Album', 'Soundtrack', 'Live'))).toBe(
      'ao-vivo',
    )
    expect(tipoDeLancamento(grupo('Album', 'Demo', 'Remix'))).toBe('remix')
  })

  it('Mixtape/Street, Interview e Spokenword viram outros', () => {
    expect(tipoDeLancamento(doRadiohead('The Interview'))).toBe('outros')
    expect(tipoDeLancamento(grupo('Album', 'Mixtape/Street'))).toBe('outros')
    expect(tipoDeLancamento(grupo('Album', 'Spokenword'))).toBe('outros')
  })
})

describe('estaNoModo (história 26)', () => {
  const todos = [
    'estudio',
    'ep',
    'single',
    'ao-vivo',
    'coletanea',
    'trilha',
    'remix',
    'demo',
    'outros',
  ] as const
  const doModo = (modo: Parameters<typeof estaNoModo>[1]) =>
    todos.filter((tipo) => estaNoModo(tipo, modo))

  it('Essencial: só estúdio', () => {
    expect(doModo('essencial')).toEqual(['estudio'])
  })

  it('Completo: estúdio, EP e single', () => {
    expect(doModo('completo')).toEqual(['estudio', 'ep', 'single'])
  })

  it('Arqueólogo: também ao vivo, remix e demo; nunca coletânea nem trilha', () => {
    expect(doModo('arqueologo')).toEqual([
      'estudio',
      'ep',
      'single',
      'ao-vivo',
      'remix',
      'demo',
    ])
  })
})
