// A comunidade no Supabase (Fase 9, decisão 0038; supabase/comunidade.sql).
// As publicações dos outros vêm da view `publicacoes_visiveis`, que só mostra
// o que foi publicado, com o conteúdo atual do registro sincronizado.

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Ambiente } from '../ambiente'
import type { ItemDeLista, RetratoDeAlbum } from '../dados/banco'
import { notaGuardadaValida } from '../dominio/registro'
import {
  fotoPermitida,
  ErroDaComunidade,
  POR_PAGINA_DO_FEED,
  type ListaPublica,
  type Perfil,
  type Publicacao,
  type QuemVe,
  type ResenhaPublica,
  type ServicoDaComunidade,
} from './comunidade'

/** Uma linha da view publicacoes_visiveis. */
export interface LinhaDaPublicacao {
  id: string
  tipo: 'resenha' | 'lista'
  publicado_em: string
  autor_id: string
  arroba: string
  nome: string | null
  foto: string | null
  dados: Record<string, unknown>
  itens: ItemDeLista[] | null
  curtidas: number
  curti: boolean
}

interface LinhaDoPerfil {
  user_id: string
  arroba: string
  nome: string | null
  foto: string | null
}

export const perfilDe = (l: LinhaDoPerfil): Perfil => ({
  id: l.user_id,
  arroba: l.arroba,
  nome: l.nome ?? undefined,
  foto: l.foto ?? undefined,
})

export function publicacaoDe(l: LinhaDaPublicacao): Publicacao {
  const base = {
    id: l.id,
    autor: perfilDe({ ...l, user_id: l.autor_id }),
    publicadaEm: l.publicado_em,
    curtidas: l.curtidas,
    curti: l.curti,
  }
  if (l.tipo === 'lista')
    return {
      ...base,
      tipo: 'lista',
      nome: String(l.dados.nome ?? ''),
      discos: discosDe(l.dados.discos),
      ranking: l.dados.ranking === true ? true : undefined,
      itens: (l.itens ?? []).map(
        ({ gravacaoId, albumId, edicaoId, retrato }) => ({
          gravacaoId,
          albumId,
          edicaoId,
          retrato,
        }),
      ),
    }
  const d = l.dados as {
    albumId: string
    retrato: RetratoDeAlbum
    data: string
    nota?: number
    resenha?: string
  }
  return {
    ...base,
    tipo: 'resenha',
    albumId: d.albumId,
    retrato: d.retrato,
    data: d.data,
    nota: d.nota,
    resenha: d.resenha,
  }
}

/** Os discos de uma lista de discos; undefined numa lista de faixas. */
function discosDe(guardados: unknown): RetratoDeAlbum[] | undefined {
  return Array.isArray(guardados)
    ? (guardados as RetratoDeAlbum[])
        // Vêm do navegador de outra pessoa: um campo torto derrubaria a tela.
        .filter((d) =>
          [d?.albumId, d?.titulo, d?.artista].every(
            (campo) => typeof campo === 'string',
          ),
        )
        .map((d) => ({ ...d, ano: typeof d.ano === 'number' ? d.ano : null }))
    : undefined
}

/**
 * O servidor ainda não conhece a coluna, a função ou a view: falta rodar o
 * perfil-e-listas.sql ou o conversar.sql. O app segue como antes deles.
 */
export const servidorAntigo = (erro: { code?: string } | null) =>
  ['PGRST202', 'PGRST204', 'PGRST205', '42703', '42883', '42P01'].includes(
    erro?.code ?? '',
  )

/** O destaque olha para as publicações dos últimos dias. */
const DIAS_DO_DESTAQUE = 90
const EM_DESTAQUE = 20

const CAMPOS_DO_PERFIL = 'user_id,arroba,nome,foto'

export function criarComunidade(
  supabase: () => Promise<SupabaseClient>,
  ambiente: Ambiente['nome'],
): ServicoDaComunidade {
  async function cliente() {
    const s = await supabase()
    const id = (await s.auth.getSession()).data.session?.user.id
    if (!id) throw new ErroDaComunidade('outro', 'sem sessão')
    return { s, eu: id }
  }

  function falha(erro: unknown): never {
    throw new ErroDaComunidade(
      'outro',
      (erro as { message?: string } | null)?.message,
    )
  }

  async function publicacoes(
    filtrar: (
      q: ReturnType<ReturnType<SupabaseClient['from']>['select']>,
    ) => typeof q,
  ): Promise<Publicacao[]> {
    const { s } = await cliente()
    const { data, error } = await filtrar(
      s.from('publicacoes_visiveis').select('*').eq('ambiente', ambiente),
    )
    if (error) falha(error)
    return ((data ?? []) as LinhaDaPublicacao[]).map(publicacaoDe)
  }

  return {
    async meuPerfil() {
      const { s, eu } = await cliente()
      const { data, error } = await s
        .from('perfis')
        .select(CAMPOS_DO_PERFIL)
        .eq('user_id', eu)
        .maybeSingle()
      if (error) falha(error)
      return data ? perfilDe(data as LinhaDoPerfil) : null
    },

    async criarPerfil({ arroba, nome, foto: original }) {
      const { s, eu } = await cliente()
      const foto = fotoPermitida(original)
      // null, e não undefined: o upsert apaga o valor antigo.
      const { error } = await s
        .from('perfis')
        .upsert({ user_id: eu, arroba, nome: nome ?? null, foto: foto ?? null })
      if (error) {
        if (error.code === '23505') throw new ErroDaComunidade('arroba-em-uso')
        falha(error)
      }
      return { id: eu, arroba, nome, foto }
    },

    async minhasPublicacoes() {
      const { s, eu } = await cliente()
      const { data, error } = await s
        .from('publicacoes')
        // Tudo: a coluna visibilidade só existe depois do perfil-e-listas.sql.
        .select('*')
        .eq('user_id', eu)
        .eq('ambiente', ambiente)
      if (error) falha(error)
      return (
        (data ?? []) as {
          id: string
          tipo: 'resenha' | 'lista'
          origem_id: string
          visibilidade?: QuemVe
        }[]
      ).map((p) => ({
        id: p.id,
        tipo: p.tipo,
        origemId: p.origem_id,
        quemVe: p.visibilidade ?? 'todos',
      }))
    },

    async publicar(tipo, origemId, quemVe) {
      const { s, eu } = await cliente()
      const { error } = await s.from('publicacoes').upsert(
        {
          tipo,
          origem_id: origemId,
          ambiente,
          // Sem a coluna, o pedido falha: nunca vira público sem querer.
          ...(quemVe !== 'todos' && { visibilidade: quemVe }),
        },
        {
          onConflict: 'user_id,ambiente,tipo,origem_id',
          ignoreDuplicates: true,
        },
      )
      const retirada = /^publicacao_retirada: (.*)$/s.exec(error?.message ?? '')
      if (retirada) throw new ErroDaComunidade('retirada', retirada[1])
      if (servidorAntigo(error)) throw new ErroDaComunidade('servidor-antigo')
      if (error) falha(error)
      // A que já estava publicada não mudou no upsert: muda aqui quem a vê.
      const mudanca = await s
        .from('publicacoes')
        .update({ visibilidade: quemVe })
        .eq('user_id', eu)
        .eq('ambiente', ambiente)
        .eq('tipo', tipo)
        .eq('origem_id', origemId)
        .neq('visibilidade', quemVe)
      // Sem a coluna, tudo o que está publicado já é de todos.
      if (mudanca.error && !servidorAntigo(mudanca.error)) falha(mudanca.error)
    },

    async tirar(tipo, origemId) {
      const { s, eu } = await cliente()
      const { error } = await s
        .from('publicacoes')
        .delete()
        .eq('user_id', eu)
        .eq('ambiente', ambiente)
        .eq('tipo', tipo)
        .eq('origem_id', origemId)
      if (error) falha(error)
    },

    async feed(antesDe) {
      const { s, eu } = await cliente()
      const { data, error } = await s
        .from('seguindo')
        .select('seguido')
        .eq('seguidor', eu)
        .eq('ambiente', ambiente)
      if (error) falha(error)
      const autores = [eu, ...(data ?? []).map((l) => l.seguido as string)]
      return publicacoes((q) => {
        let consulta = q
          .in('autor_id', autores)
          .order('publicado_em', { ascending: false })
          .limit(POR_PAGINA_DO_FEED)
        if (antesDe) consulta = consulta.lt('publicado_em', antesDe)
        return consulta
      })
    },

    async doDisco(albumId) {
      const { s } = await cliente()
      const [resenhas, numeros] = await Promise.all([
        publicacoes((q) =>
          q
            .eq('tipo', 'resenha')
            .eq('album_id', albumId)
            .order('curtidas', { ascending: false })
            .order('publicado_em', { ascending: false })
            .limit(50),
        ),
        s
          .from('numeros_dos_discos')
          .select('resenhas,media')
          .eq('ambiente', ambiente)
          .eq('album_id', albumId)
          .maybeSingle(),
      ])
      if (numeros.error) falha(numeros.error)
      const n = numeros.data as {
        resenhas: number
        media: number | string | null
      } | null
      return {
        resenhas: resenhas as ResenhaPublica[],
        numeros: n
          ? {
              resenhas: n.resenhas,
              media: n.media === null ? null : Number(n.media),
            }
          : null,
      }
    },

    async emDestaque() {
      const desde = new Date(Date.now() - DIAS_DO_DESTAQUE * 86_400_000)
      const achadas = await publicacoes((q) =>
        q
          .eq('tipo', 'resenha')
          .gt('curtidas', 0)
          .gte('publicado_em', desde.toISOString())
          .not('dados->>resenha', 'is', null)
          .order('curtidas', { ascending: false })
          .order('publicado_em', { ascending: false })
          .limit(EM_DESTAQUE),
      )
      return (achadas as ResenhaPublica[]).filter((r) => r.resenha)
    },

    async notasDaPessoa(id) {
      const { s } = await cliente()
      const { data, error } = await s
        .from('publicacoes_visiveis')
        .select('nota:dados->nota,retrato:dados->retrato')
        .eq('ambiente', ambiente)
        .eq('tipo', 'resenha')
        .eq('autor_id', id)
        .not('dados->nota', 'is', null)
        .order('publicado_em', { ascending: false })
        // O máximo que o Supabase devolve por pedido.
        .limit(1000)
      if (error) falha(error)
      return ((data ?? []) as { nota: unknown; retrato: unknown }[]).flatMap(
        ({ nota, retrato }) => {
          const [disco] = discosDe([retrato]) ?? []
          return disco && notaGuardadaValida(nota)
            ? [{ nota, retrato: disco }]
            : []
        },
      )
    },

    async daPessoa(arroba) {
      const { s, eu } = await cliente()
      const { data, error } = await s
        .from('perfis')
        .select(CAMPOS_DO_PERFIL)
        .eq('arroba', arroba)
        .maybeSingle()
      if (error) falha(error)
      if (!data) return null
      const perfil = perfilDe(data as LinhaDoPerfil)
      // Quem segue quem só os dois veem: os números vêm de uma função.
      const [numeros, sigo, bloqueio, cinco, publicadas] = await Promise.all([
        s
          .rpc('numeros_da_pessoa', {
            p_pessoa: perfil.id,
            p_ambiente: ambiente,
          })
          .maybeSingle(),
        s
          .from('seguindo')
          .select('seguido')
          .eq('seguidor', eu)
          .eq('seguido', perfil.id)
          .eq('ambiente', ambiente)
          .maybeSingle(),
        s
          .from('bloqueios')
          .select('bloqueado')
          .eq('quem', eu)
          .eq('bloqueado', perfil.id)
          .maybeSingle(),
        s.rpc('cinco_discos', { p_pessoa: perfil.id, p_ambiente: ambiente }),
        publicacoes((q) =>
          q
            .eq('autor_id', perfil.id)
            .order('publicado_em', { ascending: false })
            .limit(50),
        ),
      ])
      for (const r of [numeros, sigo, bloqueio]) if (r.error) falha(r.error)
      if (cinco.error && !servidorAntigo(cinco.error)) falha(cinco.error)
      const n = numeros.data as { seguidores: number; seguindo: number } | null
      return {
        perfil,
        seguidores: n?.seguidores ?? 0,
        seguindo: n?.seguindo ?? 0,
        euSigo: sigo.data !== null,
        bloqueei: bloqueio.data !== null,
        cincoDiscos: discosDe(cinco.data) ?? [],
        publicacoes: publicadas,
      }
    },

    async mostraCincoDiscos() {
      const { s, eu } = await cliente()
      const { error } = await s.rpc('cinco_discos', {
        p_pessoa: eu,
        p_ambiente: ambiente,
      })
      if (error && !servidorAntigo(error)) falha(error)
      return !error
    },

    async publicacao(id) {
      const [achada] = await publicacoes((q) => q.eq('id', id).limit(1))
      return achada ?? null
    },

    async buscarPessoas(texto) {
      const { s } = await cliente()
      const termo = texto
        .trim()
        .replace(/^@/, '')
        // O _ fica: no LIKE ele vale um caractere qualquer, o próprio _ incluído.
        .replace(/[%,()"\\]/g, ' ')
      if (termo.length < 2) return []
      const { data, error } = await s
        .from('perfis')
        .select(CAMPOS_DO_PERFIL)
        .or(`arroba.ilike.%${termo}%,nome.ilike.%${termo}%`)
        .order('arroba')
        .limit(20)
      if (error) falha(error)
      return ((data ?? []) as LinhaDoPerfil[]).map(perfilDe)
    },

    async buscarListas(texto) {
      if (texto.length < 2) return []
      const { s } = await cliente()
      const { data, error } = await s.rpc('buscar_listas', {
        p_texto: texto.slice(0, 100),
        p_ambiente: ambiente,
      })
      // Sem o busca.sql no servidor, a busca segue sem as listas dos outros.
      if (servidorAntigo(error)) return []
      if (error) falha(error)
      return ((data ?? []) as LinhaDaPublicacao[])
        .map(publicacaoDe)
        .filter((p): p is ListaPublica => p.tipo === 'lista')
    },

    async seguir(id) {
      const { s } = await cliente()
      const { error } = await s
        .from('seguindo')
        .upsert({ seguido: id, ambiente }, { ignoreDuplicates: true })
      if (error) falha(error)
    },

    async deixarDeSeguir(id) {
      const { s, eu } = await cliente()
      const { error } = await s
        .from('seguindo')
        .delete()
        .eq('seguidor', eu)
        .eq('seguido', id)
        .eq('ambiente', ambiente)
      if (error) falha(error)
    },

    async curtir(publicacaoId) {
      const { s } = await cliente()
      const { error } = await s
        .from('curtidas')
        .upsert({ publicacao_id: publicacaoId }, { ignoreDuplicates: true })
      if (error) falha(error)
    },

    async descurtir(publicacaoId) {
      const { s, eu } = await cliente()
      const { error } = await s
        .from('curtidas')
        .delete()
        .eq('user_id', eu)
        .eq('publicacao_id', publicacaoId)
      if (error) falha(error)
    },

    async bloquear(id) {
      const { s } = await cliente()
      const { error } = await s
        .from('bloqueios')
        .upsert({ bloqueado: id }, { ignoreDuplicates: true })
      if (error) falha(error)
    },

    async desbloquear(id) {
      const { s, eu } = await cliente()
      const { error } = await s
        .from('bloqueios')
        .delete()
        .eq('quem', eu)
        .eq('bloqueado', id)
      if (error) falha(error)
    },

    async bloqueados() {
      const { s, eu } = await cliente()
      const { data, error } = await s
        .from('bloqueios')
        .select('bloqueado')
        .eq('quem', eu)
      if (error) falha(error)
      const ids = (data ?? []).map((l) => l.bloqueado as string)
      if (ids.length === 0) return []
      const perfis = await s
        .from('perfis')
        .select(CAMPOS_DO_PERFIL)
        .in('user_id', ids)
      if (perfis.error) falha(perfis.error)
      return ((perfis.data ?? []) as LinhaDoPerfil[]).map(perfilDe)
    },

    async denunciar(publicacaoId, motivo, detalhe) {
      const { s } = await cliente()
      const { error } = await s.from('denuncias').insert({
        publicacao_id: publicacaoId,
        motivo,
        detalhe: detalhe || null,
      })
      if (error) falha(error)
    },

    async curtidasRecebidas() {
      const { s } = await cliente()
      const { data, error } = await s
        .from('curtidas_recebidas')
        .select('*')
        .eq('ambiente', ambiente)
        .order('criado_em', { ascending: false })
        .limit(30)
      if (error) falha(error)
      return (
        (data ?? []) as (LinhaDoPerfil & {
          publicacao_id: string
          criado_em: string
          tipo: 'resenha' | 'lista'
          titulo: string | null
        })[]
      ).map((l) => ({
        publicacaoId: l.publicacao_id,
        quem: perfilDe({ ...l, user_id: '' }),
        titulo: l.titulo ?? '',
        tipo: l.tipo,
        em: l.criado_em,
      }))
    },

    async emAlta() {
      const { s } = await cliente()
      const { data, error } = await s
        .from('em_alta_na_discoteca')
        .select('album_id,retrato,pessoas')
        .eq('ambiente', ambiente)
        .order('posicao')
      if (error) falha(error)
      return (
        (data ?? []) as {
          album_id: string
          retrato: RetratoDeAlbum
          pessoas: number
        }[]
      ).map((l) => ({
        albumId: l.album_id,
        retrato: l.retrato,
        pessoas: l.pessoas,
      }))
    },

    async inscreverPush({ endpoint, keys }) {
      const { s } = await cliente()
      if (!endpoint || !keys?.p256dh || !keys.auth)
        throw new ErroDaComunidade('outro', 'inscrição incompleta')
      // A função passa para esta conta um aparelho usado antes por outra.
      const { error } = await s.rpc('inscrever_push', {
        p_endpoint: endpoint,
        p_ambiente: ambiente,
        p_p256dh: keys.p256dh,
        p_auth: keys.auth,
      })
      if (error) falha(error)
    },

    async cancelarPush(endpoint) {
      const { s } = await cliente()
      const { error } = await s
        .from('inscricoes_push')
        .delete()
        .eq('endpoint', endpoint)
      if (error) falha(error)
    },
  }
}
