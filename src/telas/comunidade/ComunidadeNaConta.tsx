// Configurações › Sua conta › Comunidade (Fase 9, docs/fase-9.md): o seu @,
// a sua página e quem você bloqueou, com Desbloquear.

import { useState } from 'react'
import { Link } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { BOTAO_FANTASMA, LINK } from '../../componentes/estilos'
import { Avatar } from './Avatar'
import {
  useAcoesDaComunidade,
  useBloqueados,
  useMeuPerfil,
} from './useComunidade'

export function ComunidadeNaConta() {
  const acoes = useAcoesDaComunidade()
  const { data: perfil } = useMeuPerfil()
  const { data: bloqueados } = useBloqueados()
  const avisar = useAvisar()
  const [ocupado, setOcupado] = useState<string | null>(null)
  if (!acoes || perfil === undefined) return null

  async function desbloquear(id: string, arroba: string) {
    setOcupado(id)
    try {
      await acoes!.desbloquear(id)
      avisar({ texto: `@${arroba} foi desbloqueado.` })
    } catch {
      avisar({ texto: 'Não deu para desbloquear. Tente de novo.' })
    } finally {
      setOcupado(null)
    }
  }

  return (
    <section aria-labelledby="conta-comunidade" className="mt-8">
      <h3 id="conta-comunidade" className="tipo-titulo">
        Comunidade
      </h3>
      <p className="mt-1 text-tinta-suave">
        {perfil ? (
          <>
            Você publica como{' '}
            <Link to={`/pessoa/${perfil.arroba}`} className={LINK}>
              @{perfil.arroba}
            </Link>
            . Só vai à comunidade o que você publica, uma resenha ou lista por
            vez.
          </>
        ) : (
          'Nada seu está na comunidade. O seu @ é escolhido na primeira vez que você publicar uma resenha ou uma lista.'
        )}
      </p>
      <p className="mt-3 flex flex-wrap gap-x-6">
        {[
          { para: '/correcoes', nome: 'Suas correções' },
          { para: '/regras', nome: 'Regras da comunidade' },
          { para: '/privacidade', nome: 'Privacidade' },
          { para: '/fontes', nome: 'De onde vêm os dados' },
        ].map(({ para, nome }) => (
          <Link
            key={para}
            to={para}
            className={`inline-flex min-h-11 items-center ${LINK}`}
          >
            {nome}
          </Link>
        ))}
      </p>
      {bloqueados && bloqueados.length > 0 && (
        <>
          <h4 className="mt-5 tipo-rotulo">Pessoas bloqueadas</h4>
          <ul className="mt-1">
            {bloqueados.map((p) => (
              <li
                key={p.id}
                className="flex min-h-14 items-center gap-3 border-linha/60 not-first:border-t"
              >
                <Avatar perfil={p} className="size-8" />
                <span className="min-w-0 flex-1 truncate">@{p.arroba}</span>
                <button
                  type="button"
                  disabled={ocupado === p.id}
                  aria-label={`Desbloquear @${p.arroba}`}
                  onClick={() => void desbloquear(p.id, p.arroba)}
                  className={BOTAO_FANTASMA}
                >
                  Desbloquear
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
