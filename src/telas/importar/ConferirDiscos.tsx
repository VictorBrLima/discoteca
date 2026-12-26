// A conferência: o que a Discoteca achou no arquivo, em grupos, com uma caixa
// em cada disco. Só o que estiver marcado entra.

import { useEffect, useId, useRef, useState } from 'react'
import { Capa } from '../../componentes/Capa'
import {
  BOTAO_FANTASMA,
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
} from '../../componentes/estilos'
import { EstrelasDeLeitura } from '../../componentes/Estrelas'
import { useRegistro } from '../../dados/contextoBanco'
import { textoDaFalha } from '../../dados/registro'
import {
  marcarDiscos,
  pararVinda,
  trazerMarcados,
  type DiscoAchado,
  type EmConferencia,
} from '../../dados/trazerNotas'
import {
  FAIXAS_PARA_CONTAR,
  type DiscoDoArquivo,
} from '../../dominio/importacao'
import { contar } from '../../dominio/numeros'

const discos = (n: number) => contar(n, 'disco', 'discos')

export function ConferirDiscos({
  estado,
  aoTentarDeNovo,
}: {
  estado: EmConferencia
  aoTentarDeNovo: () => void
}) {
  const { conferencia, marcados, guardando: ocupado = false } = estado
  const { origem, achados, naoAchados, semResposta, jaEstavam, ignorados } =
    conferencia
  const registro = useRegistro()
  const [erro, setErro] = useState<string>()

  const desejos = achados.filter((a) => a.disco.desejo)
  const ouvidos = achados.filter((a) => !a.disco.desejo)
  const certos = ouvidos.filter((a) => a.certo)
  const duvidas = ouvidos.filter((a) => !a.certo)

  async function trazer() {
    setErro(undefined)
    try {
      await trazerMarcados(registro, estado)
    } catch (falha) {
      setErro(
        textoDaFalha(falha, 'Não deu para guardar os discos. Tente de novo.'),
      )
    }
  }

  return (
    <div className="max-w-[48rem]">
      <div className="mt-8 max-w-[60ch]">
        <h2 data-foco tabIndex={-1} className="tipo-headline outline-none">
          {achados.length === 0
            ? 'Nenhum disco novo para trazer'
            : `${discos(achados.length)} para conferir`}
        </h2>
        {achados.length > 0 && (
          <p className="mt-3">
            {origem === 'rym'
              ? 'Os que a Discoteca reconheceu já vêm marcados. Desmarque o que não quiser trazer.'
              : 'Marque os que você conhece. Eles entram sem nota, e você dá a sua na página de cada um.'}
          </p>
        )}
        <Resto
          jaEstavam={jaEstavam}
          ignorados={
            ignorados === 0
              ? undefined
              : origem === 'rym'
                ? `${discos(ignorados)} sem nota nem resenha ${ignorados === 1 ? 'ficou' : 'ficaram'} de fora.`
                : `${discos(ignorados)} com menos de ${FAIXAS_PARA_CONTAR} faixas ouvidas, ou entre os menos tocados, ${ignorados === 1 ? 'ficou' : 'ficaram'} de fora.`
          }
        />
        {semResposta.length > 0 && (
          <div className="mt-4 rounded-md border border-sulco-atual px-5 py-4">
            <p>
              O MusicBrainz não respondeu sobre {discos(semResposta.length)}.
            </p>
            <button
              type="button"
              onClick={aoTentarDeNovo}
              disabled={ocupado}
              className={`mt-3 ${BOTAO_SECUNDARIO}`}
            >
              Procurar de novo
            </button>
          </div>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {achados.length > 0 && (
            <button
              type="button"
              onClick={() => void trazer()}
              disabled={ocupado || marcados.size === 0}
              className={`${BOTAO_PRIMARIO} ${ocupado ? '' : 'disabled:cursor-default'}`}
            >
              {marcados.size === 0
                ? 'Trazer os marcados'
                : `Trazer ${discos(marcados.size)}`}
            </button>
          )}
          <button
            type="button"
            onClick={pararVinda}
            disabled={ocupado}
            className={achados.length > 0 ? BOTAO_FANTASMA : BOTAO_SECUNDARIO}
          >
            Escolher outro arquivo
          </button>
        </div>
        {erro && (
          <p role="alert" className="mt-3 font-semibold text-erro">
            {erro}
          </p>
        )}
      </div>

      <Grupo
        titulo="Confira estes"
        texto="O nome bate, mas o ano é outro ou há mais de um disco com esse nome. Marque os que forem o seu."
        achados={duvidas}
        marcados={marcados}
      />
      <Grupo
        titulo={origem === 'rym' ? 'Com nota ou resenha' : 'Os mais tocados'}
        achados={certos}
        marcados={marcados}
      />
      <Grupo
        titulo="Da lista de desejos"
        texto="Os marcados vão para o Quero ouvir."
        achados={desejos}
        marcados={marcados}
      />
      <NaoAchados discos={naoAchados} />
    </div>
  )
}

function Resto({
  jaEstavam,
  ignorados,
}: {
  jaEstavam: number
  ignorados?: string
}) {
  const partes = [
    jaEstavam > 0 &&
      `${discos(jaEstavam)} já ${jaEstavam === 1 ? 'estava aqui e não muda' : 'estavam aqui e não mudam'}.`,
    ignorados,
  ].filter(Boolean)
  return partes.length > 0 ? (
    <p className="mt-2 text-tinta-suave">{partes.join(' ')}</p>
  ) : null
}

/** Um arquivo pode ter milhares de discos: a tela mostra aos poucos. */
const POR_VEZ = 40

function Grupo({
  titulo,
  texto,
  achados,
  marcados,
}: {
  titulo: string
  texto?: string
  achados: readonly DiscoAchado[]
  marcados: ReadonlySet<string>
}) {
  const id = useId()
  const [quantos, setQuantos] = useState(POR_VEZ)
  const lista = useRef<HTMLUListElement>(null)
  // O botão pode sumir: o foco vai à primeira linha que apareceu.
  useEffect(() => {
    if (quantos === POR_VEZ) return
    lista.current
      ?.querySelectorAll('input')
      .item(quantos - POR_VEZ)
      ?.focus()
  }, [quantos])
  if (achados.length === 0) return null
  const ids = achados.map((a) => a.retrato.albumId)
  const todos = ids.every((album) => marcados.has(album))
  const faltam = achados.length - quantos

  return (
    <section aria-labelledby={`${id}-titulo`} className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-x-6">
        <h3 id={`${id}-titulo`} className="tipo-titulo">
          {titulo}{' '}
          <span className="font-normal text-tinta-suave tabular-nums">
            {achados.length.toLocaleString('pt-BR')}
          </span>
        </h3>
        <button
          type="button"
          aria-describedby={`${id}-titulo`}
          onClick={() => marcarDiscos(ids, !todos)}
          className="inline-flex min-h-11 items-center text-sm font-semibold underline decoration-contorno decoration-1 underline-offset-4 hover:decoration-destaque"
        >
          {todos ? 'Desmarcar todos' : 'Marcar todos'}
        </button>
      </div>
      {texto && <p className="mb-3 max-w-[60ch] text-tinta-suave">{texto}</p>}
      <ul ref={lista} className="border-y border-linha">
        {achados.slice(0, quantos).map((achado) => (
          <Linha
            key={achado.retrato.albumId}
            {...achado}
            marcado={marcados.has(achado.retrato.albumId)}
          />
        ))}
      </ul>
      {faltam > 0 && (
        <button
          type="button"
          onClick={() => setQuantos(quantos + POR_VEZ)}
          className={`mt-4 ${BOTAO_SECUNDARIO}`}
        >
          Mostrar mais {Math.min(faltam, POR_VEZ)}
        </button>
      )}
    </section>
  )
}

function Linha({
  disco,
  retrato,
  certo,
  marcado,
}: DiscoAchado & { marcado: boolean }) {
  return (
    <li className="border-linha/60 not-first:border-t">
      <label className="flex min-h-16 cursor-pointer items-center gap-3 py-2">
        <input
          type="checkbox"
          checked={marcado}
          onChange={() => marcarDiscos([retrato.albumId], !marcado)}
          className="size-[18px] flex-none"
        />
        <Capa
          titulo={retrato.titulo}
          releaseGroup={retrato.albumId}
          className="w-12"
        />
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1">
          <span className="min-w-0 flex-1 basis-48 leading-snug">
            <span className="block font-semibold break-words">
              {retrato.titulo}
            </span>{' '}
            <span className="block text-sm break-words text-tinta-suave tabular-nums">
              {[retrato.artista, retrato.ano].filter(Boolean).join(' · ')}
            </span>
            {!certo && (
              <span className="block text-sm break-words">
                {' '}
                No arquivo: {disco.titulo}
                {disco.ano !== null && ` (${disco.ano})`}
              </span>
            )}
          </span>{' '}
          {disco.nota !== undefined && <EstrelasDeLeitura nota={disco.nota} />}
          {disco.resenha && (
            <span className="text-sm text-tinta-suave">Com resenha</span>
          )}
          {disco.reproducoes !== undefined && (
            <span className="text-sm text-tinta-suave tabular-nums">
              {contar(disco.reproducoes, 'reprodução', 'reproduções')}
            </span>
          )}
        </span>
      </label>
    </li>
  )
}

function NaoAchados({ discos: lista }: { discos: readonly DiscoDoArquivo[] }) {
  if (lista.length === 0) return null
  return (
    <details className="mt-10">
      <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">
        {lista.length === 1
          ? '1 disco que a Discoteca não achou'
          : `${lista.length.toLocaleString('pt-BR')} discos que a Discoteca não achou`}
      </summary>
      <p className="mt-1 max-w-[60ch] text-tinta-suave">
        O título ou o artista está escrito de outro jeito no MusicBrainz, ou o
        disco não está lá. Dá para procurar cada um na busca e registrar.
      </p>
      <ul className="mt-3 space-y-1">
        {lista.map((d, i) => (
          <li key={i} className="break-words">
            {d.titulo}{' '}
            <span className="text-tinta-suave tabular-nums">
              {[d.artistas[0], d.ano].filter(Boolean).join(' · ')}
            </span>
          </li>
        ))}
      </ul>
    </details>
  )
}
