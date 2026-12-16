import type { ReactNode } from 'react'

/** White card with a small heading, used for profile/summary panels on detail pages. */
export function DetailCard({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-card border border-line bg-surface px-5 pt-5 pb-6 sm:px-6 ${className}`}>
      <h2 className="text-body font-semibold text-ink">{title}</h2>
      {children}
    </section>
  )
}

/** Label/value grid for a DetailCard: one column on phones, two from `sm` up. */
export function DetailFields({ children }: { children: ReactNode }) {
  return <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2 sm:gap-y-7">{children}</dl>
}

export function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-caption text-copy">{label}</dt>
      <dd className="mt-1 truncate text-caption font-medium text-ink-strong">{children}</dd>
    </div>
  )
}
