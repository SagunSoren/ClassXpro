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
import { deleteStudent, useStudents, type Student, compareRolls } from '../data/studentStore'
import { ImportDialog } from '../components/workspace/ImportDialog'
import { studentImporter } from '../components/workspace/importers'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

/** /schools/:code/workspace/students */
export function StudentsPage() {
  const school = useSchool(useParams().code)
  const students = useStudents(school?.code)
  const classes = useClasses(school?.code)
  const [query, setQuery] = useState('')
  const [classFilter, setClassFilter] = useState('all')
  const [deleting, setDeleting] = useState<Student | null>(null)
  const [importing, setImporting] = useState(false)

  const classOptions = useMemo(
    () => [
      { value: 'all', label: 'All Classes' },
      ...classes.map((c) => ({ value: c.id, label: `Class ${classLabel(c)}` })),
    ],
    [classes],
  )
  // If the chosen class was deleted, show everyone.
  const activeClass = classOptions.some((o) => o.value === classFilter) ? classFilter : 'all'

  /** "5-A"; falls back to the stored id if the class has since been deleted. */
  const classText = (s: Student) => {
    const c = classes.find((c) => c.id === s.classId)
    return c ? classLabel(c).replace(' - ', '-') : s.classId
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return students
      .filter(
        (s) =>
          (activeClass === 'all' || s.classId === activeClass) &&
          (!q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)),
      )
      .sort((a, b) => a.classId.localeCompare(b.classId, undefined, { numeric: true }) || compareRolls(a.roll, b.roll))
  }, [students, query, activeClass])

  if (!school) return <SchoolNotFound />
  const base = workspacePath(school.code, 'students')

  return (
    <SchoolShell school={school}>
      <BannerHeader
        title="Students"
        description="Manage students, import from Excel, and download student login credentials."
        actions={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:gap-3">
            <Link to={`${base}/promote`} className={buttonClasses({ variant: 'banner-ghost', size: 'lg' })}>
              <PromoteIcon />
              Promote Students
            </Link>
            <Button variant="banner-ghost" size="lg" onClick={() => setImporting(true)}>
              <UploadIcon />
              Import Excel
            </Button>
            <Link to={`${base}/new`} className={`${buttonClasses({ variant: 'banner', size: 'lg' })} col-span-2`}>
              <BannerPlusIcon />
              Add Student
            </Link>
          </div>
        }
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 sm:gap-4 sm:py-4.75 sm:pr-4.75 sm:pl-6">
        <SearchInput
          label="Search students"
          placeholder="Search student name / School ID"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full max-w-[442px]"
        />
        <Select
          label="Filter by class"
          options={classOptions}
          value={activeClass}
          onChange={(e) => setClassFilter(e.target.value)}
          className="w-full sm:w-40"
        />
      </div>

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
        {/* Phones: one card per student instead of the wide table. */}
        <ul className="divide-y divide-line md:hidden">
          {visible.map((s) => (
            <li key={s.id} className="flex flex-col gap-3 p-4 text-caption text-copy">
              <div className="flex min-w-0 items-center gap-2">
                <StatusDot status={s.status} />
                <p className="truncate text-body font-medium text-ink">{s.name}</p>
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                <dt className="text-muted">School ID</dt>
                <dd>{s.id}</dd>
                <dt className="text-muted">Class</dt>
                <dd>{classText(s)}</dd>
                <dt className="text-muted">Roll</dt>
                <dd>{s.roll}</dd>
              </dl>
              <StudentActions
                student={s}
                managePath={`${base}/${encodeURIComponent(s.id)}`}
                classPath={`${workspacePath(school.code, 'classes')}/${encodeURIComponent(s.classId)}`}
                onDelete={() => setDeleting(s)}
              />
            </li>
          ))}
          {visible.length === 0 && (
            <li className="p-6 text-center text-body text-muted">No students match your search.</li>
          )}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[820px] table-fixed text-left text-caption text-copy">
            <colgroup>
              <col className="w-[190px]" />
              <col className="w-[210px]" />
              <col className="w-[170px]" />
              <col />
              <col className="w-[300px]" />
            </colgroup>
            <thead className="border-b-[0.5px] border-line bg-canvas">
              <tr className="h-10 font-semibold">
                <th className="pl-6">School ID</th>
                <th>Name</th>
                <th>Class</th>
                <th>Roll</th>
                <th className="pr-4.75 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((s) => (
                <tr key={s.id} className="h-16.5 border-b-[0.5px] border-line last:border-b-0">
                  <td className="pl-6">
                    <div className="flex items-center gap-2">
                      <StatusDot status={s.status} />
                      <span className="text-body font-medium text-ink">{s.id}</span>
                    </div>
                  </td>
                  <td className="truncate pr-4">{s.name}</td>
                  <td>{classText(s)}</td>
                  <td>{s.roll}</td>
                  <td className="pr-4.75">
                    <StudentActions
                      student={s}
                      managePath={`${base}/${encodeURIComponent(s.id)}`}
                      classPath={`${workspacePath(school.code, 'classes')}/${encodeURIComponent(s.classId)}`}
                      onDelete={() => setDeleting(s)}
                    />
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr className="h-16.5">
                  <td colSpan={5} className="text-center text-body text-muted">
                    No students match your search.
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
        title={`Delete ${deleting?.name ?? 'student'}?`}
        confirmLabel="Delete Student"
        onConfirm={() => {
          // TODO: call the backend instead of the in-memory store.
          if (deleting) deleteStudent(school.code, deleting.id)
          setDeleting(null)
        }}
        onCancel={() => setDeleting(null)}
      >
        This permanently removes {deleting?.name} ({deleting?.id}) from {school.name}. This cannot be undone.
      </ConfirmDialog>

      <ImportDialog
        open={importing}
        onClose={() => setImporting(false)}
        importer={studentImporter(school.code, students, classes)}
      />
    </SchoolShell>
  )
}

function StudentActions({
  student,
  managePath,
  classPath,
  onDelete,
}: {
  student: Student
  managePath: string
  classPath: string
  onDelete: () => void
}) {
  const inactive = student.status === 'inactive'
  return (
    // Phones: full-width buttons. Desktop: one right-aligned row.
    <div className="grid grid-cols-2 gap-2 md:flex md:items-center md:justify-end">
      {/* Only inactive students can be deleted, as with schools, classes and teachers. */}
      {inactive && (
        <Button variant="danger-soft" size="sm" onClick={onDelete} aria-label={`Delete ${student.name}`}>
          <TrashIcon />
          Delete
        </Button>
      )}
      <Link
        to={classPath}
        aria-label={`View class of ${student.name}`}
        className={`${buttonClasses({ variant: 'soft', size: 'sm' })} gap-1.5`}
      >
        <ShareIcon />
        View Class
      </Link>
      <Link
        to={managePath}
        aria-label={`Manage ${student.name}`}
        className={`${buttonClasses({ variant: 'secondary', size: 'sm' })} md:w-22 ${inactive ? 'col-span-2' : ''}`}
      >
        Manage
      </Link>
    </div>
  )
}

const PromoteIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    className="size-4.5"
    aria-hidden="true"
  >
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
)

const ShareIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4" aria-hidden="true">
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
  </svg>
)
