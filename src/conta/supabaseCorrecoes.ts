// As correções no Supabase (decisão 0063, supabase/correcoes.sql). O servidor
// confere tudo: quem pode decidir, o formato de cada valor e o limite.

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Ambiente } from '../ambiente'
import type { Correcao, CorrecaoAceita } from '../dominio/correcoes'
import { fotoPermitida, type MotivoDaDenuncia } from './comunidade'
import {
  ErroDaCorrecao,
  type CorrecaoNaFila,
  type EstadoDaCorrecao,
  type MinhaCorrecao,
  type MotivoDoErroNaCorrecao,
  type ServicoDeCorrecoes,
} from './correcoes'
import { publicacaoDe, type LinhaDaPublicacao } from './supabaseComunidade'

/** O máximo que o Supabase devolve por pedido. */
const POR_PAGINA = 1000

const MOTIVOS: Record<string, MotivoDoErroNaCorrecao> = {
  limite: 'limite',
  repetida: 'repetida',
  invalida: 'invalida',
  ja_decidida: 'ja-decidida',
  sem_permissao: 'sem-permissao',
}

function falha(erro: unknown): never {
  const mensagem = (erro as { message?: string } | null)?.message
  throw new ErroDaCorrecao(MOTIVOS[mensagem ?? ''] ?? 'outro', mensagem)
}

interface LinhaDaCorrecao {
  id: string
  album_id: string
  artista_id?: string | null
  retrato: { titulo: string; artista: string }
  campo: Correcao['campo']
  valor: unknown
  prova: string
  comentario: string | null
  estado: EstadoDaCorrecao
  motivo: string | null
  criada_em: string
  decidida_em: string | null
}

interface LinhaDaFila extends LinhaDaCorrecao {
  minha: boolean
  arroba: string | null
  decidida_por: string | null
}

const correcaoDe = (l: LinhaDaCorrecao): MinhaCorrecao => ({
  // O servidor só guarda o valor no formato do campo.
  ...({ campo: l.campo, valor: l.valor } as Correcao),
  id: l.id,
  albumId: l.album_id,
  artistaId: l.artista_id ?? undefined,
  retrato: l.retrato,
  prova: l.prova,
  comentario: l.comentario ?? undefined,
  estado: l.estado,
  motivo: l.motivo ?? undefined,
  criadaEm: l.criada_em,
  decididaEm: l.decidida_em ?? undefined,
})

const naFilaDe = (l: LinhaDaFila): CorrecaoNaFila => ({
  ...correcaoDe(l),
  minha: l.minha,
  arroba: l.arroba ?? undefined,
  decididaPor: l.decidida_por ?? undefined,
})

export function criarCorrecoes(
  supabase: () => Promise<SupabaseClient>,
  ambiente: Ambiente['nome'],
): ServicoDeCorrecoes {
  async function chamar<T = void>(
    funcao: string,
    parametros: Record<string, unknown>,
  ): Promise<T> {
    const { data, error } = await (await supabase()).rpc(funcao, parametros)
    if (error) falha(error)
    return data as T
  }

  return {
    async aceitas() {
      const s = await supabase()
      const todas: CorrecaoAceita[] = []
      for (;;) {
        const { data, error } = await s
          .from('correcoes_aceitas')
          .select('id,album_id,campo,valor,arroba')
          .eq('ambiente', ambiente)
          .order('id')
          .range(todas.length, todas.length + POR_PAGINA - 1)
        if (error) falha(error)
        const pagina = (data ?? []) as (Pick<
          LinhaDaCorrecao,
          'id' | 'album_id' | 'campo' | 'valor'
        > & { arroba: string | null })[]
        for (const l of pagina)
          todas.push({
            ...({ campo: l.campo, valor: l.valor } as Correcao),
            id: l.id,
            albumId: l.album_id,
            arroba: l.arroba ?? undefined,
          })
        if (pagina.length < POR_PAGINA) return todas
      }
    },

    async eu() {
      const [l] = await chamar<
        {
          papel: 'dono' | 'adm' | null
          aceitas: number
          pediu: boolean
          pode_pedir: boolean
          na_fila: number
          pedidos: number
          denuncias: number
        }[]
      >('eu_nas_correcoes', { p_ambiente: ambiente })
      return {
        papel: l.papel,
        aceitas: l.aceitas,
        pediu: l.pediu,
        podePedir: l.pode_pedir,
        naFila: l.na_fila,
        pedidos: l.pedidos,
        denuncias: l.denuncias,
      }
    },

    async sugerir(
      { albumId, artistaId, retrato, campo, valor, prova, comentario },
      foto,
    ) {
      await chamar('sugerir_correcao', {
        p_ambiente: ambiente,
        p_album_id: albumId,
        p_retrato: retrato,
        p_campo: campo,
        p_valor: valor,
        p_prova: prova,
        p_comentario: comentario ?? null,
        // Só ao completar um artista: sem o SQL novo, as outras continuam.
        ...(artistaId && { p_artista_id: artistaId }),
        ...(foto && { p_foto: foto }),
      })
    },

    foto: (id) => chamar<string | null>('foto_da_correcao', { p_id: id }),

    retirar: (id) => chamar('retirar_correcao', { p_id: id }),

    async minhas() {
      const { data, error } = await (
        await supabase()
      )
        .from('minhas_correcoes')
        .select('*')
        .eq('ambiente', ambiente)
        .order('criada_em', { ascending: false })
        .limit(200)
      if (error) falha(error)
      return ((data ?? []) as LinhaDaCorrecao[]).map(correcaoDe)
    },

    async fila() {
      const { data, error } = await (
        await supabase()
      )
        .from('fila_de_correcoes')
        .select('*')
        .eq('ambiente', ambiente)
        .eq('estado', 'pendente')
        .order('criada_em')
        .limit(100)
      if (error) falha(error)
      return ((data ?? []) as LinhaDaFila[]).map(naFilaDe)
    },

    async decididas() {
      const { data, error } = await (
        await supabase()
      )
        .from('fila_de_correcoes')
        .select('*')
        .eq('ambiente', ambiente)
        .neq('estado', 'pendente')
        .order('decidida_em', { ascending: false })
        .limit(50)
      if (error) falha(error)
      return ((data ?? []) as LinhaDaFila[]).map(naFilaDe)
    },

    decidir: (id, aceitar, motivo) =>
      chamar('decidir_correcao', {
        p_id: id,
        p_aceitar: aceitar,
        p_motivo: motivo ?? null,
      }),

    desfazer: (id, motivo) =>
      chamar('desfazer_correcao', { p_id: id, p_motivo: motivo }),

    pedirParaSerAdm: () =>
      chamar('pedir_para_ser_adm', { p_ambiente: ambiente }),

    async pessoas() {
      const linhas = await chamar<
        {
          user_id: string
          arroba: string
          nome: string | null
          foto: string | null
          pedido: string | null
          desde: string
          aceitas: number
          recusadas: number
          desfeitas: number
        }[]
      >('pessoas_das_correcoes', { p_ambiente: ambiente })
      return linhas.map((l) => ({
        perfil: {
          id: l.user_id,
          arroba: l.arroba,
          nome: l.nome ?? undefined,
          foto: fotoPermitida(l.foto),
        },
        pedido: l.pedido ?? undefined,
        desde: l.desde,
        aceitas: l.aceitas,
        recusadas: l.recusadas,
        desfeitas: l.desfeitas,
      }))
    },

    decidirPedido: (id, aceitar) =>
      chamar('decidir_pedido_de_adm', { p_id: id, p_aceitar: aceitar }),

    retirarAdm: (pessoaId) =>
      chamar('retirar_adm', { p_pessoa: pessoaId, p_ambiente: ambiente }),

    async denuncias() {
      const linhas = await chamar<
        {
          publicacao_id: string
          tipo: 'resenha' | 'lista'
          arroba: string
          nome: string | null
          foto: string | null
          dados: Record<string, unknown>
          itens: LinhaDaPublicacao['itens']
          motivos: { motivo: MotivoDaDenuncia; detalhe: string | null }[]
        }[]
      >('denuncias_abertas', { p_ambiente: ambiente })
      return linhas.map((l) => ({
        publicacao: publicacaoDe({
          id: l.publicacao_id,
          tipo: l.tipo,
          publicado_em: '',
          autor_id: '',
          arroba: l.arroba,
          nome: l.nome,
          foto: l.foto,
          dados: l.dados,
          itens: l.itens,
          curtidas: 0,
          curti: false,
        }),
        motivos: l.motivos.map((m) => ({
          motivo: m.motivo,
          detalhe: m.detalhe ?? undefined,
        })),
      }))
    },

    decidirDenuncia: (publicacaoId, motivo) =>
      chamar('decidir_denuncia', {
        p_publicacao: publicacaoId,
        p_tirar: motivo !== undefined,
        p_motivo: motivo ?? null,
      }),
  }
}
