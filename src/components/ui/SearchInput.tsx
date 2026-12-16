import type { InputHTMLAttributes } from 'react'
import searchIcon from '../../assets/icons/search.svg'

type SearchInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  /** Accessible name, since the field has no visible label. */
  label: string
}

export function SearchInput({ label, className = '', ...props }: SearchInputProps) {
  return (
    <div
      className={`flex h-control-lg items-center gap-2 rounded-control border border-line-subtle bg-surface px-2 transition-[border-color,box-shadow] focus-within:border-link focus-within:shadow-modal ${className}`}
    >
      <span className="flex size-6 shrink-0 items-center justify-center">
        <img src={searchIcon} alt="" className="-scale-x-100" />
      </span>
      <input
        type="search"
        aria-label={label}
        className="h-full min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-muted"
        {...props}
      />
    </div>
  )
}
