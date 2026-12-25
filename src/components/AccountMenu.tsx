import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth'
import type { SyncStatus } from '../sync'

interface Props {
  syncStatus: SyncStatus
  syncError: string
  onProfile: () => void
  onSignedOut: () => void
}

export function GoogleMark() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.29v3.09A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.62H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.09Z" />
      <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09c.95-2.84 3.6-4.95 6.72-4.95Z" />
    </svg>
  )
}

function statusLabel(status: SyncStatus, error: string): string {
  if (status === 'error') return error || 'Sync error'
  if (status === 'loading') return 'Loading cloud progress…'
  if (status === 'saving') return 'Syncing progress…'
  if (status === 'synced') return 'Synced to cloud'
  return 'Signed in'
}

export default function AccountMenu({ syncStatus, syncError, onProfile, onSignedOut }: Props) {
  const { user, loading, busy, enabled, error, signIn, signOut, clearError } = useAuth()
  const [open, setOpen] = useState(false)
  const [failedPhoto, setFailedPhoto] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const badImg = Boolean(user?.photoURL && failedPhoto === user.photoURL)

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); setOpen(false); btn.current?.focus() }
      e.stopImmediatePropagation()
    }
    window.addEventListener('pointerdown', outside)
    window.addEventListener('keydown', onKey, true)
    return () => { window.removeEventListener('pointerdown', outside); window.removeEventListener('keydown', onKey, true) }
  }, [open])

  if (!enabled || loading) return null

  if (!user) {
    return (
      <div className="acct" ref={box}>
        <button className="set-btn acct-btn" disabled={busy} onClick={() => void signIn()}>
          <GoogleMark />
          <span>{busy ? 'Signing in…' : 'Sign in'}</span>
        </button>
        {error && (
          <div className="acct-err" role="alert">
            <span>{error}</span>
            <button aria-label="Dismiss" onClick={clearError}>×</button>
          </div>
        )}
      </div>
    )
  }

  const label = user.displayName || user.email || 'Account'
  const initial = label.trim().charAt(0).toUpperCase() || 'U'
  const dotClass = syncStatus === 'error' ? 'err' : syncStatus === 'loading' || syncStatus === 'saving' ? 'busy' : 'ok'

  return (
    <div className="acct" ref={box}>
      <button className="set-btn acct-btn in" ref={btn} aria-expanded={open} aria-label="Google account" onClick={(e) => { setOpen(!open); if (open) e.currentTarget.blur() }}>
        {user.photoURL && !badImg
          ? <img className="acct-img" src={user.photoURL} alt="" referrerPolicy="no-referrer" onError={() => setFailedPhoto(user.photoURL ?? '')} />
          : <span className="acct-init" aria-hidden>{initial}</span>}
        <span className="acct-name">{user.displayName?.split(' ')[0] || 'Account'}</span>
        <i className={`sync-dot ${dotClass}`} title={statusLabel(syncStatus, syncError)} />
      </button>
      {open && (
        <div className="set-panel acct-panel" role="dialog" aria-label="Account">
          <div className="acct-head">
            {user.photoURL && !badImg
              ? <img className="acct-img big" src={user.photoURL} alt="" referrerPolicy="no-referrer" onError={() => setFailedPhoto(user.photoURL ?? '')} />
              : <span className="acct-init big" aria-hidden>{initial}</span>}
            <div>
              <b>{user.displayName || 'Google Account'}</b>
              {user.email && <span className="dim">{user.email}</span>}
            </div>
          </div>
          <p className={`acct-sync ${syncStatus === 'error' ? 'fail-t' : 'dim'}`}>
            <i className={`sync-dot ${dotClass}`} />
            {statusLabel(syncStatus, syncError)}
          </p>
          <div className="set-foot">
            <button onClick={() => { setOpen(false); onProfile() }}>View profile</button>
            <button className="quiet" disabled={busy} onClick={() => { setOpen(false); void signOut().then(onSignedOut) }}>Sign out</button>
          </div>
        </div>
      )}
    </div>
  )
}
