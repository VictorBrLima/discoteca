import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { Fila } from '../../src/api/fila'
import { criarIndice } from '../../src/api/indice'
import { criarListenBrainz } from '../../src/api/listenbrainz'
import { criarMusicBrainz } from '../../src/api/musicbrainz'
import { criarWikidata } from '../../src/api/wikidata'
import { criarWikipedia } from '../../src/api/wikipedia'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRegistro, type Registro } from '../../src/dados/registro'
import { criarRoteador } from '../../src/rotas'
import { TRILHAS, trilhaPeloId } from '../../src/dados/trilhas/catalogo'
import { discosEmOrdem } from '../../src/dominio/trilhas'
import indiceTeste from '../fixtures/indice-de-teste.json'
import { servidor } from '../msw/servidor'
import { irPara } from '../endereco'

const MPB = trilhaPeloId('mpb')!
const [PRIMEIRO, SEGUNDO] = discosEmOrdem(MPB)

let cache: Cache
let banco: BancoDoUsuario
let registro: Registro

beforeEach(() => {
  cache = new Cache('teste-trilhas-tela')
  banco = new BancoDoUsuario(`teste-trilhas-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
  servidor.use(
    http.get(new URL('/indice-de-teste.json', location.href).href, () =>
      HttpResponse.json(indiceTeste),
    ),
    http.get('https://musicbrainz.org/ws/2/release', () =>
      HttpResponse.json({ 'release-count': 0, releases: [] }),
    ),
    http.get('https://query.wikidata.org/sparql', () =>
      HttpResponse.json({ results: { bindings: [] } }),
    ),
    http.get('https://api.listenbrainz.org/*', () => HttpResponse.json([])),
    http.get('https://labs.api.listenbrainz.org/*', () =>
      HttpResponse.json([]),
    ),
  )
})
afterEach(async () => {
  await cache.apagarTudo()
  await banco.delete()
})

function abrir(hash: string) {
  irPara(hash)
  const cliente = criarCliente({
    cache,
    filas: { MusicBrainz: new Fila(0) },
    esperaBaseMs: 0,
  })
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
      busca={{
        indice: criarIndice({
          cliente,
          cache,
          arquivo: 'indice-de-teste.json',
          base: '/',
        }),
        musicbrainz: criarMusicBrainz(cliente),
        wikidata: criarWikidata(cliente),
        wikipedia: criarWikipedia(cliente),
        listenbrainz: criarListenBrainz(cliente),
      }}
    />,
  )
  return userEvent.setup()
}

const ouvir = (d: typeof PRIMEIRO) =>
  registro.registrarEscuta(
    {
      albumId: d.albumId,
      titulo: d.titulo,
      artista: d.artista,
      artistaId: d.artistaId,
      ano: null,
    },
    { data: '2026-12-01' },
  )

describe('lista das trilhas', () => {
  it('o Voltar leva ao Explorar, de um link direto ou pelo caminho', async () => {
    const usuario = abrir('/trilhas')
    await usuario.click(
      await screen.findByRole('link', { name: 'Voltar para Explorar' }),
    )
    await screen.findByRole('heading', { level: 1, name: 'Explorar' })

    const portas = within(screen.getByRole('main'))
    await usuario.click(portas.getByRole('link', { name: /trilhas/i }))
    await screen.findByRole('heading', { level: 1, name: 'Trilhas de gênero' })
    await usuario.click(
      screen.getByRole('button', { name: 'Voltar para Explorar' }),
    )
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Explorar' }),
    ).toBeInTheDocument()
  })

  it('a começada vem primeiro, e as outras ficam por origem', async () => {
    await registro.comecarTrilha('mpb')
    abrir('/trilhas')
    const links = await screen.findAllByRole('link', {
      name: /discos, dos anos/,
    })
    expect(links).toHaveLength(TRILHAS.length)
    expect(links[0]).toHaveAttribute('href', '/trilhas/mpb')
    expect(links[0]).toHaveTextContent('0 de 19 ouvidos')
    const mundo = within(screen.getByRole('region', { name: 'Do mundo' }))
    expect(mundo.getByRole('link', { name: /^Hip-hop/ })).toHaveAttribute(
      'href',
      '/trilhas/hip-hop',
    )
  })
})

describe('página da trilha', () => {
  it('mostra as décadas, o disco da vez e a fonte de cada disco', async () => {
    abrir('/trilhas/mpb')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'MPB' }),
    ).toBeInTheDocument()
    const decadas = within(
      await screen.findByRole('navigation', { name: 'Décadas da trilha' }),
    )
    expect(decadas.getAllByRole('button')[0]).toHaveTextContent('Anos 50')
    const daVez = within(screen.getByRole('region', { name: 'Disco da vez' }))
    expect(
      daVez.getByRole('heading', { name: PRIMEIRO.titulo }),
    ).toBeInTheDocument()
    expect(
      daVez.getByRole('link', { name: `Aprofundar em ${PRIMEIRO.artista}` }),
    ).toHaveAttribute('href', `/artista/${PRIMEIRO.artistaId}/jornada`)
    // No disco da vez são duas, uma para o celular e outra para o computador.
    expect(screen.getAllByText(/^Fonte: /)).toHaveLength(MPB.discos.length + 1)
  })

  it('o disco da vez aparece inteiro só no alto; na década, fica o lugar dele', async () => {
    const usuario = abrir('/trilhas/mpb')
    const daVez = within(
      await screen.findByRole('region', { name: 'Disco da vez' }),
    )
    expect(daVez.getAllByText(PRIMEIRO.porque)[0]).toBeInTheDocument()
    const decada = within(screen.getByRole('region', { name: 'Anos 50' }))
    const linha = within(
      decada
        .getByRole('heading', { name: PRIMEIRO.titulo })
        .closest('li') as HTMLElement,
    )
    expect(linha.getByText('Disco da vez')).toBeInTheDocument()
    expect(linha.getByRole('link', { name: PRIMEIRO.titulo })).toHaveAttribute(
      'href',
      `/album/${PRIMEIRO.albumId}`,
    )
    expect(linha.queryByText(PRIMEIRO.porque)).toBeNull()
    expect(
      linha.queryByRole('button', { name: /^Registrar escuta/ }),
    ).toBeNull()

    // Dali ainda dá para tirar da trilha, e a vez passa ao seguinte.
    await usuario.click(
      linha.getByRole('button', { name: `Mais opções de ${PRIMEIRO.titulo}` }),
    )
    await usuario.click(
      screen.getByRole('menuitem', { name: 'Tirar da trilha' }),
    )
    expect(
      await daVez.findByRole('heading', { name: SEGUNDO.titulo }),
    ).toBeInTheDocument()
  })

  it('começar guarda a trilha; a escuta avança o disco da vez', async () => {
    const usuario = abrir('/trilhas/mpb')
    await usuario.click(
      await screen.findByRole('button', { name: 'Começar a trilha' }),
    )
    await waitFor(async () =>
      expect(await banco.trilhas.get('mpb')).toBeDefined(),
    )
    expect(await screen.findByText('Trilha começada')).toBeInTheDocument()
    await ouvir(PRIMEIRO)
    const daVez = within(
      await screen.findByRole('region', { name: 'Disco da vez' }),
    )
    expect(
      await daVez.findByRole('heading', { name: SEGUNDO.titulo }),
    ).toBeInTheDocument()
    expect(screen.getByText('1 de 19 ouvidos')).toBeInTheDocument()
  })

  it('com todos ouvidos, a faixa fica mostarda e diz que a trilha terminou', async () => {
    await registro.comecarTrilha('mpb')
    const [ultimo, ...outros] = [...MPB.discos].reverse()
    for (const disco of outros) await ouvir(disco)
    abrir('/trilhas/mpb')
    const faixa = await screen.findByRole('region', { name: 'MPB' })
    expect(
      await within(faixa).findByText('Trilha começada'),
    ).toBeInTheDocument()
    expect(faixa).toHaveClass('faixa')
    await ouvir(ultimo)
    expect(
      await within(faixa).findByText('Trilha completa'),
    ).toBeInTheDocument()
    expect(faixa).toHaveClass('faixa-completa')
    expect(faixa).not.toHaveClass('faixa')
  })

  it('tirar um disco o leva para o fim, e restaurar o devolve', async () => {
    const usuario = abrir('/trilhas/mpb')
    await usuario.click(
      await screen.findByRole('button', {
        name: `Mais opções de ${SEGUNDO.titulo}`,
      }),
    )
    expect(
      screen.getByRole('menuitem', {
        name: `Aprofundar em ${SEGUNDO.artista}`,
      }),
    ).toHaveFocus()
    await usuario.keyboard('{ArrowDown}{Enter}')
    const tirados = within(
      await screen.findByRole('region', { name: 'Tirados da trilha' }),
    )
    expect(await banco.trilhas.get('mpb')).toMatchObject({
      escondidos: [SEGUNDO.albumId],
    })
    expect(screen.getByText('0 de 18 ouvidos')).toBeInTheDocument()
    await usuario.click(
      tirados.getByRole('button', { name: `Restaurar ${SEGUNDO.titulo}` }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('region', { name: 'Tirados da trilha' }),
      ).toBeNull(),
    )
    expect(await banco.trilhas.get('mpb')).toMatchObject({ escondidos: [] })
  })

  it('parar a trilha apaga só a trilha', async () => {
    await registro.comecarTrilha('mpb')
    await ouvir(PRIMEIRO)
    const usuario = abrir('/trilhas/mpb')
    await usuario.click(
      await screen.findByRole('button', { name: 'Parar a trilha' }),
    )
    await waitFor(async () =>
      expect(await banco.trilhas.get('mpb')).toBeUndefined(),
    )
    expect(await banco.escutas.count()).toBe(1)
  })

  it('o Desfazer de Parar não apaga uma trilha recomeçada', async () => {
    await registro.comecarTrilha('mpb')
    const desfazer = await registro.pararTrilha('mpb')
    await registro.esconderDaTrilha('mpb', SEGUNDO.albumId)
    await desfazer()
    expect(await banco.trilhas.get('mpb')).toMatchObject({
      escondidos: [SEGUNDO.albumId],
    })
  })

  it('um endereço sem trilha diz que não encontrou', async () => {
    abrir('/trilhas/nao-existe')
    expect(
      await screen.findByRole('heading', { name: 'Trilha não encontrada' }),
    ).toBeInTheDocument()
  })
})
