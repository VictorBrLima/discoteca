// Edge Function conferir-lancamentos (Fase 9, decisão 0038): o pg_cron a
// chama de hora em hora (supabase/push.sql). Para cada aparelho inscrito no
// push, confere os lançamentos dos artistas que a pessoa segue no MusicBrainz
// e envia o aviso, uma vez por disco. Roda no Deno do Supabase; a lógica está
// em logica.ts, testada pelo Vitest do app.
//
// Segredos (Edge Functions › Secrets): VAPID_PUBLICA, VAPID_PRIVADA e
// SEGREDO_DA_TAREFA. SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY o Supabase já
// dá. Publicada com "Verify JWT" desligado: quem a chama prova o segredo.

import { createClient } from 'jsr:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'
import {
  ARTISTAS_POR_CONSULTA,
  DIAS_DE_AVISO,
  artistasPorPessoa,
  chaveDaPessoa,
  discosDaResposta,
  enderecoDoLote,
  inscricaoVencida,
  lotes,
  novosDaPessoa,
  somarDias,
  textoDoPush,
  type AlbumMB,
  type Disco,
  type Inscricao,
  type LinhaDeSeguido,
} from './logica.ts'

// A identificação de cada fonte (decisão 0014), sem dado de ninguém.
const AGENTE = 'Discoteca/0.1 (https://github.com/VictorBrLima/discoteca)'
/** O MusicBrainz pede no máximo uma consulta por segundo. */
const INTERVALO_MS = 1100

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function lancamentos(
  artistas: string[],
  desde: string,
  ate: string,
): Promise<Disco[]> {
  const discos: Disco[] = []
  for (const [i, lote] of lotes(artistas, ARTISTAS_POR_CONSULTA).entries()) {
    if (i > 0) await esperar(INTERVALO_MS)
    const resposta = await fetch(enderecoDoLote(lote, desde, ate), {
      headers: { 'User-Agent': AGENTE, Accept: 'application/json' },
    })
    if (!resposta.ok) throw new Error(`MusicBrainz ${resposta.status}`)
    const corpo = (await resposta.json()) as { 'release-groups'?: AlbumMB[] }
    discos.push(...discosDaResposta(corpo['release-groups'] ?? []))
  }
  return discos
}

Deno.serve(async (pedido) => {
  const segredo = Deno.env.get('SEGREDO_DA_TAREFA')
  if (!segredo || pedido.headers.get('x-segredo') !== segredo)
    return new Response('não autorizado', { status: 401 })

  const servidor = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  )
  webpush.setVapidDetails(
    'https://github.com/VictorBrLima/discoteca',
    Deno.env.get('VAPID_PUBLICA')!,
    Deno.env.get('VAPID_PRIVADA')!,
  )

  const { data: inscricoes, error: e1 } = await servidor
    .from('inscricoes_push')
    .select('endpoint, user_id, ambiente, p256dh, auth')
  if (e1) return Response.json({ erro: e1.message }, { status: 500 })
  if (!inscricoes?.length) return Response.json({ enviados: 0 })

  const usuarios = [...new Set(inscricoes.map((i) => i.user_id))]
  const [{ data: seguidos, error: e2 }, { data: enviados, error: e3 }] =
    await Promise.all([
      servidor
        .from('registros')
        .select('user_id, ambiente, dados')
        .eq('tabela', 'seguidos')
        .eq('excluido', false)
        .in('user_id', usuarios),
      servidor
        .from('push_enviados')
        .select('user_id, ambiente, album_id')
        .in('user_id', usuarios),
    ])
  if (e2 || e3)
    return Response.json({ erro: (e2 ?? e3)!.message }, { status: 500 })

  const porPessoa = artistasPorPessoa((seguidos ?? []) as LinhaDeSeguido[])
  const todos = [...new Set([...porPessoa.values()].flat())].sort()
  if (todos.length === 0) return Response.json({ enviados: 0 })

  const hoje = new Date().toISOString().slice(0, 10)
  const discos = await lancamentos(todos, somarDias(hoje, -DIAS_DE_AVISO), hoje)

  const jaEnviados = new Map<string, Set<string>>()
  for (const e of enviados ?? []) {
    const chave = chaveDaPessoa(e.user_id, e.ambiente)
    const conjunto = jaEnviados.get(chave) ?? new Set<string>()
    conjunto.add(e.album_id)
    jaEnviados.set(chave, conjunto)
  }

  const aparelhos = new Map<string, Inscricao[]>()
  for (const i of inscricoes as Inscricao[]) {
    const chave = chaveDaPessoa(i.user_id, i.ambiente)
    aparelhos.set(chave, [...(aparelhos.get(chave) ?? []), i])
  }

  let enviadosAgora = 0
  for (const [chave, deles] of aparelhos) {
    const novos = novosDaPessoa(
      discos,
      porPessoa.get(chave) ?? [],
      jaEnviados.get(chave) ?? new Set(),
    )
    if (novos.length === 0) continue
    const carga = JSON.stringify(textoDoPush(novos))
    let chegou = false
    for (const aparelho of deles) {
      try {
        await webpush.sendNotification(
          {
            endpoint: aparelho.endpoint,
            keys: { p256dh: aparelho.p256dh, auth: aparelho.auth },
          },
          carga,
          { TTL: 60 * 60 * 24, urgency: 'normal' },
        )
        chegou = true
        enviadosAgora++
      } catch (falha) {
        const status = (falha as { statusCode?: number }).statusCode
        if (inscricaoVencida(status))
          await servidor
            .from('inscricoes_push')
            .delete()
            .eq('endpoint', aparelho.endpoint)
      }
    }
    if (!chegou) continue
    const { user_id, ambiente } = deles[0]
    await servidor.from('push_enviados').upsert(
      novos.map((d) => ({ user_id, ambiente, album_id: d.albumId })),
      { ignoreDuplicates: true },
    )
  }

  return Response.json({ enviados: enviadosAgora })
})
