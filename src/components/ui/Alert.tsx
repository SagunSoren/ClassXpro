import type { ReactNode } from 'react'

export function Alert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex min-h-control-lg items-center rounded-control border border-danger-alert-line bg-danger-alert px-3 py-2 text-caption text-danger"
    >
      {children}
    </div>
  )
}
