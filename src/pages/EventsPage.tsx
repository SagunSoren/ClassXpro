import { useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { BannerHeader, BannerPlusIcon } from '../components/layout/BannerHeader'
import { SchoolShell } from '../components/layout/SchoolShell'
import { TrashIcon } from '../components/schools/SchoolTableParts'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { notifySuccess } from '../components/ui/notify'
import { DocumentLink } from '../components/ui/DocumentUpload'
import { EventDialog } from '../components/workspace/EventDialog'
import { byWhen, deleteEvent, eventTime, useEvents, type SchoolEvent } from '../data/eventStore'
import { scopeLabel } from '../data/holidayStore'
import { todayIso } from '../data/schoolDay'
import { useSchool } from '../data/schoolStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

/** /schools/:code/workspace/events */
export function EventsPage() {
  const school = useSchool(useParams().code)
  const events = useEvents(school?.code)
  // Open pop-up: {} to add, { editing } to edit.
  const [dialog, setDialog] = useState<{ editing?: SchoolEvent } | null>(null)
  const [deleting, setDeleting] = useState<SchoolEvent | null>(null)

  const today = todayIso()
  const upcoming = useMemo(() => events.filter((e) => e.date >= today).sort(byWhen), [events, today])
  // Most recent first.
  const past = useMemo(() => events.filter((e) => e.date < today).sort((a, b) => byWhen(b, a)), [events, today])

  if (!school) return <SchoolNotFound />

  return (
    <SchoolShell school={school}>
      <BannerHeader
        title="School Events"
        description={
          <span className="block max-w-[560px]">
            Schedule exhibitions, assemblies, sports days, and meetings for the whole school or selected classes.
          </span>
        }
        actions={
          <Button variant="banner" size="lg" className="w-full sm:w-auto" onClick={() => setDialog({})}>
            <BannerPlusIcon />
            Add Event
          </Button>
        }
      />

      <EventSection
        title={`Upcoming Events (${upcoming.length})`}
        empty="No upcoming events. Use Add Event to schedule one."
        events={upcoming}
        onEdit={(e) => setDialog({ editing: e })}
        onDelete={setDeleting}
      />
      <EventSection
        title={`Past Events (${past.length})`}
        empty="No past events yet."
        events={past}
        past
        onEdit={(e) => setDialog({ editing: e })}
        onDelete={setDeleting}
      />

      <ConfirmDialog
        open={deleting !== null}
        tone="danger"
        title={`Delete ${deleting?.title ?? 'event'}?`}
        confirmLabel="Delete Event"
        onConfirm={() => {
          // TODO: call the backend instead of the in-memory store.
          if (deleting) {
            deleteEvent(school.code, deleting.id)
            notifySuccess('Event Deleted', `Event ${deleting.title} was deleted.`)
          }
          setDeleting(null)
        }}
        onCancel={() => setDeleting(null)}
      >
        {deleting?.title} on {deleting?.date} will be removed from the calendar and the dashboard.
      </ConfirmDialog>

      {dialog && (
        <EventDialog
          onClose={() => setDialog(null)}
          schoolCode={school.code}

          editing={dialog.editing}
        />
      )}
    </SchoolShell>
  )
}

function EventSection({
  title,
  empty,
  events,
  past = false,
  onEdit,
  onDelete,
}: {
  title: string
  empty: string
  events: SchoolEvent[]
  past?: boolean
  onEdit: (e: SchoolEvent) => void
  onDelete: (e: SchoolEvent) => void
}) {
  return (
    <section className="mt-7">
      <h2 className="text-subheading font-semibold text-ink">{title}</h2>
      {events.length ? (
        <ul className="mt-3.5 grid gap-5 lg:grid-cols-2">
          {events.map((e) => (
            <li key={e.id}>
              <EventCard event={e} past={past} onEdit={() => onEdit(e)} onDelete={() => onDelete(e)} />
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

function EventCard({
  event: e,
  past,
  onEdit,
  onDelete,
}: {
  event: SchoolEvent
  past: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <article className={`flex h-full flex-col rounded-card border border-line p-5 bg-surface shadow-card`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-subheading font-semibold text-ink">{e.title}</h3>
        <span
          className={`shrink-0 rounded-control border px-1.5 py-0.5 text-micro font-semibold ${past ? 'border-line bg-subtle text-copy' : 'border-primary/30 bg-primary-50 text-primary'}`}
        >
          {past ? 'Completed' : 'Upcoming'}
        </span>
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-copy">
        <span>{e.date}</span>
        <span className="flex items-center gap-1.5">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="size-4"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" strokeLinecap="round" />
          </svg>
          {eventTime(e)}
        </span>
        {e.venue && (
          <span className="flex items-center gap-1.5">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="size-4"
              aria-hidden="true"
            >
              <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
              <circle cx="12" cy="9.5" r="2.5" />
            </svg>
            {e.venue}
          </span>
        )}
      </p>
      {e.description && <p className="mt-3 text-caption leading-5 text-copy">{e.description}</p>}
      {e.document && <DocumentLink doc={e.document} />}
      <div className="min-h-4 flex-1" />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
        <p className="text-caption text-copy">
          Audience: <span className="font-semibold text-ink">{scopeLabel(e.audience)}</span>
        </p>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="rounded-card"
            onClick={onEdit}
            aria-label={`Edit ${e.title}`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
              className="size-4"
              aria-hidden="true"
            >
              <path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
            </svg>
            Edit
          </Button>
          <Button
            variant="danger-soft"
            size="sm"
            className="rounded-card"
            onClick={onDelete}
            aria-label={`Delete ${e.title}`}
          >
            <TrashIcon />
            Delete
          </Button>
        </div>
      </div>
    </article>
  )
}
