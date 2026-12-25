// Configurações › Spotify (Fase 10, docs/fase-10.md): conectar a conta e
// ligar o envio das favoritas às Músicas Curtidas e o de todas as listas
// como playlists, e trazer as Curtidas como favoritas (decisão 0042). Cada lista também se leva ou se desliga na tela dela.

import { useQuery } from '@tanstack/react-query'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { BOTAO_SECUNDARIO } from '../componentes/estilos'
import { useBanco } from '../dados/contextoBanco'
import {
  ligarCurtidas,
  ligarTodasAsListas,
  lerEstadoDasCurtidas,
  lerTodasAsListas,
  sincronizarCurtidas,
  sincronizarListas,
  type ResumoDaVinda,
  type ResumoDasCurtidas,
} from '../dados/spotify'
import { useDependenciasDoSpotify } from '../dados/useSpotifyAoAbrir'
import {
  emCurso,
  useVindaDasCurtidas,
  type EstadoDaVinda,
} from '../dados/vindaDasCurtidas'
import { useSpotify } from '../spotify/useSpotify'
import { ErroDoSpotify } from '../spotify/erros'

export function SpotifyNasConfiguracoes() {
  const spotify = useSpotify()
  if (!spotify.disponivel) return null

  return (
    <section
      aria-labelledby="spotify-titulo"
      className="mt-12 max-w-[60ch] max-[760px]:mt-10"
    >
      <h2 id="spotify-titulo" className="tipo-headline">
        Spotify
      </h2>
      {spotify.conectado ? <Conectado /> : <Desconectado />}
    </section>
  )
}

function Desconectado() {
  const { conectar } = useSpotify()
  const [indo, setIndo] = useState(false)
  return (
    <>
      <p className="mt-4">
        Conecte sua conta para levar as suas favoritas às Músicas Curtidas e as
        listas como playlists, e para trazer as suas Curtidas como favoritas.
      </p>
      <button
        type="button"
        disabled={indo}
        onClick={() => {
          setIndo(true)
          void conectar().catch(() => setIndo(false))
        }}
        className={`mt-4 ${BOTAO_SECUNDARIO}`}
      >
        Conectar ao Spotify
      </button>
      <p className="mt-3 text-tinta-suave">
        No modo pessoal do Spotify, só entram as contas que o dono do app
        cadastrou, até cinco.
      </p>
    </>
  )
}

function textoDoResumo({ postas, semFaixa }: ResumoDasCurtidas): string {
  const foram =
    postas === 0
      ? 'As favoritas já estão nas Curtidas.'
      : postas === 1
        ? '1 faixa foi para as Curtidas.'
        : `${postas} faixas foram para as Curtidas.`
  if (semFaixa.length === 0) return foram
  return `${foram} ${
    semFaixa.length === 1
      ? '1 não está no Spotify.'
      : `${semFaixa.length} não estão no Spotify.`
  }`
}

function textoDaVinda({ novas, jaEram, deFora, falharam }: ResumoDaVinda) {
  const partes = [
    novas === 0
      ? 'Nenhuma Curtida nova virou favorita.'
      : novas === 1
        ? '1 Curtida virou favorita.'
        : `${novas} Curtidas viraram favoritas.`,
  ]
  if (jaEram > 0)
    partes.push(
      jaEram === 1 ? '1 já estava aqui.' : `${jaEram} já estavam aqui.`,
    )
  if (deFora.length > 0)
    partes.push(
      deFora.length === 1
        ? '1 ficou de fora.'
        : `${deFora.length} ficaram de fora.`,
    )
  if (falharam > 0)
    partes.push(
      `${falharam === 1 ? '1 não pôde ser conferida' : `${falharam} não puderam ser conferidas`} agora; tente de novo mais tarde.`,
    )
  return partes.join(' ')
}

function mensagemDaVinda(estado: EstadoDaVinda): string {
  switch (estado.fase) {
    case 'parada':
      return ''
    case 'lendo':
      return 'Lendo as suas Curtidas no Spotify…'
    case 'conferindo':
      return 'Conferindo as Curtidas:'
    case 'pronta':
      return textoDaVinda(estado.resumo)
    case 'erro':
      return estado.erro instanceof ErroDoSpotify
        ? estado.erro.message
        : 'Não deu para trazer as Curtidas. Tente de novo.'
  }
}

/**
 * Trazer as Curtidas (decisão 0042): um botão, nunca sozinho. Cada Curtida
 * pede uma consulta ao MusicBrainz (1 por segundo), então a tela mostra o
 * andamento, que continua se a pessoa sair das Configurações e voltar.
 */
function TrazerAsCurtidas() {
  const deps = useDependenciasDoSpotify()
  const { estado, trazer } = useVindaDasCurtidas(deps)
  const deFora = estado.fase === 'pronta' ? estado.resumo.deFora : []

  return (
    <>
      <button
        type="button"
        disabled={emCurso(estado) || !deps}
        aria-describedby="spotify-trazer-texto"
        onClick={trazer}
        className={`mt-6 ${BOTAO_SECUNDARIO} disabled:cursor-wait disabled:opacity-60`}
      >
        Trazer as Curtidas
      </button>
      <p id="spotify-trazer-texto" className="mt-2 text-tinta-suave">
        As suas Músicas Curtidas viram favoritas aqui, no disco original de cada
        uma. Só entram as que a Discoteca reconhece com certeza. Na primeira
        vez, cada faixa leva cerca de um segundo: dá para usar o app enquanto
        isso, só não o feche.
      </p>
      {/* A contagem fica fora do role="status": o leitor de tela a leria a
          cada segundo. */}
      <p className="mt-3 min-h-6 text-tinta-suave">
        <span role="status">{mensagemDaVinda(estado)}</span>
        {estado.fase === 'conferindo' && (
          <span>
            {' '}
            {estado.feitas} de {estado.total}
          </span>
        )}
      </p>
      {deFora.length > 0 && (
        <details className="mt-1">
          <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">
            Ver as que ficaram de fora
          </summary>
          <ul className="mt-1 space-y-1 text-tinta-suave">
            {deFora.map((c) => (
              <li key={c.uri}>
                {c.nome}, de {c.artista}
                {c.album && ` (${c.album})`}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

function Conectado() {
  const banco = useBanco()
  const spotify = useSpotify()
  const deps = useDependenciasDoSpotify()
  const conta = useQuery({
    queryKey: ['spotify', 'eu', spotify.sessao],
    queryFn: () => spotify.api!.eu(),
    enabled: spotify.api !== null,
    staleTime: Infinity,
    retry: false,
  })
  const ligado = useLiveQuery(
    async () => (await lerEstadoDasCurtidas(banco)).ligado,
    [banco],
  )
  const [mensagem, setMensagem] = useState('')
  const [semFaixa, setSemFaixa] = useState<ResumoDasCurtidas['semFaixa']>([])
  const [enviando, setEnviando] = useState(false)
  const todas = useLiveQuery(
    async () => (await lerTodasAsListas(banco)).ligado,
    [banco],
  )
  const [mensagemDasListas, setMensagemDasListas] = useState('')
  const [levandoListas, setLevandoListas] = useState(false)

  async function mudarListas(ligar: boolean) {
    setMensagemDasListas('')
    try {
      await ligarTodasAsListas(banco, ligar)
      if (!ligar) {
        setMensagemDasListas(
          'Desligado. As playlists que já existem continuam lá e seguem a lista.',
        )
        return
      }
      if (!deps) return
      setLevandoListas(true)
      setMensagemDasListas(
        'Levando as listas ao Spotify. Na primeira vez, com muitas faixas, leva alguns minutos.',
      )
      await sincronizarListas(deps)
      setMensagemDasListas('As listas estão no Spotify.')
    } catch (erro) {
      setMensagemDasListas(
        erro instanceof ErroDoSpotify
          ? erro.message
          : 'Não deu para levar as listas ao Spotify. Tente de novo.',
      )
    } finally {
      setLevandoListas(false)
    }
  }

  async function mudar(ligar: boolean) {
    setMensagem('')
    setSemFaixa([])
    try {
      await ligarCurtidas(banco, ligar)
      if (!ligar) {
        setMensagem('Desligado. O que já foi para as Curtidas continua lá.')
        return
      }
      if (!deps) return
      setEnviando(true)
      setMensagem('Procurando as favoritas no Spotify…')
      const resumo = await sincronizarCurtidas(deps)
      setMensagem(textoDoResumo(resumo))
      setSemFaixa(resumo.semFaixa)
    } catch (erro) {
      setMensagem(
        erro instanceof ErroDoSpotify
          ? erro.message
          : 'Não deu para levar as faixas ao Spotify. Tente de novo.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <p className="mt-4">
        {conta.data
          ? `Conectado como ${conta.data.nome}.`
          : conta.error instanceof ErroDoSpotify
            ? conta.error.message
            : 'Conectado.'}
      </p>

      <label className="mt-6 flex min-h-11 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={ligado ?? false}
          disabled={ligado === undefined || enviando}
          aria-describedby="spotify-curtidas-texto"
          onChange={(e) => void mudar(e.target.checked)}
          className="mt-0.5 size-5 flex-none accent-destaque"
        />
        <span className="font-semibold">
          Levar as favoritas às Músicas Curtidas
        </span>
      </label>
      <p id="spotify-curtidas-texto" className="text-tinta-suave">
        Ao marcar uma faixa como favorita, ela vai sozinha para as Curtidas, em
        poucos segundos; ao desmarcar, sai de lá, a não ser que já estivesse
        curtida antes.
      </p>
      <p role="status" className="mt-3 min-h-6 text-tinta-suave">
        {mensagem}
      </p>
      {semFaixa.length > 0 && (
        <details className="mt-1">
          <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">
            Ver as que não estão no Spotify
          </summary>
          <ul className="mt-1 space-y-1 text-tinta-suave">
            {semFaixa.map((f) => (
              <li key={f.gravacaoId}>
                {f.retrato.titulo}, de {f.retrato.album.artista} (
                {f.retrato.album.titulo})
              </li>
            ))}
          </ul>
        </details>
      )}

      <TrazerAsCurtidas />

      <label className="mt-6 flex min-h-11 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={todas ?? false}
          disabled={todas === undefined || levandoListas}
          aria-describedby="spotify-listas-texto"
          onChange={(e) => void mudarListas(e.target.checked)}
          className="mt-0.5 size-5 flex-none accent-destaque"
        />
        <span className="font-semibold">
          Levar todas as listas como playlists
        </span>
      </label>
      <p id="spotify-listas-texto" className="text-tinta-suave">
        Cada lista com faixas vira uma playlist privada, e as novas vão também.
        A playlist acompanha a lista enquanto o app está aberto. Uma lista
        desligada na página dela fica de fora.
      </p>
      <p role="status" className="mt-3 min-h-6 text-tinta-suave">
        {mensagemDasListas}
      </p>

      <button
        type="button"
        onClick={() => {
          spotify.desconectar()
          setMensagem('')
          setMensagemDasListas('')
        }}
        className={`mt-3 ${BOTAO_SECUNDARIO}`}
      >
        Desconectar
      </button>
      <p className="mt-3 text-tinta-suave">
        Desconectar só esquece a conta neste aparelho; nada muda no Spotify.
      </p>
    </>
  )
}
