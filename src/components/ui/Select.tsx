import { useId, type Ref, type SelectHTMLAttributes } from 'react'

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  options: { value: string; label: string }[]
  /** Show `label` above the dropdown (form field). Otherwise it is only read by screen readers (filters). */
  showLabel?: boolean
  /** Greyed-out first option shown while no value is chosen. */
  placeholder?: string
  /** Validation message shown under the dropdown; also turns the border red. */
  error?: string
  ref?: Ref<HTMLSelectElement>
}

/** Native <select> styled like the inputs, with a chevron. */
export function Select({ label, options, showLabel, placeholder, error, id, className = '', ...props }: SelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  const errorId = `${selectId}-error`
  const showingPlaceholder = placeholder !== undefined && !props.value

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {showLabel && (
        <label htmlFor={selectId} className="text-body font-medium text-copy">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          aria-label={showLabel ? undefined : label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`h-control-lg w-full cursor-pointer appearance-none rounded-control border bg-surface pr-10 text-body outline-none transition-colors focus:border-link ${error ? 'border-danger' : 'border-line-subtle'} ${showLabel ? 'pl-5' : 'pl-3'} ${showingPlaceholder ? 'text-muted' : 'text-ink'}`}
          {...props}
        >
          {placeholder !== undefined && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value} className="text-ink">
              {option.label}
            </option>
          ))}
        </select>
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink"
        >
          <path d="M5 7.5 10 12.5l5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {error && (
        <p id={errorId} className="text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
