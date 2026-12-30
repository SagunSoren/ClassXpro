import { Link } from 'react-router'
import arrowLeftIcon from '../../assets/icons/arrow-left.svg'

/** "← Back to …" link shown above page titles. */
export function BackLink({ to, label, className = '' }: { to: string; label: string; className?: string }) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-2.25 self-start text-body text-primary hover:underline ${className}`}
    >
      <span className="flex size-6 items-center justify-center">
        {/* Icon used as a mask so it takes the link colour. */}
        <span
          aria-hidden="true"
          className="size-5 -rotate-90 bg-current"
          style={{
            mask: `url("${arrowLeftIcon}") center / contain no-repeat`,
            WebkitMask: `url("${arrowLeftIcon}") center / contain no-repeat`,
          }}
        />
      </span>
      {label}
    </Link>
  )
}
