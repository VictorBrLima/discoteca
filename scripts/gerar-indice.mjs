// Gera o índice de busca do app (F1-4, decisão 0007).
//
// Uso:   node scripts/gerar-indice.mjs
//        node scripts/gerar-indice.mjs --a-partir-do-atual
//        node scripts/gerar-indice.mjs --so-musicas
// Saída: public/indice-busca-<AAAA-MM-DD>.json e src/api/indice-atual.json,
//        que diz ao app qual arquivo baixar. O índice de outra data é apagado.
//
// Sem opção, o índice sai dos rankings do ListenBrainz: até 1000 artistas,
// 1000 álbuns de estúdio e 1000 músicas, com os tipos dos álbuns e as edições
// das músicas consultados no MusicBrainz em lotes de 100. Se o ListenBrainz devolver a verificação antirrobô no
// ranking de álbuns, nada é gravado: tente mais tarde (confira antes com
// scripts/conferir-listenbrainz.mjs, que não grava nada).
//
// Com --a-partir-do-atual, o índice sai do arquivo já publicado, sem o
// ListenBrainz: os mesmos artistas, álbuns e músicas, com o nome sem acentos refeito
// pelo `normalizar` atual (F1-5).
//
// Com --so-musicas, só as músicas são consultadas; os artistas e os álbuns
// publicados ficam como estão (F1-15).
//
// Nos dois primeiros casos, os artistas ganham país, tipo e desambiguação (MusicBrainz,
// lotes de 100) e foto (Wikidata, lotes de 50), a 1 req/s; se uma fonte
// falhar, o índice sai sem o dado dela, com um aviso. Leva cerca de meio
// minuto. A lógica (e o teste) fica em scripts/indice/gerar.ts.

import { readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { atualizarMusicas, gerarIndice, refazerIndice } from './indice/gerar.ts'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')

async function lerIndiceAtual() {
  const ponteiro = JSON.parse(
    await readFile(join(RAIZ, 'src/api/indice-atual.json'), 'utf8'),
  )
  if (!ponteiro.arquivo) return null
  return JSON.parse(
    await readFile(join(RAIZ, 'public', ponteiro.arquivo), 'utf8'),
  )
}

const gerar = process.argv.includes('--so-musicas')
  ? atualizarMusicas
  : process.argv.includes('--a-partir-do-atual')
    ? refazerIndice
    : gerarIndice
const resumo = await gerar({
  obter: fetch,
  esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
  // Data local, não UTC: o arquivo leva o dia em que foi gerado aqui.
  hoje: () => new Date().toLocaleDateString('sv-SE'),
  listarPublic: () => readdir(join(RAIZ, 'public')),
  lerIndiceAtual,
  escrever: (caminho, texto) => writeFile(join(RAIZ, caminho), texto),
  apagar: (caminho) => rm(join(RAIZ, caminho)),
  avisar: (mensagem) => console.warn('aviso:', mensagem),
}).catch((erro) => {
  console.error(`Nada foi gravado. ${erro.message}`)
  process.exit(1)
})

console.log(
  `Gravado public/${resumo.arquivo}: ${resumo.artistas} artistas` +
    (resumo.artistasTiradosDosAlbuns ? ' (tirados dos álbuns)' : '') +
    `, ${resumo.albuns} álbuns e ${resumo.musicas} músicas.`,
)
