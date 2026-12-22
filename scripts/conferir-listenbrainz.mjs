// Confere se a API do ListenBrainz está respondendo JSON ou a verificação
// antirrobô (página "Verifying your browser", ver Riscos em docs/fase-1.md).
// Rode antes de gravar fixtures do ListenBrainz ou de gerar o índice.
//
// Uso:   node scripts/conferir-listenbrainz.mjs
// Saída: uma linha por ranking, "ok" ou "bloqueado". Não grava nada.
//
// Um pedido por ranking, com 1,1 s entre eles. O `count` muda a cada vez
// para a resposta não vir de um cache na frente da API, que pode responder
// mesmo com a verificação ligada.

import { INTERVALO, obterJson, RespostaNaoJson } from './rede.ts'

const RANKINGS = ['release-groups', 'artists', 'recordings']
const rede = {
  obter: fetch,
  esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
}
const count = 2 + (Date.now() % 20)

let todosOk = true
for (const [i, ranking] of RANKINGS.entries()) {
  if (i > 0) await rede.esperar(INTERVALO)
  const url = `https://api.listenbrainz.org/1/stats/sitewide/${ranking}?range=all_time&count=${count}&offset=0`
  try {
    await obterJson(url, rede)
    console.log(`${ranking}: ok`)
  } catch (erro) {
    todosOk = false
    const motivo =
      erro instanceof RespostaNaoJson
        ? 'bloqueado (verificação antirrobô)'
        : erro.message
    console.log(`${ranking}: ${motivo}`)
  }
}
process.exit(todosOk ? 0 : 1)
