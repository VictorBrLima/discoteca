// As páginas com prévia (decisão 0061): o GitHub Pages só serve arquivos, então
// a build grava um para cada disco, artista e trilha que a Discoteca conhece. É
// o mesmo index.html, com o título, a descrição e a imagem daquela tela, que o
// WhatsApp, as redes e o Google leem sem rodar o app.

import { nomeDoGenero } from '../../src/dominio/generos.ts'
import { decadaNaFrase } from '../../src/dominio/trilhas.ts'

/** O que se vê de um link antes de abri-lo. */
export interface Previa {
  /** Sem a barra do começo: "album/<id>". "" é o Início. */
  rota: string
  /** Onde o arquivo fica, embaixo da pasta da build. */
  arquivo: string
  titulo: string
  descricao: string
  imagem?: string
  tipo: 'website' | 'music.album' | 'profile'
  /** Sem o que vem depois do endereço, a página não diz nada. */
  foraDoGoogle?: true
}

/** O que a prévia lê do índice da busca (src/api/indice.ts). */
export interface IndiceDaPrevia {
  artistas: readonly { mbid: string; nome: string; foto?: string }[]
  albuns: readonly {
    mbid: string
    nome: string
    artista: string
    ano: number | null
  }[]
}

/** O que a prévia lê de cada arquivo de src/dados/trilhas. */
export interface TrilhaDaPrevia {
  id: string
  nome: string
  descricao: string
  discos: readonly {
    albumId: string
    titulo: string
    artista: string
    artistaId: string
    data: string
  }[]
}

const capa = (album: string) =>
  `https://coverartarchive.org/release-group/${album}/front-500`
const foto = (arquivo: string) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(arquivo)}?width=600`

export const INICIO: Previa = {
  rota: '',
  arquivo: 'index.html',
  titulo: 'Discoteca',
  descricao:
    'Um diário de escuta guiado: a obra de um artista, ou a história de um gênero, disco a disco, na ordem de lançamento.',
  tipo: 'website',
}

/** O que a prévia lê de src/dados/explorar.json. */
export interface ExplorarDaPrevia {
  generos: readonly { id: string; nome: string }[]
  decadas: readonly number[]
}

export function paginasComPrevia(
  indice: IndiceDaPrevia,
  trilhas: readonly TrilhaDaPrevia[],
  explorar: ExplorarDaPrevia,
): Previa[] {
  const albuns = new Map<string, Previa>()
  const artistas = new Map<string, Previa>()

  const porAlbum = (
    id: string,
    nome: string,
    artista: string,
    ano: string | null,
  ) => {
    if (albuns.has(id)) return
    albuns.set(id, {
      rota: `album/${id}`,
      arquivo: `album/${id}.html`,
      titulo: `${nome}, de ${artista}`,
      descricao: `${ano ? `Disco de ${ano}. ` : ''}Ouça, dê a sua nota e guarde as faixas que marcaram.`,
      imagem: capa(id),
      tipo: 'music.album',
    })
  }
  const porArtista = (id: string, nome: string, arquivo?: string) => {
    if (artistas.has(id)) return
    artistas.set(id, {
      rota: `artista/${id}`,
      arquivo: `artista/${id}.html`,
      titulo: nome,
      descricao: `A obra de ${nome}, disco a disco, na ordem de lançamento.`,
      imagem: arquivo && foto(arquivo),
      tipo: 'profile',
    })
  }

  for (const a of indice.artistas) porArtista(a.mbid, a.nome, a.foto)
  for (const a of indice.albuns)
    porAlbum(a.mbid, a.nome, a.artista, a.ano === null ? null : String(a.ano))
  for (const { discos } of trilhas)
    for (const d of discos) {
      porAlbum(d.albumId, d.titulo, d.artista, d.data.slice(0, 4) || null)
      porArtista(d.artistaId, d.artista)
    }

  return [
    {
      rota: 'explorar',
      arquivo: 'explorar.html',
      titulo: 'Explorar',
      descricao:
        'Trilhas, gêneros, décadas e novidades para achar o próximo disco.',
      tipo: 'website',
    },
    {
      rota: 'buscar',
      arquivo: 'buscar.html',
      titulo: 'Buscar',
      descricao: 'Artistas, discos, músicas, trilhas e listas num lugar só.',
      tipo: 'website',
    },
    {
      rota: 'novidades',
      arquivo: 'novidades.html',
      titulo: 'Novidades',
      descricao: 'Os lançamentos e o que está em alta em cada país.',
      tipo: 'website',
    },
    {
      // A mesma para todo link de jornada (decisão 0107): o site é de arquivos
      // prontos, e não sabe o nome de cada uma.
      rota: 'jornada',
      arquivo: 'jornada.html',
      titulo: 'Uma jornada para você ouvir',
      descricao:
        'Discos escolhidos por alguém, um depois do outro. Abra para ver o caminho e começar.',
      tipo: 'website',
      foraDoGoogle: true,
    },
    {
      // Numa pasta, e não em trilhas.html: já existe a pasta das trilhas.
      rota: 'trilhas/',
      arquivo: 'trilhas/index.html',
      titulo: 'Trilhas',
      descricao:
        'A história de um gênero, disco a disco, com o porquê de cada um.',
      tipo: 'website',
    },
    ...trilhas.map((t): Previa => ({
      rota: `trilhas/${t.id}`,
      arquivo: `trilhas/${t.id}.html`,
      titulo: `Trilha de ${t.nome}`,
      descricao: t.descricao,
      imagem: t.discos[0] && capa(t.discos[0].albumId),
      tipo: 'website',
    })),
    ...explorar.generos.map(({ id, nome }): Previa => {
      const titulo = nomeDoGenero(nome)
      return {
        rota: `genero/${id}`,
        arquivo: `genero/${id}.html`,
        titulo: titulo[0].toLocaleUpperCase('pt-BR') + titulo.slice(1),
        descricao: `Os discos mais conhecidos de ${titulo}, na ordem em que saíram.`,
        tipo: 'website',
      }
    }),
    ...explorar.decadas.map((decada): Previa => ({
      rota: `decada/${decada}`,
      arquivo: `decada/${decada}.html`,
      titulo: `Discos dos ${decadaNaFrase(decada)}`,
      descricao: `Os discos mais conhecidos dos ${decadaNaFrase(decada)}, na ordem em que saíram.`,
      tipo: 'website',
    })),
    ...albuns.values(),
    ...artistas.values(),
  ]
}

const TROCAS: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
}
const escapar = (texto: string) => texto.replace(/[&<>"]/g, (c) => TROCAS[c])

/** As marcas do <head> no lugar do <title>. */
export function marcasDaPrevia(
  previa: Previa,
  {
    site,
    indexar,
  }: {
    /** O endereço do ambiente, com a barra no fim. */
    site: string
    /** O QA fica fora do Google. */
    indexar: boolean
  },
): string {
  const { rota, titulo, descricao, imagem, tipo } = previa
  const endereco = escapar(site + rota)
  const og = (nome: string, valor: string) =>
    `<meta property="og:${nome}" content="${escapar(valor)}" />`
  return [
    `<title>${escapar(rota ? `${titulo} · Discoteca` : titulo)}</title>`,
    `<meta name="description" content="${escapar(descricao)}" />`,
    `<link rel="canonical" href="${endereco}" />`,
    ...(indexar && !previa.foraDoGoogle
      ? []
      : ['<meta name="robots" content="noindex" />']),
    og('site_name', 'Discoteca'),
    og('locale', 'pt_BR'),
    og('type', tipo),
    og('title', titulo),
    og('description', descricao),
    og('url', site + rota),
    og('image', imagem ?? `${site}pwa-512.png`),
    '<meta name="twitter:card" content="summary" />',
  ].join('\n    ')
}

export function mapaDoSite(site: string, previas: readonly Previa[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...previas.map((p) => `<url><loc>${escapar(site + p.rota)}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n')
}
