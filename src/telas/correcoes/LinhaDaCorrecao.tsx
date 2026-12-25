import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { BOTAO_FANTASMA, LINK } from '../../componentes/estilos'
import type { EstadoDaCorrecao, MinhaCorrecao } from '../../conta/correcoes'
import {
  enderecoDaProva,
  NOMES_DOS_CAMPOS,
  textoDoValor,
} from '../../dominio/correcoes'
import { formatarData } from '../../dominio/datas'
import { hojeLocal } from '../../dominio/registro'

const ESTADOS: Record<EstadoDaCorrecao, string> = {
  pendente: 'À espera',
  aceita: 'Aceita',
  recusada: 'Recusada',
  desfeita: 'Desfeita',
}

const dia = (instante: string) => formatarData(hojeLocal(new Date(instante)))

/** Opinião própria primeiro: a nota só aparece a pedido. */
function NotaDaCritica({ nota }: { nota: string }) {
  const [aberta, setAberta] = useState(false)
  return aberta ? (
    <p className="mt-1.5">Nota da crítica: {nota}</p>
  ) : (
    <button
      type="button"
      onClick={() => setAberta(true)}
      className={BOTAO_FANTASMA}
    >
      Mostrar a nota da crítica
    </button>
  )
}

/** Uma correção: o disco, o que muda, a prova e o que dá para fazer. */
export function LinhaDaCorrecao({
  correcao,
  quem,
  children,
}: {
  correcao: MinhaCorrecao
  /** Quem sugeriu e quem decidiu, na tela dos adms. */
  quem?: ReactNode
  /** Os botões. */
  children?: ReactNode
}) {
  const { albumId, retrato, estado, motivo, comentario } = correcao
  const prova = enderecoDaProva(correcao.prova)
  return (
    <li className="flex gap-4 border-linha py-5 not-first:border-t">
      <Capa
        titulo={retrato.titulo}
        releaseGroup={albumId}
        className="size-16 flex-none max-[480px]:size-12"
      />
      <div className="min-w-0 flex-1">
        <p className="break-words">
          <Link
            to={`/album/${albumId}`}
            className="font-semibold hover:underline"
          >
            {retrato.titulo}
          </Link>{' '}
          <span className="text-tinta-suave">{retrato.artista}</span>
        </p>
        <p className="mt-1.5 break-words">
          <span className="text-tinta-suave">
            {NOMES_DOS_CAMPOS[correcao.campo]}:
          </span>{' '}
          <span className="font-semibold">{textoDoValor(correcao)}</span>
        </p>
        {correcao.campo === 'critica' && correcao.valor.nota && (
          <NotaDaCritica nota={correcao.valor.nota} />
        )}
        {comentario && <p className="mt-1.5 break-words">{comentario}</p>}
        {prova && (
          <p className="mt-1.5 text-sm break-all">
            <span className="text-tinta-suave">Prova: </span>
            <a
              href={prova}
              target="_blank"
              rel="noreferrer nofollow ugc"
              className={LINK}
            >
              {prova.replace(/^https:\/\//, '')}
            </a>
          </p>
        )}
        <p className="mt-1.5 text-sm text-tinta-suave">
          <span className="font-semibold text-tinta">{ESTADOS[estado]}</span>
          {' · '}
          {dia(correcao.decididaEm ?? correcao.criadaEm)}
          {quem}
        </p>
        {motivo && <p className="mt-1.5 break-words">Motivo: {motivo}</p>}
        {children && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {children}
          </div>
        )}
      </div>
    </li>
  )
}
