// O estado do projeto em poucas linhas: o que o qa tem a mais que a main, os
// PRs abertos com os testes de cada um e se cada branch já foi publicado.
// Não muda nada. Precisa do git e do gh com acesso ao repositório.
//
// Uso: npm run situacao

import { execFileSync } from 'node:child_process'

const REPO = 'repos/victorbrlima/discoteca'
const rodar = (comando, ...args) =>
  execFileSync(comando, args, { encoding: 'utf8' }).trim()
// Só `gh api`: na nuvem, `gh pr` é recusado.
const api = (caminho) => JSON.parse(rodar('gh', 'api', `${REPO}/${caminho}`))

rodar('git', 'fetch', '--quiet', 'origin', 'main', 'qa')
const ponta = (branch) => rodar('git', 'rev-parse', `origin/${branch}`)

const entregas = rodar(
  'git',
  'log',
  '--first-parent',
  '--format=%s | %b',
  'origin/main..origin/qa',
)
  .split('\n')
  .filter((linha) => linha.startsWith('Merge pull request'))
  .map((linha) =>
    linha.replace(/^Merge pull request (#\d+) from \S+ \| /, '$1 '),
  )
console.log(`No qa e fora da produção: ${entregas.length} PRs`)
for (const entrega of entregas) console.log(`  ${entrega}`)

const abertos = api('pulls?state=open&per_page=50')
console.log(`PRs abertos: ${abertos.length}`)
for (const pr of abertos) {
  const { check_runs: testes } = api(`commits/${pr.head.sha}/check-runs`)
  const resultado = testes.some((t) => t.status !== 'completed')
    ? 'testes rodando'
    : testes.length === 0
      ? 'sem testes'
      : testes.every((t) =>
            ['success', 'skipped', 'neutral'].includes(t.conclusion),
          )
        ? 'testes verdes'
        : 'TESTES FALHARAM'
  console.log(
    `  #${pr.number} para ${pr.base.ref}${pr.draft ? ', rascunho' : ''}, ${resultado}: ${pr.title}`,
  )
}

// Cada publicação leva os dois branches; o commit do run é o de quem a pediu.
const { workflow_runs: publicacoes } = api(
  'actions/workflows/publicar.yml/runs?per_page=30',
)
for (const branch of ['main', 'qa']) {
  const run = publicacoes.find((p) => p.head_sha === ponta(branch))
  const estado = !run
    ? 'sem publicação recente deste commit'
    : run.status !== 'completed'
      ? 'publicando agora'
      : run.conclusion === 'success'
        ? 'publicado'
        : `PUBLICAÇÃO COM ERRO (${run.conclusion}): ${run.html_url}`
  console.log(`${branch} ${ponta(branch).slice(0, 7)}: ${estado}`)
}
