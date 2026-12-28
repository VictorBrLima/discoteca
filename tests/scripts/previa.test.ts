import { describe, expect, it } from 'vitest'
import {
  INICIO,
  mapaDoSite,
  marcasDaPrevia,
  paginasComPrevia,
} from '../../scripts/previa/paginas'

const PRD = { site: 'https://site.exemplo/discoteca/', indexar: true }
const indice = {
  artistas: [{ mbid: 'a1', nome: 'Radiohead', foto: 'Radiohead O2.jpg' }],
  albuns: [
    { mbid: 'd1', nome: 'OK Computer', artista: 'Radiohead', ano: 1997 },
  ],
}
const trilha = {
  id: 'indie',
  nome: 'Indie',
  descricao: 'Guitarras.',
  discos: [
    {
      albumId: 'd1',
      titulo: 'OK Computer',
      artista: 'Radiohead',
      artistaId: 'a1',
      data: '1997-05-21',
    },
    {
      albumId: 'd2',
      titulo: 'Is This It',
      artista: 'The Strokes',
      artistaId: 'a2',
      data: '2001',
    },
  ],
}
const explorar = {
  generos: [{ id: 'progressive-rock', nome: 'progressive rock' }],
  decadas: [1970],
}
const paginas = paginasComPrevia(indice, [trilha], explorar)
const pagina = (rota: string) => paginas.find((p) => p.rota === rota)!

describe('páginas com prévia (decisão 0061)', () => {
  it('uma por disco, artista e trilha, sem repetir', () => {
    expect(paginas.map((p) => p.arquivo)).toEqual([
      'explorar.html',
      'buscar.html',
      'novidades.html',
      'jornada.html',
      'trilhas/index.html',
      'trilhas/indie.html',
      'genero/progressive-rock.html',
      'decada/1970.html',
      'album/d1.html',
      'album/d2.html',
      'artista/a1.html',
      'artista/a2.html',
    ])
  })

  it('a dos links de jornada fica fora do Google (decisão 0107)', () => {
    expect(marcasDaPrevia(pagina('jornada'), PRD)).toContain('noindex')
    expect(marcasDaPrevia(pagina('explorar'), PRD)).not.toContain('noindex')
  })

  it('o gênero sai com o nome em português', () => {
    expect(pagina('genero/progressive-rock').titulo).toBe('Rock progressivo')
    expect(pagina('decada/1970').titulo).toBe('Discos dos anos 70')
  })

  it('o disco mostra o nome, o artista, o ano e a capa', () => {
    const marcas = marcasDaPrevia(pagina('album/d1'), PRD)
    expect(marcas).toContain(
      '<title>OK Computer, de Radiohead · Discoteca</title>',
    )
    expect(marcas).toContain('content="Disco de 1997. Ouça')
    expect(marcas).toContain(
      'property="og:image" content="https://coverartarchive.org/release-group/d1/front-500"',
    )
    expect(marcas).toContain(
      'rel="canonical" href="https://site.exemplo/discoteca/album/d1"',
    )
    expect(marcas).not.toContain('noindex')
  })

  it('sem foto, a imagem é a do app; o QA fica fora do Google', () => {
    const marcas = marcasDaPrevia(pagina('artista/a2'), {
      ...PRD,
      indexar: false,
    })
    expect(marcas).toContain('/discoteca/pwa-512.png')
    expect(marcas).toContain('noindex')
  })

  it('um nome com aspas ou < não quebra o HTML', () => {
    const marcas = marcasDaPrevia(
      { ...pagina('album/d1'), titulo: '"Heroes" <i> & cia' },
      PRD,
    )
    expect(marcas).toContain('content="&quot;Heroes&quot; &lt;i&gt; &amp; cia"')
  })

  it('o mapa do site traz o Início e as páginas', () => {
    expect(mapaDoSite(PRD.site, [INICIO, pagina('album/d1')])).toContain(
      '<loc>https://site.exemplo/discoteca/</loc></url>\n<url><loc>https://site.exemplo/discoteca/album/d1<',
    )
  })
})
