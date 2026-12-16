// Gera o índice de busca do app (F1-4, decisão 0007).
//
// Uso:   node scripts/gerar-indice.mjs
// Saída: public/indice-busca-<AAAA-MM-DD>.json (até 1000 artistas e 1000
//        álbuns de estúdio dos rankings do ListenBrainz) e
//        src/api/indice-atual.json, que diz ao app qual arquivo baixar.
//        O índice da data anterior é apagado.
//
// Leva alguns segundos: o ranking a 1 req/s e os tipos dos álbuns no
// MusicBrainz em lotes de 100. Se o ListenBrainz devolver a verificação
// antirrobô no ranking de álbuns, nada é gravado: tente mais tarde (confira
// antes com scripts/conferir-listenbrainz.mjs, que não grava nada). A
// lógica (e o teste) fica em scripts/indice/gerar.ts.

import { readdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gerarIndice } from './indice/gerar.ts'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')

const resumo = await gerarIndice({
  obter: fetch,
  esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
  // Data local, não UTC: o arquivo leva o dia em que foi gerado aqui.
  hoje: () => new Date().toLocaleDateString('sv-SE'),
  listarPublic: () => readdir(join(RAIZ, 'public')),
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
    ` e ${resumo.albuns} álbuns.`,
)
