import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { getSessionRemainingSeconds } from '@/lib/security'
import type { Profile } from '@/types/database'

interface AuthContextValue {
  session: Session | null
  user: User | null
  profile: Profile | null
  isStaff: boolean
  loading: boolean
  sessionExpiringSoon: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [sessionExpiringSoon, setSessionExpiringSoon] = useState(false)

  const fetchProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, created_at')
      .eq('id', userId)
      .maybeSingle()

    if (error || !data) {
      setProfile(null)
      return null
    }
    setProfile(data as Profile)
    return data as Profile
  }, [])

  const refreshProfile = useCallback(async () => {
    if (session?.user?.id) {
      await fetchProfile(session.user.id)
    }
  }, [session?.user?.id, fetchProfile])

  useEffect(() => {
    let mounted = true

    async function initAuth() {
      try {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession()

        if (!mounted) return
        setSession(currentSession)

        if (currentSession?.user?.id) {
          await fetchProfile(currentSession.user.id)
        } else {
          setProfile(null)
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void initAuth()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession)
      if (nextSession?.user?.id) {
        void fetchProfile(nextSession.user.id)
      } else {
        setProfile(null)
      }
      setLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [fetchProfile])

  // Monitor session expiry and auto-logout if expired
  useEffect(() => {
    if (!session?.expires_at) {
      setSessionExpiringSoon(false)
      return
    }

    const checkExpiry = () => {
      const remaining = getSessionRemainingSeconds(session.expires_at)
      setSessionExpiringSoon(remaining > 0 && remaining <= 300)
      if (remaining === 0) {
        void supabase.auth.signOut()
      }
    }

    checkExpiry()
    const timer = window.setInterval(checkExpiry, 30_000)
    return () => window.clearInterval(timer)
  }, [session?.expires_at])

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      return { error: error.message }
    }
    if (data.user) {
      const loadedProfile = await fetchProfile(data.user.id)
      const allowed = loadedProfile?.role === 'admin' || loadedProfile?.role === 'editor'
      if (!allowed) {
        await supabase.auth.signOut()
        setProfile(null)
        return { error: 'Akun Anda tidak memiliki akses staff (admin/editor).' }
      }
    }
    return { error: null }
  }, [fetchProfile])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setSession(null)
    setProfile(null)
  }, [])

  const isStaff = Boolean(
    session && profile && (profile.role === 'admin' || profile.role === 'editor'),
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      isStaff,
      loading,
      sessionExpiringSoon,
      signIn,
      signOut,
      refreshProfile,
    }),
    [session, profile, isStaff, loading, sessionExpiringSoon, signIn, signOut, refreshProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
