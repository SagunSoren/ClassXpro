import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import eyeIcon from '../assets/icons/eye.svg'
import keyIcon from '../assets/icons/key-primary.svg'
import { AuthLayout } from '../components/AuthLayout'
import { Alert } from '../components/ui/Alert'
import { Button, buttonClasses } from '../components/ui/Button'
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
      setError('Please enter your email address or School ID.')
      emailRef.current?.focus()
      return
    }
    // Anything with an @ is treated as an email; otherwise it's a School ID.
    if (trimmedEmail.includes('@') && !/^[^\s@]+@[^\s@]+$/.test(trimmedEmail)) {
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
      <h1 className="text-title font-medium tracking-tight text-ink">Sign in to ClassXpro</h1>
      <p className="mt-1 text-body text-copy">Daily attendance, classes, and school reports</p>

      <form noValidate onSubmit={handleSubmit} className="mt-7 flex flex-col">
        {error && (
          <div className="mb-5">
            <Alert>{error}</Alert>
          </div>
        )}

        <TextField
          ref={emailRef}
          label="Email address or School ID"
          type="text"
          name="email"
          autoComplete="username"
          placeholder="name@school.edu or School ID"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={error?.includes('email') || undefined}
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

        <Button type="submit" size="lg" className="mt-6 w-full">
          Sign In
        </Button>
        <Link
          to="/forgot-password"
          className={`${buttonClasses({ variant: 'secondary', size: 'lg' })} mt-3 w-full text-ink`}
        >
          <img src={keyIcon} alt="" className="size-6" />
          Forgot password?
        </Link>
      </form>
    </AuthLayout>
  )
}
