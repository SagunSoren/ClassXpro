import type { ReactNode } from 'react'
import { Button } from './Button'
import { Dialog } from './Dialog'

type ConfirmDialogProps = {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  /** `danger` adds the warning icon and a red confirm button. */
  tone?: 'primary' | 'danger'
  onConfirm: () => void
  onCancel: () => void
}

/** "Are you sure?" dialog with Cancel + a confirm button. */
export function ConfirmDialog({ open, title, children, confirmLabel, tone = 'primary', onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      title={title}
      onClose={onCancel}
      icon={
        tone === 'danger' && (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-control bg-danger-bg text-danger">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.5" />
              <path d="M12 7.5v5.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              <circle cx="12" cy="16.25" r="1" fill="currentColor" />
            </svg>
          </span>
        )
      }
      footer={
        <>
          <Button variant="secondary" size="lg-caption" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'gradient'}
            size={tone === 'danger' ? 'lg-caption' : 'lg'}
            className={tone === 'danger' ? undefined : 'rounded-card px-5'}
            onClick={onConfirm}
            autoFocus
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  )
}
