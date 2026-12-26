// Gera as páginas de gênero, de década e o "Neste dia" (decisão 0067).
//
// Uso:   node scripts/gerar-explorar.mjs [--guardar <pasta>]
// Saída: public/paginas/*.json, um por página, e src/dados/explorar.json, com
//        a lista de gêneros e décadas que vai no app.
//
// Leva perto de meia hora, a 1 req/s. Com --guardar, cada resposta
// fica na pasta, e rodar de novo continua de onde parou. A lógica (e o teste)
// fica em scripts/explorar/.

import { createHash } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { coletar } from './explorar/coletar.ts'
import { montarPaginas } from './explorar/montar.ts'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const PUBLICAS = join(RAIZ, 'public/paginas')
const i = process.argv.indexOf('--guardar')
const pasta = i > 0 ? process.argv[i + 1] : null
if (pasta) await mkdir(pasta, { recursive: true })

let daPasta = false
async function obter(url, init) {
  const arquivo =
    pasta &&
    join(
      pasta,
      createHash('sha1')
        .update(url + (init?.body ?? ''))
        .digest('hex'),
    )
  if (arquivo) {
    const guardado = await readFile(arquivo, 'utf8').catch(() => null)
    daPasta = guardado !== null
    if (daPasta) return new Response(guardado)
  }
  let resposta
  // O MusicBrainz responde 503 a boa parte dos pedidos por lotação, e o
  // seguinte costuma passar: aqui a espera é a de sempre, de um segundo.
  for (let vez = 0; vez < 8; vez++) {
    resposta = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(30_000),
    })
    if (resposta.status !== 503) break
    await new Promise((resolver) => setTimeout(resolver, 1200))
  }
  if (!arquivo || !resposta.ok) return resposta
  const texto = await resposta.text()
  await writeFile(arquivo, texto)
  return new Response(texto)
}

const { grupos, pesos, generos, falhas } = await coletar({
  obter,
  // O que veio da pasta não foi à rede: não precisa de espera.
  esperar: (ms) =>
    new Promise((resolver) => setTimeout(resolver, daPasta ? 0 : ms)),
  avisar: (mensagem) => console.warn(mensagem),
})
const { indice: novo, arquivos } = montarPaginas(
  grupos,
  pesos,
  generos,
  new Date().toLocaleDateString('sv-SE'),
)
if (falhas > 0 || novo.generos.length < 50) {
  console.error(
    `Nada foi gravado: ${falhas} buscas falharam e vieram ${novo.generos.length} gêneros. Com --guardar, rode de novo para completar.`,
  )
  process.exit(1)
}
await rm(PUBLICAS, { recursive: true, force: true })
await mkdir(PUBLICAS, { recursive: true })
for (const [nome, discos] of arquivos)
  await writeFile(join(PUBLICAS, `${nome}.json`), JSON.stringify(discos) + '\n')
await writeFile(
  join(RAIZ, 'src/dados/explorar.json'),
  JSON.stringify(novo, null, 2) + '\n',
)
console.log(
  `${grupos.length} discos, ${novo.generos.length} gêneros, ${novo.decadas.length} décadas, ${arquivos.size} arquivos.`,
)
