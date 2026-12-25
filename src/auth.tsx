import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User } from 'firebase/auth'
import { auth, firebaseEnabled, googleProvider } from './firebase'

export interface AuthState {
  user: User | null
  loading: boolean
  busy: boolean
  enabled: boolean
  error: string
  signIn: () => Promise<void>
  signOut: () => Promise<void>
  clearError: () => void
}

const AuthContext = createContext<AuthState>({
  user: null,
  loading: false,
  busy: false,
  enabled: false,
  error: '',
  signIn: async () => {},
  signOut: async () => {},
  clearError: () => {},
})

export const useAuth = () => useContext(AuthContext)

function friendlyError(err: unknown): string {
  const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : ''
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return ''
  if (code === 'auth/popup-blocked') return 'Sign-in popup was blocked by your browser. Please allow popups and try again.'
  if (code === 'auth/operation-not-allowed') return 'Google sign-in is not enabled yet in Firebase Authentication.'
  if (code === 'auth/unauthorized-domain') return 'This domain is not authorized in Firebase Authentication settings.'
  if (code === 'auth/network-request-failed') return 'Network error while signing in. Check your connection and try again.'
  return 'Could not sign in with Google. Please try again.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(firebaseEnabled)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, (u) => {
      setUser(u)
      setLoading(false)
    })
  }, [])

  const signIn = useCallback(async () => {
    if (!auth) return
    setError('')
    setBusy(true)
    try {
      await signInWithPopup(auth, googleProvider)
    } catch (err) {
      const msg = friendlyError(err)
      if (msg) setError(msg)
    } finally {
      setBusy(false)
    }
  }, [])

  const signOut = useCallback(async () => {
    if (!auth) return
    setError('')
    setBusy(true)
    try {
      await fbSignOut(auth)
    } catch {
      setError('Could not sign out. Please try again.')
    } finally {
      setBusy(false)
    }
  }, [])

  const clearError = useCallback(() => setError(''), [])

  return (
    <AuthContext.Provider value={{ user, loading, busy, enabled: firebaseEnabled, error, signIn, signOut, clearError }}>
      {children}
    </AuthContext.Provider>
  )
}
