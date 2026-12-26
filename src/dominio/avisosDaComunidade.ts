// Os avisos da Comunidade (decisão 0068): as curtidas nas publicações e nos
// comentários, juntas por alvo, as respostas e o que saiu do ar.

import type { CurtidaRecebida, Perfil } from '../conta/comunidade'
import type { AvisoDaConversa } from '../conta/conversa'
import { maisNovoPrimeiro } from './registro'

export interface AvisoDaComunidade {
  /** O alvo: serve de chave na lista. */
  chave: string
  tipo: 'resenha' | 'lista' | 'comentario' | 'resposta' | 'retirado'
  /** ISO 8601; num grupo de curtidas, a da mais nova. */
  em: string
  /** De quem veio, da pessoa mais nova; vazio no que saiu do ar. */
  quem: Perfil[]
  /** O disco ou o nome da lista. */
  titulo: string
  /** O comentário, a resposta ou o motivo. */
  texto?: string
  /** O endereço do que o aviso fala. */
  para: string
}

const enderecoDoComentario = (albumId: string, id: string) =>
  `/album/${albumId}?aba=comunidade&comentario=${id}`

function avisoDaConversa(a: AvisoDaConversa): AvisoDaComunidade {
  if (a.tipo === 'retirado')
    return {
      chave: `retirado ${a.em}`,
      tipo: 'retirado',
      em: a.em,
      quem: [],
      titulo: a.titulo,
      texto: a.motivo,
      para: '/regras',
    }
  return {
    chave: `${a.tipo} ${a.comentarioId}`,
    tipo: a.tipo === 'curtida' ? 'comentario' : 'resposta',
    em: a.em,
    quem: [a.quem],
    titulo: a.titulo,
    texto: a.texto,
    para: enderecoDoComentario(a.albumId, a.comentarioId),
  }
}

/** Do mais novo; várias curtidas na mesma coisa viram um aviso só. */
export function juntarAvisos(
  curtidas: readonly CurtidaRecebida[],
  conversa: readonly AvisoDaConversa[],
): AvisoDaComunidade[] {
  const soltos: AvisoDaComunidade[] = [
    ...curtidas.map((c) => ({
      chave: `publicacao ${c.publicacaoId}`,
      tipo: c.tipo,
      em: c.em,
      quem: [c.quem],
      titulo: c.titulo,
      para: `/comunidade/${c.publicacaoId}`,
    })),
    ...conversa.map(avisoDaConversa),
  ].sort((a, b) => maisNovoPrimeiro(a.em, b.em))
  const juntos = new Map<string, AvisoDaComunidade>()
  for (const a of soltos) {
    const grupo = juntos.get(a.chave)
    if (grupo) grupo.quem.push(...a.quem)
    else juntos.set(a.chave, a)
  }
  return [...juntos.values()]
}
