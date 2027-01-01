import type { ReactNode } from 'react'
import { Link } from 'react-router'

/**
 * Page title on a blue gradient banner with a faint dot pattern.
 * Put buttons in `actions` (use Button variants `banner` and `banner-ghost`), or give
 * `actionLabel` + `actionTo` for a single white "+ Add …" link.
 */
export function BannerHeader({
  title,
  description,
  actions,
  actionLabel,
  actionTo,
}: {
  title: string
  description: ReactNode
  actions?: ReactNode
  actionLabel?: string
  actionTo?: string
}) {
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-4 rounded-card px-5 py-5 text-white shadow-[0_6px_16px_rgb(27_91_196/0.25)] sm:py-6"
      style={{
        backgroundImage:
          'radial-gradient(rgb(255 255 255 / 0.14) 1px, transparent 1px), linear-gradient(to right, var(--color-primary), #3b82f6)',
        backgroundSize: '14px 14px, auto',
      }}
    >
      <div className="min-w-0">
        <h1 className="text-title font-bold tracking-tight">{title}</h1>
        <div className="mt-1 text-body text-white/90">{description}</div>
      </div>
      {actions}
      {!actions && actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-flex h-control-lg items-center gap-2.5 rounded-control bg-surface px-5 text-body font-semibold text-primary shadow-card transition-colors hover:bg-primary-50 max-sm:w-full max-sm:justify-center"
        >
          <BannerPlusIcon />
          {actionLabel}
        </Link>
      )}
    </div>
  )
}

/** "+" for banner buttons; takes the text colour. */
export function BannerPlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}
