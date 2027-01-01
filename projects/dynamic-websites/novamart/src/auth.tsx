import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { Session, User } from '@supabase/supabase-js'
import { database } from './data'
import { profiles, type Profile } from './repositories'

type AuthState = {
  user: User | null
  session: Session | null
  profile: Profile | null
  isAdmin: boolean
  loading: boolean
  workspaceIds: { cartId: string; wishlistId: string } | null
  recoveryMode: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (fullName: string, email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>
  signOut: () => Promise<void>
  requestPasswordReset: (email: string) => Promise<void>
  updatePassword: (newPassword: string) => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [workspaceIds, setWorkspaceIds] = useState<{ cartId: string; wishlistId: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [recoveryMode, setRecoveryMode] = useState(false)

  const hydrateUser = useCallback(async (nextSession: Session | null) => {
    const nextUser = nextSession?.user ?? null
    setSession(nextSession)
    setUser(nextUser)

    if (!nextUser || !database) {
      setProfile(null)
      setIsAdmin(false)
      setWorkspaceIds(null)
      setLoading(false)
      return
    }

    try {
      const [ws, prof, adminFlag] = await Promise.all([
        profiles.ensureWorkspace().catch(() => null),
        profiles.get(nextUser.id).catch(() => null),
        profiles.isAdmin(nextUser.id).catch(() => false),
      ])
      setWorkspaceIds(ws ? { cartId: ws.cart_id, wishlistId: ws.wishlist_id } : null)
      setProfile(prof)
      setIsAdmin(adminFlag)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!database) {
      setLoading(false)
      return
    }
    let mounted = true
    database.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) void hydrateUser(data.session ?? null)
      })
      .catch(() => {
        if (mounted) setLoading(false)
      })

    const { data: listener } = database.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true)
      }
      if (event === 'SIGNED_OUT') {
        setRecoveryMode(false)
      }
      setLoading(true)
      void hydrateUser(nextSession)
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [hydrateUser])

  const signIn = async (email: string, password: string) => {
    if (!database) throw new Error('Supabase is not configured.')
    const { error } = await database.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw new Error(error.message)
  }

  const signUp = async (fullName: string, email: string, password: string) => {
    if (!database) throw new Error('Supabase is not configured.')
    const redirectTo = `${window.location.origin}${window.location.pathname}`
    const { data, error } = await database.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: redirectTo,
      },
    })
    if (error) throw new Error(error.message)
    return { needsEmailConfirmation: !data.session }
  }

  const signOut = async () => {
    if (!database) return
    const { error } = await database.auth.signOut()
    if (error) throw new Error(error.message)
  }

  const requestPasswordReset = async (email: string) => {
    if (!database) throw new Error('Supabase is not configured.')
    const redirectTo = `${window.location.origin}${window.location.pathname}#/reset-password`
    const { error } = await database.auth.resetPasswordForEmail(email.trim(), { redirectTo })
    if (error) throw new Error(error.message)
  }

  const updatePassword = async (newPassword: string) => {
    if (!database) throw new Error('Supabase is not configured.')
    const { error } = await database.auth.updateUser({ password: newPassword })
    if (error) throw new Error(error.message)
    setRecoveryMode(false)
  }

  const refreshProfile = async () => {
    if (!user) return
    const [prof, adminFlag] = await Promise.all([
      profiles.get(user.id).catch(() => null),
      profiles.isAdmin(user.id).catch(() => false),
    ])
    setProfile(prof)
    setIsAdmin(adminFlag)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        isAdmin,
        loading,
        workspaceIds,
        recoveryMode,
        signIn,
        signUp,
        signOut,
        requestPasswordReset,
        updatePassword,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('AuthProvider is required.')
  return ctx
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <section className="section">
        <div className="skeleton-grid" aria-label="Verifying session">
          <i />
          <i />
          <i />
        </div>
      </section>
    )
  }

  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?redirect=${redirect}`} replace />
  }

  return <>{children}</>
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <section className="section">
        <div className="skeleton-grid" aria-label="Verifying administrator access">
          <i />
          <i />
          <i />
        </div>
      </section>
    )
  }

  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?redirect=${redirect}`} replace />
  }

  if (!isAdmin) {
    return (
      <section className="section">
        <div className="state">
          <div>
            <strong>Administrator access required</strong>
            <p>Your account does not have administrator permissions for the NOVAMART dashboard.</p>
          </div>
        </div>
      </section>
    )
  }

  return <>{children}</>
}
