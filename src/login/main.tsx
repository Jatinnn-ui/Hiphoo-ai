import '../vitals'
import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Eye, EyeOff, Moon, Sun, LoaderCircle } from 'lucide-react'
import { supabase } from '../ide/auth'
import './login.css'

function Login() {
  const [theme, setTheme] = useState(
    document.documentElement.dataset.theme || 'light',
  )
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [mode, setMode] = useState<'login' | 'reset' | 'signup' | 'update'>(
    'login',
  )
  const lock = useRef(false)
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setMode('update')
    })
    return () => data.subscription.unsubscribe()
  }, [])
  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('hiphoo-theme', next)
    } catch {
      /* Theme remains available for this visit. */
    }
  }
  async function run(action: () => Promise<void>) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setMessage('')
    try {
      if (!supabase)
        throw new Error(
          'Sign-in is currently unavailable. Please try again later.',
        )
      await action()
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to sign in. Please try again.',
      )
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  function changeMode(next: typeof mode) {
    setMode(next)
    setMessage('')
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return
    const values = new FormData(form),
      email = String(values.get('email') || '').trim(),
      password = String(values.get('password') || '')
    await run(async () => {
      if (mode === 'update') {
        const { error } = await supabase!.auth.updateUser({ password })
        if (error) throw error
        location.assign('/ide.html')
      } else if (mode === 'reset') {
        const { error } = await supabase!.auth.resetPasswordForEmail(email, {
          redirectTo: location.origin + '/login.html',
        })
        if (error) throw error
        setMessage(
          'If this email has an account, a reset link will arrive in your inbox.',
        )
      } else if (mode === 'signup') {
        const { data, error } = await supabase!.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: location.origin + '/ide.html' },
        })
        if (error) throw error
        if (data.session) location.assign('/ide.html')
        else setMessage('Check your inbox to confirm your account.')
      } else {
        const { error } = await supabase!.auth.signInWithPassword({
          email,
          password,
        })
        if (error) throw error
        location.assign('/ide.html')
      }
    })
  }
  async function oauth(provider: 'github' | 'google') {
    await run(async () => {
      const { error } = await supabase!.auth.signInWithOAuth({
        provider,
        options: { redirectTo: location.origin + '/ide.html' },
      })
      if (error) throw error
    })
  }
  return (
    <div className="login-page" data-mode={mode}>
      <section className="login-side" aria-label="Hiphoo account">
        <header className="login-header">
          <a href="/" aria-label="Hiphoo home">
            <img
              src={
                '/brand/logo/' +
                (theme === 'dark' ? 'wordmark-white.svg' : 'wordmark.svg')
              }
              width="138"
              height="41"
              alt="Hiphoo"
            />
          </a>
        </header>
        <main className="login-main">
          <div className="login-form-content">
            <img
              className="mobile-avatar"
              srcSet="/brand/mascot/256/hippo-avatar.webp 256w, /brand/mascot/512/hippo-avatar.webp 512w, /brand/mascot/hippo-avatar.webp 1254w"
              sizes="56px"
              src="/brand/mascot/256/hippo-avatar.webp"
              alt=""
              width="56"
              height="56"
              decoding="async"
            />
            <h1>
              {mode === 'update'
                ? 'Choose a new password.'
                : mode === 'reset'
                  ? 'Reset your password.'
                  : mode === 'signup'
                    ? 'Start your climb.'
                    : 'Welcome back.'}
            </h1>
            <p className="login-intro">
              {mode === 'update'
                ? 'Use at least eight characters for your new password.'
                : mode === 'reset'
                  ? 'Enter your email to receive a reset link.'
                  : mode === 'signup'
                    ? 'Learn to find the answer with Hippo.'
                    : 'Hippo saved your place. Log in and keep climbing.'}
            </p>
            {mode !== 'reset' && mode !== 'update' && (
              <>
                <div className="social-login">
                  <button disabled={busy} onClick={() => void oauth('github')}>
                    Continue with GitHub
                  </button>
                  <button disabled={busy} onClick={() => void oauth('google')}>
                    Continue with Google
                  </button>
                </div>
                <div className="login-divider">
                  <span />
                  or {mode === 'signup' ? 'sign up' : 'log in'} with email
                  <span />
                </div>
              </>
            )}
            <form onSubmit={submit} aria-busy={busy}>
              {mode !== 'update' && (
                <div>
                  <label htmlFor="email">Email</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    inputMode="email"
                    required
                    placeholder="you@example.com"
                    disabled={busy}
                    onInvalid={() => setMessage('Enter a valid email address.')}
                  />
                </div>
              )}
              {mode !== 'reset' && (
                <div>
                  <div className="password-label">
                    <label htmlFor="password">Password</label>
                    {mode === 'login' && (
                      <button
                        className="text-button"
                        type="button"
                        disabled={busy}
                        onClick={() => changeMode('reset')}
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="password-field">
                    <input
                      id="password"
                      name="password"
                      type={show ? 'text' : 'password'}
                      required
                      minLength={
                        mode === 'signup' || mode === 'update' ? 8 : undefined
                      }
                      autoComplete={
                        mode === 'signup' || mode === 'update'
                          ? 'new-password'
                          : 'current-password'
                      }
                      placeholder={
                        mode === 'signup'
                          ? 'At least 8 characters'
                          : 'Your password'
                      }
                      disabled={busy}
                      onInvalid={() =>
                        setMessage(
                          mode === 'signup'
                            ? 'Use a password with at least 8 characters.'
                            : 'Enter your password.',
                        )
                      }
                    />
                    <button
                      type="button"
                      aria-label={show ? 'Hide password' : 'Show password'}
                      aria-pressed={show}
                      aria-controls="password"
                      disabled={busy}
                      onClick={() => setShow(!show)}
                    >
                      {show ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              )}
              <div
                className="login-message"
                aria-live="polite"
                aria-atomic="true"
              >
                {message}
              </div>
              <button className="login-submit" type="submit" disabled={busy}>
                {busy
                  ? <><LoaderCircle className="submit-spinner" size={18} aria-hidden="true"/>Please wait…</>
                  : mode === 'update'
                    ? 'Save password'
                    : mode === 'reset'
                      ? 'Send reset link'
                      : mode === 'signup'
                        ? 'Create account'
                        : 'Log in'}
              </button>
            </form>
            <p className="account-link">
              {mode === 'login' ? 'New to Hiphoo? ' : mode === 'signup' ? 'Already have an account? ' : ''}
              <button
                type="button"
                className="text-button"
                disabled={busy}
                onClick={() =>
                  changeMode(mode === 'login' ? 'signup' : 'login')
                }
              >
                {mode === 'login' ? 'Create a free account' : 'Back to log in'}
              </button>
            </p>
          </div>
        </main>
        <footer className="login-footer">
          <span>© {new Date().getFullYear()} Hiphoo</span>
          <a href="/design/landing/Landing.dc.html#faq">Help</a>
        </footer>
      </section>
      <aside className="login-stage" aria-label="Hippo welcomes you back">
        <div className="door-stage">
          <img
            className="door-image"
            src="/brand/mascot/scenes/hippo-door.webp"
            alt="Hippo opening a round door marked with the Hiphoo H"
            width="900"
            height="980"
            fetchPriority="high"
          />
          <div className="progress-note">
            <div className="progress-copy">
              <img
                srcSet="/brand/mascot/256/hippo-avatar.webp 256w, /brand/mascot/512/hippo-avatar.webp 512w, /brand/mascot/hippo-avatar.webp 1254w"
                  sizes="44px"
                  src="/brand/mascot/256/hippo-avatar.webp"
                alt=""
                width="48"
                height="48"
              />
              <div>
                <h2>Pick up the next step.</h2>
                <p>Hippo starts with a question, not an answer.</p>
              </div>
              <span>Step 4 of 6</span>
            </div>
            <div
              className="lesson-progress"
              aria-label="Sample lesson progress, step 4 of 6"
            >
              {Array.from({ length: 6 }, (_, i) => (
                <i
                  key={i}
                  className={i < 3 ? 'complete' : i === 3 ? 'current' : ''}
                />
              ))}
            </div>
          </div>
        </div>
      </aside>
      <button
        className="login-theme"
        aria-label={
          'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' theme'
        }
        onClick={toggleTheme}
      >
        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
      </button>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<Login />)
