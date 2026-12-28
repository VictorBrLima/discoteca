// Gera as trilhas nacionais (decisão 0059) a partir da lista curada em
// scripts/trilhas/nacionais.json, com os ids do MusicBrainz.
//
// Uso:   node scripts/resolver-trilhas.mjs            (todas)
//        node scripts/resolver-trilhas.mjs samba      (só uma)
// Saída: src/dados/trilhas/<id>.json, para as que ficam com 15 discos ou mais.
//        Depois, cada uma ganha a sua linha em src/dados/trilhas/catalogo.ts.
//
// Precisa de acesso a musicbrainz.org e query.wikidata.org. São uns 5 pedidos
// por trilha, e o MusicBrainz, quando está cheio, recusa boa parte deles.

import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolverTrilha } from './trilhas/resolver.ts'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const MINIMO = 15

const curadas = JSON.parse(
  await readFile(join(RAIZ, 'scripts/trilhas/nacionais.json'), 'utf8'),
)
const pedida = process.argv[2]
const escolhidas = pedida ? curadas.filter((t) => t.id === pedida) : curadas
if (escolhidas.length === 0) {
  console.error(`Não há trilha "${pedida}" em scripts/trilhas/nacionais.json.`)
  process.exit(1)
}

const rede = {
  obter: fetch,
  esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
  tentativas: 12,
}
for (const curada of escolhidas) {
  const { trilha, fora } = await resolverTrilha(curada, rede)
  console.log(`\n${trilha.nome}: ${trilha.discos.length} discos`)
  for (const motivo of fora) console.log(`  fora: ${motivo}`)
  if (trilha.discos.length < MINIMO) {
    console.log(`  Não gravada: precisa de ${MINIMO}.`)
    continue
  }
  const arquivo = `src/dados/trilhas/${trilha.id}.json`
  await writeFile(join(RAIZ, arquivo), JSON.stringify(trilha, null, 2) + '\n')
  console.log(`  Gravada em ${arquivo}.`)
}
