// A foto da pessoa no canto do topo (decisão 0100): abre o Perfil e as
// Configurações, no lugar de um botão para cada.

import { useLocation } from 'react-router'
import { useConta } from '../conta/useConta'
import { FotoDaPessoa } from './FotoDaPessoa'
import { IconeEngrenagem, IconePessoa } from './icones'
import { MenuDeAcoes, type Acao } from './MenuDeAcoes'

const ACOES: readonly (Acao & { para: string })[] = [
  { nome: 'Perfil', para: '/perfil', icone: <IconePessoa /> },
  {
    nome: 'Configurações',
    para: '/configuracoes',
    icone: <IconeEngrenagem />,
  },
]

export function MenuDoPerfil() {
  const usuario = useConta()?.usuario
  const { pathname } = useLocation()
  const acoes = ACOES.map((acao) => ({
    ...acao,
    atual: pathname === acao.para || pathname.startsWith(`${acao.para}/`),
  }))
  const nome = usuario?.nome ?? usuario?.email
  const anel = acoes.some((acao) => acao.atual)
    ? 'outline-2 outline-offset-2 outline-destaque'
    : 'outline outline-contorno'

  return (
    <MenuDeAcoes
      titulo="Perfil e configurações"
      gatilho={{
        nome: 'Perfil e configurações',
        conteudo: nome ? (
          <FotoDaPessoa
            nome={nome}
            foto={usuario?.foto}
            className={`size-9 ${anel}`}
          />
        ) : (
          // Sem servidor de contas, não há nome nem foto.
          <span
            className={`grid size-9 place-items-center rounded-full bg-superficie ${anel}`}
          >
            <IconePessoa />
          </span>
        ),
      }}
      cabecalho={
        nome && (
          <div className="mb-1 border-b border-linha px-3 pt-2 pb-3 text-sm">
            <p className="font-semibold break-words">{nome}</p>
            {usuario?.nome && usuario.email && (
              <p className="break-all text-tinta-suave">{usuario.email}</p>
            )}
          </div>
        )
      }
      acoes={acoes}
    />
  )
}
