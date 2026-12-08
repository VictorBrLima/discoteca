// Logotipo do Selo do vinil: três sulcos em semicírculo sobre "Disco·Teca".
// É uma marca, não texto: 22px (18px no celular) ficam fora da escala
// tipográfica de propósito (DESIGN.md, Navigation).
// O ponto fica no eixo dos sulcos porque "Disco" e "Teca" ocupam colunas iguais.
export function Logotipo({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-grid gap-y-[3px] font-cartaz text-[22px] leading-none font-extrabold tracking-[0.01em] uppercase max-[760px]:text-[18px] ${className}`}
    >
      <span className="block w-0 min-w-full">
        <svg
          viewBox="0 0 100 52"
          focusable="false"
          className="mx-auto block h-auto max-h-[1.05em] w-3/5 overflow-visible fill-none stroke-current"
          strokeLinecap="round"
        >
          <path d="M3 50A47 47 0 0 1 97 50" strokeWidth="4" />
          <path d="M17 50A33 33 0 0 1 83 50" strokeWidth="2.8" />
          <path d="M30 50A20 20 0 0 1 70 50" strokeWidth="2.8" />
        </svg>
      </span>
      <span className="grid grid-cols-[1fr_auto_1fr] items-center whitespace-nowrap">
        <span className="justify-self-end">Disco</span>
        <i className="mx-[0.14em] block size-[0.24em] translate-y-[-0.02em] rounded-full bg-sulco-atual" />
        <span className="justify-self-start">Teca</span>
      </span>
    </span>
  )
}
