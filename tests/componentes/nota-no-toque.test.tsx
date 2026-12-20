import { act, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ProvedorDeAvisos } from '../../src/componentes/ProvedorDeAvisos'
import { useNotaNoToque } from '../../src/componentes/useNotaNoToque'
import type { Nota } from '../../src/dados/banco'
import type { Desfazer } from '../../src/dados/registro'

type Salvar = (nota: Nota | undefined) => Promise<Desfazer>

/** O hook com a nota que o banco entregaria; `chegar` entrega outra. */
function montar(aoSalvar: Salvar, inicial?: Nota) {
  const { result, rerender } = renderHook(
    ({ nota }: { nota: Nota | undefined }) =>
      useNotaNoToque({
        albumId: 'a',
        titulo: 'OK Computer',
        nota,
        aoSalvar,
      }),
    { initialProps: { nota: inicial }, wrapper: ProvedorDeAvisos },
  )
  return {
    valor: () => result.current.valor,
    mudar: (nota: Nota) => act(() => result.current.mudar(nota)),
    comecarAMudar: (nota: Nota) => {
      let fim = Promise.resolve()
      act(() => {
        fim = result.current.mudar(nota)
      })
      return () => act(() => fim)
    },
    chegar: (nota: Nota | undefined) => rerender({ nota }),
  }
}

it('se o segundo toque falha, as estrelas ficam com a nota que o primeiro salvou', async () => {
  let recusar = (_erro: Error) => {}
  const aoSalvar = vi
    .fn<Salvar>()
    .mockResolvedValueOnce(async () => {})
    .mockReturnValueOnce(
      new Promise((_, rejeitar) => {
        recusar = rejeitar
      }),
    )
  const { valor, comecarAMudar, chegar } = montar(aoSalvar)

  const primeiro = comecarAMudar(4)
  const segundo = comecarAMudar(5)
  await primeiro()
  chegar(4)
  recusar(new Error('QuotaExceededError'))
  await segundo()

  expect(valor()).toBe(4)
})

it('Desfazer depois de a nota mudar por fora mostra a que ficou no banco', async () => {
  const usuario = userEvent.setup()
  const aoSalvar = vi
    .fn<Salvar>()
    // O primeiro não mexe mais na nota: ela já não é a que ele deu.
    .mockResolvedValueOnce(async () => {})
    .mockResolvedValueOnce(async () => chegar(5))
  const { valor, mudar, chegar } = montar(aoSalvar)

  await mudar(3)
  chegar(3)
  // Uma escuta salva pelo diálogo muda a nota no meio da série.
  chegar(5)
  await mudar(4)
  chegar(4)
  await usuario.click(await screen.findByRole('button', { name: 'Desfazer' }))

  await screen.findByText('Desfeito.')
  expect(valor()).toBe(5)
})
