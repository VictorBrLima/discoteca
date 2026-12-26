// A Comunidade na coluna do Início (Fase 9, docs/fase-9.md): as três
// publicações mais novas de quem você segue e os avisos novos. Sem conta,
// não aparece.

import { Link } from 'react-router'
import type { Publicacao } from '../../conta/comunidade'
import { contar } from '../../dominio/numeros'
import { LINK } from '../../componentes/estilos'
import { useAvisosDasCorrecoes } from '../correcoes/useAvisosDasCorrecoes'
import { Avatar } from './Avatar'
import {
  useAvisosNovos,
  useFeed,
  useServicoDaComunidade,
} from './useComunidade'

const NO_INICIO = 3

export function ComunidadeNoInicio() {
  if (useServicoDaComunidade() === null) return null
  return <Bloco />
}

function Bloco() {
  const { data, isError } = useFeed()
  const novos = useAvisosNovos()
  const avisos = useAvisosDasCorrecoes()
  const publicacoes = data?.pages[0]?.slice(0, NO_INICIO)
  return (
    <section aria-labelledby="coluna-comunidade">
      <h2
        id="coluna-comunidade"
        className="flex items-baseline gap-3 border-b border-linha pb-2 tipo-titulo"
      >
        <Link to="/comunidade" className="hover:underline">
          Comunidade
        </Link>
        {novos > 0 && (
          <Link
            to="/comunidade?aba=avisos"
            className="relative ml-auto rounded-full bg-primario px-2 text-sm font-semibold text-primario-tinta tabular-nums after:absolute after:-inset-3 hover:bg-primario-hover"
          >
            {contar(novos, 'aviso novo', 'avisos novos')}
          </Link>
        )}
      </h2>
      {avisos.map((a) => (
        <p key={a.para} className="mt-3 text-sm font-semibold">
          <Link to={a.para} className={LINK}>
            {a.texto}
          </Link>
        </p>
      ))}
      {isError ? (
        <p className="mt-3 text-sm text-tinta-suave">
          Não deu para carregar agora.
        </p>
      ) : publicacoes === undefined ? null : publicacoes.length === 0 ? (
        <p className="mt-3 text-sm text-tinta-suave">
          Siga pessoas e publique suas resenhas para ver a comunidade aqui.
        </p>
      ) : (
        <ul className="mt-1">
          {publicacoes.map((p) => (
            <LinhaDoInicio key={p.id} publicacao={p} />
          ))}
        </ul>
      )}
      <p className="mt-3">
        <Link
          to="/comunidade"
          className="text-sm font-semibold text-tinta-suave hover:text-tinta hover:underline"
        >
          Ver a comunidade
        </Link>
      </p>
    </section>
  )
}

function LinhaDoInicio({ publicacao }: { publicacao: Publicacao }) {
  const endereco =
    publicacao.tipo === 'resenha'
      ? `/album/${publicacao.albumId}?aba=comunidade`
      : `/comunidade/${publicacao.id}`
  return (
    <li className="flex items-center gap-3 border-linha/60 py-2 not-first:border-t">
      <Avatar perfil={publicacao.autor} className="size-8" />
      <p className="min-w-0 text-sm leading-snug">
        <Link
          to={`/pessoa/${publicacao.autor.arroba}`}
          className="font-semibold hover:underline"
        >
          @{publicacao.autor.arroba}
        </Link>{' '}
        <span className="text-tinta-suave">
          {publicacao.tipo === 'resenha' ? 'ouviu' : 'publicou a lista'}
        </span>{' '}
        <Link
          to={endereco}
          className="font-semibold break-words hover:underline"
        >
          {publicacao.tipo === 'resenha'
            ? publicacao.retrato.titulo
            : publicacao.nome}
        </Link>
      </p>
    </li>
  )
}
