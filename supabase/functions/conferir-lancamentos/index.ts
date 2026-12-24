// Edge Function conferir-lancamentos (Fase 9, decisão 0038): o pg_cron a
// chama de hora em hora (supabase/push.sql). Para cada aparelho inscrito no
// push, confere os lançamentos dos artistas que a pessoa segue no MusicBrainz
// e envia o aviso, uma vez por disco. Roda no Deno do Supabase; a lógica está
// em logica.ts, testada pelo Vitest do app.
//
// Segredos (Edge Functions › Secrets): VAPID_PUBLICA, VAPID_PRIVADA e
// SEGREDO_DA_TAREFA. SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY o Supabase já
// dá. Publicada com "Verify JWT" desligado: quem a chama prova o segredo.

import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'
import {
  ARTISTAS_POR_CONSULTA,
  DIAS_DE_AVISO,
  artistasPorPessoa,
  chaveDaPessoa,
  discosDaResposta,
  endpointPermitido,
  enderecoDoLote,
  iguaisEmTempoConstante,
  inscricaoVencida,
  janelaDeLotes,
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
/** O Supabase devolve no máximo mil linhas por consulta. */
const POR_PAGINA = 1000

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Todas as linhas de uma consulta, de mil em mil. */
async function todas<T>(
  consulta: (
    de: number,
    ate: number,
  ) => PromiseLike<{
    data: T[] | null
    error: { message: string } | null
  }>,
): Promise<T[]> {
  const linhas: T[] = []
  for (let de = 0; ; de += POR_PAGINA) {
    const { data, error } = await consulta(de, de + POR_PAGINA - 1)
    if (error) throw new Error(error.message)
    linhas.push(...(data ?? []))
    if (!data || data.length < POR_PAGINA) return linhas
  }
}

/** Uma consulta ao MusicBrainz, com uma nova tentativa se ele recusar. */
async function consultar(url: string): Promise<AlbumMB[]> {
  for (let tentativa = 0; ; tentativa++) {
    const resposta = await fetch(url, {
      headers: { 'User-Agent': AGENTE, Accept: 'application/json' },
    })
    if (resposta.ok) {
      const corpo = (await resposta.json()) as {
        'release-groups'?: AlbumMB[]
      }
      return corpo['release-groups'] ?? []
    }
    if (tentativa > 0 || ![429, 503].includes(resposta.status))
      throw new Error(`MusicBrainz ${resposta.status}`)
    await esperar(3000)
  }
}

/**
 * Os lançamentos dos artistas desta rodada. Um lote que falha fica de fora
 * (os artistas dele ficam para a hora seguinte), sem derrubar os outros.
 */
async function lancamentos(
  artistas: string[],
  desde: string,
  ate: string,
): Promise<{ discos: Disco[]; conferidos: Set<string>; falhas: number }> {
  const discos: Disco[] = []
  const conferidos = new Set<string>()
  let falhas = 0
  const rodada = janelaDeLotes(
    lotes(artistas, ARTISTAS_POR_CONSULTA),
    new Date().getUTCHours(),
  )
  for (const [i, lote] of rodada.entries()) {
    if (i > 0) await esperar(INTERVALO_MS)
    try {
      discos.push(
        ...discosDaResposta(await consultar(enderecoDoLote(lote, desde, ate))),
      )
      for (const id of lote) conferidos.add(id)
    } catch {
      falhas++
    }
  }
  return { discos, conferidos, falhas }
}

async function apagarInscricao(servidor: SupabaseClient, endpoint: string) {
  await servidor.from('inscricoes_push').delete().eq('endpoint', endpoint)
}

Deno.serve(async (pedido) => {
  const segredo = Deno.env.get('SEGREDO_DA_TAREFA')
  if (
    !segredo ||
    !iguaisEmTempoConstante(pedido.headers.get('x-segredo') ?? '', segredo)
  )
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

  try {
    const inscricoes = await todas<Inscricao>((de, ate) =>
      servidor
        .from('inscricoes_push')
        .select('endpoint, user_id, ambiente, p256dh, auth')
        .order('endpoint')
        .range(de, ate),
    )
    if (inscricoes.length === 0) return Response.json({ enviados: 0 })

    const usuarios = [...new Set(inscricoes.map((i) => i.user_id))]
    const [seguidos, enviados] = await Promise.all([
      todas<LinhaDeSeguido>((de, ate) =>
        servidor
          .from('registros')
          .select('user_id, ambiente, dados')
          .eq('tabela', 'seguidos')
          .eq('excluido', false)
          .in('user_id', usuarios)
          .order('user_id')
          .order('chave')
          .range(de, ate),
      ),
      todas<{ user_id: string; ambiente: string; album_id: string }>(
        (de, ate) =>
          servidor
            .from('push_enviados')
            .select('user_id, ambiente, album_id')
            .in('user_id', usuarios)
            .order('user_id')
            .order('album_id')
            .range(de, ate),
      ),
    ])

    const porPessoa = artistasPorPessoa(seguidos)
    const todos = [...new Set([...porPessoa.values()].flat())].sort()
    if (todos.length === 0) return Response.json({ enviados: 0 })

    const hoje = new Date().toISOString().slice(0, 10)
    const { discos, conferidos, falhas } = await lancamentos(
      todos,
      somarDias(hoje, -DIAS_DE_AVISO),
      hoje,
    )

    const jaEnviados = new Map<string, Set<string>>()
    for (const e of enviados) {
      const chave = chaveDaPessoa(e.user_id, e.ambiente)
      const conjunto = jaEnviados.get(chave) ?? new Set<string>()
      conjunto.add(e.album_id)
      jaEnviados.set(chave, conjunto)
    }

    const aparelhos = new Map<string, Inscricao[]>()
    for (const i of inscricoes) {
      const chave = chaveDaPessoa(i.user_id, i.ambiente)
      aparelhos.set(chave, [...(aparelhos.get(chave) ?? []), i])
    }

    let enviadosAgora = 0
    for (const [chave, deles] of aparelhos) {
      const artistas = (porPessoa.get(chave) ?? []).filter((a) =>
        conferidos.has(a),
      )
      const novos = novosDaPessoa(
        discos,
        artistas,
        jaEnviados.get(chave) ?? new Set(),
      )
      if (novos.length === 0) continue
      const carga = JSON.stringify(textoDoPush(novos))
      let chegou = false
      for (const aparelho of deles) {
        // Um endereço fora dos serviços de push não é chamado, e sai.
        if (!endpointPermitido(aparelho.endpoint)) {
          await apagarInscricao(servidor, aparelho.endpoint)
          continue
        }
        try {
          await webpush.sendNotification(
            {
              endpoint: aparelho.endpoint,
              keys: { p256dh: aparelho.p256dh, auth: aparelho.auth },
            },
            carga,
            { TTL: 60 * 60 * 24, urgency: 'normal', timeout: 10_000 },
          )
          chegou = true
          enviadosAgora++
        } catch (falha) {
          const status = (falha as { statusCode?: number }).statusCode
          if (inscricaoVencida(status))
            await apagarInscricao(servidor, aparelho.endpoint)
        }
      }
      if (!chegou) continue
      const { user_id, ambiente } = deles[0]
      await servidor.from('push_enviados').upsert(
        novos.map((d) => ({ user_id, ambiente, album_id: d.albumId })),
        { ignoreDuplicates: true },
      )
    }

    return Response.json({ enviados: enviadosAgora, falhas })
  } catch (erro) {
    return Response.json(
      { erro: erro instanceof Error ? erro.message : 'erro' },
      { status: 500 },
    )
  }
})
