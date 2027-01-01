import { useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { BannerHeader, BannerPlusIcon } from '../components/layout/BannerHeader'
import { SchoolShell } from '../components/layout/SchoolShell'
import { TrashIcon } from '../components/schools/SchoolTableParts'
import { UploadIcon } from '../components/workspace/WorkspaceParts'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { StatusDot } from '../components/ui/StatusDot'
import { classLabel, useClasses, type SchoolClass } from '../data/classStore'
import { useSchool } from '../data/schoolStore'
import { unassignClass, useTeachers, type Teacher } from '../data/teacherStore'
import { AssignTeachersDialog } from '../components/workspace/AssignTeachersDialog'
import { ImportDialog } from '../components/workspace/ImportDialog'
import { assignmentImporter } from '../components/workspace/importers'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

/** One row: a class-section and the teachers assigned to it. */
type Assignment = { schoolClass: SchoolClass; teachers: Teacher[] }

/** /schools/:code/workspace/assignments */
export function TeacherAssignmentsPage() {
  const school = useSchool(useParams().code)
  const classes = useClasses(school?.code)
  const teachers = useTeachers(school?.code)
  const [query, setQuery] = useState('')
  const [classFilter, setClassFilter] = useState('all')
  const [removing, setRemoving] = useState<Assignment | null>(null)
  const [importing, setImporting] = useState(false)
  // Class to open the assign pop-up on ('' = none chosen); null = closed.
  const [assigning, setAssigning] = useState<string | null>(null)

  // Only classes that have at least one teacher are listed.
  const assignments = useMemo<Assignment[]>(
    () =>
      classes
        .map((c) => ({ schoolClass: c, teachers: teachers.filter((t) => t.classIds.includes(c.id)) }))
        .filter((a) => a.teachers.length > 0),
    [classes, teachers],
  )

  const classOptions = useMemo(
    () => [
      { value: 'all', label: 'All Classes' },
      ...classes.map((c) => ({ value: c.id, label: `Class ${classLabel(c)}` })),
    ],
    [classes],
  )
  // If the chosen class was deleted, show all.
  const activeClass = classOptions.some((o) => o.value === classFilter) ? classFilter : 'all'

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return assignments.filter(
      (a) =>
        (activeClass === 'all' || a.schoolClass.id === activeClass) &&
        (!q || a.teachers.some((t) => t.name.toLowerCase().includes(q) || t.email.toLowerCase().includes(q))),
    )
  }, [assignments, query, activeClass])

  if (!school) return <SchoolNotFound />
  const removingLabel = removing ? classLabel(removing.schoolClass) : ''

  return (
    <SchoolShell school={school}>
      <BannerHeader
        title="Teacher Assignments"
        description="Assign one or more teachers to each class-section or import assignments from Excel."
        actions={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:gap-3">
            <Button variant="banner-ghost" size="lg" onClick={() => setImporting(true)}>
              <UploadIcon />
              Import Excel / CSV
            </Button>
            <Button variant="banner" size="lg" onClick={() => setAssigning('')}>
              <BannerPlusIcon />
              Assign Teacher
            </Button>
          </div>
        }
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 sm:gap-4 sm:py-4.75 sm:pr-4.75 sm:pl-6">
        <SearchInput
          label="Search by teacher"
          placeholder="Search teacher"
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
        {/* Phones: one card per class instead of the wide table. */}
        <ul className="divide-y divide-line md:hidden">
          {visible.map((a) => (
            <li key={a.schoolClass.id} className="flex flex-col gap-3 p-4 text-caption text-copy">
              <div className="flex items-center gap-2">
                <StatusDot status={a.schoolClass.status} />
                <p className="text-body font-medium text-ink">{classLabel(a.schoolClass)}</p>
              </div>
              <ul className="flex flex-col gap-1.5">
                {a.teachers.map((t) => (
                  <li key={t.id} className="min-w-0">
                    <p className="truncate font-medium text-ink">{t.name}</p>
                    <p className="truncate">{t.email}</p>
                  </li>
                ))}
              </ul>
              <AssignmentActions
                assignment={a}
                onManage={() => setAssigning(a.schoolClass.id)}
                onRemove={() => setRemoving(a)}
              />
            </li>
          ))}
          {visible.length === 0 && (
            <li className="p-6 text-center text-body text-muted">No assignments match your search.</li>
          )}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[820px] table-fixed text-left text-caption text-copy">
            <colgroup>
              <col className="w-[190px]" />
              <col className="w-[230px]" />
              <col />
              <col className="w-[220px]" />
            </colgroup>
            <thead className="border-b-[0.5px] border-line bg-canvas">
              <tr className="h-10 font-semibold">
                <th className="pl-6">Class-Section</th>
                <th>Assigned Teacher(s)</th>
                <th>Email (Login ID)</th>
                <th className="pr-4.75 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((a) => (
                <tr key={a.schoolClass.id} className="h-16.5 border-b-[0.5px] border-line last:border-b-0">
                  <td className="pl-6">
                    <div className="flex items-center gap-2">
                      <StatusDot status={a.schoolClass.status} />
                      <span className="text-body font-medium text-ink">{classLabel(a.schoolClass)}</span>
                    </div>
                  </td>
                  {/* One line per teacher, so each name sits beside its email. */}
                  <td className="py-3 pr-4">
                    {a.teachers.map((t) => (
                      <p key={t.id} className="truncate leading-6">
                        {t.name}
                      </p>
                    ))}
                  </td>
                  <td className="py-3 pr-4">
                    {a.teachers.map((t) => (
                      <p key={t.id} className="truncate leading-6">
                        {t.email}
                      </p>
                    ))}
                  </td>
                  <td className="pr-4.75">
                    <AssignmentActions
                      assignment={a}
                      onManage={() => setAssigning(a.schoolClass.id)}
                      onRemove={() => setRemoving(a)}
                    />
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr className="h-16.5">
                  <td colSpan={4} className="text-center text-body text-muted">
                    No assignments match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={removing !== null}
        tone="danger"
        title={`Delete the assignment for ${removingLabel}?`}
        confirmLabel="Delete Assignment"
        onConfirm={() => {
          // TODO: call the backend instead of the in-memory store.
          if (removing) unassignClass(school.code, removing.schoolClass.id)
          setRemoving(null)
        }}
        onCancel={() => setRemoving(null)}
      >
        {removing?.teachers.map((t) => t.name).join(', ')} will no longer be assigned to class {removingLabel}. The
        class and the teacher accounts are kept.
      </ConfirmDialog>

      {assigning !== null && (
        <AssignTeachersDialog
          onClose={() => setAssigning(null)}
          schoolCode={school.code}
          classes={classes}
          teachers={teachers}
          initialClassId={assigning}
        />
      )}
      <ImportDialog
        open={importing}
        onClose={() => setImporting(false)}
        importer={assignmentImporter(school.code, teachers, classes)}
      />
    </SchoolShell>
  )
}

function AssignmentActions({
  assignment,
  onManage,
  onRemove,
}: {
  assignment: Assignment
  onManage: () => void
  onRemove: () => void
}) {
  const label = classLabel(assignment.schoolClass)
  const inactive = assignment.schoolClass.status === 'inactive'
  return (
    // Phones: full-width buttons. Desktop: one right-aligned row.
    <div className="grid grid-cols-2 gap-2 md:flex md:items-center md:justify-end">
      {/* As in the design, only inactive classes offer Delete. */}
      {inactive && (
        <Button
          variant="danger-soft"
          size="sm"
          onClick={onRemove}
          aria-label={`Delete the assignment for class ${label}`}
        >
          <TrashIcon />
          Delete
        </Button>
      )}
      <Button
        variant="secondary"
        size="sm"
        onClick={onManage}
        aria-label={`Manage the assignment for class ${label}`}
        className={inactive ? '' : 'col-span-2'}
      >
        Manage
      </Button>
    </div>
  )
}
