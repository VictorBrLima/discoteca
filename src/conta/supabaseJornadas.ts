// O link das jornadas no Supabase (decisão 0107; supabase/jornadas.sql).

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Ambiente } from '../ambiente'
import type { DiscoDaJornadaPropria } from '../dados/banco'
import { conferirJornada } from '../dominio/jornadasProprias'
import {
  ErroDaJornada,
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

/** null quando o que veio não forma uma jornada. */
export function jornadaRecebidaDe(
  l: Record<string, unknown>,
): JornadaRecebida | null {
  const j = (l.jornada ?? {}) as Record<string, unknown>
  const conferida = conferirJornada({
    nome: texto(j.nome) ?? '',
    descricao: texto(j.descricao),
    discos: discosDe(j.discos),
    ordem: j.ordem === 'propria' ? 'propria' : 'lancamento',
    ...(j.montada === true && { montada: true }),
    fraseDaOrdem: texto(j.fraseDaOrdem),
  })
  const codigo = texto(l.codigo)
  const autor = texto(l.autor)
  if ('recusa' in conferida || !codigo || !autor) return null
  return {
    codigo,
    autor,
    origem: texto(l.origem),
    temNotas: l.temNotas === true,
    jornada: conferida.dados,
  }
}

export function criarJornadas(
  supabase: () => Promise<SupabaseClient>,
  ambiente: Ambiente['nome'],
): ServicoDeJornadas {
  async function chamar<T>(
    funcao: string,
    parametros: Record<string, string>,
  ): Promise<T> {
    const { data, error } = await (
      await supabase()
    ).rpc(funcao, { ...parametros, p_ambiente: ambiente })
    if (error)
      throw new ErroDaJornada(
        servidorAntigo(error) ? 'servidor-antigo' : 'outro',
        error.message,
      )
    return data as T
  }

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
  }
}
