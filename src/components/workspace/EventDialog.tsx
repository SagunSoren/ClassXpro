import { useState } from 'react'
import { addEvent, updateEvent, type SchoolEvent } from '../../data/eventStore'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { DocumentUpload } from '../ui/DocumentUpload'
import { notifySuccess } from '../ui/notify'
import { TextField } from '../ui/TextField'

type Field = 'title' | 'date' | 'endTime' | 'description'

/** "Add School Event" / "Edit School Event" pop-up. Mount it only while open, so each opening starts fresh. */
export function EventDialog({
  onClose,
  schoolCode,
  editing,
}: {
  onClose: () => void
  schoolCode: string
  editing?: SchoolEvent
}) {
  const [title, setTitle] = useState(editing?.title ?? '')
  const [date, setDate] = useState(editing?.date ?? '')
  const [startTime, setStartTime] = useState(editing?.startTime ?? '')
  const [endTime, setEndTime] = useState(editing?.endTime ?? '')
  const [venue, setVenue] = useState(editing?.venue ?? '')
  const [description, setDescription] = useState(editing?.description ?? '')
  const [document, setDocument] = useState(editing?.document)
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const clear = (f: Field) => setErrors((e) => ({ ...e, [f]: undefined }))

  function save() {
    const next: Partial<Record<Field, string>> = {}
    if (!title.trim()) next.title = 'Enter the event name.'
    if (!date) next.date = 'Choose the event date.'
    if (startTime && endTime && endTime <= startTime) next.endTime = 'The end time must be after the start time.'
    if (!description.trim()) next.description = 'Enter a short description.'
    setErrors(next)
    const first = (['title', 'date', 'endTime', 'description'] as const).find((f) => next[f])
    if (first) return window.document.getElementById(`event-${first}`)?.focus()

    const event = {
      title: title.trim(),
      date,
      startTime,
      endTime,
      venue: venue.trim(),
      description: description.trim(),
      audience: editing?.audience ?? { kind: 'all' as const },
      document,
    }
    // TODO: call the backend (and send notifications) instead of the in-memory store.
    if (editing) {
      updateEvent(schoolCode, editing.id, event)
      notifySuccess('Event Updated', `Event ${event.title} was updated.`)
    } else {
      addEvent(schoolCode, event)
      notifySuccess('Event Published', `Event ${event.title} was added.`)
    }
    onClose()
  }

  return (
    <Dialog
      open
      title={editing ? 'Edit School Event' : 'Add School Event'}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
      footer={
        <>
          <Button variant="secondary" size="lg-caption" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="gradient" size="lg" className="rounded-card px-5">
            {editing ? 'Save Changes' : 'Publish Event'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <TextField
          id="event-title"
          label="Event Name *"
          placeholder="e.g., Annual fair"
          value={title}
          error={errors.title}
          onChange={(e) => {
            setTitle(e.target.value)
            clear('title')
          }}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            id="event-date"
            label="Event Date *"
            type="date"
            value={date}
            error={errors.date}
            onChange={(e) => {
              setDate(e.target.value)
              clear('date')
            }}
          />
          <TextField
            id="event-startTime"
            label="Start Time"
            type="time"
            value={startTime}
            onChange={(e) => {
              setStartTime(e.target.value)
              clear('endTime')
            }}
          />
          <TextField
            id="event-endTime"
            label="End Time"
            type="time"
            value={endTime}
            error={errors.endTime}
            onChange={(e) => {
              setEndTime(e.target.value)
              clear('endTime')
            }}
          />
        </div>
        <TextField
          id="event-venue"
          label="Venue (Optional)"
          placeholder="e.g., Computer Lab"
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
        />
        <div>
          <label htmlFor="event-description" className="text-body font-medium text-ink">
            Description *
          </label>
          <textarea
            id="event-description"
            rows={3}
            placeholder="e.g., Students present working models; parents are welcome."
            value={description}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? 'event-description-error' : undefined}
            onChange={(e) => {
              setDescription(e.target.value)
              clear('description')
            }}
            className={`mt-1.5 w-full resize-y rounded-control border bg-surface px-4 py-2.5 text-body text-ink outline-none placeholder:text-muted focus:border-link ${errors.description ? 'border-danger' : 'border-line-subtle'}`}
          />
          {errors.description && (
            <p id="event-description-error" className="mt-1 text-caption text-danger">
              {errors.description}
            </p>
          )}
        </div>
        <DocumentUpload label="Event Document" value={document} onChange={setDocument} />
      </div>
    </Dialog>
  )
}
