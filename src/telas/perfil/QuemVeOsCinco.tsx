// Quem vê os cinco discos na página da pessoa (decisão 0065). Começam só dela;
// mostrar pede o @, como a primeira publicação.

import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { LINK } from '../../componentes/estilos'
import type { QuemVe as Publico } from '../../conta/comunidade'
import { useBanco } from '../../dados/contextoBanco'
import { DialogoDoPerfil } from '../comunidade/DialogoDoPerfil'
import { QuemVe } from '../comunidade/QuemVe'
import {
  useAcoesDaComunidade,
  useMeuPerfil,
  useMostraCincoDiscos,
} from '../comunidade/useComunidade'

export function QuemVeOsCinco() {
  const banco = useBanco()
  const acoes = useAcoesDaComunidade()
  const { data: perfil } = useMeuPerfil()
  const { data: servidorSabe } = useMostraCincoDiscos()
  const avisar = useAvisar()
  const [pedindoPerfil, setPedindoPerfil] = useState<Publico>()
  const [ocupado, setOcupado] = useState(false)
  const guardado = useLiveQuery(
    async () => ({
      valor: (await banco.configuracoes.get('vitrinePublica'))?.valor,
    }),
    [banco],
  )
  if (!acoes || !guardado || perfil === undefined || !servidorSabe) return null
  const { valor } = guardado
  const quemVe = valor === 'todos' || valor === 'seguidos' ? valor : undefined

  async function escolher(novo: Publico | undefined) {
    setOcupado(true)
    try {
      const subiu = await acoes!.mostrarCincoDiscos(novo)
      const texto =
        novo === 'todos'
          ? 'Todos veem os seus cinco discos.'
          : novo
            ? 'Quem você segue vê os seus cinco discos.'
            : 'Só você vê os seus cinco discos.'
      avisar({
        texto: subiu
          ? texto
          : 'Guardado aqui. Passa a valer para os outros quando a conexão voltar.',
      })
    } catch {
      avisar({ texto: 'Não deu para mudar. Tente de novo.' })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className="mt-4 -ml-1 flex flex-wrap items-center gap-x-2">
      <QuemVe
        sobre="os seus cinco discos"
        convite="Mostrar na comunidade"
        valor={quemVe}
        ocupado={ocupado}
        aoEscolher={(novo) => {
          if (novo && !perfil) setPedindoPerfil(novo)
          else void escolher(novo)
        }}
      />
      <p className="text-sm text-tinta-suave">
        {quemVe && perfil ? (
          <>
            {quemVe === 'todos' ? 'veem' : 'vê'} os cinco na{' '}
            <Link to={`/pessoa/${perfil.arroba}`} className={LINK}>
              sua página
            </Link>
            .
          </>
        ) : (
          'Agora só você vê.'
        )}
      </p>
      {pedindoPerfil && (
        <DialogoDoPerfil
          criar={acoes.criarPerfil}
          confirmar="Guardar e mostrar"
          aoCriar={() => void escolher(pedindoPerfil)}
          aoFechar={() => setPedindoPerfil(undefined)}
        />
      )}
    </div>
  )
}
