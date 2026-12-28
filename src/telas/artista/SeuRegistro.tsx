import type { Dispatch, SetStateAction } from 'react'
import { useAvisar } from '../../componentes/avisos'
import { IconeMais, IconeVisto } from '../../componentes/icones'
import { MarcaDaSituacao } from '../../componentes/MenuDeSituacao'
import { useCelular } from '../../componentes/useCelular'
import { useAoEntrar } from '../../conta/useAoEntrar'
import { useExigirConta } from '../../conta/useVisitante'
import { useRegistroDoArtista } from '../../dados/consultasDoRegistro'
import { useSegue } from '../../dados/consultasDosSeguidos'
import { useBanco, useRegistro } from '../../dados/contextoBanco'
import type { DiscoDaDiscografia } from '../../dominio/jornada'
import { MediaNoCelular, NotasDoArtista } from './NotasDoArtista'

/** Se o Quero conhecer já estava marcado nesta visita à página. */
export type Marcado = [boolean, Dispatch<SetStateAction<boolean>>]

/**
 * As notas (história 16), Seguir (Fase 6) e o Quero conhecer do artista
 * (história 72, decisão 0043), no cabeçalho.
 */
export function SeuRegistro({
  mbid,
  nome,
  discos,
  comJornada,
  marcado: [estavaMarcado, setEstavaMarcado],
}: {
  mbid: string
  nome: string
  /** A discografia, quando já chegou. */
  discos: readonly DiscoDaDiscografia[] | undefined
  comJornada: boolean
  /** O estado do cabeçalho, que não se perde de uma aba para outra. */
  marcado: Marcado
}) {
  const doUsuario = useRegistroDoArtista(mbid, discos)
  const registro = useRegistro()
  const avisar = useAvisar()
  const segue = useSegue(mbid)
  const celular = useCelular()
  const exigirConta = useExigirConta()
  const banco = useBanco()
  // Alternar tiraria a marca de quem já a tinha na conta.
  useAoEntrar('conhecer', () => {
    void banco.artistasQueroOuvir.get(mbid).then((ja) => ja || alternar())
  })
  useAoEntrar('seguir', () => {
    void banco.seguidos.get(mbid).then((ja) => ja || seguir())
  })
  // Quem está na jornada já conhece o artista (decisão 0053). Se já estava
  // marcado, o botão fica até sair da página: dá para desmarcar e voltar atrás.
  if (doUsuario?.queroOuvir && !estavaMarcado) setEstavaMarcado(true)
  if (!doUsuario || segue === undefined) return null
  const { queroOuvir } = doUsuario
  const podeQuerer = estavaMarcado || !comJornada

  function alternar() {
    if (exigirConta('guardar quem você quer conhecer', { tipo: 'conhecer' }))
      return
    registro
      .alternarArtistaQueroOuvir(mbid, nome)
      .catch(() => avisar({ texto: 'Não deu para guardar. Tente de novo.' }))
  }

  function seguir() {
    if (exigirConta(`seguir ${nome}`, { tipo: 'seguir' })) return
    registro
      .alternarSeguir(mbid, nome)
      .then(({ seguindo, desfazer }) =>
        avisar({
          texto: seguindo
            ? `Você segue ${nome}: os lançamentos aparecem nas Novidades.`
            : `Você deixou de seguir ${nome}.`,
          desfazer,
          muda: [`seguir:${mbid}`],
        }),
      )
      .catch(() => avisar({ texto: 'Não deu para guardar. Tente de novo.' }))
  }

  const botaoSeguir = (
    // O nome já diz o estado: sem aria-pressed, que o diria de novo.
    <button
      type="button"
      onClick={seguir}
      className={`${BOTAO_DA_FAIXA} ${segue ? MARCADO : DESMARCADO}`}
    >
      {segue ? (
        <IconeVisto className="size-[18px]" />
      ) : (
        <IconeMais className="size-[18px]" />
      )}
      {segue ? 'Seguindo' : 'Seguir'}
    </button>
  )
  const botaoQuerer = podeQuerer && (
    <button
      type="button"
      aria-pressed={queroOuvir}
      // Põe o artista na fileira Quero conhecer do Início. "Conhecer",
      // para não confundir com a situação Quero ouvir dos discos.
      aria-label="Quero conhecer este artista"
      onClick={alternar}
      className={`${BOTAO_DA_FAIXA} ${queroOuvir ? MARCADO : DESMARCADO}`}
    >
      {queroOuvir ? (
        <IconeVisto className="size-[18px]" />
      ) : (
        <MarcaDaSituacao situacao="quero-ouvir" />
      )}
      Quero conhecer
    </button>
  )

  // No celular, numa fila no centro, com a média num botão (decisão 0095).
  if (celular)
    return (
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {botaoSeguir}
        {botaoQuerer}
        <MediaNoCelular registro={doUsuario} />
      </div>
    )
  return (
    <div
      // Com as três barras e pouca largura, os botões vão para a linha de
      // baixo, e o LP cresce junto.
      data-duas-linhas={doUsuario.comparaveis.length > 0 || undefined}
      className="col-start-2 mt-1 flex flex-wrap items-stretch gap-3 self-end"
    >
      <NotasDoArtista registro={doUsuario} />
      <div
        // Os dois botões têm a mesma largura e, juntos, a altura das notas;
        // um só fica do tamanho normal, na base delas.
        className={`flex gap-2 ${doUsuario.media === null || !podeQuerer ? 'flex-wrap self-end' : `flex-col *:flex-1 ${doUsuario.comparaveis.length > 0 ? 'max-[880px]:flex-row max-[880px]:flex-wrap max-[880px]:*:flex-none' : ''}`}`}
      >
        {botaoSeguir}
        {botaoQuerer}
      </div>
    </div>
  )
}

const BOTAO_DA_FAIXA =
  'inline-flex min-h-11 items-center gap-2 rounded-md border px-4 font-semibold transition-colors max-[760px]:px-3'
const MARCADO = 'border-tinta bg-tinta text-[var(--faixa-fundo)]'
const DESMARCADO = 'border-contorno text-tinta hover:bg-superficie'
