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
import { classLabel, deleteClass, useClasses, type SchoolClass } from '../data/classStore'
import { useSchool } from '../data/schoolStore'
import { useTeachers } from '../data/teacherStore'
import { AddClassDialog } from '../components/workspace/AddClassDialog'
import { ImportDialog } from '../components/workspace/ImportDialog'
import { classImporter } from '../components/workspace/importers'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

/** /schools/:code/workspace/classes */
export function ClassesPage() {
  const school = useSchool(useParams().code)
  const classes = useClasses(school?.code)
  const teachers = useTeachers(school?.code)
  const [query, setQuery] = useState('')
  const [gradeFilter, setGradeFilter] = useState('all')
  const [deleting, setDeleting] = useState<SchoolClass | null>(null)
  const [importing, setImporting] = useState(false)
  const [adding, setAdding] = useState(false)

  const gradeOptions = useMemo(() => {
    const grades = [...new Set(classes.map((c) => c.grade))].sort((a, b) => Number(a) - Number(b) || a.localeCompare(b))
    return [{ value: 'all', label: 'All Classes' }, ...grades.map((g) => ({ value: g, label: `Class ${g}` }))]
  }, [classes])

  // If the chosen class no longer exists (e.g. its last section was deleted), show all.
  const activeGrade = gradeOptions.some((o) => o.value === gradeFilter) ? gradeFilter : 'all'

  /** "Rohit Verma, Suresh Menon" – teachers assigned to this class. */
  const teacherNames = useMemo(() => {
    const names = new Map<string, string>()
    for (const c of classes)
      names.set(
        c.id,
        teachers
          .filter((t) => t.classIds.includes(c.id))
          .map((t) => t.name)
          .join(', '),
      )
    return names
  }, [classes, teachers])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/\s+/g, '')
    return classes
      .filter(
        (c) =>
          (activeGrade === 'all' || c.grade === activeGrade) &&
          (!q ||
            [classLabel(c), c.id, teacherNames.get(c.id) ?? ''].some((field) =>
              field.toLowerCase().replace(/\s+/g, '').includes(q),
            )),
      )
      .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })) // 1-A, 1-B, 1-C, 5-A, 10-A
  }, [classes, query, activeGrade, teacherNames])

  if (!school) return <SchoolNotFound />
  const base = workspacePath(school.code, 'classes')

  return (
    <SchoolShell school={school}>
      <BannerHeader
        title="Classes & Sections"
        description={
          <>
            Create, edit, remove, or import class-sections for{' '}
            <strong className="font-bold text-white">{school.name}</strong>
          </>
        }
        actions={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:gap-3">
            <Button variant="banner-ghost" size="lg" onClick={() => setImporting(true)}>
              <UploadIcon />
              Import Excel / CSV
            </Button>
            <Button variant="banner" size="lg" onClick={() => setAdding(true)}>
              <BannerPlusIcon />
              Add Class
            </Button>
          </div>
        }
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 sm:gap-4 sm:py-4.75 sm:pr-4.75 sm:pl-6">
        <SearchInput
          label="Search classes"
          placeholder="Search by class, section or teacher"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full max-w-[442px]"
        />
        <Select
          label="Filter by class"
          options={gradeOptions}
          value={activeGrade}
          onChange={(e) => setGradeFilter(e.target.value)}
          className="w-full sm:w-40"
        />
      </div>

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
        {/* Phones: one card per class instead of the wide table. */}
        <ul className="divide-y divide-line md:hidden">
          {visible.map((c) => (
            <li key={c.id} className="flex flex-col gap-3 p-4 text-caption text-copy">
              <div className="flex items-center gap-2">
                <StatusDot status={c.status} />
                <p className="text-body font-medium text-ink">{classLabel(c)}</p>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
                <dt className="text-muted">Students</dt>
                <dd>{c.students}</dd>
                <dt className="text-muted">Assigned Teacher(s)</dt>
                <dd className="truncate">{teacherNames.get(c.id) || '—'}</dd>
              </dl>
              <ClassActions schoolClass={c} viewPath={`${base}/${c.id}`} onDelete={() => setDeleting(c)} />
            </li>
          ))}
          {visible.length === 0 && (
            <li className="p-6 text-center text-body text-muted">No classes match your search.</li>
          )}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[860px] table-fixed text-left text-caption text-copy">
            <colgroup>
              <col className="w-[190px]" />
              <col className="w-[140px]" />
              <col className="w-[160px]" />
              <col className="w-[125px]" />
              <col />
              <col className="w-[220px]" />
            </colgroup>
            <thead className="border-b-[0.5px] border-line bg-canvas">
              <tr className="h-10 font-semibold">
                <th className="pl-6">Class-Section</th>
                <th>Class</th>
                <th>Section</th>
                <th>Students</th>
                <th>Assigned Teacher(s)</th>
                <th className="pr-4.75 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((c) => (
                <tr key={c.id} className="h-16.5 border-b-[0.5px] border-line last:border-b-0">
                  <td className="pl-6">
                    <div className="flex items-center gap-2">
                      <StatusDot status={c.status} />
                      <span className="text-body font-medium text-ink">{classLabel(c)}</span>
                    </div>
                  </td>
                  <td>{c.grade}</td>
                  <td>{c.section}</td>
                  <td>{c.students}</td>
                  <td className="truncate pr-4">{teacherNames.get(c.id) || '—'}</td>
                  <td className="pr-4.75">
                    <ClassActions schoolClass={c} viewPath={`${base}/${c.id}`} onDelete={() => setDeleting(c)} />
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr className="h-16.5">
                  <td colSpan={6} className="text-center text-body text-muted">
                    No classes match your search.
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
        title={`Delete class ${deleting ? classLabel(deleting) : ''}?`}
        confirmLabel="Delete Class"
        onConfirm={() => {
          // TODO: call the backend instead of the in-memory store.
          if (deleting) deleteClass(school.code, deleting.id)
          setDeleting(null)
        }}
        onCancel={() => setDeleting(null)}
      >
        This permanently removes class {deleting ? classLabel(deleting) : ''} from {school.name}. This cannot be undone.
      </ConfirmDialog>

      <AddClassDialog open={adding} onClose={() => setAdding(false)} schoolCode={school.code} classes={classes} />
      <ImportDialog
        open={importing}
        onClose={() => setImporting(false)}
        importer={classImporter(school.code, classes)}
      />
    </SchoolShell>
  )
}

function ClassActions({
  schoolClass,
  viewPath,
  onDelete,
}: {
  schoolClass: SchoolClass
  viewPath: string
  onDelete: () => void
}) {
  const label = classLabel(schoolClass)
  return (
    // Phones: two equal buttons. Desktop: one right-aligned row.
    <div className="grid grid-cols-2 gap-2 md:flex md:items-center md:justify-end">
      {/* Only inactive classes can be deleted, as with schools. */}
      {schoolClass.status === 'inactive' && (
        <Button variant="danger-soft" size="sm" onClick={onDelete} aria-label={`Delete class ${label}`}>
          <TrashIcon />
          Delete
        </Button>
      )}
      <Link
        to={viewPath}
        aria-label={`View class ${label}`}
        className={`${buttonClasses({ variant: 'secondary', size: 'sm' })} ${schoolClass.status === 'inactive' ? '' : 'col-span-2'}`}
      >
        View Class
      </Link>
    </div>
  )
}
