import { useEffect, useState } from 'react'
import { createClient, type Session } from '@supabase/supabase-js'
import type { ReactNode } from 'react'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase = url && anonKey ? createClient(url, anonKey) : null

export async function accessToken(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token || null
}

export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(Boolean(supabase))
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => listener.subscription.unsubscribe()
  }, [])
  if (!supabase) {
    if (location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return <div className="wb-auth"><h1>Hiphoo is being configured</h1><p>Private beta sign-in is unavailable.</p></div>
    return <>{children}</>
  }
  if (loading) return <div className="wb-auth"><p>Loading your Hiphoo session…</p></div>
  if (session) return <>{children}</>
  return <div className="wb-auth"><img width="512" height="512" decoding="async" loading="lazy" srcSet="/brand/mascot/256/hippo-wave.webp 256w, /brand/mascot/512/hippo-wave.webp 512w, /brand/mascot/hippo-wave.webp 1254w" sizes="(max-width: 600px) 90vw, 512px" src="/brand/mascot/512/hippo-wave.webp" alt="Hippo waving"/><div><img width="130" height="38" decoding="async" className="wb-auth-logo" src="/brand/logo/wordmark.svg" alt="Hiphoo"/><h1>Welcome to Hiphoo</h1><p>Private beta members can sign in with their invited email.</p><form onSubmit={async (event) => { event.preventDefault(); setMessage('Sending your sign-in link…'); const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: `${location.origin}/ide.html` } }); setMessage(error ? error.message : 'Check your inbox for the sign-in link.') }}><label htmlFor="beta-email">Email address</label><input id="beta-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com"/><button type="submit">Send sign-in link</button></form><p role="status">{message}</p><a href="/design/landing/Landing.dc.html">Back to landing</a></div></div>
}
