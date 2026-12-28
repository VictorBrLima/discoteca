// Gera o Em alta por país (Fase 6, decisão 0035).
//
// Uso:   node scripts/gerar-em-alta.mjs [--se-faltar] <saída.json> [<outra saída.json>…]
// Ex.:   node scripts/gerar-em-alta.mjs public/dados/em-alta.json
//
// Lê o ranking de álbuns mais tocados da Apple Music no Brasil, em Portugal,
// nos Estados Unidos e no Reino Unido e acha cada álbum no MusicBrainz, a
// 1 req/s (uns dois minutos). Os álbuns sem correspondência ficam de fora,
// com a posição de cada um mantida. Se a primeira saída já existe, os álbuns
// dela são reaproveitados, e só os novos vão ao MusicBrainz; o que ele não
// responde é tentado de novo minutos depois (decisão 0106). Com --se-faltar,
// não faz nada quando o arquivo já é o de hoje e está completo.
// Roda todo dia no workflow Publicar; o arquivo não vai para o repositório. A lógica (e o teste) fica em
// scripts/em-alta/gerar.ts.

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { completoHoje, gerarEmAlta } from './em-alta/gerar.ts'

const argumentos = process.argv.slice(2)
const seFaltar = argumentos.includes('--se-faltar')
const saidas = argumentos.filter((a) => a !== '--se-faltar')
if (saidas.length === 0) {
  console.error('Diga onde gravar: node scripts/gerar-em-alta.mjs <saída.json>')
  process.exit(1)
}

/** O arquivo publicado antes; sem ele, ou estragado, começa do zero. */
async function lerAnterior() {
  try {
    const lido = JSON.parse(await readFile(saidas[0], 'utf8'))
    return Array.isArray(lido?.paises) ? lido : undefined
  } catch {
    return undefined
  }
}

const anterior = await lerAnterior()
if (seFaltar && completoHoje(anterior, new Date())) {
  console.log('O arquivo de hoje já está completo.')
  process.exit(0)
}
let gravou = false
const emAlta = await gerarEmAlta(
  {
    obter: fetch,
    esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
    agora: () => new Date(),
    avisar: (mensagem) => console.warn('aviso:', mensagem),
    gravar: async (parcial) => {
      const texto = JSON.stringify(parcial)
      for (const saida of saidas) {
        await mkdir(dirname(saida), { recursive: true })
        await writeFile(saida, texto)
      }
      gravou = true
    },
  },
  anterior,
).catch((erro) => {
  console.error(
    `${gravou ? 'Parou depois de gravar.' : 'Nada foi gravado.'} ${erro.message}`,
  )
  process.exit(1)
})
console.log(
  `Gravado: ${emAlta.paises.map((p) => `${p.nome} ${p.albuns.length}`).join(', ')}. Faltam ${emAlta.faltam}.`,
)
