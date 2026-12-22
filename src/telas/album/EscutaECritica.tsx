// As abas Sua escuta e Crítica, ao lado das faixas (DESIGN.md, Álbum). A aba
// aberta fica no endereço (?aba=critica), sem mexer na edição nem na faixa.

import { useSearchParams } from 'react-router'
import { Abas } from '../../componentes/Abas'
import type { EntradaDaNota } from '../../componentes/useNotaNoToque'
import { Critica, CriticaTrancada } from './Critica'
import { NaEpoca } from './NaEpoca'
import { SuaEscuta } from './SuaEscuta'
import type { DiscoDoEstudo } from './useEstudo'

export const ID_DA_ABA_CRITICA = 'album-aba-critica'

export function EscutaECritica({
  nota,
  jaOuviu,
  liberada,
  disco,
  aoRegistrar,
}: {
  nota: EntradaDaNota
  jaOuviu: boolean
  /** A crítica pode aparecer; undefined enquanto o banco lê. */
  liberada: boolean | undefined
  disco: DiscoDoEstudo
  aoRegistrar: () => void
}) {
  const { albumId, titulo } = nota
  const [parametros] = useSearchParams()
  const naCritica = parametros.get('aba') === 'critica'

  const endereco = (critica: boolean) => {
    const novos = new URLSearchParams(parametros)
    if (critica) novos.set('aba', 'critica')
    else novos.delete('aba')
    return `/album/${albumId}${novos.size > 0 ? `?${novos}` : ''}`
  }

  return (
    <div className="max-w-[40rem]">
      <div className="mb-6 border-b border-linha">
        <Abas
          rotulo="Sua escuta e a crítica"
          abas={[
            {
              id: 'escuta',
              nome: 'Sua escuta',
              endereco: endereco(false),
              idDaAba: 'album-aba-escuta',
              idDoPainel: 'album-painel-escuta',
            },
            {
              id: 'critica',
              nome: 'Crítica',
              endereco: endereco(true),
              idDaAba: ID_DA_ABA_CRITICA,
              idDoPainel: 'album-painel-critica',
              trancada: liberada === false,
            },
          ]}
          atual={naCritica ? 'critica' : 'escuta'}
        />
      </div>
      <div
        role="tabpanel"
        id="album-painel-escuta"
        aria-labelledby="album-aba-escuta"
        hidden={naCritica}
      >
        <SuaEscuta nota={nota} jaOuviu={jaOuviu} aoRegistrar={aoRegistrar} />
      </div>
      <div
        role="tabpanel"
        id="album-painel-critica"
        aria-labelledby={ID_DA_ABA_CRITICA}
        hidden={!naCritica}
      >
        {naCritica &&
          liberada !== undefined &&
          (liberada ? (
            <>
              <Critica albumId={albumId} nota={nota.nota} />
              <NaEpoca disco={disco} />
            </>
          ) : (
            <CriticaTrancada
              albumId={albumId}
              titulo={titulo}
              // O botão some com o bloco: o foco volta à aba.
              aoRevelar={() =>
                document.getElementById(ID_DA_ABA_CRITICA)?.focus()
              }
            />
          ))}
      </div>
    </div>
  )
}
