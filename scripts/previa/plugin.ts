// O plugin do Vite que grava as páginas com prévia no fim da build.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'
import type { Ambiente } from '../../src/ambiente.ts'
import {
  INICIO,
  mapaDoSite,
  marcasDaPrevia,
  paginasComPrevia,
  type ExplorarDaPrevia,
  type IndiceDaPrevia,
  type TrilhaDaPrevia,
} from './paginas.ts'

/** Onde o GitHub Pages publica; as prévias pedem o endereço completo. */
const ORIGEM = 'https://victorbrlima.github.io'
const TITULO = '<title>Discoteca</title>'

/** O que o app guardado (PWA) deixa de fora: são milhares de cópias. */
export const PAGINAS_DA_PREVIA = [
  'album/**',
  'artista/**',
  'trilhas/**',
  'genero/**',
  'decada/**',
  'explorar.html',
  'buscar.html',
  'novidades.html',
  'jornada.html',
  '404.html',
]

const lerJson = <T>(caminho: string): T =>
  JSON.parse(readFileSync(caminho, 'utf8')) as T

export function paginasDaPrevia(ambiente: Ambiente): Plugin {
  const opcoes = {
    site: ORIGEM + ambiente.base,
    indexar: ambiente.nome === 'prd',
  }
  const doInicio = marcasDaPrevia(INICIO, opcoes)
  let raiz = ''
  let saida = ''
  return {
    name: 'paginas-da-previa',
    apply: 'build',
    configResolved(config) {
      raiz = config.root
      saida = join(config.root, config.build.outDir)
    },
    transformIndexHtml(html) {
      if (!html.includes(TITULO))
        throw new Error(`O index.html não tem mais ${TITULO}.`)
      return html.split(TITULO).join(doInicio)
    },
    closeBundle() {
      const { arquivo } = lerJson<{ arquivo: string }>(
        join(raiz, 'src/api/indice-atual.json'),
      )
      const pasta = join(raiz, 'src/dados/trilhas')
      const trilhas = readdirSync(pasta)
        .filter((nome) => nome.endsWith('.json'))
        .map((nome) => lerJson<TrilhaDaPrevia>(join(pasta, nome)))
      const previas = paginasComPrevia(
        lerJson<IndiceDaPrevia>(join(raiz, 'public', arquivo)),
        trilhas,
        lerJson<ExplorarDaPrevia>(join(raiz, 'src/dados/explorar.json')),
      )
      const html = readFileSync(join(saida, 'index.html'), 'utf8')
      if (!html.includes(doInicio))
        throw new Error('O index.html da build saiu sem as marcas da prévia.')
      for (const previa of previas) {
        const destino = join(saida, previa.arquivo)
        mkdirSync(dirname(destino), { recursive: true })
        writeFileSync(
          destino,
          html.split(doInicio).join(marcasDaPrevia(previa, opcoes)),
        )
      }
      if (opcoes.indexar)
        writeFileSync(
          join(saida, 'sitemap.xml'),
          mapaDoSite(opcoes.site, [
            INICIO,
            ...previas.filter((p) => !p.foraDoGoogle),
          ]),
        )
    },
  }
}
