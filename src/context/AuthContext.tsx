import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'

interface AuthState {
  session: Session | null
  profile: Profile | null
  loading: boolean
  /** Worker login: outlet slug + PIN. */
  loginOutlet: (slug: string, pin: string) => Promise<void>
  /** Worker login: personal code only (owner-provisioned workers). */
  loginCode: (code: string) => Promise<void>
  /** Owner login: PIN only (fixed owner@tsa.local). */
  loginOwner: (pin: string) => Promise<void>
  logout: () => Promise<void>
}

const Ctx = createContext<AuthState | undefined>(undefined)

const OWNER_EMAIL = 'owner@tsa.local'
const emailForOutlet = (slug: string) => `${slug}@tsa.local`
const emailForCode = (code: string) => `w${code}@tsa.local`

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  async function loadProfile(userId: string) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
    setProfile((data as Profile) ?? null)
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      if (data.session) await loadProfile(data.session.user.id)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      if (s) loadProfile(s.user.id)
      else setProfile(null)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  async function signIn(email: string, pin: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password: pin })
    if (error) throw new Error('PIN salah atau akun tidak ditemukan.')
  }

  const value: AuthState = {
    session,
    profile,
    loading,
    loginOutlet: (slug, pin) => signIn(emailForOutlet(slug), pin),
    loginCode: (code) => signIn(emailForCode(code), code),
    loginOwner: (pin) => signIn(OWNER_EMAIL, pin),
    logout: async () => {
      await supabase.auth.signOut()
    },
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth must be used within AuthProvider')
  return v
}
