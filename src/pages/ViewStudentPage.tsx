import { useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import powerDangerIcon from '../assets/icons/power-danger.svg'
import powerSuccessIcon from '../assets/icons/power-success.svg'
import { PageHeader } from '../components/layout/AppShell'
import { SchoolShell, workspacePath } from '../components/layout/SchoolShell'
import { ResetPasswordDialog } from '../components/principals/ResetPasswordDialog'
import { BackLink } from '../components/ui/BackLink'
import { Button, buttonClasses } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { notifySuccess } from '../components/ui/notify'
import { lowAttendancePercent } from '../components/workspace/ClassRegister'
import {
  absenceReason,
  classRecord,
  studentCorrectionCount,
  studentMark,
  useAttendanceVersion,
} from '../data/attendanceStore'
import { classLabel, useClasses } from '../data/classStore'
import { noSchoolReason, useHolidays, useOffDays } from '../data/holidayStore'
import { todayIso } from '../data/schoolDay'
import { useSchool } from '../data/schoolStore'
import { guardianName, guardianTypeLabel, indianPhone, updateStudent, useStudents } from '../data/studentStore'
import { useTeachers } from '../data/teacherStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

type Tab = 'info' | 'exams' | 'results' | 'attendance' | 'report'

const monthName = (ym: string) =>
  new Date(`${ym}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

/** Every date from `from` to `to` (inclusive), as YYYY-MM-DD. */
function datesBetween(from: string, to: string) {
  const out: string[] = []
  const d = new Date(`${from}T00:00:00`)
  const pad = (n: number) => String(n).padStart(2, '0')
  for (;;) {
    const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    if (iso > to) return out
    out.push(iso)
    d.setDate(d.getDate() + 1)
  }
}

/** /schools/:code/workspace/students/:studentId */
export function ViewStudentPage() {
  const { code, studentId } = useParams()
  const school = useSchool(code)
  const students = useStudents(school?.code)
  const classes = useClasses(school?.code)
  const teachers = useTeachers(school?.code)
  const holidays = useHolidays(school?.code)
  const offDays = useOffDays(school?.code)
  const version = useAttendanceVersion()
  const [tab, setTab] = useState<Tab>('info')
  const [confirming, setConfirming] = useState(false)
  const [resetting, setResetting] = useState(false)

  const student = students.find((s) => s.id === studentId)
  const cls = classes.find((c) => c.id === student?.classId)

  // This academic year's attendance (from 1 April of its first year to today), by month.
  const attendance = useMemo(() => {
    void version // recompute when a correction is saved
    if (!school || !student || !cls) return null
    const today = todayIso()
    const start = `${school.academicYear.slice(0, 4)}-04-01`
    const index = classes.indexOf(cls)
    const teacher = teachers.find((t) => t.classIds.includes(cls.id))?.name
    const months = new Map<string, { present: number; days: number }>()
    const absences: { date: string; reason?: string }[] = []
    for (const d of datesBetween(start, today)) {
      if (noSchoolReason(d, offDays, holidays, cls)) continue
      if (classRecord(cls.id, index, cls.students, teacher, d, [student.id]).kind !== 'submitted') continue
      const m = months.get(d.slice(0, 7)) ?? { present: 0, days: 0 }
      m.days++
      if (studentMark(cls.id, student.id, d) === 'P') m.present++
      else absences.push({ date: d, reason: absenceReason(cls.id, student.id, d) })
      months.set(d.slice(0, 7), m)
    }
    const present = [...months.values()].reduce((n, m) => n + m.present, 0)
    const days = [...months.values()].reduce((n, m) => n + m.days, 0)
    return {
      present,
      days,
      percent: days ? Math.round((present / days) * 100) : null,
      months: [...months].reverse(),
      absences: absences.reverse(),
    }
  }, [school, student, cls, classes, teachers, holidays, offDays, version])

  if (!school) return <SchoolNotFound />
  const listPath = workspacePath(school.code, 'students')

  if (!student)
    return (
      <SchoolShell school={school}>
        <BackLink to={listPath} label="Back to Students" />
        <div className="mt-5.5">
          <PageHeader title="Student not found" description="This student may have been deleted." />
        </div>
      </SchoolShell>
    )

  const isActive = student.status === 'active'
  const classText = cls ? classLabel(cls).replace(' - ', '-') : student.classId
  const g = student.guardian
  const audits = studentCorrectionCount(student.id)

  function confirmStatusChange() {
    updateStudent(school!.code, student!.id, { status: isActive ? 'inactive' : 'active' })
    notifySuccess(
      isActive ? 'Student Deactivated' : 'Student Activated',
      `Student ${student!.name} was ${isActive ? 'deactivated' : 'activated'}.`,
    )
    setConfirming(false)
  }

  async function shareReport() {
    const text = [
      `${student!.name} (${student!.id})`,
      `${school!.name} · Class ${classText} · Roll ${student!.roll}`,
      attendance?.percent != null
        ? `Attendance AY ${school!.academicYear}: ${attendance.percent}% (${attendance.present} / ${attendance.days} days)`
        : `Attendance AY ${school!.academicYear}: no records yet`,
    ].join('\n')
    // TODO: share a link to a real report once the backend can produce one.
    try {
      if (navigator.share) await navigator.share({ title: `${student!.name} – Student Report`, text })
      else {
        await navigator.clipboard.writeText(text)
        notifySuccess('Report Copied', `The report summary for ${student!.name} was copied.`)
      }
    } catch {
      // The share sheet was closed; nothing to do.
    }
  }

  const percentTone =
    attendance?.percent == null
      ? 'text-ink'
      : attendance.percent < lowAttendancePercent
        ? 'text-danger'
        : attendance.percent < 75
          ? 'text-warning'
          : 'text-success'

  const tabs: { id: Tab; label: string; icon: ReactNode }[] = [
    { id: 'info', label: 'Information', icon: <UserIcon /> },
    { id: 'exams', label: 'Examinations (0)', icon: <BookIcon /> },
    { id: 'results', label: 'Results', icon: <AwardIcon /> },
    { id: 'attendance', label: 'Attendance', icon: <CalendarIcon /> },
    { id: 'report', label: 'Report Card', icon: <FileIcon /> },
  ]

  return (
    <SchoolShell school={school}>
      <BackLink to={listPath} label="Back to Students" />

      <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-panel border border-line bg-surface p-5 shadow-card">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className={`size-2.5 shrink-0 rounded-full ${isActive ? 'bg-success' : 'bg-danger'}`}>
              <span className="sr-only">{isActive ? 'Active' : 'Inactive'}</span>
            </span>
            <h1 className="truncate text-title font-semibold text-ink">{student.name}</h1>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 pl-5 text-caption text-copy">
            <span className="font-semibold text-primary">{student.id}</span>
            <span aria-hidden="true">·</span>
            <span>Class {classText}</span>
            <span aria-hidden="true">·</span>
            <span>Roll {student.roll}</span>
            <span aria-hidden="true">·</span>
            <span>Admitted {student.admittedOn ? longDate(student.admittedOn) : '—'}</span>
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:flex-wrap">
          <Button variant="gradient" size="lg" className="col-span-2 rounded-card" onClick={shareReport}>
            <ShareIcon />
            Share Report
          </Button>
          <Link
            to={`${listPath}/${encodeURIComponent(student.id)}/edit`}
            className={`${buttonClasses({ variant: 'secondary', size: 'lg' })} rounded-card`}
          >
            <PencilIcon />
            Edit
          </Link>
          <Button variant="secondary" size="lg" className="rounded-card" onClick={() => setResetting(true)}>
            <KeyIcon />
            Reset Password
          </Button>
          <Button
            variant={isActive ? 'danger-soft' : 'success-soft'}
            size="lg"
            className="col-span-2 rounded-card"
            onClick={() => setConfirming(true)}
          >
            <img src={isActive ? powerDangerIcon : powerSuccessIcon} alt="" className="size-5" />
            {isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      </section>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Admission No." caption="Permanent ID">
          <span className="break-all text-primary">{student.id}</span>
        </StatTile>
        <StatTile
          label={`AY ${school.academicYear}`}
          caption={attendance ? `${attendance.present} / ${attendance.days} days` : 'No records yet'}
        >
          <span className={percentTone}>{attendance?.percent != null ? `${attendance.percent}%` : '—'}</span>
        </StatTile>
        <StatTile label="Examinations" caption="Across all years">
          0
        </StatTile>
        <StatTile label="Audit Changes" caption="Attendance edits">
          {audits}
        </StatTile>
      </div>

      <div
        role="tablist"
        aria-label="Student sections"
        className="mt-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line [scrollbar-width:none]"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`-mb-px flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3.5 py-3 text-body transition-colors ${
              tab === t.id ? 'border-primary font-medium text-primary' : 'border-transparent text-copy hover:text-ink'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="mt-5 flex flex-col gap-5">
        {tab === 'info' && (
          <>
            <InfoCard title="Student Identity & Enrollment">
              <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Complete Student Name">{student.name}</Field>
                <Field label="Permanent Admission Number">
                  <span className="break-all font-semibold text-primary">{student.id}</span>
                </Field>
                <Field label="Admission Date">{student.admittedOn ? longDate(student.admittedOn) : '—'}</Field>
                <Field label="Current Class & Section">{classText}</Field>
                <Field label="Current Roll Number">{student.roll}</Field>
                <Field label="Login Password">
                  <span className="text-copy">Hidden · use Reset Password to set a new one</span>
                </Field>
              </dl>
              <p className="mt-5 border-t border-line pt-4 text-caption text-copy">
                All examination records, results, report cards, and attendance history remain permanently linked to this
                student profile ({student.id}) even after class promotion or roll number updates.
              </p>
            </InfoCard>

            <InfoCard title="Parent / Guardian & Contact Details">
              {g ? (
                <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="Relationship">
                    {g.childRelation} of ({guardianTypeLabel(g)})
                  </Field>
                  <Field label="Guardian Name">{guardianName(g)}</Field>
                  <Field label="Primary Mobile Number">{indianPhone(g.mobile)}</Field>
                  <Field label="Emergency Mobile Number">{indianPhone(g.emergencyMobile)}</Field>
                  <Field label="Email Address">{g.email ? <span className="break-all">{g.email}</span> : '—'}</Field>
                  <Field label="Status">
                    <span className="flex items-center gap-2">
                      <span className={`size-2 rounded-full ${isActive ? 'bg-success' : 'bg-danger'}`} />
                      {isActive ? 'Active' : 'Inactive'}
                    </span>
                  </Field>
                </dl>
              ) : (
                <p className="text-caption text-muted">No parent / guardian details yet. Use Edit to add them.</p>
              )}
            </InfoCard>
          </>
        )}

        {tab === 'attendance' && (
          <>
            <InfoCard title={`Monthly Attendance · AY ${school.academicYear}`}>
              {attendance?.months.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-120 text-left text-body">
                    <thead className="text-caption text-copy">
                      <tr className="border-b border-line">
                        <th className="py-2.5 font-medium">Month</th>
                        <th className="py-2.5 font-medium">School Days</th>
                        <th className="py-2.5 font-medium">Present</th>
                        <th className="py-2.5 font-medium">Absent</th>
                        <th className="py-2.5 font-medium">Attendance</th>
                      </tr>
                    </thead>
                    <tbody className="text-ink">
                      {attendance.months.map(([ym, m]) => {
                        const pct = Math.round((m.present / m.days) * 100)
                        return (
                          <tr key={ym} className="border-b border-line last:border-b-0">
                            <td className="py-3">{monthName(ym)}</td>
                            <td className="py-3">{m.days}</td>
                            <td className="py-3">{m.present}</td>
                            <td className="py-3">{m.days - m.present}</td>
                            <td className={`py-3 ${pct < lowAttendancePercent ? 'font-bold text-danger' : ''}`}>
                              {pct}%
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-caption text-muted">No attendance has been recorded this academic year yet.</p>
              )}
            </InfoCard>

            <InfoCard title={`Absences (${attendance?.absences.length ?? 0})`}>
              {attendance?.absences.length ? (
                <ul className="divide-y divide-line">
                  {attendance.absences.map((a) => (
                    <li key={a.date} className="flex flex-wrap items-center justify-between gap-2 py-3 text-body">
                      <span className="text-ink">{longDate(a.date)}</span>
                      <span className={a.reason ? 'text-copy' : 'text-muted'}>{a.reason ?? 'No reason given'}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-caption text-muted">No absences this academic year.</p>
              )}
            </InfoCard>
          </>
        )}

        {(tab === 'exams' || tab === 'results' || tab === 'report') && (
          <InfoCard title={tabs.find((t) => t.id === tab)!.label.replace(/ \(\d+\)$/, '')}>
            <p className="text-body text-copy">
              {tab === 'exams' && 'No examinations have been recorded for this student yet.'}
              {tab === 'results' && 'Results will appear here once examinations are graded.'}
              {tab === 'report' && 'Report cards will be available here at the end of each term.'}
            </p>
          </InfoCard>
        )}
      </div>

      <ResetPasswordDialog
        open={resetting}
        accountName={student.name}
        onClose={() => setResetting(false)}
        onUpdate={() => {
          // TODO: send the new password to the backend; it is not stored in the browser.
          notifySuccess('Password Updated', `Password for student ${student.name} was updated.`)
        }}
      />

      <ConfirmDialog
        open={confirming}
        tone={isActive ? 'danger' : 'primary'}
        title={`${isActive ? 'Deactivate' : 'Activate'} ${student.name}?`}
        confirmLabel={isActive ? 'Deactivate Student' : 'Activate Student'}
        onConfirm={confirmStatusChange}
        onCancel={() => setConfirming(false)}
      >
        {isActive
          ? `Deactivating this student prevents ${student.name} from logging in. Their account and records will be retained.`
          : `Activating this student will restore login access for ${student.name}.`}
      </ConfirmDialog>
    </SchoolShell>
  )
}

function StatTile({ label, caption, children }: { label: string; caption: string; children: ReactNode }) {
  return (
    <div className="rounded-panel border border-line bg-surface p-4 shadow-card">
      <p className="text-caption text-copy">{label}</p>
      <p className="mt-1.5 text-heading font-bold text-ink">{children}</p>
      <p className="mt-1.5 text-caption text-muted">{caption}</p>
    </div>
  )
}

function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-panel border border-line bg-surface shadow-card">
      <h2 className="border-b border-line px-5 py-4 text-subheading font-semibold text-ink">{title}</h2>
      <div className="p-5">{children}</div>
    </section>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-caption text-copy">{label}</dt>
      <dd className="mt-1 text-body text-ink">{children}</dd>
    </div>
  )
}

const iconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className: 'size-5 shrink-0',
  'aria-hidden': true,
}
const ShareIcon = () => (
  <svg {...iconProps}>
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
  </svg>
)
const PencilIcon = () => (
  <svg {...iconProps}>
    <path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
  </svg>
)
const KeyIcon = () => (
  <svg {...iconProps}>
    <circle cx="7.5" cy="15.5" r="5.5" />
    <path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3" />
  </svg>
)
const UserIcon = () => (
  <svg {...iconProps}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
)
const BookIcon = () => (
  <svg {...iconProps}>
    <path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2ZM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7Z" />
  </svg>
)
const AwardIcon = () => (
  <svg {...iconProps}>
    <circle cx="12" cy="8" r="6" />
    <path d="M8.2 13.2 7 22l5-3 5 3-1.2-8.8" />
  </svg>
)
const CalendarIcon = () => (
  <svg {...iconProps}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4" />
  </svg>
)
const FileIcon = () => (
  <svg {...iconProps}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
    <path d="M14 2v6h6M8 13h8M8 17h8" />
  </svg>
)
