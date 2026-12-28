/**
 * A marca em partes, para animar: os sulcos, que abrem de disco inteiro para
 * semicírculo, "Disco", o selo e "Teca". O tamanho e o lugar são de quem usa.
 */
export function PartesDaMarca() {
  return (
    <>
      <svg
        viewBox="0 0 100 52"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path
          pathLength="1"
          d="M3 50A47 47 0 0 1 97 50A47 47 0 0 1 3 50"
          strokeWidth="4"
        />
        <path
          pathLength="1"
          d="M17 50A33 33 0 0 1 83 50A33 33 0 0 1 17 50"
          strokeWidth="2.8"
        />
        <path
          pathLength="1"
          d="M30 50A20 20 0 0 1 70 50A20 20 0 0 1 30 50"
          strokeWidth="2.8"
        />
      </svg>
      <span>Disco</span>
      <i />
      <span>Teca</span>
    </>
  )
}
