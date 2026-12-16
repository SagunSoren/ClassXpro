const styles = {
  active: 'border-success-border bg-success-bg text-success',
  inactive: 'border-danger-solid bg-danger-bg text-danger',
}

export function StatusBadge({ status }: { status: 'active' | 'inactive' }) {
  return (
    <span
      className={`inline-flex h-5.5 shrink-0 items-center rounded-sm border-[0.5px] px-2.25 text-micro font-medium ${styles[status]}`}
    >
      {status === 'active' ? 'Active' : 'Inactive'}
    </span>
  )
}
