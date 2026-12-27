import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ErroApi } from '../../src/api/erros'
import { AvisoErro } from '../../src/componentes/AvisoErro'

describe('aviso de erro (história 89)', () => {
  it('com dado salvo, a mensagem aparece numa faixa no topo, sem tirar o conteúdo', () => {
    render(
      <>
        <AvisoErro
          erro={new ErroApi('sem-rede', 'MusicBrainz')}
          temDado
          aoTentarDeNovo={() => {}}
        />
        <p>Discografia salva</p>
      </>,
    )

    expect(screen.getByRole('status')).toHaveTextContent(
      'Sem internet. Mostrando o que já estava salvo.',
    )
    expect(screen.getByText('Discografia salva')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Tentar de novo' }),
    ).not.toBeInTheDocument()
  })

  it('sem nada salvo, a mensagem ocupa o lugar do conteúdo, com Tentar de novo', async () => {
    const usuario = userEvent.setup()
    const aoTentarDeNovo = vi.fn()
    render(
      <AvisoErro
        erro={new ErroApi('fora', 'MusicBrainz', 503)}
        temDado={false}
        aoTentarDeNovo={aoTentarDeNovo}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'A Discoteca não conseguiu acessar estas informações. Tente de novo em alguns minutos.',
    )
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(aoTentarDeNovo).toHaveBeenCalledTimes(1)
  })

  it('limite de consultas pede para aguardar', () => {
    render(
      <AvisoErro
        erro={new ErroApi('limite', 'ListenBrainz', 429)}
        temDado={false}
        aoTentarDeNovo={() => {}}
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Muitos pedidos seguidos. Aguarde alguns segundos.',
    )
  })

  it('sem internet e sem nada salvo, não promete mostrar o que estava salvo', () => {
    render(
      <AvisoErro
        erro={new ErroApi('sem-rede', 'Wikipedia')}
        temDado={false}
        aoTentarDeNovo={() => {}}
      />,
    )
    const alerta = screen.getByRole('alert')
    expect(alerta).toHaveTextContent('Sem internet.')
    expect(alerta).toHaveTextContent(
      'Este conteúdo ainda não foi salvo neste aparelho.',
    )
    expect(alerta).not.toHaveTextContent('Mostrando o que já estava salvo')
  })
})
