import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import arrowLeftIcon from '../assets/icons/arrow-left.svg'
import { AuthLayout } from '../components/AuthLayout'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { TextField } from '../components/ui/TextField'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // TODO: there is no backend yet, so no email can be matched to a registered
    // account. Every submit shows the error until the reset API exists.
    setError('Please enter a valid registered email address.')
    emailRef.current?.focus()
  }

  return (
    <AuthLayout>
      <Link
        to="/"
        className="flex items-center gap-[9px] self-start text-body text-copy hover:text-ink hover:underline"
      >
        <span className="flex size-6 items-center justify-center">
          <img src={arrowLeftIcon} alt="" className="-rotate-90" />
        </span>
        Back to Sign In
      </Link>

      <h1 className="mt-3 text-heading font-semibold text-ink">Forgot Password</h1>
      <p className="mt-0.5 max-w-[380px] text-body text-muted">
        Enter your registered email address to receive password reset instructions.
      </p>

      <form noValidate onSubmit={handleSubmit} className="mt-5 flex flex-col">
        {error && (
          <div className="mb-5">
            <Alert>{error}</Alert>
          </div>
        )}

        <TextField
          ref={emailRef}
          className="mt-1"
          label="Registered Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="admin@admin.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={error ? true : undefined}
        />

        <Button type="submit" className="mt-6 self-start px-2.75!">
          Send Reset Link
        </Button>
      </form>
    </AuthLayout>
  )
}
