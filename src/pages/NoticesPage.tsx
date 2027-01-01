import { useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { BannerHeader, BannerPlusIcon } from '../components/layout/BannerHeader'
import { SchoolShell } from '../components/layout/SchoolShell'
import { TrashIcon } from '../components/schools/SchoolTableParts'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { DocumentLink } from '../components/ui/DocumentUpload'
import { notifySuccess } from '../components/ui/notify'
import { NoticeDialog } from '../components/workspace/NoticeDialog'
import { deleteNotice, useNotices, type Notice } from '../data/eventStore'
import { scopeLabel } from '../data/holidayStore'
import { todayIso } from '../data/schoolDay'
import { useSchool } from '../data/schoolStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

/** /schools/:code/workspace/notices */
export function NoticesPage() {
  const school = useSchool(useParams().code)
  const notices = useNotices(school?.code)
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<Notice | null>(null)

  const today = todayIso()
  // Upcoming: scheduled for a later date, soonest first. Past: already published, newest first.
  const upcoming = useMemo(
    () => notices.filter((n) => n.published > today).sort((a, b) => a.published.localeCompare(b.published)),
    [notices, today],
  )
  const past = useMemo(
    () =>
      notices
        .filter((n) => n.published <= today)
        .sort((a, b) => b.published.localeCompare(a.published) || b.createdAt.localeCompare(a.createdAt)),
    [notices, today],
  )

  if (!school) return <SchoolNotFound />

  return (
    <SchoolShell school={school}>
      <BannerHeader
        title="School Notices"
        description={
          <span className="block max-w-[600px]">
            Publish circulars and announcements for the entire school, now or on a later date.
          </span>
        }
        actions={
          <Button variant="banner" size="lg" className="w-full sm:w-auto" onClick={() => setAdding(true)}>
            <BannerPlusIcon />
            Publish Notice
          </Button>
        }
      />

      <NoticeSection
        title={`Upcoming Notices (${upcoming.length})`}
        empty="No scheduled notices. Choose a later publication date to schedule one."
        notices={upcoming}
        onDelete={setDeleting}
      />
      <NoticeSection
        title={`Past Notices (${past.length})`}
        empty="No notices published yet."
        notices={past}
        onDelete={setDeleting}
      />

      <ConfirmDialog
        open={deleting !== null}
        tone="danger"
        title={`Delete ${deleting?.title ?? 'notice'}?`}
        confirmLabel="Delete Notice"
        onConfirm={() => {
          // TODO: call the backend instead of the in-memory store.
          if (deleting) {
            deleteNotice(school.code, deleting.id)
            notifySuccess('Notice Deleted', `Notice ${deleting.title} was deleted.`)
          }
          setDeleting(null)
        }}
        onCancel={() => setDeleting(null)}
      >
        {deleting?.title} will be removed from the notice board and the dashboard.
      </ConfirmDialog>

      {adding && <NoticeDialog onClose={() => setAdding(false)} schoolCode={school.code} />}
    </SchoolShell>
  )
}

function NoticeSection({
  title,
  empty,
  notices,
  onDelete,
}: {
  title: string
  empty: string
  notices: Notice[]
  onDelete: (n: Notice) => void
}) {
  return (
    <section className="mt-7">
      <h2 className="text-subheading font-semibold text-ink">{title}</h2>
      {notices.length ? (
        <ul className="mt-3.5 grid gap-5 lg:grid-cols-2">
          {notices.map((n) => (
            <li key={n.id}>
              <NoticeCard notice={n} onDelete={() => onDelete(n)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3.5 rounded-card border border-dashed border-line bg-surface p-6 text-center text-body text-muted">
          {empty}
        </p>
      )}
    </section>
  )
}

function NoticeCard({ notice: n, onDelete }: { notice: Notice; onDelete: () => void }) {
  const scheduled = n.published > todayIso()
  return (
    <article className="flex h-full flex-col rounded-card border border-line bg-surface p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-subheading font-semibold text-ink">{n.title}</h3>
        <span className="shrink-0 rounded-control border border-line bg-subtle px-1.5 py-0.5 text-micro font-semibold text-copy">
          {n.category}
        </span>
      </div>
      <p className="mt-2 text-caption text-copy">
        <span className={scheduled ? 'font-medium text-warning' : 'text-primary'}>
          {scheduled ? 'Scheduled for' : 'Published'}
        </span>{' '}
        {n.published} · {n.createdAt} by <span className="font-medium text-ink">{n.by}</span>
      </p>
      <p className="mt-3 text-caption leading-5 whitespace-pre-line text-copy">{n.message}</p>
      {n.document && <DocumentLink doc={n.document} />}
      <div className="min-h-4 flex-1" />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
        <p className="text-caption text-copy">
          Audience: <span className="font-semibold text-ink">{scopeLabel(n.audience)}</span>
        </p>
        <Button
          variant="danger-soft"
          size="sm"
          className="rounded-card"
          onClick={onDelete}
          aria-label={`Delete ${n.title}`}
        >
          <TrashIcon />
          Delete
        </Button>
      </div>
    </article>
  )
}
