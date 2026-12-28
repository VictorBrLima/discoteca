import { TextoDaResenha } from '../../componentes/TextoDaResenha'
import { useLiveQuery } from 'dexie-react-hooks'
import { useId, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { EstrelasDeLeitura } from '../../componentes/Estrelas'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { Voltar } from '../../componentes/Voltar'
import { IconeSeta } from '../../componentes/icones'
import { BOTAO_SECUNDARIO, LINK } from '../../componentes/estilos'
import type { Escuta } from '../../dados/banco'
import { useBanco } from '../../dados/contextoBanco'
import { formatarData, nomeDoMes } from '../../dominio/datas'
import {
  anosComEscuta,
  contar,
  doAno,
  formatarTempo,
  retrospectiva,
  tempoOuvido,
} from '../../dominio/numeros'
import { discosOuvidos } from '../../dominio/perfil'
import { textoDaMedia } from '../../dominio/registro'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { Decadas, Generos } from './Cartoes'
import { useDuracoes } from './useDuracoes'

/** A Retrospectiva de um ano (F3-2, docs/fase-3.md). */
export function Retrospectiva() {
  const { ano: texto = '' } = useParams()
  const ano = /^\d{4}$/.test(texto) ? Number(texto) : null
  useTituloDaPagina(ano === null ? 'Retrospectiva' : `Retrospectiva de ${ano}`)
  const banco = useBanco()
  const escutas = useLiveQuery(() => banco.escutas.toArray(), [banco])
  if (!escutas) return null
  const anos = anosComEscuta(escutas)
  if (ano === null || !anos.includes(ano))
    return (
      <NaoEncontrado
        titulo="Nenhuma escuta neste ano"
        texto="A retrospectiva existe para os anos em que você registrou escutas."
      />
    )
  return <DoAno escutas={escutas} ano={ano} anos={anos} />
}

function DoAno({
  escutas,
  ano,
  anos,
}: {
  escutas: Escuta[]
  ano: number
  anos: number[]
}) {
  const r = retrospectiva(escutas, ano)
  const doAnoAtual = doAno(escutas, ano)
  const discosDoAno = discosOuvidos(doAnoAtual)
  const { duracoes } = useDuracoes(discosDoAno)
  const tempo = tempoOuvido(doAnoAtual, duracoes)
  const anterior = anos.find((a) => a < ano)
  const seguinte = [...anos].reverse().find((a) => a > ano)

  return (
    <article aria-labelledby="retrospectiva-titulo">
      <Voltar acima={{ para: `/numeros?ano=${ano}`, nome: 'Seus números' }} />
      <h1
        id="retrospectiva-titulo"
        aria-label={`Retrospectiva de ${ano}`}
        tabIndex={-1}
        className="mt-6 tipo-display outline-none"
      >
        {ano}
      </h1>
      <p className="mt-2 text-lg text-tinta-suave">Sua retrospectiva</p>
      <dl className="mt-6 grid grid-cols-4 gap-x-6 gap-y-4 border-y border-linha py-5 max-[760px]:grid-cols-2">
        <Total
          rotulo="Discos ouvidos"
          valor={r.discos.toLocaleString('pt-BR')}
        />
        <Total rotulo="Escutas" valor={r.escutas.toLocaleString('pt-BR')} />
        <Total
          rotulo={
            tempo.faltam > 0
              ? `Tempo ouvido, ${discosDoAno.length - tempo.faltam} de ${contar(discosDoAno.length, 'disco', 'discos')}`
              : 'Tempo ouvido'
          }
          valor={
            tempo.faltam > 0 && tempo.ms === 0
              ? 'Calculando…'
              : formatarTempo(tempo.ms)
          }
        />
        <Total
          rotulo="Artistas novos"
          valor={r.artistasNovos.length.toLocaleString('pt-BR')}
        />
      </dl>

      <div className="mt-10 grid grid-cols-2 gap-6 max-[1000px]:grid-cols-1">
        {r.melhor && (
          <Cartao titulo="Disco do ano">
            <Disco escuta={r.melhor}>
              <EstrelasDeLeitura nota={r.melhor.nota} />
            </Disco>
          </Cartao>
        )}
        {r.artistaDoAno && (
          <Cartao titulo="Artista do ano">
            <Link
              to={`/artista/${r.artistaDoAno.artistaId}`}
              className="font-cartaz text-4xl leading-none font-extrabold break-words no-underline hover:text-destaque"
            >
              {r.artistaDoAno.nome}
            </Link>
            <p className="mt-2 text-tinta-suave">
              {contar(r.artistaDoAno.discos, 'disco ouvido', 'discos ouvidos')}
              {r.artistaDoAno.media !== null &&
                ` · média ${textoDaMedia(r.artistaDoAno.media)} nas escutas do ano`}
            </p>
          </Cartao>
        )}
        {r.mesMaisAtivo && (
          <Cartao titulo="Mês mais ativo">
            <p className="font-cartaz text-4xl leading-none font-extrabold first-letter:uppercase">
              {nomeDoMes(r.mesMaisAtivo.mes)}
            </p>
            <p className="mt-2 text-tinta-suave">
              {contar(r.mesMaisAtivo.escutas, 'escuta', 'escutas')}
            </p>
          </Cartao>
        )}
        {r.primeira && r.ultima && (
          <Cartao titulo="Primeira e última escuta">
            <div className="flex flex-col gap-4">
              <Disco escuta={r.primeira} />
              {r.ultima.id !== r.primeira.id && <Disco escuta={r.ultima} />}
            </div>
          </Cartao>
        )}
        {r.resenhas.length > 0 && (
          <Cartao titulo="Suas resenhas mais longas">
            <ul className="flex flex-col gap-5">
              {r.resenhas.map((e) => (
                <li key={e.id}>
                  <TextoDaResenha texto={`“${e.resenha?.trim()}”`} />
                  <p className="mt-1 text-sm text-tinta-suave">
                    <Link to={`/album/${e.albumId}`} className={LINK}>
                      {e.retrato.titulo}
                    </Link>{' '}
                    · {e.retrato.artista} · {formatarData(e.data)}
                  </p>
                </li>
              ))}
            </ul>
          </Cartao>
        )}
        <Decadas escutas={doAnoAtual} />
        <Generos escutas={doAnoAtual} />
      </div>

      <nav
        aria-label="Outros anos"
        className="mt-10 flex flex-wrap justify-between gap-4 border-t border-linha pt-6"
      >
        {anterior ? (
          <Link to={`/retrospectiva/${anterior}`} className={BOTAO_SECUNDARIO}>
            <IconeSeta className="size-5" />
            Ano anterior: {anterior}
          </Link>
        ) : (
          <span />
        )}
        <Link to={`/numeros?ano=${ano}`} className={`self-center ${LINK}`}>
          Seus números de {ano}
        </Link>
        {seguinte ? (
          <Link to={`/retrospectiva/${seguinte}`} className={BOTAO_SECUNDARIO}>
            Próximo ano: {seguinte}
            <IconeSeta className="size-5 rotate-180" />
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </article>
  )
}

function Total({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-tinta-suave">{rotulo}</dt>
      <dd className="font-cartaz text-4xl leading-none font-extrabold tabular-nums max-[480px]:text-3xl">
        {valor}
      </dd>
    </div>
  )
}

function Cartao({ titulo, children }: { titulo: string; children: ReactNode }) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="min-w-0 rounded-md border border-linha bg-superficie p-5 max-[480px]:p-4"
    >
      <h2 id={id} className="tipo-titulo">
        {titulo}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Disco({ escuta, children }: { escuta: Escuta; children?: ReactNode }) {
  const { retrato } = escuta
  return (
    <div className="relative flex items-center gap-4">
      <Capa
        titulo={retrato.titulo}
        releaseGroup={retrato.albumId}
        className="size-24 flex-none max-[480px]:size-20"
      />
      <div className="min-w-0">
        <Link
          to={`/album/${retrato.albumId}`}
          className="line-clamp-2 text-lg font-semibold break-words no-underline after:absolute after:inset-0 hover:text-destaque"
        >
          {retrato.titulo}
        </Link>
        <p className="line-clamp-2 text-sm break-words text-tinta-suave">
          {retrato.artista} · {formatarData(escuta.data)}
        </p>
        {children && <div className="mt-1.5">{children}</div>}
      </div>
    </div>
  )
}
