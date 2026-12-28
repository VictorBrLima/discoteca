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
import artistaRadiohead from '../fixtures/musicbrainz/artista-radiohead.json'
import { servidor } from '../msw/servidor'
import { irPara } from '../endereco'

const RH = artistaRadiohead.id
const disco = (albumId: string, titulo: string, ano: number) => ({
  albumId,
  titulo,
  artista: 'Radiohead',
  artistaId: RH,
  ano,
})
const OK = disco('ok', 'OK Computer', 1997)
const KID = disco('kid', 'Kid A', 2000)
const BENDS = disco('bends', 'The Bends', 1995)

let cache: Cache
let banco: BancoDoUsuario
let registro: Registro
beforeEach(() => {
  cache = new Cache('teste-perfil')
  banco = new BancoDoUsuario(`teste-perfil-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
  servidor.use(
    http.get('https://musicbrainz.org/ws/2/artist/:mbid', () =>
      HttpResponse.json(artistaRadiohead),
    ),
    http.get('https://query.wikidata.org/sparql', () =>
      HttpResponse.json({ results: { bindings: [] } }),
    ),
  )
})
afterEach(async () => {
  await cache.apagarTudo()
  await banco.delete()
})

function abrir(hash = '/perfil') {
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

async function tresDiscos() {
  await registro.registrarEscuta(BENDS, { data: '2026-01-10', nota: 4 })
  await registro.registrarEscuta(OK, {
    data: '2026-02-10',
    nota: 5,
    resenha: 'O melhor.',
  })
  await registro.registrarEscuta(KID, { data: '2026-03-10', nota: 4.5 })
}

describe('Perfil (Fase 2, docs/fase-2.md)', () => {
  it('o menu do topo leva ao Perfil', async () => {
    const usuario = abrir('/')
    await usuario.click(
      await screen.findByRole('button', { name: 'Perfil e configurações' }),
    )
    await usuario.click(screen.getByRole('menuitem', { name: 'Perfil' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Seu perfil' }),
    ).toBeInTheDocument()
  })

  it('sem escutas, diz o que vai aparecer ali', async () => {
    abrir()
    expect(
      await screen.findByText('Seu perfil começa na primeira escuta'),
    ).toBeInTheDocument()
  })

  it('o artista favorito aparece com a foto, no endereço do Commons', async () => {
    servidor.use(
      http.get('https://query.wikidata.org/sparql', () =>
        HttpResponse.json({
          results: {
            bindings: [
              {
                mbid: { value: RH },
                foto: {
                  value:
                    'http://commons.wikimedia.org/wiki/Special:FilePath/Radiohead%202016.jpg',
                },
              },
            ],
          },
        }),
      ),
    )
    await tresDiscos()
    abrir()
    const artistas = await screen.findByRole('region', {
      name: 'Artistas favoritos',
    })
    await waitFor(() =>
      expect(artistas.querySelector('img')).toHaveAttribute(
        'src',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Radiohead%202016.jpg?width=112',
      ),
    )
  })

  it('mostra os números, o artista favorito e os gêneros', async () => {
    await tresDiscos()
    abrir()
    // O número (dd) vem logo depois do rótulo (dt).
    const numero = async (rotulo: string) =>
      (await screen.findByText(rotulo)).nextElementSibling?.textContent
    expect(await numero('Discos ouvidos')).toBe('3')
    expect(await numero('Resenhas')).toBe('1')
    const artistas = await screen.findByRole('region', {
      name: 'Artistas favoritos',
    })
    expect(
      within(artistas).getByRole('link', { name: 'Radiohead' }),
    ).toBeInTheDocument()
    expect(within(artistas).getByText(/3 discos ouvidos/)).toBeInTheDocument()
    const generos = await screen.findByRole('region', {
      name: 'Gêneros favoritos',
    })
    expect(
      await within(generos).findByText(
        /Pelos gêneros dos artistas que você mais ouve/,
      ),
    ).toBeInTheDocument()
    expect(within(generos).getAllByRole('listitem')).toHaveLength(3)
    expect(
      within(generos).getByRole('link', {
        name: 'Ver todos os gêneros em Seus números',
      }),
    ).toHaveAttribute('href', '/numeros?ano=todos')
  })

  it('escolhe, reordena e tira discos da vitrine', async () => {
    await tresDiscos()
    const usuario = abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Escolher' }))
    const dialogo = await screen.findByRole('dialog', {
      name: 'Seus cinco discos',
    })
    await usuario.click(
      within(dialogo).getByRole('button', { name: /^OK Computer/ }),
    )
    await usuario.click(
      await within(dialogo).findByRole('button', { name: /^Kid A/ }),
    )
    const naVitrine = await within(dialogo).findByRole('list', {
      name: 'Na vitrine',
    })
    await within(naVitrine).findByText('Kid A')
    await usuario.click(
      within(naVitrine).getByRole('button', { name: 'Subir Kid A' }),
    )
    await waitFor(async () =>
      expect((await banco.configuracoes.get('vitrine'))?.valor).toEqual([
        'kid',
        'ok',
      ]),
    )
    // A tela segue o banco: espera a nova ordem antes de tirar.
    await waitFor(() =>
      expect(
        within(naVitrine)
          .getAllByRole('listitem')
          .map((li) => li.textContent),
      ).toEqual([
        expect.stringContaining('Kid A'),
        expect.stringContaining('OK Computer'),
      ]),
    )
    const ok = within(naVitrine).getByText('OK Computer').closest('li')!
    await usuario.click(within(ok).getByRole('button', { name: 'Tirar' }))
    await waitFor(async () =>
      expect((await banco.configuracoes.get('vitrine'))?.valor).toEqual([
        'kid',
      ]),
    )
    await usuario.click(within(dialogo).getByRole('button', { name: 'Pronto' }))
    const vitrine = screen.getByRole('region', { name: 'Seus cinco discos' })
    expect(
      await within(vitrine).findByRole('link', { name: 'Kid A' }),
    ).toBeInTheDocument()
  })

  it('o resumo leva ao Diário e mostra o Quero ouvir', async () => {
    await tresDiscos()
    await registro.definirSituacao(
      disco('amnesiac', 'Amnesiac', 2001),
      'quero-ouvir',
    )
    await registro.alternarArtistaQueroOuvir('id-Björk', 'Björk')
    abrir()
    const ouviu = await screen.findByRole('region', {
      name: 'O que você ouviu',
    })
    expect(
      within(ouviu).getByRole('link', { name: 'Ver o Diário' }),
    ).toHaveAttribute('href', '/diario')
    const quer = screen.getByRole('region', { name: 'O que você quer ouvir' })
    expect(
      await within(quer).findByText(
        '1 disco no Quero ouvir e 1 artista no Quero conhecer.',
      ),
    ).toBeInTheDocument()
    expect(
      within(quer).getByRole('link', { name: 'Ver na Biblioteca' }),
    ).toHaveAttribute('href', '/biblioteca?situacao=quero-ouvir')
  })
})
