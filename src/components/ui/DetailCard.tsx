import type { ReactNode } from 'react'

/**
 * Small-headed panel for profile/summary details. `card` is the white bordered box;
 * `plain` has no box, just a line under the heading, and fills the page width.
 */
export function DetailCard({
  title,
  children,
  className = '',
  variant = 'card',
}: {
  title: string
  children: ReactNode
  className?: string
  variant?: 'card' | 'plain'
}) {
  if (variant === 'plain')
    return (
      <section className={className}>
        <h2 className="border-b border-line-strong/40 pb-3 text-subheading font-semibold text-ink">{title}</h2>
        {children}
      </section>
    )
  return (
    <section className={`rounded-card border border-line bg-surface px-5 pt-5 pb-6 sm:px-6 ${className}`}>
      <h2 className="text-subheading font-semibold text-ink">{title}</h2>
      {children}
    </section>
  )
}

/** Label/value grid for a DetailCard: one column on phones, two from `sm` up. */
export function DetailFields({ children }: { children: ReactNode }) {
  return <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2 sm:gap-y-7">{children}</dl>
}

export function DetailField({
  label,
  children,
  wide = false,
}: {
  label: string
  children: ReactNode
  /** Spans both columns and wraps instead of cutting off, for long values like addresses. */
  wide?: boolean
}) {
  return (
    <div className={`min-w-0 ${wide ? 'sm:col-span-2' : ''}`}>
      <dt className="text-body text-copy">{label}</dt>
      <dd className={`mt-1 text-label font-medium text-ink-strong ${wide ? 'break-words' : 'truncate'}`}>
        {children}
      </dd>
    </div>
  )
}
