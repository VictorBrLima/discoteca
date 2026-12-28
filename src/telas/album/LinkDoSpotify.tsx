// Colar o link do Spotify de uma edição (histórias 36 e 37): um botão de
// texto que abre o campo na própria página. O link colado vence o do
// MusicBrainz e fica guardado por edição.

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useAvisar } from '../../componentes/avisos'
import { ACAO_NA_FAIXA } from '../../componentes/estilos'
import { IconeAlerta } from '../../componentes/icones'
import { useRegistro } from '../../dados/contextoBanco'
import { useExigirConta } from '../../conta/useVisitante'
import { textoDaFalha, type EdicaoDoLink } from '../../dados/registro'

/** O botão que abre o campo, para o foco voltar a ele. */
export const ID_DO_BOTAO_DO_LINK = 'album-link-botao'

const BOTAO =
  'inline-flex min-h-11 items-center justify-center rounded-md px-4 font-semibold transition-colors'

export function LinkDoSpotify({
  titulo,
  edicao,
  temLink,
  colado,
  aberto,
  aoMudar,
  aoTirar,
}: {
  titulo: string
  edicao: EdicaoDoLink
  /** O disco tem link do Spotify. */
  temLink: boolean
  /** O link em uso foi colado pelo usuário. */
  colado: boolean
  /** O campo está à vista. O cabeçalho o guarda: o menu dele também o abre. */
  aberto: boolean
  aoMudar: (aberto: boolean) => void
  /** O link colado saiu, e no computador este bloco pode sair com ele. */
  aoTirar: () => void
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const exigirConta = useExigirConta()
  const id = useId()
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState<string>()
  const campo = useRef<HTMLInputElement>(null)

  // Ao abrir, o foco vai ao campo; ao fechar, o cabeçalho o devolve.
  useEffect(() => {
    if (aberto) campo.current?.focus()
  }, [aberto])

  const muda = [`link:${edicao.albumId}`]

  function fechar() {
    aoMudar(false)
    setTexto('')
    setErro(undefined)
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault()
    try {
      const desfazer = await registro.colarLink(edicao, texto)
      fechar()
      avisar({ texto: `Link de ${titulo} guardado.`, desfazer, muda })
    } catch (falha) {
      setErro(
        textoDaFalha(falha, 'Não deu para guardar o link. Tente de novo.'),
      )
      campo.current?.focus()
    }
  }

  async function tirar() {
    try {
      const desfazer = await registro.tirarLink(edicao)
      aoTirar()
      avisar({ texto: `Link de ${titulo} tirado.`, desfazer, muda })
    } catch {
      avisar({ texto: 'Não deu para tirar o link. Tente de novo.' })
    }
  }

  if (!aberto)
    return (
      <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-tinta-suave">
        {colado && <span>Link do Spotify colado por você.</span>}
        <button
          id={ID_DO_BOTAO_DO_LINK}
          type="button"
          aria-label={colado ? 'Trocar o link colado' : undefined}
          onClick={() => {
            if (!exigirConta('guardar o link', { tipo: 'link' })) aoMudar(true)
          }}
          className={ACAO_NA_FAIXA}
        >
          {colado
            ? 'Trocar'
            : temLink
              ? 'Corrigir o link do Spotify'
              : 'Colar o link do Spotify'}
        </button>
        {colado && (
          <button
            type="button"
            aria-label="Remover o link colado"
            onClick={() => void tirar()}
            className={ACAO_NA_FAIXA}
          >
            Remover
          </button>
        )}
      </p>
    )

  return (
    <form
      noValidate
      onSubmit={(evento) => void salvar(evento)}
      onKeyDown={(evento) => {
        if (evento.key === 'Escape') fechar()
      }}
      className="grid max-w-[560px] gap-2"
    >
      <label htmlFor={id} className="text-sm font-semibold">
        Link do álbum no Spotify
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          ref={campo}
          id={id}
          type="url"
          inputMode="url"
          autoComplete="off"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          aria-invalid={erro !== undefined}
          aria-describedby={`${id}-ajuda`}
          className={`h-11 min-w-0 flex-[1_1_240px] rounded-md bg-superficie px-3 text-tinta ${erro ? 'border-2 border-tinta' : 'border border-contorno focus:border-destaque'}`}
        />
        <button
          type="submit"
          className={`${BOTAO} border border-tinta bg-tinta text-[var(--faixa-fundo)] hover:bg-[var(--faixa-realce)]`}
        >
          Guardar
        </button>
        <button
          type="button"
          onClick={fechar}
          className={`${BOTAO} text-tinta hover:bg-superficie`}
        >
          Cancelar
        </button>
      </div>
      <p
        id={`${id}-ajuda`}
        role={erro ? 'alert' : undefined}
        className={`text-sm ${erro ? 'flex items-start gap-2 font-semibold text-tinta' : 'text-tinta-suave'}`}
      >
        {/* Na faixa, a cor de erro não tem contraste: quem diz é o ícone. */}
        {erro && <IconeAlerta className="size-5 flex-none" />}
        <span className="min-w-0 break-words">
          {erro ??
            'No Spotify, abra o álbum, toque em Compartilhar e copie o link. Vale só para esta edição.'}
        </span>
      </p>
    </form>
  )
}
