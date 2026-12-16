import { useState, type FormEvent } from 'react'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { TextField } from '../ui/TextField'

type ResetPasswordDialogProps = {
  open: boolean
  principalName: string
  onClose: () => void
  /** Called with a valid new password; the dialog closes itself afterwards via `onClose`. */
  onUpdate: (password: string) => void
}

export function ResetPasswordDialog({ open, principalName, onClose, onUpdate }: ResetPasswordDialogProps) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>()

  function close() {
    // Never keep a typed password around after the dialog closes.
    setPassword('')
    setError(undefined)
    onClose()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password.length < 6) {
      setError('Use at least 6 characters.')
      return
    }
    onUpdate(password)
    close()
  }

  return (
    <Dialog
      open={open}
      title={`Reset Password - ${principalName}`}
      onClose={close}
      showClose={false}
      onSubmit={handleSubmit}
      footer={
        <>
          <Button variant="secondary" size="lg-caption" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" size="lg-caption">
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
        className="pb-2"
      />
    </Dialog>
  )
}
