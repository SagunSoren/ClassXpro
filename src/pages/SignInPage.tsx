import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import eyeIcon from '../assets/icons/eye.svg'
import lockIcon from '../assets/icons/lock.svg'
import mailIcon from '../assets/icons/mail.svg'
import { AuthLayout } from '../components/AuthLayout'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { TextField } from '../components/ui/TextField'

export type SignInCredentials = { email: string; password: string }

type SignInPageProps = {
  /** Called with valid-looking credentials. Navigate to the dashboard from here. */
  onSignIn: (credentials: SignInCredentials) => void
}

export function SignInPage({ onSignIn }: SignInPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      setError('Please enter your email address.')
      emailRef.current?.focus()
      return
    }
    if (!/^[^\s@]+@[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      emailRef.current?.focus()
      return
    }
    if (!password) {
      setError('Please enter your password.')
      passwordRef.current?.focus()
      return
    }

    setError(null)
    onSignIn({ email: trimmedEmail, password })
  }

  return (
    <AuthLayout>
      <h1 className="text-heading font-semibold text-ink">Sign in to your account</h1>
      <p className="mt-0.5 text-body text-muted">Enter your Super Admin or Principal credentials to continue.</p>

      <form noValidate onSubmit={handleSubmit} className="mt-6 flex flex-col">
        {error && (
          <div className="mb-5">
            <Alert>{error}</Alert>
          </div>
        )}

        <TextField
          ref={emailRef}
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="admin@admin.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={error?.includes('email') || undefined}
          icon={<img src={mailIcon} alt="" />}
        />

        <TextField
          ref={passwordRef}
          className="mt-5"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={error?.includes('password') || undefined}
          icon={<img src={lockIcon} alt="" />}
          labelAction={
            <Link to="/forgot-password" className="text-caption font-medium text-link hover:underline">
              Forgot password?
            </Link>
          }
          trailing={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className={`flex size-6 shrink-0 items-center justify-center rounded transition-opacity hover:opacity-100 ${showPassword ? 'opacity-100' : 'opacity-80'}`}
            >
              <img src={eyeIcon} alt="" />
            </button>
          }
        />

        <Button type="submit" className="mt-6 self-start">
          Sign In
        </Button>
      </form>
    </AuthLayout>
  )
}
