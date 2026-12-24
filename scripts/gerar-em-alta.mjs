// Gera o Em alta por país (Fase 6, decisão 0035).
//
// Uso:   node scripts/gerar-em-alta.mjs <saída.json> [<outra saída.json>…]
// Ex.:   node scripts/gerar-em-alta.mjs public/dados/em-alta.json
//
// Lê o ranking de álbuns mais tocados da Apple Music no Brasil, em Portugal,
// nos Estados Unidos e no Reino Unido e acha cada álbum no MusicBrainz, a
// 1 req/s (uns dois minutos). Os álbuns sem correspondência ficam de fora,
// com a posição de cada um mantida. Roda todo dia no workflow Publicar; o
// arquivo não vai para o repositório. A lógica (e o teste) fica em
// scripts/em-alta/gerar.ts.

import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { gerarEmAlta } from './em-alta/gerar.ts'

const saidas = process.argv.slice(2)
if (saidas.length === 0) {
  console.error('Diga onde gravar: node scripts/gerar-em-alta.mjs <saída.json>')
  process.exit(1)
}
const emAlta = await gerarEmAlta({
  obter: fetch,
  esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
  agora: () => new Date(),
  avisar: (mensagem) => console.warn('aviso:', mensagem),
}).catch((erro) => {
  console.error(`Nada foi gravado. ${erro.message}`)
  process.exit(1)
})
const texto = JSON.stringify(emAlta)
for (const saida of saidas) {
  await mkdir(dirname(saida), { recursive: true })
  await writeFile(saida, texto)
}
console.log(
  `Gravado: ${emAlta.paises.map((p) => `${p.nome} ${p.albuns.length}`).join(', ')}.`,
)
