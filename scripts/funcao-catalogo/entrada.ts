// Edge Function atualizar-catalogo (decisão 0077): o pg_cron a chama a cada
// dois minutos (supabase/catalogo.sql). O arquivo que vai para o painel é
// supabase/functions/atualizar-catalogo/index.ts, gerado deste por
// `npm run gerar-funcao`.
//
// Segredo: SEGREDO_DA_TAREFA, o mesmo da conferir-lancamentos. SUPABASE_URL e
// SUPABASE_SERVICE_ROLE_KEY o Supabase já dá. Publicada com "Verify JWT"
// desligado: quem a chama prova o segredo.

import { iguaisEmTempoConstante } from '../../supabase/functions/conferir-lancamentos/logica'
import {
  filasDasFontes,
  rodada,
  type BancoDoCatalogo,
  type ItemDaFila,
} from './rodada'

declare const Deno: {
  env: { get(nome: string): string | undefined }
  serve(responder: (pedido: Request) => Promise<Response>): void
}

/** Nada novo começa depois disto: a rodada seguinte sai aos 120 s. */
const COMECAR_ATE_MS = 90_000
/** O que ficou preso para aqui; o Supabase encerra a função aos 150 s. */
const PARAR_EM_MS = 115_000

async function chamar<T>(funcao: string, corpo: unknown): Promise<T> {
  const chave = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const resposta = await fetch(
    `${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/${funcao}`,
    {
      method: 'POST',
      headers: {
        apikey: chave,
        Authorization: `Bearer ${chave}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(corpo),
    },
  )
  if (!resposta.ok)
    throw new Error(`${funcao} ${resposta.status}: ${await resposta.text()}`)
  const texto = await resposta.text()
  return (texto ? JSON.parse(texto) : null) as T
}

const banco: BancoDoCatalogo = {
  async pegar(tipos) {
    const itens = await chamar<ItemDaFila[]>('catalogo_pegar', {
      p_tipos: tipos,
    })
    return itens[0] ?? null
  },
  async guardar(item, { respostas, nomes, filhos }) {
    await chamar('catalogo_guardar', {
      p_tipo: item.tipo,
      p_id: item.id,
      p_respostas: respostas,
      p_nomes: nomes,
      p_filhos: filhos,
      p_prioridade: item.prioridade,
    })
  },
  async guardarCapa(album, caminho) {
    await chamar('catalogo_guardar_capa', { p_id: album, p_caminho: caminho })
  },
  async falhou(item, desistir) {
    await chamar('catalogo_falhou', {
      p_tipo: item.tipo,
      p_id: item.id,
      p_desistir: desistir,
    })
  },
}

Deno.serve(async (pedido) => {
  const segredo = Deno.env.get('SEGREDO_DA_TAREFA')
  if (
    !segredo ||
    !iguaisEmTempoConstante(pedido.headers.get('x-segredo') ?? '', segredo)
  )
    return new Response('não autorizado', { status: 401 })
  const inicio = Date.now()
  try {
    return Response.json(
      await rodada(
        banco,
        { filas: filasDasFontes(), signal: AbortSignal.timeout(PARAR_EM_MS) },
        () => Date.now() - inicio > COMECAR_ATE_MS,
      ),
    )
  } catch (erro) {
    return Response.json(
      { erro: erro instanceof Error ? erro.message : 'erro' },
      { status: 500 },
    )
  }
})
