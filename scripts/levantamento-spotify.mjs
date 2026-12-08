// Levantamento: quantos dos álbuns mais ouvidos têm link do Spotify no MusicBrainz?
//
// Uso:   node scripts/levantamento-spotify.mjs [quantidade]   (padrão: 5000)
// Saída: scripts/saida/levantamento-spotify.jsonl  (uma linha por álbum; pode ser retomado)
//        scripts/saida/levantamento-spotify-resumo.md (resumo, refeito ao final e a cada 250 álbuns)
//
// Roda fora do app: não usa src/api. Respeita 1 requisição por segundo no MusicBrainz.

import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const TOTAL = Number(process.argv[2] ?? 5000)
const UA = 'Discoteca/0.1 (https://github.com/VictorBrLima/discoteca)'
const PASTA = join(dirname(fileURLToPath(import.meta.url)), 'saida')
const ARQ = join(PASTA, 'levantamento-spotify.jsonl')
const RESUMO = join(PASTA, 'levantamento-spotify-resumo.md')
const INTERVALO_MB = 1100 // ms entre requisições ao MusicBrainz
const MAX_PAGINAS = 3 // até 300 edições por álbum

const dormir = (ms) => new Promise((r) => setTimeout(r, ms))
const anoDe = (d) => (d ? Number(String(d).slice(0, 4)) : null)

// Cópia fiel de reissueTag do protótipo (prototipo/discoteca.html), para medir a regra atual.
function reissueTag(r, rgYear) {
  const s = (r.title + ' ' + (r.disambiguation || '')).toLowerCase()
  if (/remaster/.test(s)) return 'Remaster'
  if (
    /deluxe|expanded|special|collector|anniversary|edition|edição|oknotok|bonus/.test(
      s,
    )
  )
    return 'Edição especial'
  const y = anoDe(r.date)
  if (y && rgYear && y > rgYear + 1) return 'Reedição'
  return null
}

async function obter(url, tentativas = 4) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
      })
      if (r.ok) return await r.json()
      if (
        (r.status === 503 || r.status === 429 || r.status >= 500) &&
        i < tentativas
      ) {
        await dormir(3000 * i)
        continue
      }
      throw new Error(`HTTP ${r.status} em ${url}`)
    } catch (e) {
      if (i >= tentativas) throw e
      await dormir(3000 * i)
    }
  }
}

let proximoMB = 0
async function mb(caminho) {
  const espera = proximoMB - Date.now()
  if (espera > 0) await dormir(espera)
  proximoMB = Date.now() + INTERVALO_MB
  return obter('https://musicbrainz.org/ws/2/' + caminho + '&fmt=json')
}

async function topAlbuns(total) {
  const lista = []
  while (lista.length < total) {
    const n = Math.min(1000, total - lista.length)
    const j = await obter(
      `https://api.listenbrainz.org/1/stats/sitewide/release-groups?range=all_time&count=${n}&offset=${lista.length}`,
    )
    const pagina = j.payload?.release_groups ?? []
    if (!pagina.length) break
    lista.push(...pagina)
    await dormir(500)
  }
  return lista.slice(0, total)
}

function classificar(edicoes) {
  const datas = edicoes
    .map((e) => e.date)
    .filter(Boolean)
    .sort()
  const rgYear = anoDe(datas[0])
  let comLink = edicoes.filter((e) => e.spotify.length)
  if (!edicoes.length) return { categoria: 'sem_edicao_oficial', rgYear }
  if (!comLink.length) return { categoria: 'sem_link', rgYear }
  const tags = comLink.map((e) => reissueTag(e, rgYear))
  let categoria
  if (tags.some((t) => t === null)) categoria = 'link_na_original'
  else if (tags.some((t) => t === 'Reedição'))
    categoria = 'link_so_em_data_posterior'
  else categoria = 'link_so_em_remaster_ou_especial'
  return { categoria, rgYear, tags }
}

async function analisar(rg) {
  const edicoes = []
  let tipo = null
  for (let p = 0; p < MAX_PAGINAS; p++) {
    const j = await mb(
      `release?release-group=${rg.release_group_mbid}&inc=url-rels+release-groups&limit=100&offset=${p * 100}`,
    )
    for (const r of j.releases ?? []) {
      tipo ??= r['release-group']?.['primary-type'] ?? null
      if (r.status && r.status !== 'Official') continue
      edicoes.push({
        title: r.title,
        disambiguation: r.disambiguation || '',
        date: r.date || '',
        spotify: (r.relations ?? [])
          .map((x) => x.url?.resource ?? '')
          .filter((u) =>
            /open\.spotify\.com\/(intl-[a-z]{2}\/)?album\//.test(u),
          ),
      })
    }
    if ((p + 1) * 100 >= (j['release-count'] ?? 0)) break
  }
  const c = classificar(edicoes)
  return {
    mbid: rg.release_group_mbid,
    album: rg.release_group_name,
    artista: rg.artist_name,
    ouvintes: rg.listen_count,
    tipo,
    ano: c.rgYear,
    edicoes: edicoes.length,
    edicoesComLink: edicoes.filter((e) => e.spotify.length).length,
    categoria: c.categoria,
  }
}

function escreverResumo(linhas) {
  const n = linhas.length
  const pct = (k) => ((100 * k) / (n || 1)).toFixed(1) + '%'
  const conta = (f) => linhas.filter(f).length
  const cats = [
    'link_na_original',
    'link_so_em_data_posterior',
    'link_so_em_remaster_ou_especial',
    'sem_link',
    'sem_edicao_oficial',
    'erro',
  ]
  const desc = {
    link_na_original: 'Link numa edição que a regra atual considera original',
    link_so_em_data_posterior:
      'Link só em edição de data posterior (sem “remaster” no título) — a regra atual chamaria de reedição',
    link_so_em_remaster_ou_especial: 'Link só em remaster ou edição especial',
    sem_link: 'Nenhuma edição com link do Spotify',
    sem_edicao_oficial: 'Sem edição oficial no MusicBrainz',
    erro: 'Erro ao consultar',
  }
  let md = `# Levantamento: links do Spotify no MusicBrainz\n\n`
  md += `${n} álbuns analisados (ranking geral do ListenBrainz, todos os tempos). Atualizado em ${new Date().toISOString()}.\n\n`
  md += `| Situação | Álbuns | % |\n| --- | ---: | ---: |\n`
  for (const k of cats)
    md += `| ${desc[k]} | ${conta((l) => l.categoria === k)} | ${pct(conta((l) => l.categoria === k))} |\n`
  md += `\n## Por década do lançamento original\n\n| Década | Álbuns | Com algum link | Link na original | Sem link |\n| --- | ---: | ---: | ---: | ---: |\n`
  const decadas = [
    ...new Set(
      linhas.map((l) => (l.ano ? Math.floor(l.ano / 10) * 10 : 'sem data')),
    ),
  ].sort()
  for (const d of decadas) {
    const g = linhas.filter(
      (l) => (l.ano ? Math.floor(l.ano / 10) * 10 : 'sem data') === d,
    )
    const t = g.length
    const algum = g.filter((l) => l.categoria.startsWith('link_')).length
    const orig = g.filter((l) => l.categoria === 'link_na_original').length
    const sem = g.filter((l) => l.categoria === 'sem_link').length
    md += `| ${d} | ${t} | ${algum} | ${orig} | ${sem} |\n`
  }
  md += `\n## Exemplos sem link (os 30 mais ouvidos)\n\n`
  for (const l of linhas.filter((l) => l.categoria === 'sem_link').slice(0, 30))
    md += `- ${l.artista} — ${l.album} (${l.ano ?? '?'})\n`
  md += `\n## Exemplos com link só em data posterior (os 30 mais ouvidos)\n\n`
  for (const l of linhas
    .filter((l) => l.categoria === 'link_so_em_data_posterior')
    .slice(0, 30))
    md += `- ${l.artista} — ${l.album} (${l.ano ?? '?'})\n`
  writeFileSync(RESUMO, md)
}

async function main() {
  mkdirSync(PASTA, { recursive: true })
  const feitas = existsSync(ARQ)
    ? readFileSync(ARQ, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l))
    : []
  const jaFeitos = new Set(feitas.map((l) => l.mbid))
  console.log(`Buscando os ${TOTAL} álbuns mais ouvidos no ListenBrainz...`)
  const albuns = await topAlbuns(TOTAL)
  const faltam = albuns.filter((a) => !jaFeitos.has(a.release_group_mbid))
  console.log(
    `${albuns.length} no ranking; ${feitas.length} já analisados; faltam ${faltam.length} (~${Math.ceil((faltam.length * 1.2) / 60)} min).`,
  )
  const linhas = [...feitas]
  for (const [i, rg] of faltam.entries()) {
    let linha
    try {
      linha = await analisar(rg)
    } catch (e) {
      linha = {
        mbid: rg.release_group_mbid,
        album: rg.release_group_name,
        artista: rg.artist_name,
        categoria: 'erro',
        erro: String(e.message ?? e),
      }
    }
    appendFileSync(ARQ, JSON.stringify(linha) + '\n')
    linhas.push(linha)
    if ((i + 1) % 50 === 0)
      console.log(
        `${feitas.length + i + 1}/${albuns.length} — ${linha.artista} — ${linha.album}: ${linha.categoria}`,
      )
    if ((i + 1) % 250 === 0) escreverResumo(linhas)
  }
  escreverResumo(linhas)
  console.log(`Pronto. Resumo em ${RESUMO}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
