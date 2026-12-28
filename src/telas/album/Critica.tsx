// A aba Crítica do álbum (histórias 52, 53 e 57 a 60; decisão 0027). Trancada,
// ela não consulta nada: o conteúdo só monta quando está liberado.

import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { ErroApi } from '../../api'
import { EsqueletoDeTexto } from '../../componentes/Esqueleto'
import { useAvisar } from '../../componentes/avisos'
import { AvisoErro } from '../../componentes/AvisoErro'
import { Confirmar } from '../../componentes/Confirmar'
import { Link } from 'react-router'
import { BOTAO_SECUNDARIO, LINK } from '../../componentes/estilos'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { IconeCadeado } from '../../componentes/icones'
import { consultaDoAlbum } from '../../componentes/useConhecido'
import type { Nota } from '../../dados/banco'
import { useRevelar } from '../../dados/opiniao'
import { useCorrecoesDoDisco } from '../../conta/useCorrecoes'
import { comCriticasDaComunidade } from '../../dominio/correcoes'
import { comResenhas, type CriticaDoDisco } from '../../dominio/critica'
import { textoDaMedia, textoDaNota } from '../../dominio/registro'
import { useCritica, useNotaDoPublico } from './useCritica'

export function Critica({
  albumId,
  nota,
}: {
  albumId: string
  /** Sua nota. */
  nota: Nota | undefined
}) {
  const critica = useCritica(albumId)
  const publico = useNotaDoPublico(albumId)

  const { criticas } = useCorrecoesDoDisco(albumId)
  // A página já pediu o disco; daqui saem os links das resenhas.
  const { musicbrainz } = useFontesDaBusca()
  const album = useQuery(consultaDoAlbum(musicbrainz, albumId))

  if (critica.error instanceof ErroApi)
    return (
      <AvisoErro
        erro={critica.error}
        temDado={false}
        aoTentarDeNovo={() => void critica.refetch()}
      />
    )
  // As duas juntas: a linha do público não entra depois, empurrando o resto.
  if (!critica.data || publico.isPending)
    return <EsqueletoDeTexto texto="Buscando a crítica…" />

  const { media, quantasNaMedia, fontes, premios } = comCriticasDaComunidade(
    comResenhas(critica.data, album.data?.dado.relations),
    criticas,
  )
  const comNota = fontes.filter((f) => f.nota)
  const soParaLer = fontes.filter((f) => !f.nota)
  return (
    <>
      <h3 className="tipo-titulo">Você × crítica</h3>
      <ul className="mt-3 grid gap-2.5">
        <Comparada nome="Você" nota={nota} vazia="Sem nota" cor="bg-estrela" />
        <Comparada
          nome="Média da crítica"
          detalhe={
            quantasNaMedia === 1 ? '1 fonte' : `${quantasNaMedia} fontes`
          }
          nota={media ?? undefined}
          vazia="Sem notas da crítica"
          cor="bg-tinta"
          media
        />
        {publico.data && (
          <Comparada
            nome="Público"
            detalhe={
              publico.data.votos === 1
                ? '1 voto'
                : `${publico.data.votos} votos`
            }
            nota={publico.data.nota}
            cor="bg-publico"
            media
          />
        )}
      </ul>
      {comNota.length > 0 && <Fontes titulo="Fontes" fontes={comNota} />}
      {soParaLer.length > 0 && <Fontes titulo="Para ler" fontes={soParaLer} />}
      {premios.length > 0 && <Premios premios={premios} />}
      <p className="mt-6 text-sm text-tinta-suave">
        {criticas.length > 0 && 'Parte da crítica veio da comunidade. '}
        {/* A licença das notas pede o crédito. */}
        {publico.data && 'Nota do público do MusicBrainz. '}
        <Link to="/fontes" className={LINK}>
          De onde vêm os dados
        </Link>
      </p>
    </>
  )
}

/** Uma linha do comparativo: o nome, a barra de 0 a 5 e a nota. */
function Comparada({
  nome,
  detalhe,
  nota,
  vazia,
  cor,
  media = false,
}: {
  nome: string
  detalhe?: string
  nota: number | undefined
  /** O texto no lugar da nota que não existe. */
  vazia?: string
  cor: string
  /** A nota é uma média: sempre com uma casa. */
  media?: boolean
}) {
  return (
    <li className="grid min-h-9 grid-cols-[8.5rem_minmax(0,1fr)_2.5rem] items-center gap-x-4 max-[380px]:grid-cols-[7.5rem_minmax(0,1fr)_2rem] max-[380px]:gap-x-3">
      <span className="leading-tight">
        {nome}
        {nota !== undefined && detalhe && (
          <span className="block text-sm text-tinta-suave">{detalhe}</span>
        )}
      </span>
      {nota === undefined ? (
        <span className="col-span-2 text-tinta-suave">{vazia}</span>
      ) : (
        <>
          <span
            aria-hidden="true"
            className="h-2.5 overflow-hidden rounded-[2px] bg-superficie-elevada"
          >
            <span
              className={`block h-full ${cor}`}
              style={{ width: `${nota * 20}%` }}
            />
          </span>
          <span className="text-right font-semibold">
            {media ? textoDaMedia(nota) : textoDaNota(nota)}
            <span className="sr-only"> de 5 estrelas</span>
          </span>
        </>
      )}
    </li>
  )
}

const LINHA = 'flex justify-between gap-4 border-b border-linha/60 py-2.5'

function Fontes({
  titulo,
  fontes,
}: Pick<CriticaDoDisco, 'fontes'> & { titulo: string }) {
  return (
    <>
      <h3 className="mt-7 tipo-titulo">{titulo}</h3>
      <ul className="mt-1.5">
        {fontes.map(({ fonte, nota, url }, i) => (
          <li key={i} className={LINHA}>
            {url ? (
              <a
                href={url}
                target="_blank"
                rel="noreferrer nofollow ugc"
                aria-label={`Ler a crítica de ${fonte}`}
                className={`min-w-0 break-words ${LINK}`}
              >
                {fonte}
              </a>
            ) : (
              <span className="min-w-0 break-words">{fonte}</span>
            )}
            <span className="flex-none text-tinta-suave">{nota}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

function Premios({ premios }: Pick<CriticaDoDisco, 'premios'>) {
  return (
    <>
      <h3 className="mt-7 tipo-titulo">Prêmios e indicações</h3>
      <ul className="mt-1.5">
        {premios.map(({ nome, ano, ganhou }, i) => (
          <li key={i} className={LINHA}>
            <span className="min-w-0 break-words">{nome}</span>
            <span className="flex-none text-tinta-suave tabular-nums">
              {[ganhou ? 'Ganhou' : 'Indicado', ano]
                .filter((parte) => parte !== null)
                .join(' · ')}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}

/** Antes da escuta (DESIGN.md, Bloco trancado). */
export function CriticaTrancada({
  albumId,
  titulo,
  aoRevelar,
  nivel: Titulo = 'h3',
  chamada = 'A crítica abre depois da sua escuta',
  explicacao = 'Sua opinião vem primeiro. Registre uma escuta para ver as notas da crítica, a do público, os prêmios e o estudo do disco.',
}: {
  albumId: string
  titulo: string
  aoRevelar: () => void
  /** O título e o texto do bloco; a aba Comunidade usa os dela. */
  chamada?: string
  explicacao?: string
  /** O título do bloco, pelo lugar dele na página. */
  nivel?: 'h2' | 'h3'
}) {
  const [confirmando, setConfirmando] = useState(false)
  return (
    <div className="flex items-start gap-3.5 rounded-md border border-dashed border-contorno px-5 py-5">
      <IconeCadeado className="mt-0.5 size-5 flex-none text-destaque" />
      <div className="min-w-0">
        <Titulo className="tipo-titulo">{chamada}</Titulo>
        <p className="mt-1.5 text-tinta-suave">{explicacao}</p>
        <button
          type="button"
          onClick={() => setConfirmando(true)}
          className={`mt-4 ${BOTAO_SECUNDARIO}`}
        >
          Revelar agora
        </button>
      </div>
      {confirmando && (
        <ConfirmarRevelacao
          albumId={albumId}
          titulo={titulo}
          aoRevelar={aoRevelar}
          aoFechar={() => setConfirmando(false)}
        />
      )}
    </div>
  )
}

function ConfirmarRevelacao({
  albumId,
  titulo,
  aoRevelar,
  aoFechar,
}: {
  albumId: string
  titulo: string
  aoRevelar: () => void
  aoFechar: () => void
}) {
  const revelar = useRevelar()
  const avisar = useAvisar()
  const revelou = useRef(false)
  return (
    <Confirmar
      titulo={`Revelar a crítica de ${titulo}?`}
      confirmar="Revelar"
      cancelar="Ouvir antes"
      aoConfirmar={async () => {
        try {
          const desfazer = await revelar.critica(albumId)
          revelou.current = true
          avisar({
            texto: `Crítica de ${titulo} revelada.`,
            desfazer,
            muda: [`revelacao:${albumId}`],
          })
        } catch {
          avisar({ texto: 'Não deu para guardar a revelação. Tente de novo.' })
        }
      }}
      aoFechar={() => {
        aoFechar()
        if (revelou.current) aoRevelar()
      }}
    >
      As notas, os prêmios e o estudo vão aparecer antes da sua opinião. Vale só
      para este disco.
    </Confirmar>
  )
}
