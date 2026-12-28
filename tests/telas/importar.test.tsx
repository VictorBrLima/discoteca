import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import type { AlbumDaBuscaMB } from '../../src/api/musicbrainz'
import type { FontesDaBusca } from '../../src/componentes/busca/fontes'
import { BancoDoUsuario } from '../../src/dados/banco'
import { pararVinda } from '../../src/dados/trazerNotas'
import { criarRoteador } from '../../src/rotas'
import { irPara } from '../endereco'

const CABECALHO =
  'RYM Album, First Name,Last Name,First Name localized, Last Name localized,Title,Release_Date,Rating,Ownership,Purchase Date,Media Type,Review'
const linha = (
  artista: string,
  titulo: string,
  ano: number,
  nota: number,
  posse = 'n',
  resenha = '',
) =>
  `"1","","${artista}","","","${titulo}","${ano}","${nota}","${posse}","","","${resenha}"`

const grupo = (id: string, title: string, artista: string, data: string) =>
  ({
    id,
    title,
    score: 100,
    'primary-type': 'Album',
    'secondary-types': [],
    'first-release-date': data,
    'artist-credit': [
      { name: artista, artist: { id: artista, name: artista } },
    ],
  }) satisfies AlbumDaBuscaMB

const GRUPOS = [
  grupo('ok', 'OK Computer', 'Radiohead', '1997-05-21'),
  grupo('kid', 'Kid A', 'Radiohead', '2000-10-02'),
  grupo('w2019a', 'Weezer', 'Weezer', '2019-01-24'),
  grupo('w2019b', 'Weezer', 'Weezer', '2019-03-01'),
  grupo('untrue', 'Untrue', 'Burial', '2007-11-05'),
]

let banco: BancoDoUsuario
let albunsPorNome: ReturnType<typeof vi.fn>

beforeEach(() => {
  banco = new BancoDoUsuario(`teste-importar-${crypto.randomUUID()}`)
  albunsPorNome = vi.fn(async () => ({ grupos: GRUPOS, completo: true }))
})
afterEach(async () => {
  cleanup()
  pararVinda()
  await banco.delete()
})

async function abrirApp() {
  irPara('/importar')
  const nunca = () => new Promise(() => {})
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
      busca={
        {
          indice: {
            obter: async () => null,
            emAltaPorPais: nunca,
            paginaDoExplorar: nunca,
          },
          musicbrainz: new Proxy(
            { albunsPorNome },
            { get: (alvo, nome) => Reflect.get(alvo, nome) ?? nunca },
          ),
          wikidata: new Proxy({}, { get: () => nunca }),
          wikipedia: new Proxy({}, { get: () => nunca }),
          listenbrainz: new Proxy({}, { get: () => nunca }),
        } as unknown as FontesDaBusca
      }
    />,
  )
  await screen.findByRole('heading', { level: 1, name: 'Trazer as suas notas' })
  return userEvent.setup()
}

const escolher = (
  usuario: ReturnType<typeof userEvent.setup>,
  ...linhas: string[]
) =>
  usuario.upload(
    screen.getByLabelText('Arquivo com as notas'),
    new File([[CABECALHO, ...linhas].join('\n')], 'rym.csv', {
      type: 'text/csv',
    }),
  )

describe('Trazer as suas notas (decisão 0066)', () => {
  it('confere, grava só os marcados e desfaz', async () => {
    const usuario = await abrirApp()
    await escolher(
      usuario,
      linha('Radiohead', 'OK Computer', 1997, 9, 'n', 'Imenso.'),
      linha('Radiohead', 'Kid A', 2000, 8),
      linha('Weezer', 'Weezer', 2019, 4),
      linha('Burial', 'Untrue', 2007, 0, 'w'),
      linha('Ninguém', 'Nada', 2001, 5),
    )
    expect(
      await screen.findByRole('heading', { name: '4 discos para conferir' }),
    ).toBeInTheDocument()

    // Nada foi gravado antes de a pessoa confirmar.
    expect(await banco.escutas.count()).toBe(0)
    const caixa = (name: RegExp) => screen.getByRole('checkbox', { name })
    expect(caixa(/OK Computer/)).toBeChecked()
    expect(caixa(/Weezer/)).not.toBeChecked()
    expect(caixa(/Untrue/)).not.toBeChecked()
    expect(screen.getByText('1 disco que a Discoteca não achou')).toBeVisible()

    await usuario.click(caixa(/Kid A/))
    await usuario.click(caixa(/Untrue/))
    await usuario.click(screen.getByRole('button', { name: 'Trazer 2 discos' }))

    expect(
      await screen.findByRole('heading', {
        name: '1 disco entrou como ouvido e 1 no Quero ouvir.',
      }),
    ).toHaveFocus()
    expect(await banco.escutas.toArray()).toEqual([
      expect.objectContaining({
        albumId: 'ok',
        nota: 4.5,
        resenha: 'Imenso.',
        retrato: expect.objectContaining({ titulo: 'OK Computer', ano: 1997 }),
      }),
    ])
    expect((await banco.escutas.toArray())[0].data).toBeUndefined()
    expect((await banco.biblioteca.get('ok'))?.nota).toBe(4.5)
    expect((await banco.biblioteca.get('untrue'))?.situacao).toBe('quero-ouvir')

    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    await screen.findByRole('heading', { name: '4 discos para conferir' })
    expect(await banco.escutas.count()).toBe(0)
    expect(await banco.biblioteca.count()).toBe(0)
    expect(caixa(/Kid A/)).not.toBeChecked()
  })

  it('o que já tem escuta não aparece nem muda', async () => {
    const instante = '2026-12-10T12:00:00.000Z'
    await banco.escutas.add({
      id: 'e1',
      albumId: 'ok',
      data: '2026-12-10',
      nota: 2,
      retrato: {
        albumId: 'ok',
        titulo: 'OK Computer',
        artista: 'Radiohead',
        artistaId: 'Radiohead',
        ano: 1997,
        data: '1997-05-21',
      },
      criadoEm: instante,
      alteradoEm: instante,
    })
    const usuario = await abrirApp()
    await escolher(usuario, linha('Radiohead', 'OK Computer', 1997, 9))

    expect(
      await screen.findByRole('heading', {
        name: 'Nenhum disco novo para trazer',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('1 disco já estava aqui e não muda.'),
    ).toBeInTheDocument()
    expect((await banco.escutas.get('e1'))?.nota).toBe(2)
  })

  it('sem resposta do MusicBrainz, procura de novo só o que faltou', async () => {
    albunsPorNome.mockRejectedValueOnce(new Error('fora do ar'))
    const usuario = await abrirApp()
    await escolher(usuario, linha('Radiohead', 'Kid A', 2000, 8))

    const aviso = await screen.findByText(
      'A Discoteca não conseguiu procurar 1 disco.',
    )
    await usuario.click(
      within(aviso.parentElement!).getByRole('button', {
        name: 'Procurar de novo',
      }),
    )
    expect(await screen.findByRole('checkbox', { name: /Kid A/ })).toBeChecked()
    expect(albunsPorNome).toHaveBeenCalledTimes(2)
  })

  it('parar o Procurar de novo volta à conferência, com as marcas', async () => {
    const usuario = await abrirApp()
    // Nove discos: o segundo pedido, com o nono, não tem resposta.
    albunsPorNome
      .mockResolvedValueOnce({ grupos: GRUPOS, completo: true })
      .mockRejectedValueOnce(new Error('fora do ar'))
      .mockResolvedValueOnce({ grupos: [], completo: true })
    await escolher(
      usuario,
      linha('Radiohead', 'OK Computer', 1997, 9),
      linha('Weezer', 'Weezer', 2019, 4),
      ...Array.from({ length: 6 }, (_, i) =>
        linha('Ninguém', `N${i}`, 2001, 5),
      ),
      linha('Radiohead', 'Kid A', 2000, 8),
    )
    const weezer = await screen.findByRole('checkbox', { name: /Weezer/ })
    await usuario.click(weezer)
    albunsPorNome.mockImplementation(() => new Promise(() => {}))
    await usuario.click(
      screen.getByRole('button', { name: 'Procurar de novo' }),
    )
    await usuario.click(await screen.findByRole('button', { name: 'Parar' }))

    expect(
      await screen.findByRole('checkbox', { name: /Weezer/ }),
    ).toBeChecked()
  })

  it('duas linhas de anos diferentes no mesmo disco: nenhuma some', async () => {
    const usuario = await abrirApp()
    await escolher(
      usuario,
      linha('Radiohead', 'Kid A', 2000, 8),
      linha('Radiohead', 'Kid A', 2001, 6),
    )
    await screen.findByRole('heading', { name: '1 disco para conferir' })
    expect(screen.getByText('1 disco que a Discoteca não achou')).toBeVisible()
    await usuario.click(screen.getByRole('button', { name: 'Trazer 1 disco' }))
    await screen.findByRole('heading', { name: '1 disco entrou como ouvido.' })
    expect((await banco.biblioteca.get('kid'))?.nota).toBe(4)
  })

  it('um arquivo de outra coisa diz por quê, e parar volta ao começo', async () => {
    const usuario = await abrirApp()
    await usuario.upload(
      screen.getByLabelText('Arquivo com as notas'),
      new File(['a,b\n1,2'], 'x.csv', { type: 'text/csv' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Este arquivo não é do Rate Your Music nem do Last.fm.',
    )

    albunsPorNome.mockImplementation(() => new Promise(() => {}))
    await escolher(usuario, linha('Radiohead', 'Kid A', 2000, 8))
    expect(await screen.findByText('0 de 1 disco')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Parar' }))
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Escolher o arquivo' }),
      ).toBeInTheDocument(),
    )
  })
})
