// As abas Sua escuta, Crítica e, com conta, Comunidade (Fase 9), ao lado das
// faixas (DESIGN.md, Álbum). A aba aberta fica no endereço (?aba=critica ou
// ?aba=comunidade), sem mexer na edição nem na faixa.

import { useSearchParams } from 'react-router'
import { Abas } from '../../componentes/Abas'
import type { EntradaDaNota } from '../../componentes/useNotaNoToque'
import type { Escuta, RetratoDeAlbum } from '../../dados/banco'
import { useServicoDaComunidade } from '../comunidade/useComunidade'
import { ComunidadeDoDisco } from './ComunidadeDoDisco'
import { Critica, CriticaTrancada } from './Critica'
import { NaEpoca } from './NaEpoca'
import { SuaEscuta } from './SuaEscuta'
import type { DiscoDoEstudo } from './useEstudo'

export const ID_DA_ABA_CRITICA = 'album-aba-critica'
const ID_DA_ABA_COMUNIDADE = 'album-aba-comunidade'

type Aba = 'escuta' | 'critica' | 'comunidade'

export function EscutaECritica({
  nota,
  escutas,
  ouvindo,
  liberada,
  disco,
  retrato,
  aoRegistrar,
}: {
  nota: EntradaDaNota
  escutas: readonly Escuta[]
  ouvindo: boolean
  /** A crítica pode aparecer; undefined enquanto o banco lê. */
  liberada: boolean | undefined
  disco: DiscoDoEstudo
  retrato: RetratoDeAlbum
  aoRegistrar: () => void
}) {
  const { albumId, titulo } = nota
  const [parametros] = useSearchParams()
  const comConta = useServicoDaComunidade() !== null
  const pedida = parametros.get('aba')
  const atual: Aba =
    pedida === 'critica' || (pedida === 'comunidade' && comConta)
      ? pedida
      : 'escuta'
  const naCritica = atual === 'critica'
  const naComunidade = atual === 'comunidade'

  const endereco = (aba: Aba) => {
    const novos = new URLSearchParams(parametros)
    // O comentário a que um aviso levou é só da primeira vez.
    novos.delete('comentario')
    if (aba === 'escuta') novos.delete('aba')
    else novos.set('aba', aba)
    return `/album/${albumId}${novos.size > 0 ? `?${novos}` : ''}`
  }

  return (
    <div className="max-w-[40rem]">
      <div className="mb-6 border-b border-linha">
        <Abas
          rotulo={
            comConta
              ? 'Sua escuta, a crítica e a comunidade'
              : 'Sua escuta e a crítica'
          }
          abas={[
            {
              id: 'escuta',
              nome: 'Sua escuta',
              endereco: endereco('escuta'),
              idDaAba: 'album-aba-escuta',
              idDoPainel: 'album-painel-escuta',
            },
            {
              id: 'critica',
              nome: 'Crítica',
              endereco: endereco('critica'),
              idDaAba: ID_DA_ABA_CRITICA,
              idDoPainel: 'album-painel-critica',
              trancada: liberada === false,
            },
            ...(comConta
              ? [
                  {
                    id: 'comunidade',
                    nome: 'Comunidade',
                    endereco: endereco('comunidade'),
                    idDaAba: ID_DA_ABA_COMUNIDADE,
                    idDoPainel: 'album-painel-comunidade',
                    trancada: liberada === false,
                  },
                ]
              : []),
          ]}
          atual={atual}
        />
      </div>
      <div
        role="tabpanel"
        id="album-painel-escuta"
        aria-labelledby="album-aba-escuta"
        hidden={atual !== 'escuta'}
      >
        <SuaEscuta
          nota={nota}
          escutas={escutas}
          ouvindo={ouvindo}
          aoRegistrar={aoRegistrar}
        />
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
      {comConta && (
        <div
          role="tabpanel"
          id="album-painel-comunidade"
          aria-labelledby={ID_DA_ABA_COMUNIDADE}
          hidden={!naComunidade}
        >
          {naComunidade &&
            liberada !== undefined &&
            (liberada ? (
              <ComunidadeDoDisco disco={retrato} />
            ) : (
              <CriticaTrancada
                albumId={albumId}
                titulo={titulo}
                chamada="A comunidade abre depois da sua escuta"
                explicacao="Sua opinião vem primeiro. Registre uma escuta para ver as resenhas de quem também ouviu e a média da Discoteca."
                aoRevelar={() =>
                  document.getElementById(ID_DA_ABA_COMUNIDADE)?.focus()
                }
              />
            ))}
        </div>
      )}
    </div>
  )
}
