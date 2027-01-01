import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, CheckCircle2, KeyRound, LogIn, UserPlus } from 'lucide-react'
import { useAuth } from './auth'
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type LoginFields,
  type RegisterFields,
} from './commerce'
import { useSeo } from './seo'

function safeRedirectTarget(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/account'
  return raw
}

export function LoginPage() {
  useSeo({ title: 'Sign In', description: 'Sign in to your NOVAMART customer account.', path: '/login', noindex: true })
  const { user, signIn } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const redirect = safeRedirectTarget(params.get('redirect'))
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFields>({ resolver: zodResolver(loginSchema) })

  useEffect(() => {
    if (user) navigate(redirect, { replace: true })
  }, [user, navigate, redirect])

  const onSubmit = async (values: LoginFields) => {
    setServerError('')
    try {
      await signIn(values.email, values.password)
      navigate(redirect, { replace: true })
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to sign in.')
    }
  }

  return (
    <section className="section auth-section">
      <div className="auth-card">
        <div className="eyebrow">CUSTOMER ACCOUNT</div>
        <h1>Sign in to NOVAMART</h1>
        <p className="muted-copy">Access your saved cart, wishlist, delivery addresses, and order history.</p>
        {serverError && (
          <div className="form-banner error" role="alert">
            {serverError}
          </div>
        )}
        <form className="checkout-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <label>
            Email address
            <input type="email" autoComplete="email" {...register('email')} aria-invalid={!!errors.email} />
            {errors.email && <span role="alert">{errors.email.message}</span>}
          </label>
          <label>
            Password
            <input type="password" autoComplete="current-password" {...register('password')} aria-invalid={!!errors.password} />
            {errors.password && <span role="alert">{errors.password.message}</span>}
          </label>
          <div className="auth-links-row">
            <Link className="inline-link" to="/forgot-password">
              Forgot password?
            </Link>
          </div>
          <button className="primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'} <LogIn size={17} />
          </button>
        </form>
        <p className="auth-footer-note">
          New to NOVAMART?{' '}
          <Link className="inline-link" to={`/register?redirect=${encodeURIComponent(redirect)}`}>
            Create an account <ArrowRight size={15} />
          </Link>
        </p>
      </div>
    </section>
  )
}

export function RegisterPage() {
  useSeo({ title: 'Create Account', description: 'Register a NOVAMART customer account.', path: '/register', noindex: true })
  const { user, signUp } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const redirect = safeRedirectTarget(params.get('redirect'))
  const [serverError, setServerError] = useState('')
  const [confirmationMessage, setConfirmationMessage] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFields>({ resolver: zodResolver(registerSchema) })

  useEffect(() => {
    if (user) navigate(redirect, { replace: true })
  }, [user, navigate, redirect])

  const onSubmit = async (values: RegisterFields) => {
    setServerError('')
    setConfirmationMessage('')
    try {
      const result = await signUp(values.full_name, values.email, values.password)
      if (result.needsEmailConfirmation) {
        setConfirmationMessage('Account created. Check your email inbox to confirm your address, then sign in.')
      } else {
        navigate(redirect, { replace: true })
      }
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to create account.')
    }
  }

  return (
    <section className="section auth-section">
      <div className="auth-card">
        <div className="eyebrow">NEW CUSTOMER</div>
        <h1>Create your account</h1>
        <p className="muted-copy">Your guest cart items will automatically merge into your account after signing in.</p>
        {serverError && (
          <div className="form-banner error" role="alert">
            {serverError}
          </div>
        )}
        {confirmationMessage ? (
          <div className="form-banner success" role="status">
            <CheckCircle2 size={18} />
            <div>
              <strong>Verify your email</strong>
              <p>{confirmationMessage}</p>
              <Link className="inline-link" to="/login">
                Continue to sign in <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        ) : (
          <form className="checkout-form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <label>
              Full name
              <input type="text" autoComplete="name" {...register('full_name')} aria-invalid={!!errors.full_name} />
              {errors.full_name && <span role="alert">{errors.full_name.message}</span>}
            </label>
            <label>
              Email address
              <input type="email" autoComplete="email" {...register('email')} aria-invalid={!!errors.email} />
              {errors.email && <span role="alert">{errors.email.message}</span>}
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters with letters and numbers"
                {...register('password')}
                aria-invalid={!!errors.password}
              />
              {errors.password && <span role="alert">{errors.password.message}</span>}
            </label>
            <button className="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Creating account…' : 'Create account'} <UserPlus size={17} />
            </button>
          </form>
        )}
        <p className="auth-footer-note">
          Already have an account?{' '}
          <Link className="inline-link" to={`/login?redirect=${encodeURIComponent(redirect)}`}>
            Sign in <ArrowRight size={15} />
          </Link>
        </p>
      </div>
    </section>
  )
}

export function ForgotPasswordPage() {
  useSeo({ title: 'Forgot Password', description: 'Request a NOVAMART password recovery email.', path: '/forgot-password', noindex: true })
  const { requestPasswordReset } = useAuth()
  const [sent, setSent] = useState(false)
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({ resolver: zodResolver(forgotPasswordSchema) })

  const onSubmit = async (values: { email: string }) => {
    setServerError('')
    try {
      await requestPasswordReset(values.email)
      setSent(true)
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to send reset email.')
    }
  }

  return (
    <section className="section auth-section">
      <div className="auth-card">
        <div className="eyebrow">ACCOUNT RECOVERY</div>
        <h1>Reset your password</h1>
        {sent ? (
          <div className="form-banner success" role="status">
            <CheckCircle2 size={18} />
            <div>
              <strong>Reset link sent</strong>
              <p>If an account exists for that email address, a password recovery link has been sent.</p>
              <Link className="inline-link" to="/login">
                Back to sign in <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        ) : (
          <form className="checkout-form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <p className="muted-copy">Enter your account email and we will send a password recovery link.</p>
            {serverError && (
              <div className="form-banner error" role="alert">
                {serverError}
              </div>
            )}
            <label>
              Email address
              <input type="email" autoComplete="email" {...register('email')} aria-invalid={!!errors.email} />
              {errors.email && <span role="alert">{errors.email.message}</span>}
            </label>
            <button className="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Sending…' : 'Send recovery link'} <KeyRound size={17} />
            </button>
          </form>
        )}
      </div>
    </section>
  )
}

export function ResetPasswordPage() {
  useSeo({ title: 'Reset Password', description: 'Set a new password for your NOVAMART account.', path: '/reset-password', noindex: true })
  const { user, updatePassword } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const [done, setDone] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ password: string; confirmPassword: string }>({
    resolver: zodResolver(resetPasswordSchema),
  })

  const onSubmit = async (values: { password: string; confirmPassword: string }) => {
    setServerError('')
    try {
      await updatePassword(values.password)
      setDone(true)
      window.setTimeout(() => navigate('/account', { replace: true }), 1500)
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to update password.')
    }
  }

  return (
    <section className="section auth-section">
      <div className="auth-card">
        <div className="eyebrow">SECURITY</div>
        <h1>Choose a new password</h1>
        {!user && !done ? (
          <div className="empty">
            Open this page from the password recovery link in your email or sign in first.
            <Link className="inline-link" to="/forgot-password">
              Request recovery link
            </Link>
          </div>
        ) : done ? (
          <div className="form-banner success" role="status">
            <CheckCircle2 size={18} />
            <div>
              <strong>Password updated</strong>
              <p>Redirecting to your account…</p>
            </div>
          </div>
        ) : (
          <form className="checkout-form" onSubmit={handleSubmit(onSubmit)} noValidate>
            {serverError && (
              <div className="form-banner error" role="alert">
                {serverError}
              </div>
            )}
            <label>
              New password
              <input type="password" autoComplete="new-password" {...register('password')} aria-invalid={!!errors.password} />
              {errors.password && <span role="alert">{errors.password.message}</span>}
            </label>
            <label>
              Confirm password
              <input
                type="password"
                autoComplete="new-password"
                {...register('confirmPassword')}
                aria-invalid={!!errors.confirmPassword}
              />
              {errors.confirmPassword && <span role="alert">{errors.confirmPassword.message}</span>}
            </label>
            <button className="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Updating…' : 'Update password'} <KeyRound size={17} />
            </button>
          </form>
        )}
      </div>
    </section>
  )
}
