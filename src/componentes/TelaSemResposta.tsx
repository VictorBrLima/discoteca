import type { ComponentProps } from 'react'
import type { ErroApi } from '../api'
import { AvisoErro } from './AvisoErro'
import { Voltar } from './Voltar'

/**
 * Artista ou Álbum quando a fonte não responde: a saída e, se a Discoteca já
 * o guardou, o nome do que se abriu. Sem isso, a tela não diz o que falhou.
 */
export function TelaSemResposta({
  titulo,
  detalhe,
  acima,
  erro,
  aoTentarDeNovo,
}: {
  titulo?: string | null
  detalhe?: string
  acima?: ComponentProps<typeof Voltar>['acima']
  erro: ErroApi
  aoTentarDeNovo: () => void
}) {
  return (
    <div className="conteudo pt-4">
      <Voltar acima={acima} />
      {titulo && (
        <h1
          tabIndex={-1}
          className="mt-6 tipo-display-compacto break-words outline-none"
        >
          {titulo}
        </h1>
      )}
      {detalhe && <p className="mt-2 text-tinta-suave">{detalhe}</p>}
      <AvisoErro erro={erro} temDado={false} aoTentarDeNovo={aoTentarDeNovo} />
    </div>
  )
}
