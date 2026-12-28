/**
 * O selo oficial "Ouvir no Apple Music", que tem de acompanhar as capas de lá
 * (decisão 0080). O desenho é da Apple e não se altera: 40px de altura.
 */
export function SeloDaApple({
  href,
  rotulo,
  className = '',
}: {
  href: string
  /** "Ouvir no Apple Music: Tutorial de Ebó". */
  rotulo: string
  className?: string
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={rotulo}
      className={`inline-flex min-h-11 flex-none items-center ${className}`}
    >
      <img
        src={`${import.meta.env.BASE_URL}ouvir-no-apple-music.svg`}
        alt=""
        width={140}
        height={40}
      />
    </a>
  )
}
