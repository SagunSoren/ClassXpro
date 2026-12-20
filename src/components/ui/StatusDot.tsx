import type { SchoolStatus } from '../../data/schools'

/** Green/red dot for active/inactive. The status is also spelled out for screen readers. */
export function StatusDot({ status }: { status: SchoolStatus }) {
  return (
    <>
      <span
        aria-hidden="true"
        className={`size-2 shrink-0 rounded-full ${status === 'active' ? 'bg-success-border' : 'bg-danger-solid'}`}
      />
      <span className="sr-only">{status === 'active' ? 'Active' : 'Inactive'}</span>
    </>
  )
}
