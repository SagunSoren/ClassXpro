import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { BannerHeader, BannerPlusIcon } from '../components/layout/BannerHeader'
import { SchoolShell, workspacePath } from '../components/layout/SchoolShell'
import { TrashIcon } from '../components/schools/SchoolTableParts'
import { UploadIcon } from '../components/workspace/WorkspaceParts'
import { Button, buttonClasses } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { StatusDot } from '../components/ui/StatusDot'
import { classLabel, useClasses } from '../data/classStore'
import { useSchool } from '../data/schoolStore'
import { deleteTeacher, useTeachers, type Teacher } from '../data/teacherStore'
import { ImportDialog } from '../components/workspace/ImportDialog'
import { teacherImporter } from '../components/workspace/importers'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

/** /schools/:code/workspace/teachers */
export function TeachersPage() {
  const school = useSchool(useParams().code)
  const teachers = useTeachers(school?.code)
  const classes = useClasses(school?.code)
  const [query, setQuery] = useState('')
  const [classFilter, setClassFilter] = useState('all')
  const [deleting, setDeleting] = useState<Teacher | null>(null)
  const [importing, setImporting] = useState(false)

  const classOptions = useMemo(
    () => [
      { value: 'all', label: 'Assigned Classes' },
      ...classes.map((c) => ({ value: c.id, label: `Class ${classLabel(c)}` })),
    ],
    [classes],
  )
  // If the chosen class was deleted, show everyone.
  const activeClass = classOptions.some((o) => o.value === classFilter) ? classFilter : 'all'

  /** "1 - A, 1 - B" for a teacher; ids of deleted classes are skipped. */
  const classesText = (t: Teacher) =>
    t.classIds
      .map((id) => classes.find((c) => c.id === id))
      .filter((c) => c !== undefined)
      .map(classLabel)
      .join(', ') || '—'

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return teachers.filter(
      (t) =>
        (activeClass === 'all' || t.classIds.includes(activeClass)) &&
        (!q || t.name.toLowerCase().includes(q) || t.email.toLowerCase().includes(q)),
    )
  }, [teachers, query, activeClass])

  if (!school) return <SchoolNotFound />
  const base = workspacePath(school.code, 'teachers')

  return (
    <SchoolShell school={school}>
      <BannerHeader
        title="Teachers"
        description={
          <>
            Add, edit, deactivate, or import teacher accounts for{' '}
            <strong className="font-bold text-white">{school.name}</strong>
          </>
        }
        actions={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:gap-3">
            <Button variant="banner-ghost" size="lg" onClick={() => setImporting(true)}>
              <UploadIcon />
              Import Excel / CSV
            </Button>
            <Link to={`${base}/new`} className={buttonClasses({ variant: 'banner', size: 'lg' })}>
              <BannerPlusIcon />
              Add Teacher
            </Link>
          </div>
        }
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 sm:gap-4 sm:py-4.75 sm:pr-4.75 sm:pl-6">
        <SearchInput
          label="Search teachers"
          placeholder="Search teacher name or email..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full max-w-[442px]"
        />
        <Select
          label="Filter by assigned class"
          options={classOptions}
          value={activeClass}
          onChange={(e) => setClassFilter(e.target.value)}
          className="w-full sm:w-48"
        />
      </div>

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
        {/* Phones: one card per teacher instead of the wide table. */}
        <ul className="divide-y divide-line md:hidden">
          {visible.map((t) => (
            <li key={t.id} className="flex flex-col gap-3 p-4 text-caption text-copy">
              <div className="flex min-w-0 items-center gap-2">
                <StatusDot status={t.status} />
                <p className="truncate text-body font-medium text-ink">{t.name}</p>
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                <dt className="text-muted">Email</dt>
                <dd className="truncate">{t.email}</dd>
                <dt className="text-muted">Phone</dt>
                <dd>{t.phone || '—'}</dd>
                <dt className="text-muted">Classes</dt>
                <dd className="truncate">{classesText(t)}</dd>
              </dl>
              <TeacherActions teacher={t} managePath={`${base}/${t.id}`} onDelete={() => setDeleting(t)} />
            </li>
          ))}
          {visible.length === 0 && (
            <li className="p-6 text-center text-body text-muted">No teachers match your search.</li>
          )}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[900px] table-fixed text-left text-caption text-copy">
            <colgroup>
              <col className="w-[190px]" />
              <col className="w-[260px]" />
              <col className="w-[170px]" />
              <col />
              <col className="w-[220px]" />
            </colgroup>
            <thead className="border-b-[0.5px] border-line bg-canvas">
              <tr className="h-10 font-semibold">
                <th className="pl-6">Teacher Name</th>
                <th>Email (Login ID)</th>
                <th>Phone</th>
                <th>Assigned Classes</th>
                <th className="pr-4.75 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((t) => (
                <tr key={t.id} className="h-16.5 border-b-[0.5px] border-line last:border-b-0">
                  <td className="pl-6">
                    <div className="flex min-w-0 items-center gap-2">
                      <StatusDot status={t.status} />
                      <span className="truncate text-body font-medium text-ink">{t.name}</span>
                    </div>
                  </td>
                  <td className="truncate pr-4">{t.email}</td>
                  <td>{t.phone || '—'}</td>
                  <td className="truncate pr-4">{classesText(t)}</td>
                  <td className="pr-4.75">
                    <TeacherActions teacher={t} managePath={`${base}/${t.id}`} onDelete={() => setDeleting(t)} />
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr className="h-16.5">
                  <td colSpan={5} className="text-center text-body text-muted">
                    No teachers match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={deleting !== null}
        tone="danger"
        title={`Delete ${deleting?.name ?? 'teacher'}?`}
        confirmLabel="Delete Teacher"
        onConfirm={() => {
          // TODO: call the backend instead of the in-memory store.
          if (deleting) deleteTeacher(school.code, deleting.id)
          setDeleting(null)
        }}
        onCancel={() => setDeleting(null)}
      >
        This permanently removes {deleting?.name}'s teacher account from {school.name}. This cannot be undone.
      </ConfirmDialog>

      <ImportDialog
        open={importing}
        onClose={() => setImporting(false)}
        importer={teacherImporter(school.code, teachers, classes)}
      />
    </SchoolShell>
  )
}

function TeacherActions({
  teacher,
  managePath,
  onDelete,
}: {
  teacher: Teacher
  managePath: string
  onDelete: () => void
}) {
  const inactive = teacher.status === 'inactive'
  return (
    // Phones: full-width buttons. Desktop: one right-aligned row.
    <div className="grid grid-cols-2 gap-2 md:flex md:items-center md:justify-end">
      {/* Only inactive teachers can be deleted, as with schools and classes. */}
      {inactive && (
        <Button variant="danger-soft" size="sm" onClick={onDelete} aria-label={`Delete ${teacher.name}`}>
          <TrashIcon />
          Delete
        </Button>
      )}
      <Link
        to={managePath}
        aria-label={`Manage ${teacher.name}`}
        className={`${buttonClasses({ variant: 'secondary', size: 'sm' })} ${inactive ? '' : 'col-span-2'}`}
      >
        Manage
      </Link>
    </div>
  )
}
