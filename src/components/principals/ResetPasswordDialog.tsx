import { useState, type FormEvent } from 'react'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { TextField } from '../ui/TextField'

type ResetPasswordDialogProps = {
  open: boolean
  accountName: string
  onClose: () => void
  /** Called with a valid new password; the dialog closes itself afterwards via `onClose`. */
  onUpdate: (password: string) => void
}

export function ResetPasswordDialog({ open, accountName, onClose, onUpdate }: ResetPasswordDialogProps) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string>()
  const [confirmError, setConfirmError] = useState<string>()

  function close() {
    // Never keep a typed password around after the dialog closes.
    setPassword('')
    setConfirm('')
    setError(undefined)
    setConfirmError(undefined)
    onClose()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextError = password.length < 6 ? 'Use at least 6 characters.' : undefined
    const nextConfirm = !confirm
      ? 'Confirm the new password.'
      : confirm !== password
        ? 'Passwords do not match.'
        : undefined
    setError(nextError)
    setConfirmError(nextConfirm)
    if (nextError || nextConfirm) return
    onUpdate(password)
    close()
  }

  return (
    <Dialog
      open={open}
      title={`Reset Password - ${accountName}`}
      onClose={close}
      showClose={false}
      onSubmit={handleSubmit}
      footer={
        <>
          <Button variant="secondary" size="lg-caption" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" variant="gradient" size="lg" className="rounded-card px-5">
            Update Password
          </Button>
        </>
      }
    >
      <TextField
        label="New Password"
        type="password"
        name="new-password"
        autoComplete="new-password"
        placeholder="Enter new password (min 6 chars)"
        value={password}
        error={error}
        onChange={(e) => {
          setPassword(e.target.value)
          if (error) setError(undefined)
        }}
      />
      <TextField
        label="Confirm New Password"
        type="password"
        name="confirm-new-password"
        autoComplete="new-password"
        placeholder="Re-enter new password"
        value={confirm}
        error={confirmError}
        onChange={(e) => {
          setConfirm(e.target.value)
          if (confirmError) setConfirmError(undefined)
        }}
        className="mt-4 pb-2"
      />
    </Dialog>
  )
}
