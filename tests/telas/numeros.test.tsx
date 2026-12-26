import { render, screen, within } from '@testing-library/react'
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
import { duracaoDaEdicao, faixasDaEdicao } from '../../src/dominio/faixas'
import { formatarTempo } from '../../src/dominio/numeros'
import { hojeLocal } from '../../src/dominio/registro'
import { criarRoteador } from '../../src/rotas'
import artistaRadiohead from '../fixtures/musicbrainz/artista-radiohead.json'
import edicoesOkComputer from '../fixtures/musicbrainz/edicoes-ok-computer.json'
import faixasOkComputer from '../fixtures/musicbrainz/faixas-ok-computer.json'
import { servidor } from '../msw/servidor'
import { irPara } from '../endereco'

const OK_COMPUTER = 'b1392450-e666-3926-a536-22c65f834433'
const RH = artistaRadiohead.id
const OK = {
  albumId: OK_COMPUTER,
  titulo: 'OK Computer',
  artista: 'Radiohead',
  artistaId: RH,
  ano: 1997,
  data: '1997-05-21',
}
const KID = {
  albumId: 'kid',
  titulo: 'Kid A',
  artista: 'Radiohead',
  artistaId: RH,
  ano: 2000,
}
const DUMMY = {
  albumId: 'dummy',
  titulo: 'Dummy',
  artista: 'Portishead',
  artistaId: 'po',
  ano: 1994,
}

let cache: Cache
let banco: BancoDoUsuario
let registro: Registro
beforeEach(() => {
  cache = new Cache('teste-numeros')
  banco = new BancoDoUsuario(`teste-numeros-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
  servidor.use(
    http.get('https://musicbrainz.org/ws/2/artist/:mbid', () =>
      HttpResponse.json(artistaRadiohead),
    ),
    http.get('https://musicbrainz.org/ws/2/release', ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get('release-group') === OK_COMPUTER
          ? edicoesOkComputer
          : { 'release-count': 0, releases: [] },
      ),
    ),
    http.get('https://musicbrainz.org/ws/2/release/:id', () =>
      HttpResponse.json(faixasOkComputer),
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
        indice: criarIndice({ cliente, cache, arquivo: null, base: '/' }),
        musicbrainz: criarMusicBrainz(cliente),
        wikidata: criarWikidata(cliente),
        wikipedia: criarWikipedia(cliente),
        listenbrainz: criarListenBrainz(cliente),
      }}
    />,
  )
  return userEvent.setup()
}

async function escutas() {
  await registro.registrarEscuta(DUMMY, { data: '2025-06-01', nota: 4 })
  await registro.registrarEscuta(OK, {
    data: '2026-02-10',
    nota: 5,
    resenha: 'Ouvi de fone, no escuro.',
  })
  await registro.registrarEscuta(OK, { data: '2026-03-02', nota: 4.5 })
  await registro.registrarEscuta(KID, { data: '2026-03-20', nota: 4 })
}

describe('Seus números (F3-1, docs/fase-3.md)', () => {
  it('sem escutas, diz o que vai aparecer ali', async () => {
    abrir('/numeros')
    expect(await screen.findByText('Ainda não há números')).toBeInTheDocument()
  })

  it('abre no ano mais recente e troca para Todos', async () => {
    await escutas()
    const usuario = abrir('/numeros')
    const porMes = await screen.findByRole('region', { name: 'Discos por mês' })
    expect(
      within(porMes).getByText('2 discos ouvidos em 3 escutas.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Ver a retrospectiva de 2026' }),
    ).toHaveAttribute('href', '/retrospectiva/2026')
    await usuario.click(screen.getByRole('button', { name: /^Todos/ }))
    const porAno = await screen.findByRole('region', { name: 'Discos por ano' })
    expect(
      within(porAno).getByText('3 discos ouvidos em 4 escutas.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /Ver a retrospectiva/ }),
    ).toBeNull()
  })

  it('a tabela equivalente traz os valores de cada barra', async () => {
    await escutas()
    abrir('/numeros?ano=2026')
    const porMes = await screen.findByRole('region', { name: 'Discos por mês' })
    const tabela = within(porMes).getByRole('table', { hidden: true })
    const marco = within(tabela).getByRole('rowheader', {
      name: /março de 2026/,
      hidden: true,
    })
    expect(marco.nextElementSibling).toHaveTextContent('2')
  })

  it('notas com a média e décadas dos discos', async () => {
    await escutas()
    abrir('/numeros?ano=2026')
    const notas = await screen.findByRole('region', { name: 'Suas notas' })
    expect(
      within(notas).getByText('Média 4,5 das escutas de 2026.'),
    ).toBeInTheDocument()
    const decadas = screen.getByRole('region', { name: 'Décadas' })
    expect(
      within(decadas).getByRole('rowheader', {
        name: 'Anos 1990',
        hidden: true,
      }).nextElementSibling,
    ).toHaveTextContent('1')
  })

  it('o ritmo das últimas semanas não muda com o ano', async () => {
    await registro.registrarEscuta(OK, { data: hojeLocal(new Date()) })
    await registro.registrarEscuta(KID, { data: '2020-03-01' })
    abrir('/numeros?ano=2020')
    const ritmo = await screen.findByRole('region', { name: 'Seu ritmo' })
    expect(ritmo).toHaveTextContent(
      'Nas últimas 12 semanas, em média 0,1 disco por semana.',
    )
  })

  it('soma o tempo ouvido pela duração da edição original', async () => {
    await registro.registrarEscuta(OK, { data: '2026-02-10' })
    await registro.registrarEscuta(OK, { data: '2026-03-02' })
    abrir('/numeros?ano=2026')
    const duracao = duracaoDaEdicao(faixasDaEdicao(faixasOkComputer))!
    const tempo = await screen.findByRole('region', { name: 'Tempo ouvido' })
    expect(
      await within(tempo).findByText(formatarTempo(duracao * 2)),
    ).toBeInTheDocument()
  })
})

describe('Retrospectiva (F3-2, docs/fase-3.md)', () => {
  it('mostra o ano: totais, disco e artista do ano, mês e resenhas', async () => {
    await escutas()
    abrir('/retrospectiva/2026')
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Retrospectiva de 2026',
      }),
    ).toBeInTheDocument()
    const disco = screen.getByRole('region', { name: 'Disco do ano' })
    expect(
      within(disco).getByRole('link', { name: 'OK Computer' }),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Artista do ano' })).getByRole(
        'link',
        { name: 'Radiohead' },
      ),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Mês mais ativo' })).getByText(
        '2 escutas',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('“Ouvi de fone, no escuro.”')).toBeInTheDocument()
  })

  it('passa para o ano anterior e volta', async () => {
    await escutas()
    const usuario = abrir('/retrospectiva/2026')
    await usuario.click(
      await screen.findByRole('link', { name: 'Ano anterior: 2025' }),
    )
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Retrospectiva de 2025',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Próximo ano: 2026' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Ano anterior/ })).toBeNull()
  })

  it('um ano sem escutas não tem retrospectiva', async () => {
    await escutas()
    abrir('/retrospectiva/2019')
    expect(
      await screen.findByText('Nenhuma escuta neste ano'),
    ).toBeInTheDocument()
  })

  it('o Diário e o Perfil levam aos números e à retrospectiva', async () => {
    await escutas()
    const usuario = abrir('/diario')
    await usuario.click(await screen.findByRole('button', { name: /^2025/ }))
    expect(
      screen.getByRole('link', { name: 'Ver a retrospectiva de 2025' }),
    ).toHaveAttribute('href', '/retrospectiva/2025')
    expect(
      screen.getByRole('link', { name: 'Ver seus números' }),
    ).toHaveAttribute('href', '/numeros?ano=2025')
  })
})
