// Uma publicação da comunidade (Fase 9, docs/fase-9.md): o autor, a resenha
// ou a lista, a curtida e, em "Mais", denunciar e bloquear. Usado no feed, na
// página da pessoa e na aba Comunidade do Álbum.

import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { EstrelasDeLeitura } from '../../componentes/Estrelas'
import { IconeCadeado } from '../../componentes/icones'
import { TextoDaResenha } from '../../componentes/TextoDaResenha'
import type { ListaPublica, Publicacao } from '../../conta/comunidade'
import { tamanhoDaLista } from '../../dominio/colecoes'
import { formatarData } from '../../dominio/datas'
import { hojeLocal, textoDaNota } from '../../dominio/registro'
import { AcoesNaComunidade } from './AcoesNaComunidade'
import { Avatar } from './Avatar'
import { useAcoesDaComunidade } from './useComunidade'

/** Os três primeiros discos da lista, sem repetir a capa. */
function capasDe({ discos, itens }: ListaPublica) {
  const todos = discos ?? itens.map((i) => i.retrato.album)
  return [...new Map(todos.map((d) => [d.albumId, d])).values()].slice(0, 3)
}

export function CartaoDaPublicacao({
  publicacao,
  semAutor = false,
  semDisco = false,
  trancada = false,
}: {
  publicacao: Publicacao
  /** Na página da pessoa, o autor já está no título. */
  semAutor?: boolean
  /** Na aba Comunidade do Álbum, o disco já está na página. */
  semDisco?: boolean
  /** Um disco ainda não ouvido: a nota e o texto não aparecem. */
  trancada?: boolean
}) {
  const { autor } = publicacao
  const dia = formatarData(hojeLocal(new Date(publicacao.publicadaEm)))
  return (
    <article className="border-linha py-5 not-first:border-t">
      {!semAutor && (
        <p className="mb-3 flex items-center gap-3">
          <Avatar perfil={autor} />
          <span className="min-w-0">
            <Link
              to={`/pessoa/${autor.arroba}`}
              className="block truncate font-semibold hover:underline"
            >
              {autor.nome ?? `@${autor.arroba}`}
            </Link>
            <span className="block text-sm text-tinta-suave">
              @{autor.arroba} ·{' '}
              {publicacao.tipo === 'resenha' ? 'resenha' : 'lista'} de {dia}
            </span>
          </span>
        </p>
      )}
      {publicacao.tipo === 'resenha' ? (
        <div className="flex gap-4">
          {!semDisco && (
            <Link
              to={`/album/${publicacao.albumId}`}
              className="flex-none"
              tabIndex={-1}
              aria-hidden="true"
            >
              <Capa
                titulo={publicacao.retrato.titulo}
                releaseGroup={publicacao.albumId}
                className="size-16"
              />
            </Link>
          )}
          <div className="min-w-0">
            {!semDisco && (
              <p className="-mx-1 line-clamp-2 px-1 break-words">
                <Link
                  to={`/album/${publicacao.albumId}`}
                  className="font-semibold hover:underline"
                >
                  {publicacao.retrato.titulo}
                </Link>{' '}
                <span className="text-tinta-suave">
                  {publicacao.retrato.artista}
                  {publicacao.retrato.ano ? ` · ${publicacao.retrato.ano}` : ''}
                </span>
              </p>
            )}
            {!trancada && publicacao.nota !== undefined && (
              <p className="mt-1 flex items-center gap-2 text-sm font-semibold">
                <EstrelasDeLeitura nota={publicacao.nota} />
                <span aria-hidden="true">{textoDaNota(publicacao.nota)}</span>
              </p>
            )}
            {!trancada && publicacao.resenha && (
              <TextoDaResenha texto={publicacao.resenha} className="mt-1.5" />
            )}
            {trancada && (
              <p className="mt-1.5 flex items-start gap-2 text-tinta-suave">
                <IconeCadeado className="mt-1 size-4 flex-none" />A nota e a
                resenha abrem depois da sua escuta.
              </p>
            )}
            {semAutor && (
              <p className="mt-1 text-sm text-tinta-suave">Escuta de {dia}</p>
            )}
          </div>
        </div>
      ) : (
        <Link
          to={`/comunidade/${publicacao.id}`}
          className="group flex items-center gap-4"
        >
          <span aria-hidden="true" className="flex flex-none -space-x-6">
            {capasDe(publicacao).map((disco) => (
              <Capa
                key={disco.albumId}
                titulo={disco.titulo}
                releaseGroup={disco.albumId}
                className="size-16 rounded-xs ring-2 ring-fundo"
              />
            ))}
          </span>
          <span className="min-w-0">
            <span className="line-clamp-2 font-semibold break-words group-hover:underline">
              {publicacao.nome}
            </span>
            <span className="block text-sm text-tinta-suave">
              {tamanhoDaLista(publicacao)}
            </span>
          </span>
        </Link>
      )}
      <AcoesDaPublicacao publicacao={publicacao} />
    </article>
  )
}

function AcoesDaPublicacao({ publicacao }: { publicacao: Publicacao }) {
  const acoes = useAcoesDaComunidade()
  if (!acoes) return null
  return (
    <AcoesNaComunidade
      sobre={
        publicacao.tipo === 'resenha'
          ? `a resenha de ${publicacao.retrato.titulo}`
          : `a lista ${publicacao.nome}`
      }
      autor={publicacao.autor}
      curti={publicacao.curti}
      curtidas={publicacao.curtidas}
      aoCurtir={(nova) =>
        nova ? acoes.curtir(publicacao.id) : acoes.descurtir(publicacao.id)
      }
      aoDenunciar={(motivo, detalhe) =>
        acoes.denunciar(publicacao.id, motivo, detalhe)
      }
    />
  )
}
