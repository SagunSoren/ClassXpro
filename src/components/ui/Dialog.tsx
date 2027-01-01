import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react'
import { actionRowClasses } from './Button'

type DialogProps = {
  open: boolean
  title: string
  /** Grey line under the title. */
  description?: string
  /** Called on Esc, backdrop click, and the close button. */
  onClose: () => void
  /** Shown before the title, e.g. a warning icon. */
  icon?: ReactNode
  /** Show the ✕ button in the header. */
  showClose?: boolean
  children: ReactNode
  /** Buttons for the grey footer, right-aligned. */
  footer: ReactNode
  /** Wraps body + footer in a <form>, so Enter submits and a submit button works. */
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void
  /** Wider pop-up (up to 1000px) for content like the import pop-up. */
  wide?: boolean
}

/** Modal built on the native <dialog> (focus trap + Esc for free). */
export function Dialog({
  open,
  title,
  description,
  onClose,
  icon,
  showClose = true,
  children,
  footer,
  onSubmit,
  wide = false,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const content = (
    <>
      <div className="px-5 py-5 text-body leading-6.5 sm:px-7 sm:py-6">{children}</div>
      <div className={`border-t border-line bg-subtle px-5 py-4 sm:px-7 ${actionRowClasses}`}>{footer}</div>
    </>
  )

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault() // Esc: let the parent decide, keeping `open` in sync
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose() // click on the backdrop
      }}
      className={`m-auto w-[calc(100%-2rem)] overflow-hidden ${wide ? 'max-w-250' : 'max-w-150'} rounded-card bg-surface p-0 text-copy shadow-modal backdrop:bg-overlay`}
    >
      <div className="flex items-center gap-3 border-b border-line py-4 pr-3 pl-5 sm:gap-4 sm:py-5 sm:pr-5 sm:pl-7">
        {icon}
        <div className="flex-1">
          <h2 id={titleId} className="text-heading font-semibold text-ink">
            {title}
          </h2>
          {description && <p className="mt-1 text-caption text-muted">{description}</p>}
        </div>
        {showClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-8 shrink-0 items-center justify-center self-start rounded-control border border-line-subtle bg-surface text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-primary"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>
      {onSubmit ? (
        <form noValidate onSubmit={onSubmit}>
          {content}
        </form>
      ) : (
        content
      )}
    </dialog>
  )
}
