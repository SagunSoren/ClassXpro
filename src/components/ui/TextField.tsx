import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  /** Icon shown inside the input on the left. */
  icon?: ReactNode
  /** Content shown inside the input on the right, e.g. a show-password toggle. */
  trailing?: ReactNode
  /** Content shown on the right of the label row, e.g. a "Forgot password?" link. */
  labelAction?: ReactNode
  /** Validation message shown under the input; also turns the border red. */
  error?: string
  ref?: Ref<HTMLInputElement>
}

export function TextField({ label, icon, trailing, labelAction, error, id, className = '', ...props }: TextFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div className="flex items-end justify-between">
        <label htmlFor={inputId} className="text-body font-medium text-copy">
          {label}
        </label>
        {labelAction}
      </div>
      <div
        className={`flex h-control-lg items-center gap-2 rounded-control border bg-surface pr-2.5 has-[input:disabled]:bg-subtle transition-[border-color,box-shadow] focus-within:border-link focus-within:shadow-modal ${error ? 'border-danger' : 'border-line-subtle'} ${icon ? 'pl-2.5' : 'pl-5'}`}
      >
        {icon && <span className="flex size-6 shrink-0 items-center justify-center">{icon}</span>}
        <input
          id={inputId}
          className="h-full min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-muted disabled:cursor-not-allowed disabled:text-copy"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          {...props}
        />
        {trailing}
      </div>
      {error && (
        <p id={errorId} className="text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
