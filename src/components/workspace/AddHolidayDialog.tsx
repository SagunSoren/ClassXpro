import { useState } from 'react'
import { notifySuccess } from '../ui/notify'
import { addHolidays, type Holiday } from '../../data/holidayStore'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { TextField } from '../ui/TextField'

type Errors = { name?: string; date?: string }

/** "Add Holiday" pop-up. Mount it only while open, so each opening starts empty. */
export function AddHolidayDialog({
  onClose,
  schoolCode,
  holidays,
}: {
  onClose: () => void
  schoolCode: string
  holidays: Holiday[]
}) {
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<Errors>({})

  const save = () => {
    const n = name.trim()
    const next: Errors = {}
    if (!n) next.name = 'Enter the holiday name.'
    if (!date) next.date = 'Choose the date.'
    else {
      const clash = holidays.find((h) => h.date === date)
      if (clash) next.date = `${clash.name} is already on this date.`
    }
    setErrors(next)
    if (next.name || next.date) return
    // TODO: call the backend instead of the in-memory store.
    addHolidays(schoolCode, [
      {
        id: `${n.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${date}`,
        date,
        name: n,
        // The design has no Type field, so pop-up holidays are school holidays.
        type: 'School Holiday',
        description: description.trim(),
      },
    ])
    notifySuccess('Holiday Added', `Holiday ${n} was added.`)
    onClose()
  }

  return (
    <Dialog
      open
      title="Add Holiday"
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
            Save Holiday
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Holiday Name"
          placeholder="e.g., Republic Day"
          className="sm:col-span-2"
          value={name}
          error={errors.name}
          onChange={(e) => {
            setName(e.target.value)
            setErrors((x) => ({ ...x, name: undefined }))
          }}
        />
        <TextField
          label="Date"
          type="date"
          value={date}
          error={errors.date}
          onChange={(e) => {
            setDate(e.target.value)
            setErrors((x) => ({ ...x, date: undefined }))
          }}
        />
        <TextField
          label="Description"
          placeholder="Optional note"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
    </Dialog>
  )
}
