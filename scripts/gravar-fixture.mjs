// Grava respostas reais das APIs como fixtures de teste.
//
// Uso:   node scripts/gravar-fixture.mjs <url> <arquivo> [<url> <arquivo> ...]
// Ex.:   node scripts/gravar-fixture.mjs \
//          "https://musicbrainz.org/ws/2/release?release-group=<id>&inc=url-rels+release-groups+media&limit=100&fmt=json" \
//          tests/fixtures/musicbrainz/edicoes-<album>.json
//
// Use a mesma URL que o módulo de src/api monta, para a fixture ter o formato
// que o app recebe. Grava uma página por URL: para mais de 100 itens, passe
// cada offset como um pedido. Identifica o app, respeita 1 req/s e tenta de
// novo após 503. A lógica (e o teste) fica em scripts/fixture/gravar.ts.

import { writeFile } from 'node:fs/promises'
import { gravarFixtures } from './fixture/gravar.ts'

const argumentos = process.argv.slice(2)
if (argumentos.length === 0 || argumentos.length % 2 !== 0) {
  console.error('Uso: node scripts/gravar-fixture.mjs <url> <arquivo> [...]')
  process.exit(1)
}

const pedidos = []
for (let i = 0; i < argumentos.length; i += 2)
  pedidos.push({ url: argumentos[i], arquivo: argumentos[i + 1] })

await gravarFixtures(pedidos, {
  obter: fetch,
  escrever: async (caminho, texto) => {
    await writeFile(caminho, texto)
    console.log('gravado:', caminho)
  },
  esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
})
