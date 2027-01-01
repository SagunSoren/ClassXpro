import { useState } from 'react'
import { addNotice, noticeCategories, type NoticeCategory } from '../../data/eventStore'
import { currentActor } from '../../data/holidayStore'
import { todayIso } from '../../data/schoolDay'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { DocumentUpload, type UploadedDocument } from '../ui/DocumentUpload'
import { notifySuccess } from '../ui/notify'
import { Select } from '../ui/Select'
import { TextField } from '../ui/TextField'

type Field = 'title' | 'published' | 'message'

/** "Publish School Notice" pop-up. Mount it only while open, so each opening starts empty. */
export function NoticeDialog({ onClose, schoolCode }: { onClose: () => void; schoolCode: string }) {
  const today = todayIso()
  const [title, setTitle] = useState('')
  const [published, setPublished] = useState(today)
  const [category, setCategory] = useState<NoticeCategory>('General')
  const [message, setMessage] = useState('')
  const [document, setDocument] = useState<UploadedDocument>()
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const clear = (f: Field) => setErrors((e) => ({ ...e, [f]: undefined }))
  const scheduled = published > today

  function save() {
    const next: Partial<Record<Field, string>> = {}
    if (!title.trim()) next.title = 'Enter the notice title.'
    if (!published) next.published = 'Choose the publication date.'
    else if (published < today) next.published = 'The publication date can’t be in the past.'
    if (!message.trim()) next.message = 'Enter the notice message.'
    setErrors(next)
    const first = (['title', 'published', 'message'] as const).find((f) => next[f])
    if (first) return window.document.getElementById(`notice-${first}`)?.focus()

    const now = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    // TODO: call the backend (and send notifications) instead of the in-memory store.
    addNotice(schoolCode, {
      title: title.trim(),
      published,
      category,
      message: message.trim(),
      audience: { kind: 'all' },
      document,
      by: currentActor.name,
      createdAt: `${today} ${pad(now.getHours())}:${pad(now.getMinutes())}`,
    })
    notifySuccess(
      scheduled ? 'Notice Scheduled' : 'Notice Published',
      scheduled ? `Notice ${title.trim()} will be published on ${published}.` : `Notice ${title.trim()} was published.`,
    )
    onClose()
  }

  return (
    <Dialog
      open
      title="Publish School Notice"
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
            {scheduled ? 'Schedule Notice' : 'Publish Notice'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <TextField
          id="notice-title"
          label="Notice Title *"
          placeholder="e.g., Winter Uniform Advisory"
          value={title}
          error={errors.title}
          onChange={(e) => {
            setTitle(e.target.value)
            clear('title')
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="notice-published"
            label="Publication Date *"
            type="date"
            min={today}
            value={published}
            error={errors.published}
            onChange={(e) => {
              setPublished(e.target.value)
              clear('published')
            }}
          />
          <Select
            id="notice-category"
            label="Category"
            showLabel
            options={noticeCategories.map((c) => ({ value: c, label: c }))}
            value={category}
            onChange={(e) => setCategory(e.target.value as NoticeCategory)}
          />
        </div>
        {scheduled && (
          <p className="-mt-2 text-caption text-copy">
            This notice will be listed under Upcoming and published on {published}.
          </p>
        )}
        <div>
          <label htmlFor="notice-message" className="text-body font-medium text-ink">
            Notice Message *
          </label>
          <textarea
            id="notice-message"
            rows={4}
            placeholder="e.g., All students are requested to wear full winter uniform from Monday."
            value={message}
            aria-invalid={errors.message ? true : undefined}
            aria-describedby={errors.message ? 'notice-message-error' : undefined}
            onChange={(e) => {
              setMessage(e.target.value)
              clear('message')
            }}
            className={`mt-1.5 w-full resize-y rounded-control border bg-surface px-4 py-2.5 text-body text-ink outline-none placeholder:text-muted focus:border-link ${errors.message ? 'border-danger' : 'border-line-subtle'}`}
          />
          {errors.message && (
            <p id="notice-message-error" className="mt-1 text-caption text-danger">
              {errors.message}
            </p>
          )}
        </div>
        <DocumentUpload label="Notice Document" value={document} onChange={setDocument} />
      </div>
    </Dialog>
  )
}
