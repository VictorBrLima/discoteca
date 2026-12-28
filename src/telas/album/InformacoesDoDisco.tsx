// Informações do disco: a ficha e onde ouvir (decisão 0064); com o servidor, o
// que a comunidade corrigiu, com o @ de quem sugeriu, e Sugerir correção
// (decisão 0063).

import { useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { EsqueletoDeTexto } from '../../componentes/Esqueleto'
import { BOTAO_SECUNDARIO, LINK } from '../../componentes/estilos'
import { NomesDosGeneros } from '../../componentes/NomeDoGenero'
import { nomeDoPais } from '../../componentes/metaDoArtista'
import { consultaDoAlbum } from '../../componentes/useConhecido'
import { useEdicaoDoAlbum } from '../../componentes/useEdicaoDoAlbum'
import { useOndeOuvir } from '../../componentes/useOndeOuvir'
import { lembrarServico } from '../../servicoDeOuvir'
import { useMapaDeCorrecoes } from '../../conta/useCorrecoes'
import { useAoEntrar } from '../../conta/useAoEntrar'
import { useExigirConta } from '../../conta/useVisitante'
import { textoNoDisco } from '../../dominio/correcoes'
import { anoDe, formatarData } from '../../dominio/datas'
import { formatoDa } from '../../dominio/edicoes'
import {
  fichaDaEdicao,
  generosDoDisco,
  tagsDoDisco,
} from '../../dominio/fichaDoDisco'
import { DialogoDoPerfil } from '../comunidade/DialogoDoPerfil'
import { useAcoesDaComunidade, useMeuPerfil } from '../comunidade/useComunidade'
import { SugerirCorrecao } from '../correcoes/SugerirCorrecao'
import { ID_DE_ONDE_OUVIR } from './irParaOndeOuvir'

interface Disco {
  id: string
  titulo: string
  artista: string
  data?: string | null
}

export function InformacoesDoDisco({ disco }: { disco: Disco }) {
  const { ligado } = useMapaDeCorrecoes()
  return (
    <section
      aria-labelledby="informacoes-do-disco"
      className="mt-12 border-t border-linha pt-9"
    >
      <h2 id="informacoes-do-disco" className="tipo-headline">
        Informações do disco
      </h2>
      <div className="mt-5 grid grid-cols-2 items-start gap-x-10 gap-y-9 max-[1000px]:grid-cols-[minmax(0,1fr)]">
        <Ficha disco={disco} />
        <OndeOuvir disco={disco} />
      </div>
      {ligado && <Correcoes disco={disco} />}
    </section>
  )
}

const COMECO_MAIUSCULO = 'inline-block break-words first-letter:uppercase'

/** Os gêneros e as tags do álbum; a gravadora e os créditos da edição. */
function Ficha({ disco }: { disco: Disco }) {
  const { musicbrainz } = useFontesDaBusca()
  const [parametros] = useSearchParams()
  const { genero, tags: daComunidade } = useMapaDeCorrecoes().doDisco(disco.id)
  // Os três pedidos já são da página: o disco, as edições e as faixas.
  const album = useQuery(consultaDoAlbum(musicbrainz, disco.id))
  const edicoes = useEdicaoDoAlbum(disco, parametros.get('edicao'))
  const edicao = edicoes.lido?.exibida?.edicao
  const edicaoId = edicao?.id ?? ''
  const daEdicao = useQuery({
    queryKey: ['faixas', edicaoId],
    queryFn: ({ signal }) => musicbrainz.faixas(edicaoId, { signal }),
    enabled: edicaoId !== '',
    select: (r) => fichaDaEdicao(r.dado),
  })

  const lido = album.data?.dado
  // A correção da comunidade já vem em português.
  const generos = genero ? [genero] : generosDoDisco(lido ?? {})
  const tags =
    daComunidade.length > 0 ? daComunidade : lido ? tagsDoDisco(lido) : []
  const creditar =
    (!genero && generos.length > 0) ||
    (daComunidade.length === 0 && tags.length > 0)
  const { gravadoras = [], creditos = [] } = daEdicao.data ?? {}
  const formato = edicao && formatoDa(edicao)
  const daTela = [
    // "vinil" e "digital" abrem a linha.
    formato && formato[0].toLocaleUpperCase('pt-BR') + formato.slice(1),
    nomeDoPais(edicao?.country),
    edicao?.date && formatarData(edicao.date),
  ]
    .filter(Boolean)
    .join(', ')

  const linhas: Array<[string, ReactNode]> = []
  if (generos.length > 0)
    linhas.push([
      generos.length === 1 ? 'Gênero' : 'Gêneros',
      <span key="g" className={COMECO_MAIUSCULO}>
        <NomesDosGeneros nomes={generos} />
      </span>,
    ])
  if (tags.length > 0)
    linhas.push([
      'Tags',
      <span key="t" className={COMECO_MAIUSCULO}>
        {tags.join(', ')}
      </span>,
    ])
  if (daTela) linhas.push(['Edição', daTela])
  if (gravadoras.length > 0)
    linhas.push([
      gravadoras.length === 1 ? 'Gravadora' : 'Gravadoras',
      gravadoras.join(', '),
    ])
  for (const { rotulo, artistas } of creditos)
    linhas.push([
      rotulo,
      artistas.map(({ id, nome }, i) => (
        <span key={id}>
          {i > 0 && ', '}
          <Link to={`/artista/${id}`} className={`${LINK} py-[3px]`}>
            {nome}
          </Link>
        </span>
      )),
    ])

  // A espera guarda o lugar; com a falha de um, vale o que os outros têm.
  const esperando =
    album.isPending ||
    edicoes.consulta.isPending ||
    (edicaoId !== '' && daEdicao.isPending)
  const falhou = album.isError || edicoes.consulta.isError || daEdicao.isError
  return (
    <section aria-labelledby="ficha-do-disco" className="min-w-0">
      <h3 id="ficha-do-disco" className="mb-2 tipo-titulo">
        Ficha
      </h3>
      {linhas.length > 0 && (
        <dl>
          {linhas.map(([rotulo, valor]) => (
            <div
              key={rotulo}
              className="grid grid-cols-[104px_minmax(0,1fr)] gap-3 border-b border-linha/60 py-2.5"
            >
              <dt className="text-sm/6 text-tinta-suave">{rotulo}</dt>
              <dd className="min-w-0 break-words">{valor}</dd>
            </div>
          ))}
        </dl>
      )}
      {esperando ? (
        <EsqueletoDeTexto texto="Buscando a ficha…" />
      ) : (
        <p className="mt-3 text-sm text-tinta-suave">
          {linhas.length > 0 ? (
            <>
              {/* A licença dos gêneros e das tags pede o crédito. */}
              {creditar && 'Gêneros e tags do MusicBrainz. '}
              <Link to="/fontes" className={`${LINK} py-[3px]`}>
                De onde vêm os dados
              </Link>
            </>
          ) : falhou ? (
            'A Discoteca não conseguiu buscar a ficha agora.'
          ) : (
            'A Discoteca não tem a ficha deste disco.'
          )}
        </p>
      )}
    </section>
  )
}

/**
 * Os outros streamings (decisão 0064). O Spotify fica de fora, com o botão
 * dele no cabeçalho: as regras dele não aceitam o conteúdo lado a lado.
 */
function OndeOuvir({ disco }: { disco: Disco }) {
  const [parametros] = useSearchParams()
  const lugares = useOndeOuvir(disco, parametros.get('edicao')).lugares.filter(
    (l) => l.servico !== 'Spotify',
  )
  if (lugares.length === 0) return null
  return (
    <section aria-labelledby={ID_DE_ONDE_OUVIR} className="min-w-0">
      <h3
        id={ID_DE_ONDE_OUVIR}
        tabIndex={-1}
        className="mb-2 scroll-mt-28 tipo-titulo outline-none"
      >
        Outros lugares para ouvir
      </h3>
      <ul>
        {lugares.map(({ servico, url, outraEdicao }) => {
          const ano = outraEdicao && anoDe(outraEdicao.edicao.date)
          const aviso =
            outraEdicao && `${outraEdicao.marca}${ano ? ` de ${ano}` : ''}`
          return (
            <li key={servico} className="border-b border-linha/60">
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                onClick={() => lembrarServico(servico)}
                aria-label={`Ouvir ${disco.titulo} no ${servico}${aviso ? `, ${aviso}` : ''}`}
                className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 py-2 transition-colors hover:text-destaque"
              >
                <span className="underline decoration-destaque decoration-1 underline-offset-4">
                  {servico}
                </span>
                {aviso && (
                  <span className="text-sm text-tinta-suave">{aviso}</span>
                )}
              </a>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-sm text-tinta-suave">
        Links diretos para o disco. Algum pode não abrir no seu país.
      </p>
    </section>
  )
}

/** O que a comunidade corrigiu e o botão de sugerir. */
function Correcoes({ disco }: { disco: Disco }) {
  const { todas } = useMapaDeCorrecoes().doDisco(disco.id)
  const exigirConta = useExigirConta()
  const comunidade = useAcoesDaComunidade()
  const perfil = useMeuPerfil()
  const [aberto, setAberto] = useState<'pedida' | 'perfil' | 'correcao'>()
  useAoEntrar('corrigir', () => setAberto('pedida'))
  // Logo depois do login, ainda se lê se a pessoa já tem o @.
  if (aberto === 'pedida' && !perfil.isPending)
    setAberto(perfil.data === null ? 'perfil' : 'correcao')
  return (
    <>
      {todas.length > 0 && (
        <>
          <h3 className="mt-9 tipo-titulo">Corrigido pela comunidade</h3>
          <ul className="mt-2">
            {todas.map((c) => (
              <li key={c.id} className="py-1 break-words">
                {textoNoDisco(c)}
                {c.arroba && (
                  <span className="text-tinta-suave">
                    , por{' '}
                    <Link to={`/pessoa/${c.arroba}`} className={LINK}>
                      @{c.arroba}
                    </Link>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-8 max-w-[60ch] text-tinta-suave">
        Algo errado ou faltando? Sugira a correção com um link que prove. Depois
        de conferida, ela vale para todo mundo.
      </p>
      <button
        type="button"
        aria-haspopup="dialog"
        // Sem saber se a pessoa já tem o @, espera.
        disabled={comunidade !== null && perfil.isPending}
        onClick={() => {
          if (exigirConta('sugerir correções', { tipo: 'corrigir' })) return
          setAberto(perfil.data === null ? 'perfil' : 'correcao')
        }}
        className={`mt-4 ${BOTAO_SECUNDARIO}`}
      >
        Sugerir correção
      </button>
      {aberto === 'perfil' && comunidade && (
        <DialogoDoPerfil
          criar={comunidade.criarPerfil}
          confirmar="Guardar e continuar"
          aoCriar={() => setAberto('correcao')}
          // Criar também fecha: quem manda é o último.
          aoFechar={() =>
            setAberto((atual) => (atual === 'perfil' ? undefined : atual))
          }
        />
      )}
      {aberto === 'correcao' && (
        <SugerirCorrecao disco={disco} aoFechar={() => setAberto(undefined)} />
      )}
    </>
  )
}
