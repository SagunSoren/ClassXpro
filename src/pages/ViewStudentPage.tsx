import { useState } from 'react'
import { Link, useParams } from 'react-router'
import editIcon from '../assets/icons/edit-dark.svg'
import powerDangerIcon from '../assets/icons/power-danger.svg'
import powerSuccessIcon from '../assets/icons/power-success.svg'
import { PageHeader } from '../components/layout/AppShell'
import { SchoolShell, workspacePath } from '../components/layout/SchoolShell'
import { ResetPasswordDialog } from '../components/principals/ResetPasswordDialog'
import { BackLink } from '../components/ui/BackLink'
import { Button, buttonClasses } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { DetailCard, DetailField } from '../components/ui/DetailCard'
import { notifySuccess } from '../components/ui/notify'
import { classLabel, useClasses } from '../data/classStore'
import { useSchool } from '../data/schoolStore'
import { updateStudent, useStudents, guardianName, guardianTypeLabel } from '../data/studentStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

/** /schools/:code/workspace/students/:studentId */
export function ViewStudentPage() {
  const { code, studentId } = useParams()
  const school = useSchool(code)
  const students = useStudents(school?.code)
  const classes = useClasses(school?.code)
  const [confirming, setConfirming] = useState(false)
  const [resetting, setResetting] = useState(false)

  if (!school) return <SchoolNotFound />
  const listPath = workspacePath(school.code, 'students')
  const student = students.find((s) => s.id === studentId)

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
  const cls = classes.find((c) => c.id === student.classId)
  const g = student.guardian
  function confirmStatusChange() {
    updateStudent(school!.code, student!.id, { status: isActive ? 'inactive' : 'active' })
    notifySuccess(
      isActive ? 'Student Deactivated' : 'Student Activated',
      `Student ${student!.name} was ${isActive ? 'deactivated' : 'activated'}.`,
    )
    setConfirming(false)
  }

  return (
    <SchoolShell school={school}>
      <BackLink to={listPath} label="Back to Students" />

      <div className="mt-5.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-7 sm:gap-y-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span
              className={`size-2 shrink-0 rounded-full ${isActive ? 'bg-success' : 'bg-danger'}`}
              title={isActive ? 'Active' : 'Inactive'}
            >
              <span className="sr-only">{isActive ? 'Active' : 'Inactive'}</span>
            </span>
            <h1 className="truncate text-title font-semibold text-ink">{student.name}</h1>
          </div>
          <p className="mt-0.5 truncate pl-4.5 text-body text-copy">School ID: {student.id}</p>
        </div>

        <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:flex-wrap">
          <Link
            to={`${listPath}/${encodeURIComponent(student.id)}/edit`}
            className={`${buttonClasses({ variant: 'secondary', size: 'lg' })} min-w-30.75`}
          >
            <span className="flex size-5 items-center justify-center">
              <img src={editIcon} alt="" />
            </span>
            Edit
          </Link>
          <Button variant="secondary" size="lg" className="min-w-30.75" onClick={() => setResetting(true)}>
            Reset Password
          </Button>
          <Button
            variant={isActive ? 'danger-soft' : 'success-soft'}
            size="lg"
            className="col-span-2"
            onClick={() => setConfirming(true)}
          >
            <span className="flex size-5 items-center justify-center">
              <img src={isActive ? powerDangerIcon : powerSuccessIcon} alt="" />
            </span>
            {isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      </div>

      <DetailCard variant="plain" title="Student Profile" className="mt-8">
        <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2 sm:gap-y-7 lg:grid-cols-3">
          <DetailField label="School ID (Admission Number)">{student.id}</DetailField>
          <DetailField label="Class-Section">{cls ? classLabel(cls) : student.classId}</DetailField>
          <DetailField label="Roll Number">{student.roll}</DetailField>
        </dl>
      </DetailCard>

      <DetailCard variant="plain" title="Parent / Guardian Information" className="mt-8">
        {g ? (
          <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2 sm:gap-y-7 lg:grid-cols-3">
            <DetailField label="Guardian Name">{guardianName(g)}</DetailField>
            <DetailField label="Guardian Type">{guardianTypeLabel(g)}</DetailField>
            <DetailField label="Relation">
              {g.childRelation} of {guardianName(g)}
            </DetailField>
            <DetailField label="Mobile Number">{g.mobile}</DetailField>
            <DetailField label="Emergency Mobile Number">{g.emergencyMobile}</DetailField>
            <DetailField label="Email Address">{g.email || '—'}</DetailField>
          </dl>
        ) : (
          <p className="mt-5 text-caption text-muted">No parent / guardian details yet. Use Edit to add them.</p>
        )}
      </DetailCard>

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
