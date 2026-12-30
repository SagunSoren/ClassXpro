import { Link } from 'react-router'

const tones = {
  blue: 'from-[#2d55d6] to-[#142f7c]',
  green: 'from-[#16bb16] to-[#007200]',
  red: 'from-[#ec4b3c] to-[#a30d0d]',
  orange: 'from-[#f8b62a] to-[#c97408]',
}

/** Coloured stat tile (label, big value, caption). With `to`, the whole tile is a link with an arrow. */
export function GradientStatCard({
  label,
  value,
  caption,
  tone,
  to,
}: {
  label: string
  value: number | string
  caption: string
  tone: keyof typeof tones
  to?: string
}) {
  const body = (
    <>
      <p className="text-caption font-semibold text-white/95">{label}</p>
      <p className="mt-2.5 text-title leading-none font-bold">{value}</p>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <p className="min-w-0 text-caption text-white/90">{caption}</p>
        {to && (
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="shrink-0">
            <path
              d="M3.5 10h13M12 5.5l4.5 4.5-4.5 4.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
    </>
  )
  const classes = `block min-w-0 rounded-control bg-linear-to-br px-4 pt-4 pb-4 text-white sm:px-4.5 ${tones[tone]}`
  return to ? (
    <Link to={to} className={`${classes} transition-opacity hover:opacity-95`}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  )
}
