import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { SchoolShell, workspacePath } from '../components/layout/SchoolShell'
import { BackLink } from '../components/ui/BackLink'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { GradientStatCard } from '../components/ui/GradientStatCard'
import { notifySuccess } from '../components/ui/notify'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { StatusDot } from '../components/ui/StatusDot'
import { addClasses, useClasses, type SchoolClass } from '../data/classStore'
import { academicYearOptions } from '../data/holidayStore'
import { updateSchool, useSchool } from '../data/schoolStore'
import { compareRolls, finalGrade, runPromotion, useStudents, type Student } from '../data/studentStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

const byClass = (a: Pick<SchoolClass, 'grade' | 'section'>, b: Pick<SchoolClass, 'grade' | 'section'>) =>
  a.grade.localeCompare(b.grade, undefined, { numeric: true }) || a.section.localeCompare(b.section)

/** "5-A" → "6-A"; null when the class is the final one. */
function nextClassId(classId: string) {
  const [grade, section] = classId.split('-')
  if (grade === finalGrade) return null
  return `${Number(grade) + 1}-${section}`
}

/** /schools/:code/workspace/students/promote */
export function PromoteStudentsPage() {
  const navigate = useNavigate()
  const school = useSchool(useParams().code)
  const students = useStudents(school?.code)
  const classes = useClasses(school?.code)
  const years = academicYearOptions(school?.academicYear ?? '')
  const [year, setYear] = useState(years[2])
  const [section, setSection] = useState('all')
  const [query, setQuery] = useState('')
  // Students marked Fail; everyone else passes.
  const [failed, setFailed] = useState<Set<string>>(new Set())
  const [confirming, setConfirming] = useState(false)

  const sortedClasses = useMemo(() => [...classes].sort(byClass), [classes])
  const inScope = useMemo(
    () =>
      students
        .filter((s) => s.status === 'active' && (section === 'all' || s.classId === section))
        .sort((a, b) => {
          const [ga, sa] = a.classId.split('-')
          const [gb, sb] = b.classId.split('-')
          return byClass({ grade: ga, section: sa }, { grade: gb, section: sb }) || compareRolls(a.roll, b.roll)
        }),
    [students, section],
  )

  // The search only narrows the table; the plan, tiles and Mark All buttons still cover the whole section.
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return inScope
    return inScope.filter((s) => [s.name, s.id, s.classId, s.roll].some((v) => v.toLowerCase().includes(q)))
  }, [inScope, query])

  const plan = useMemo(() => {
    const moves = new Map<string, string>()
    const graduating: string[] = []
    let retained = 0
    for (const s of inScope) {
      if (failed.has(s.id)) retained++
      else {
        const to = nextClassId(s.classId)
        if (to) moves.set(s.id, to)
        else graduating.push(s.id)
      }
    }
    const existing = new Set(classes.map((c) => c.id))
    const newClasses = [...new Set(moves.values())]
      .filter((id) => !existing.has(id))
      .sort((a, b) =>
        byClass(
          { grade: a.split('-')[0], section: a.split('-')[1] },
          { grade: b.split('-')[0], section: b.split('-')[1] },
        ),
      )
    return { moves, graduating, retained, newClasses }
  }, [inScope, failed, classes])

  if (!school) return <SchoolNotFound />
  const listPath = workspacePath(school.code, 'students')

  const setResult = (ids: string[], fail: boolean) =>
    setFailed((f) => {
      const n = new Set(f)
      for (const id of ids) {
        if (fail) n.add(id)
        else n.delete(id)
      }
      return n
    })

  function run() {
    // TODO: call the backend instead of the in-memory stores.
    if (plan.newClasses.length)
      addClasses(
        school!.code,
        plan.newClasses.map((id) => {
          const [grade, sec] = id.split('-')
          return { id, grade, section: sec, students: 0, status: 'active' as const }
        }),
      )
    runPromotion(school!.code, plan.moves, plan.graduating)
    updateSchool(school!.code, { academicYear: year })
    notifySuccess(
      'Promotion Complete',
      `${plan.moves.size} promoted, ${plan.retained} retained, ${plan.graduating.length} graduated for AY ${year}.`,
    )
    setConfirming(false)
    navigate(listPath)
  }

  const outcome = (s: Student) => {
    if (failed.has(s.id)) return <span className="text-danger">Retained in {s.classId}</span>
    const to = nextClassId(s.classId)
    return <span className="text-success">{to ? `${s.classId} → ${to}` : 'Graduates'}</span>
  }

  return (
    <SchoolShell school={school}>
      <BackLink to={listPath} label="Back to Students" />

      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-180 min-w-0">
          <h1 className="text-title font-semibold text-ink">Year-End Student Promotion</h1>
          <p className="mt-2 text-body text-copy">
            Mark each student as Pass or Fail. Passed students advance to the next class automatically (creating missing
            class-sections if needed); failed students stay in their current class. All attendance history and student
            IDs are preserved.
          </p>
        </div>
        <Button
          variant="gradient"
          size="lg"
          className="w-full rounded-card px-5 sm:w-auto"
          disabled={!inScope.length}
          onClick={() => setConfirming(true)}
        >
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
          Run Promotion
        </Button>
      </div>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div className="grid w-full gap-4 sm:w-auto sm:grid-cols-2">
          <Select
            id="promote-year"
            label="New Academic Year"
            showLabel
            options={years.filter((y) => y !== school.academicYear).map((y) => ({ value: y, label: y }))}
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="sm:w-56"
          />
          <Select
            id="promote-section"
            label="Section"
            showLabel
            options={[
              { value: 'all', label: 'All Classes' },
              ...sortedClasses.map((c) => ({ value: c.id, label: `Class ${c.id}` })),
            ]}
            value={section}
            onChange={(e) => setSection(e.target.value)}
            className="sm:w-56"
          />
        </div>
        <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto">
          <Button
            size="lg"
            className="rounded-card bg-success-border! px-5 font-semibold hover:opacity-90"
            onClick={() =>
              setResult(
                inScope.map((s) => s.id),
                false,
              )
            }
          >
            Mark All Pass
          </Button>
          <Button
            variant="danger-soft"
            size="lg"
            className="rounded-card px-5 font-semibold"
            onClick={() =>
              setResult(
                inScope.map((s) => s.id),
                true,
              )
            }
          >
            Mark All Fail
          </Button>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GradientStatCard tone="blue" label="To Promote" value={plan.moves.size} caption="Move up one class" />
        <GradientStatCard tone="green" label="To Retain" value={plan.retained} caption="Stay in their class" />
        <GradientStatCard
          tone="red"
          label="Graduating"
          value={plan.graduating.length}
          caption={`Passing Class ${finalGrade}`}
        />
        <GradientStatCard
          tone="orange"
          label="New Classes Created"
          value={plan.newClasses.length ? plan.newClasses.join(', ') : 'None'}
          caption={plan.newClasses.length ? 'Added when you run it' : 'All target classes exist'}
        />
      </div>

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
          <SearchInput
            label="Search students"
            placeholder="Search student name / School ID / class"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full max-w-[442px]"
          />
          <p className="text-caption text-copy">
            {query.trim() ? `Showing ${shown.length} of ${inScope.length} students` : `${inScope.length} students`}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] table-fixed text-left text-caption text-copy">
            {/* Fixed widths, so toggling Pass / Fail (and its longer outcome text) doesn't shift the columns. */}
            <colgroup>
              <col className="w-[28%]" />
              <col className="w-[16%]" />
              <col className="w-[10%]" />
              <col className="w-[22%]" />
              <col />
            </colgroup>
            <thead className="border-b border-line bg-canvas">
              <tr className="h-11 font-semibold">
                <th className="pl-5">Student</th>
                <th>Current Class</th>
                <th>Roll</th>
                <th>Annual Result</th>
                <th className="pr-5">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((s) => {
                const fail = failed.has(s.id)
                return (
                  <tr key={s.id} className="border-b border-line last:border-b-0">
                    <td className="py-3 pl-5">
                      <div className="flex items-center gap-2">
                        <StatusDot status={s.status} />
                        <div className="min-w-0">
                          <p className="truncate text-body font-medium text-ink">{s.name}</p>
                          <p className="text-micro text-muted">{s.id}</p>
                        </div>
                      </div>
                    </td>
                    <td>{s.classId}</td>
                    <td>{s.roll}</td>
                    <td>
                      <div
                        role="radiogroup"
                        aria-label={`Annual result for ${s.name}`}
                        className="inline-flex overflow-hidden rounded-control border border-line"
                      >
                        <button
                          type="button"
                          role="radio"
                          aria-checked={!fail}
                          onClick={() => setResult([s.id], false)}
                          className={`cursor-pointer px-3.5 py-1 text-caption font-medium transition-colors ${!fail ? 'bg-success-border text-white' : 'bg-surface text-copy hover:bg-subtle'}`}
                        >
                          Pass
                        </button>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={fail}
                          onClick={() => setResult([s.id], true)}
                          className={`cursor-pointer px-3.5 py-1 text-caption font-medium transition-colors ${fail ? 'bg-danger-solid text-white' : 'bg-surface text-copy hover:bg-subtle'}`}
                        >
                          Fail
                        </button>
                      </div>
                    </td>
                    <td className="pr-5">{outcome(s)}</td>
                  </tr>
                )
              })}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-body text-muted">
                    {inScope.length ? 'No students match your search.' : 'There are no active students in this class.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={confirming}
        title={`Run promotion for AY ${year}?`}
        confirmLabel="Run Promotion"
        onConfirm={run}
        onCancel={() => setConfirming(false)}
      >
        {plan.moves.size} student{plan.moves.size === 1 ? '' : 's'} will move up, {plan.retained} will stay in their
        class and {plan.graduating.length} will graduate
        {plan.newClasses.length ? `. New classes ${plan.newClasses.join(', ')} will be created` : ''}. The school's
        academic year becomes {year}. This cannot be undone.
      </ConfirmDialog>
    </SchoolShell>
  )
}
