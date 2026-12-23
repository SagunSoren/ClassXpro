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
import { updateTeacher, useTeachers } from '../data/teacherStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

/** /schools/:code/workspace/teachers/:teacherId */
export function ViewTeacherPage() {
  const { code, teacherId } = useParams()
  const school = useSchool(code)
  const teachers = useTeachers(school?.code)
  const classes = useClasses(school?.code)
  const [confirming, setConfirming] = useState(false)
  const [resetting, setResetting] = useState(false)

  if (!school) return <SchoolNotFound />
  const listPath = workspacePath(school.code, 'teachers')
  const teacher = teachers.find((t) => t.id === teacherId)

  if (!teacher)
    return (
      <SchoolShell school={school}>
        <BackLink to={listPath} label="Back to Teachers" />
        <div className="mt-5.5">
          <PageHeader title="Teacher not found" description="This teacher may have been deleted." />
        </div>
      </SchoolShell>
    )

  const isActive = teacher.status === 'active'
  const assigned = teacher.classIds.map((id) => {
    const c = classes.find((x) => x.id === id)
    return c ? classLabel(c) : id
  })

  function confirmStatusChange() {
    updateTeacher(school!.code, teacher!.id, { status: isActive ? 'inactive' : 'active' })
    notifySuccess(
      isActive ? 'Teacher Deactivated' : 'Teacher Activated',
      `Teacher ${teacher!.name} was ${isActive ? 'deactivated' : 'activated'}.`,
    )
    setConfirming(false)
  }

  return (
    <SchoolShell school={school}>
      <BackLink to={listPath} label="Back to Teachers" />

      <div className="mt-5.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-7 sm:gap-y-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span
              className={`size-2 shrink-0 rounded-full ${isActive ? 'bg-success' : 'bg-danger'}`}
              title={isActive ? 'Active' : 'Inactive'}
            >
              <span className="sr-only">{isActive ? 'Active' : 'Inactive'}</span>
            </span>
            <h1 className="truncate text-title font-semibold text-ink">{teacher.name}</h1>
          </div>
          <p className="mt-0.5 truncate pl-4.5 text-body text-copy">{teacher.email}</p>
        </div>

        <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:flex-wrap">
          <Link
            to={`${listPath}/${teacher.id}/edit`}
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

      <DetailCard variant="plain" title="Teacher Profile" className="mt-8">
        <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2 sm:gap-y-7 lg:grid-cols-3">
          <DetailField label="Email">{teacher.email}</DetailField>
          <DetailField label="Designation">{teacher.designation || '—'}</DetailField>
          <DetailField label="Subjects">{teacher.subjects?.length ? teacher.subjects.join(', ') : '—'}</DetailField>
          <DetailField label="Phone">{teacher.phone || '—'}</DetailField>
          <DetailField label="Assigned Class-Sections">{assigned.length ? assigned.join(', ') : '—'}</DetailField>
        </dl>
      </DetailCard>

      <ResetPasswordDialog
        open={resetting}
        accountName={teacher.name}
        onClose={() => setResetting(false)}
        onUpdate={() => {
          // TODO: send the new password to the backend; it is not stored in the browser.
          notifySuccess('Password Updated', `Password for teacher ${teacher.name} was updated.`)
        }}
      />

      <ConfirmDialog
        open={confirming}
        tone={isActive ? 'danger' : 'primary'}
        title={`${isActive ? 'Deactivate' : 'Activate'} ${teacher.name}?`}
        confirmLabel={isActive ? 'Deactivate Teacher' : 'Activate Teacher'}
        onConfirm={confirmStatusChange}
        onCancel={() => setConfirming(false)}
      >
        {isActive
          ? `Deactivating this teacher prevents ${teacher.name} from logging in. Their account and records will be retained.`
          : `Activating this teacher will restore login access for ${teacher.name}.`}
      </ConfirmDialog>
    </SchoolShell>
  )
}
