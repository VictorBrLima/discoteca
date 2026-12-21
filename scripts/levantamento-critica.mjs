// Levantamento (#13): quantos álbuns têm nota da crítica e prêmios no Wikidata?
//
// Uso:   node scripts/levantamento-critica.mjs
// Saída: scripts/saida/levantamento-critica.jsonl e levantamento-critica-resumo.md
//
// Os 1000 mais ouvidos do ListenBrainz e os álbuns de estúdio de uma amostra
// de artistas brasileiros. O Wikidata responde 100 álbuns por consulta; roda
// fora do app, com a nova tentativa e a paginação de scripts/rede.ts.

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { notaDe0a100 } from '../src/dominio/critica.ts'
import { INTERVALO, obterJson, paginarRanking } from './rede.ts'

const PASTA = join(dirname(fileURLToPath(import.meta.url)), 'saida')
const LOTE = 100
const BRASILEIROS = [
  'Milton Nascimento',
  'Caetano Veloso',
  'Gal Costa',
  'Gilberto Gil',
  'Elis Regina',
  'Os Mutantes',
  'Jorge Ben Jor',
  'Tim Maia',
  'Chico Buarque',
  'Marisa Monte',
  'Legião Urbana',
  "Racionais MC's",
]

const rede = {
  obter: fetch,
  esperar: (ms) => new Promise((r) => setTimeout(r, ms)),
}

async function mb(caminho) {
  await rede.esperar(INTERVALO)
  return obterJson(`https://musicbrainz.org/ws/2/${caminho}&fmt=json`, rede)
}

async function albunsBrasileiros() {
  const albuns = []
  for (const nome of BRASILEIROS)
    try {
      albuns.push(...(await discosDeEstudio(nome)))
    } catch (erro) {
      // O MusicBrainz sobrecarregado não derruba a medição: a amostra encolhe.
      console.log(`Fora da amostra: ${nome} (${erro.message})`)
    }
  return albuns
}

async function discosDeEstudio(nome) {
  const busca = encodeURIComponent(`artist:"${nome}" AND country:BR`)
  const { artists } = await mb(`artist?query=${busca}&limit=1`)
  if (!artists?.[0]) throw new Error('não achado')
  const r = await mb(
    `release-group?artist=${artists[0].id}&type=album&release-group-status=website-default&limit=100`,
  )
  return r['release-groups']
    .filter((g) => g['secondary-types'].length === 0)
    .map((g) => ({ mbid: g.id, album: g.title, artista: artists[0].name }))
}

/** Uma linha por álbum: o item, as notas (P444) e os prêmios. */
async function medir(albuns) {
  const linhas = []
  for (let i = 0; i < albuns.length; i += LOTE) {
    const lote = albuns.slice(i, i + LOTE)
    const consulta = `SELECT ?mbid ?item ?tipo ?valor WHERE {
      VALUES ?mbid { ${lote.map((a) => JSON.stringify(a.mbid)).join(' ')} }
      ?item wdt:P436 ?mbid .
      OPTIONAL {
        { ?item wdt:P166 ?valor . BIND("premio" AS ?tipo) }
        UNION { ?item wdt:P1411 ?valor . BIND("indicacao" AS ?tipo) }
        UNION { ?item p:P444 ?s . ?s ps:P444 ?nota . OPTIONAL { ?s pq:P447 ?f } BIND(CONCAT(?nota, "|", COALESCE(STR(?f), "")) AS ?valor) BIND("nota" AS ?tipo) }
      }
    }`
    const url = new URL('https://query.wikidata.org/sparql')
    url.searchParams.set('format', 'json')
    url.searchParams.set('query', consulta)
    const { results } = await obterJson(url.toString(), rede)
    for (const album of lote) {
      const dele = results.bindings.filter((b) => b.mbid.value === album.mbid)
      const de = (tipo) =>
        dele.filter((b) => b.tipo?.value === tipo).map((b) => b.valor.value)
      const notas = [...new Set(de('nota'))]
      linhas.push({
        ...album,
        item: dele[0]?.item.value ?? null,
        notas,
        convertem: notas.filter((n) => notaDe0a100(n.split('|')[0]) !== null)
          .length,
        semFonte: notas.filter((n) => n.endsWith('|')).length,
        premios: new Set(de('premio')).size,
        indicacoes: new Set(de('indicacao')).size,
      })
    }
    await rede.esperar(INTERVALO)
  }
  return linhas
}

const [ranking, brasileiros] = await Promise.all([
  paginarRanking('release-groups', 1000, rede).then((lista) =>
    lista
      .filter((g) => g.release_group_mbid)
      .map((g) => ({
        mbid: g.release_group_mbid,
        album: g.release_group_name,
        artista: g.artist_name,
      })),
  ),
  albunsBrasileiros(),
])
const mil = await medir(ranking)
const br = await medir(brasileiros)

const grupos = [
  ['Top 100', mil.slice(0, 100)],
  ['Top 1000', mil],
  ['Brasileiros', br],
]
const medidas = [
  ['Tem item no Wikidata', (l) => l.item],
  ['Tem alguma nota', (l) => l.notas.length > 0],
  ['Tem nota que converte', (l) => l.convertem > 0],
  ['Tem 3 notas ou mais que convertem', (l) => l.convertem >= 3],
  ['Tem prêmio ou indicação', (l) => l.premios + l.indicacoes > 0],
  [
    'Tem nota que converte, prêmio ou indicação',
    (l) => l.convertem + l.premios + l.indicacoes > 0,
  ],
]
const pct = (linhas, f) =>
  `${((100 * linhas.filter(f).length) / linhas.length).toFixed(1).replace('.', ',')}%`
const naoConvertem = new Map()
for (const l of [...mil, ...br])
  for (const n of l.notas) {
    const valor = n.split('|')[0]
    if (notaDe0a100(valor) === null)
      naoConvertem.set(valor, (naoConvertem.get(valor) ?? 0) + 1)
  }
const resumo = `# Levantamento: crítica no Wikidata

| | ${grupos.map(([nome, l]) => `${nome} (${l.length})`).join(' | ')} |
| --- | ${grupos.map(() => '---:').join(' | ')} |
${medidas.map(([nome, f]) => `| ${nome} | ${grupos.map(([, l]) => pct(l, f)).join(' | ')} |`).join('\n')}

Notas sem fonte: ${[...mil, ...br].reduce((s, l) => s + l.semFonte, 0)} de ${[...mil, ...br].reduce((s, l) => s + l.notas.length, 0)}.

Formatos que não convertem: ${[...naoConvertem]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 25)
  .map(([v, n]) => `${v} (${n})`)
  .join(', ')}
`
mkdirSync(PASTA, { recursive: true })
writeFileSync(
  join(PASTA, 'levantamento-critica.jsonl'),
  [
    ...mil.map((l) => ({ grupo: 'ranking', ...l })),
    ...br.map((l) => ({ grupo: 'brasileiros', ...l })),
  ]
    .map((l) => JSON.stringify(l))
    .join('\n') + '\n',
)
writeFileSync(join(PASTA, 'levantamento-critica-resumo.md'), resumo)
console.log(resumo)
