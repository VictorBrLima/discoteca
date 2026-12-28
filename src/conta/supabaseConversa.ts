// Os comentários por disco no Supabase (decisão 0068, supabase/conversar.sql).
// Antes de esse script rodar, a conversa não aparece e o resto segue igual.

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Ambiente } from '../ambiente'
import type { MotivoDaDenuncia } from './comunidade'
import {
  ErroDaConversa,
  type AvisoDaConversa,
  type Comentario,
  type Conversa,
  type ServicoDaConversa,
} from './conversa'
import { perfilDe, servidorAntigo } from './supabaseComunidade'

/** Os comentários que um disco traz, contando as respostas. */
const POR_DISCO = 500
/** O máximo que o Supabase devolve por pedido. */
const POR_PAGINA = 1000

interface LinhaDoComentario {
  id: string
  resposta_a: string | null
  texto: string | null
  criado_em: string
  autor_id: string | null
  arroba: string | null
  nome: string | null
  foto: string | null
  curtidas: number
  curti: boolean
}

interface LinhaDoAviso {
  tipo: AvisoDaConversa['tipo']
  em: string
  comentario_id: string
  album_id: string
  titulo: string
  texto: string
  arroba: string | null
  nome: string | null
  foto: string | null
}

const comentarioDe = (l: LinhaDoComentario): Comentario => ({
  id: l.id,
  autor:
    l.autor_id && l.arroba
      ? perfilDe({
          user_id: l.autor_id,
          arroba: l.arroba,
          nome: l.nome,
          foto: l.foto,
        })
      : undefined,
  texto: l.texto ?? undefined,
  criadoEm: l.criado_em,
  curtidas: l.curtidas,
  curti: l.curti,
})

/** As linhas, da mais nova, viram conversas com as respostas em ordem. */
export function conversasDe(linhas: readonly LinhaDoComentario[]): Conversa[] {
  const conversas = new Map<string, Conversa>()
  for (const l of linhas)
    if (!l.resposta_a)
      conversas.set(l.id, { ...comentarioDe(l), respostas: [] })
  for (const l of linhas) {
    if (!l.resposta_a) continue
    let conversa = conversas.get(l.resposta_a)
    if (!conversa) {
      // Sem o começo, a resposta ainda aparece: quem a escreveu pode apagá-la.
      conversa = {
        id: l.resposta_a,
        criadoEm: l.criado_em,
        curtidas: 0,
        curti: false,
        semComeco: true,
        respostas: [],
      }
      conversas.set(l.resposta_a, conversa)
    }
    conversa.respostas.unshift(comentarioDe(l))
  }
  return [...conversas.values()]
}

function falha(erro: unknown): never {
  const mensagem = (erro as { message?: string } | null)?.message
  throw new ErroDaConversa(
    mensagem === 'limite'
      ? 'limite'
      : mensagem === 'nao_existe'
        ? 'nao-existe'
        : 'outro',
    mensagem,
  )
}

export function criarConversa(
  supabase: () => Promise<SupabaseClient>,
  ambiente: Ambiente['nome'],
): ServicoDaConversa {
  async function chamar(funcao: string, parametros: Record<string, unknown>) {
    const { error } = await (await supabase()).rpc(funcao, parametros)
    if (error) falha(error)
  }

  /** Uma leitura; null se o servidor ainda não a conhece. */
  async function ler<T>(
    funcao: string,
    parametros: Record<string, unknown>,
  ): Promise<T[] | null> {
    const { data, error } = await (await supabase()).rpc(funcao, parametros)
    if (servidorAntigo(error)) return null
    if (error) falha(error)
    return (data ?? []) as T[]
  }

  return {
    async doDisco(albumId) {
      const { data, error } = await (
        await supabase()
      )
        .from('comentarios_visiveis')
        .select(
          'id,resposta_a,texto,criado_em,autor_id,arroba,nome,foto,curtidas,curti',
        )
        .eq('ambiente', ambiente)
        .eq('album_id', albumId)
        .order('criado_em', { ascending: false })
        .limit(POR_DISCO)
      if (servidorAntigo(error)) return null
      if (error) falha(error)
      return conversasDe((data ?? []) as LinhaDoComentario[])
    },

    comentar: ({ albumId, titulo, artista }, texto, respostaA) =>
      chamar('comentar', {
        p_ambiente: ambiente,
        p_album: albumId,
        p_retrato: { titulo, artista },
        p_texto: texto,
        p_resposta_a: respostaA ?? null,
      }),

    apagar: (id) => chamar('apagar_comentario', { p_id: id }),

    curtir: (id, curtir) =>
      chamar('curtir_comentario', { p_id: id, p_curtir: curtir }),

    denunciar: (id, motivo, detalhe) =>
      chamar('denunciar_comentario', {
        p_id: id,
        p_motivo: motivo,
        p_detalhe: detalhe ?? null,
      }),

    async avisos() {
      const linhas = await ler<LinhaDoAviso>('avisos_da_conversa', {
        p_ambiente: ambiente,
      })
      return (linhas ?? []).flatMap((l): AvisoDaConversa[] => {
        const base = { em: l.em, albumId: l.album_id, titulo: l.titulo }
        if (l.tipo === 'retirado')
          return [{ ...base, tipo: 'retirado', motivo: l.texto }]
        return l.arroba
          ? [
              {
                ...base,
                tipo: l.tipo,
                comentarioId: l.comentario_id,
                texto: l.texto,
                quem: perfilDe({ ...l, user_id: '', arroba: l.arroba }),
              },
            ]
          : []
      })
    },

    async meus() {
      const s = await supabase()
      const eu = (await s.auth.getSession()).data.session?.user.id
      if (!eu) throw new ErroDaConversa('outro', 'sem sessão')
      const todos: {
        album_id: string
        titulo: string
        artista: string
        texto: string
        resposta_a: string | null
        criado_em: string
      }[] = []
      for (;;) {
        const { data, error } = await s
          .from('comentarios_visiveis')
          .select('id,album_id,titulo,artista,texto,resposta_a,criado_em')
          .eq('ambiente', ambiente)
          .eq('autor_id', eu)
          .order('criado_em')
          .order('id')
          .range(todos.length, todos.length + POR_PAGINA - 1)
        if (servidorAntigo(error)) return []
        if (error) falha(error)
        todos.push(...((data ?? []) as typeof todos))
        if ((data ?? []).length < POR_PAGINA) break
      }
      return todos.map((l) => ({
        albumId: l.album_id,
        titulo: l.titulo,
        artista: l.artista,
        texto: l.texto,
        resposta: l.resposta_a !== null,
        criadoEm: l.criado_em,
      }))
    },

    async denunciados() {
      const linhas = await ler<{
        id: string
        album_id: string
        titulo: string
        artista: string
        texto: string
        autor_id: string
        arroba: string
        nome: string | null
        foto: string | null
        motivos: { motivo: MotivoDaDenuncia; detalhe: string | null }[]
      }>('comentarios_denunciados', { p_ambiente: ambiente })
      return (linhas ?? []).map((l) => ({
        id: l.id,
        albumId: l.album_id,
        titulo: l.titulo,
        artista: l.artista,
        texto: l.texto,
        autor: perfilDe({ ...l, user_id: l.autor_id }),
        motivos: l.motivos.map((m) => ({
          motivo: m.motivo,
          detalhe: m.detalhe ?? undefined,
        })),
      }))
    },

    decidir: (id, motivo) =>
      chamar('decidir_comentario', {
        p_id: id,
        p_tirar: motivo !== undefined,
        p_motivo: motivo ?? null,
      }),
  }
}
