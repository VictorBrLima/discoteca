import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { Esqueleto } from '../../componentes/Esqueleto'
import { BOTAO_FANTASMA, LINK } from '../../componentes/estilos'
import { FotoDoArtista } from '../../componentes/FotoDoArtista'
import type { EstadoDaCorrecao, MinhaCorrecao } from '../../conta/correcoes'
import { useFotoDaCorrecao } from '../../conta/useCorrecoes'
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

/** A foto enviada; recusada ou desfeita, ela já não existe. */
function FotoEnviada({ id, nome }: { id: string; nome: string }) {
  const { data, isPending } = useFotoDaCorrecao(id)
  if (isPending) return <Esqueleto className="mt-2 size-40 rounded-[2px]" />
  if (!data)
    return <p className="mt-1.5 text-tinta-suave">A foto não carregou.</p>
  return (
    <img
      src={data}
      alt={`Foto enviada de ${nome}`}
      className="mt-2 max-h-72 max-w-full rounded-[2px]"
    />
  )
}

interface Props {
  correcao: MinhaCorrecao
  /** Quem sugeriu e quem decidiu, na tela dos adms. */
  quem?: ReactNode
  /** Os botões. */
  children?: ReactNode
}

/** O que muda, a prova e o que dá para fazer. */
function Detalhes({
  correcao,
  quem,
  children,
  doGrupo = false,
}: Props & {
  /** Sob o nome do artista, que já disse quem e quando. */
  doGrupo?: boolean
}) {
  const { retrato, estado, motivo, comentario } = correcao
  const prova = enderecoDaProva(correcao.prova)
  return (
    <div className="min-w-0 flex-1">
      <p className="mt-1.5 break-words whitespace-pre-line">
        <span className="text-tinta-suave">
          {NOMES_DOS_CAMPOS[correcao.campo]}
          {doGrupo && correcao.campo === 'disco_data' && (
            <>
              {' de '}
              <Link
                to={`/album/${correcao.albumId}`}
                className="text-tinta hover:underline"
              >
                {retrato.titulo}
              </Link>
            </>
          )}
          :
        </span>{' '}
        <span
          className={correcao.campo === 'artista_bio' ? '' : 'font-semibold'}
        >
          {textoDoValor(correcao)}
        </span>
      </p>
      {correcao.campo === 'artista_foto' &&
        (estado === 'pendente' || estado === 'aceita') && (
          <FotoEnviada id={correcao.id} nome={retrato.titulo} />
        )}
      {correcao.campo === 'critica' && correcao.valor.nota && (
        <NotaDaCritica nota={correcao.valor.nota} />
      )}
      {comentario && <p className="mt-1.5 break-words">{comentario}</p>}
      {prova && (
        <p className="mt-1.5 text-sm break-all">
          <span className="text-tinta-suave">
            {correcao.campo === 'artista_foto' ? 'Licença: ' : 'Prova: '}
          </span>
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
      {!doGrupo && (
        <p className="mt-1.5 text-sm text-tinta-suave">
          <span className="font-semibold text-tinta">{ESTADOS[estado]}</span>
          {' · '}
          {dia(correcao.decididaEm ?? correcao.criadaEm)}
          {quem}
        </p>
      )}
      {motivo && <p className="mt-1.5 break-words">Motivo: {motivo}</p>}
      {children && (
        <div className="mt-3 flex flex-wrap items-center gap-3">{children}</div>
      )}
    </div>
  )
}

/** Uma correção: o disco ou o artista e os detalhes. */
export function LinhaDaCorrecao(props: Props) {
  const { campo, albumId, retrato } = props.correcao
  const doArtista = campo.startsWith('artista_')
  const tamanho = 'size-16 flex-none max-[480px]:size-12'
  return (
    <li className="flex gap-4 border-linha py-5 not-first:border-t">
      {doArtista ? (
        <FotoDoArtista nome={retrato.titulo} className={tamanho} />
      ) : (
        <Capa
          titulo={retrato.titulo}
          releaseGroup={albumId}
          className={tamanho}
        />
      )}
      <div className="min-w-0 flex-1">
        <p className="break-words">
          <Link
            to={`/${doArtista ? 'artista' : 'album'}/${albumId}`}
            className="font-semibold hover:underline"
          >
            {retrato.titulo}
          </Link>{' '}
          {!doArtista && (
            <span className="text-tinta-suave">{retrato.artista}</span>
          )}
        </p>
        <Detalhes {...props} />
      </div>
    </li>
  )
}

/** O que uma pessoa enviou de um artista, cada informação à parte (0088). */
export function InformacoesDoArtista<T extends MinhaCorrecao>({
  correcoes,
  quem,
  botoes,
}: {
  correcoes: readonly T[]
  quem: ReactNode
  botoes: (correcao: T) => ReactNode
}) {
  const [{ artistaId, retrato, criadaEm }] = correcoes
  return (
    <li className="border-linha py-5 not-first:border-t">
      <div className="flex items-center gap-4">
        <FotoDoArtista
          nome={retrato.artista}
          className="size-16 flex-none max-[480px]:size-12"
        />
        <div className="min-w-0">
          <Link
            to={`/artista/${artistaId}`}
            className="font-semibold break-words hover:underline"
          >
            {retrato.artista}
          </Link>
          <p className="mt-0.5 text-sm text-tinta-suave">
            {correcoes.length === 1
              ? '1 informação'
              : `${correcoes.length} informações`}
            {' · '}
            {dia(criadaEm)}
            {quem}
          </p>
        </div>
      </div>
      <ul className="mt-4">
        {correcoes.map((c) => (
          <li key={c.id} className="border-t border-linha/60 pt-2.5 pb-4">
            <Detalhes correcao={c} doGrupo>
              {botoes(c)}
            </Detalhes>
          </li>
        ))}
      </ul>
    </li>
  )
}
