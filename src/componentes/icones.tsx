// Ícones desenhados no mockup do Selo do vinil (DESIGN.md, Icon): 24px de
// caixa, traço de 1,6. Decorativos: quem os usa dá o nome acessível.

import type { ReactNode } from 'react'

function Icone({
  children,
  className = 'size-5',
  preenchido = false,
}: {
  children: ReactNode
  className?: string
  preenchido?: boolean
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={`flex-none ${preenchido ? 'fill-current' : 'fill-none'} stroke-current ${className}`}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

export const CAMINHO_DA_ESTRELA =
  'M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z'

/** A estrela cheia ao lado do número de uma nota. */
export function IconeEstrela({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={`fill-estrela stroke-estrela-contorno ${className}`}
      strokeWidth="1.4"
      strokeLinejoin="round"
    >
      <path d={CAMINHO_DA_ESTRELA} />
    </svg>
  )
}

export function IconeCoracao({
  marcado,
  className,
}: {
  marcado: boolean
  className?: string
}) {
  return (
    <Icone className={className} preenchido={marcado}>
      <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />
    </Icone>
  )
}

/** O G do Google, nas cores da marca, para o botão de entrar com ele. */
export function IconeDoGoogle({
  className = 'size-5',
}: {
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      className={`flex-none ${className}`}
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  )
}

/** O triângulo de tocar, cheio. */
export function IconeTocar({ className }: { className?: string }) {
  return (
    <Icone className={className} preenchido>
      <path d="M8 5.5v13l10.5-6.5z" />
    </Icone>
  )
}

export function IconeMais({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M12 5v14M5 12h14" />
    </Icone>
  )
}

/** A faixa já está em alguma lista: a forma muda, e não só a cor. */
export function IconeNaLista({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <circle cx="12" cy="12" r="8.5" className="fill-current" />
      <path d="M8.3 12.3l2.5 2.5 4.9-5.3" className="stroke-fundo" />
    </Icone>
  )
}

export function IconeNovamente({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4" />
    </Icone>
  )
}

export function IconeEditar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M4.5 19.5l1-4L15.7 5.3a1.8 1.8 0 0 1 2.5 0l.5.5a1.8 1.8 0 0 1 0 2.5L8.5 18.5z" />
    </Icone>
  )
}

export function IconeAbrir({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="m6 9 6 6 6-6" />
    </Icone>
  )
}

export function IconeVisto({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Icone>
  )
}

export function IconeFechar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
    </Icone>
  )
}

/** Duas folhas, uma atrás da outra. */
export function IconeCopiar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="1.5" />
      <path d="M15.5 8.5V6A1.5 1.5 0 0 0 14 4.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
    </Icone>
  )
}

export function IconeCadeado({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <rect x="5" y="10.5" width="14" height="10" rx="1.5" />
      <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
    </Icone>
  )
}

/** Um calendário com um dia marcado: o Diário. */
export function IconeDiario({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <rect x="4" y="5.5" width="16" height="15" rx="1.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M8.5 14.5h3" />
    </Icone>
  )
}

/** A lupa da barra do celular. */
export function IconeBuscar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </Icone>
  )
}

/**
 * Um vinil com o + no selo: registrar uma escuta (decisão 0093). É o mesmo em
 * todo lugar onde se registra, no celular.
 */
export function IconeRegistrar({
  className = 'size-[22px]',
}: {
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      className={`flex-none fill-none stroke-current ${className}`}
      strokeLinecap="round"
    >
      <circle cx="16" cy="16" r="13.5" strokeWidth="2.2" />
      <path
        d="M6.8 16a9.2 9.2 0 0 1 9.2-9.2M25.2 16a9.2 9.2 0 0 1-9.2 9.2"
        strokeWidth="1.7"
      />
      <path d="M16 11.2v9.6M11.2 16h9.6" strokeWidth="2.8" />
    </svg>
  )
}

export function IconeInicio({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M4 11l8-7 8 7M6 9.5V20h4.5v-5.5h3V20H18V9.5" />
    </Icone>
  )
}

/** Discos em pé numa prateleira, o último encostado: a Biblioteca. */
export function IconeBiblioteca({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M4.5 4.5v15M8.5 4.5v15M12.5 4.5v15M16 5.5l4 14" />
    </Icone>
  )
}

export function IconeGrade({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <rect x="4.5" y="4.5" width="6" height="6" rx="1" />
      <rect x="13.5" y="4.5" width="6" height="6" rx="1" />
      <rect x="4.5" y="13.5" width="6" height="6" rx="1" />
      <rect x="13.5" y="13.5" width="6" height="6" rx="1" />
    </Icone>
  )
}

export function IconeLista({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M9 6.5h10.5M9 12h10.5M9 17.5h10.5M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" />
    </Icone>
  )
}

/** Duas colcheias ligadas: Minhas Músicas, no topo do celular. */
export function IconeMusica({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M9.5 17.5V6l10-2v11.5" />
      <circle cx="7" cy="17.5" r="2.5" />
      <circle cx="17" cy="15.5" r="2.5" />
    </Icone>
  )
}

/** Um pódio: a lista que é um ranking. */
export function IconeRanking({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M3 20v-7h6M15 16h6v4M9 20V6h6v14M2 20h20" />
    </Icone>
  )
}

/** Duas linhas: a alça que arrasta uma linha da lista. */
export function IconeAlca({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M5 9h14M5 15h14" />
    </Icone>
  )
}

/** Seta para a esquerda; para a direita, gire 180°. */
export function IconeSeta({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="m15 18-6-6 6-6" />
    </Icone>
  )
}

/** Engrenagem das Configurações (desenho do Lucide, licença ISC). */
export function IconeEngrenagem({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </Icone>
  )
}

/** Pessoa do Perfil: cabeça e ombros (desenho do Lucide, licença ISC). */
export function IconePessoa({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <circle cx="12" cy="8" r="4" />
      <path d="M20 21a8 8 0 0 0-16 0" />
    </Icone>
  )
}

/** O alerta das faixas de aviso: um círculo com o ponto de exclamação. */
export function IconeAlerta({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.5v.01" />
    </Icone>
  )
}

/** Sem internet: a nuvem cortada por um traço. */
export function IconeSemRede({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M7 18h10.5a4 4 0 0 0 .9-7.9A6 6 0 0 0 7.2 8.6 4.8 4.8 0 0 0 7 18z" />
      <path d="M4 4l16 16" />
    </Icone>
  )
}

/** Atualizar ou instalar: a seta para baixo sobre a linha. */
export function IconeBaixar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14" />
    </Icone>
  )
}

/** Os seis pontos de onde se pega algo para arrastar. */
export function IconePegar({ className }: { className?: string }) {
  return (
    <Icone className={className} preenchido>
      {[6, 12, 18].map((y) => (
        <path key={y} d={`M8.6 ${y}h.01M15.4 ${y}h.01`} strokeWidth="3.4" />
      ))}
    </Icone>
  )
}

/** Compartilhar: a seta para cima, saindo da caixa. */
export function IconeCompartilhar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 12v7.5h14V12" />
    </Icone>
  )
}

export function IconeLink({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" />
    </Icone>
  )
}

export function IconeWhatsApp({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M4 20l1.2-4.1A8.3 8.3 0 1 1 8.3 18.9zM9.2 8.3c-.7.7-.7 1.8.3 3.3 1.2 1.7 2.6 2.9 4.3 3.4 1 .3 1.8 0 2.2-.9l-2-1.2-1 .9c-1-.5-1.8-1.3-2.3-2.3l.8-.9z" />
    </Icone>
  )
}

export function IconeReticencias({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path strokeWidth="3" d="M5 12h.01M12 12h.01M19 12h.01" />
    </Icone>
  )
}

/** Um link que abre outro app ou site. */
export function IconeForaDoApp({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M10 5H5v14h14v-5M14 4h6v6M20 4l-9 9" />
    </Icone>
  )
}

export function IconeCamera({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M3 8h4l1.6-2.5h6.8L17 8h4v11H3z" />
      <circle cx="12" cy="13" r="3.6" />
    </Icone>
  )
}
