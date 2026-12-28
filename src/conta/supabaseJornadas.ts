// O link das jornadas e as que são para todos, no Supabase (decisões 0107 e
// 0110; supabase/jornadas.sql).

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Ambiente } from '../ambiente'
import type { DiscoDaJornadaPropria } from '../dados/banco'
import {
  conferirJornada,
  type DadosDaJornada,
} from '../dominio/jornadasProprias'
import type { MotivoDaDenuncia } from './comunidade'
import {
  ErroDaJornada,
  type JornadaDenunciada,
  type JornadaPublica,
  type JornadaRecebida,
  type LinkDaJornada,
  type ServicoDeJornadas,
} from './jornadas'
import { servidorAntigo } from './supabaseComunidade'

const texto = (v: unknown) => (typeof v === 'string' ? v : undefined)

/** O mesmo que o backup aceita (src/dados/validarBackup.ts). */
const ID = /^[\w-]{1,100}$/

/** Os discos vêm do navegador de outra pessoa: só passa o que a tela espera. */
function discosDe(guardados: unknown): DiscoDaJornadaPropria[] {
  if (!Array.isArray(guardados)) return []
  const vistos = new Set<string>()
  return (guardados as (Record<string, unknown> | null)[]).flatMap((d) => {
    const [albumId, titulo, artista] = [d?.albumId, d?.titulo, d?.artista].map(
      texto,
    )
    if (!d || !titulo || !artista) return []
    if (!albumId || !ID.test(albumId) || vistos.has(albumId)) return []
    vistos.add(albumId)
    const data = texto(d.data)
    const motivo = texto(d.motivo)
    return {
      albumId,
      titulo,
      artista,
      artistaId: ID.test(texto(d.artistaId) ?? '') ? String(d.artistaId) : '',
      ano: Number.isInteger(d.ano) ? (d.ano as number) : null,
      ...(data && /^[\d?]{4}(-[\d?]{2}){0,2}$/.test(data) && { data }),
      ...(motivo && { motivo }),
    }
  })
}

type Linha = Record<string, unknown>

function jornadaDe(guardada: unknown): DadosDaJornada | null {
  const j = (guardada ?? {}) as Linha
  const conferida = conferirJornada({
    nome: texto(j.nome) ?? '',
    descricao: texto(j.descricao),
    discos: discosDe(j.discos),
    ordem: j.ordem === 'propria' ? 'propria' : 'lancamento',
    ...(j.montada === true && { montada: true }),
    fraseDaOrdem: texto(j.fraseDaOrdem),
  })
  return 'recusa' in conferida ? null : conferida.dados
}

function publicaDe(l: Linha): JornadaPublica | null {
  const jornada = jornadaDe(l.jornada)
  const codigo = texto(l.codigo)
  const autor = texto(l.autor)
  return jornada && codigo && autor ? { codigo, autor, jornada } : null
}

/** null quando o que veio não forma uma jornada. */
export function jornadaRecebidaDe(l: Linha): JornadaRecebida | null {
  const publica = publicaDe(l)
  return (
    publica && {
      ...publica,
      arroba: texto(l.arroba),
      origem: texto(l.origem),
      temNotas: l.temNotas === true,
    }
  )
}

export function criarJornadas(
  supabase: () => Promise<SupabaseClient>,
  ambiente: Ambiente['nome'],
): ServicoDeJornadas {
  async function chamar<T>(
    funcao: string,
    parametros: Record<string, string | null>,
  ): Promise<T> {
    const { data, error } = await (
      await supabase()
    ).rpc(funcao, { ...parametros, p_ambiente: ambiente })
    if (error)
      throw new ErroDaJornada(
        // 23514: o jornadas.sql de antes do Público geral recusa a opção.
        servidorAntigo(error) || error.code === '23514'
          ? 'servidor-antigo'
          : 'outro',
        error.message,
      )
    return data as T
  }

  /** Sem o jornadas.sql novo no servidor, o app segue sem elas. */
  async function listar(
    funcao: string,
    parametros: Record<string, string>,
  ): Promise<Linha[]> {
    try {
      return (await chamar<Linha[] | null>(funcao, parametros)) ?? []
    } catch (erro) {
      if (erro instanceof ErroDaJornada && erro.motivo === 'servidor-antigo')
        return []
      throw erro
    }
  }
  const publicas = async (funcao: string, parametros: Record<string, string>) =>
    (await listar(funcao, parametros)).flatMap((l) => publicaDe(l) ?? [])

  return {
    link: (id) =>
      chamar<LinkDaJornada | null>('link_da_jornada', { p_origem: id }),
    compartilhar: (id, quem) =>
      chamar<LinkDaJornada>('compartilhar_jornada', {
        p_origem: id,
        p_quem: quem,
      }),
    async abrir(codigo) {
      const veio = await chamar<Record<string, unknown> | null>(
        'jornada_do_link',
        { p_codigo: codigo },
      )
      if (!veio) return null
      return veio.restrita === true ? 'restrita' : jornadaRecebidaDe(veio)
    },
    doArtista: (id) => publicas('jornadas_do_artista', { p_artista: id }),
    buscar: async (procurado) =>
      procurado.length < 2
        ? []
        : publicas('buscar_jornadas', { p_texto: procurado.slice(0, 100) }),
    denunciar: (codigo, motivo, detalhe) =>
      chamar('denunciar_jornada', {
        p_codigo: codigo,
        p_motivo: motivo,
        p_detalhe: detalhe ?? null,
      }),
    async denunciadas() {
      return (await listar('jornadas_denunciadas', {})).flatMap(
        (l): JornadaDenunciada[] => {
          const jornada = jornadaDe(l.jornada)
          const codigo = texto(l.codigo)
          const arroba = texto(l.arroba)
          if (!jornada || !codigo || !arroba) return []
          const motivos = l.motivos as {
            motivo: MotivoDaDenuncia
            detalhe: string | null
          }[]
          return [
            {
              codigo,
              arroba,
              jornada,
              motivos: motivos.map((m) => ({
                motivo: m.motivo,
                detalhe: m.detalhe ?? undefined,
              })),
            },
          ]
        },
      )
    },
    decidir: (codigo, motivo) =>
      chamar('decidir_jornada', {
        p_codigo: codigo,
        p_motivo: motivo ?? null,
      }),
  }
}
