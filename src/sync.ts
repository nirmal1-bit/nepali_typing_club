import { useCallback, useEffect, useRef, useState } from 'react'
import type { User } from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from './firebase'
import { getKeyStats, replaceKeyStats, type KeyStats } from './misses'
import { EMPTY, type Log } from './profile'
import type { Progress, Result } from './storage'
import type { TestRecord } from './testing'

export type SyncStatus = 'idle' | 'loading' | 'saving' | 'synced' | 'error'

const UID_KEY = 'ntc.uid'

interface CloudPayload {
  progress: Progress
  log: Log
  tests: TestRecord[]
  keystats: KeyStats
}

interface CloudDoc {
  version: 1
  progress?: unknown
  log?: unknown
  tests?: unknown
  keystatsJson?: unknown
}

function betterResult(a: Result, b: Result): Result {
  if (a.stars > b.stars) return a
  if (b.stars > a.stars) return b
  if (a.wpm > b.wpm) return a
  if (b.wpm > a.wpm) return b
  return a.accuracy >= b.accuracy ? a : b
}

function parseProgress(raw: unknown): Progress {
  if (!raw || typeof raw !== 'object') return {}
  const out: Progress = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue
    const r = v as Record<string, unknown>
    if (typeof r.stars === 'number' && typeof r.wpm === 'number' && typeof r.accuracy === 'number'
      && Number.isFinite(r.stars) && Number.isFinite(r.wpm) && Number.isFinite(r.accuracy)) {
      out[k] = { stars: r.stars, wpm: r.wpm, accuracy: r.accuracy }
    }
  }
  return out
}

function parseLog(raw: unknown): Log {
  if (!raw || typeof raw !== 'object') return { ...EMPTY }
  const r = raw as Record<string, unknown>
  const days: Record<string, number> = {}
  if (r.days && typeof r.days === 'object') {
    for (const [k, v] of Object.entries(r.days as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) days[k] = v
    }
  }
  const clean = Array.isArray(r.clean) ? r.clean.filter((x): x is string => typeof x === 'string') : []
  const badges: Record<string, string> = {}
  if (r.badges && typeof r.badges === 'object') {
    for (const [k, v] of Object.entries(r.badges as Record<string, unknown>)) {
      if (typeof v === 'string') badges[k] = v
    }
  }
  return {
    name: typeof r.name === 'string' ? r.name : '',
    days,
    clean,
    early: Boolean(r.early),
    badges,
  }
}

function parseTests(raw: unknown): TestRecord[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((item): item is TestRecord => {
    if (!item || typeof item !== 'object') return false
    const t = item as Record<string, unknown>
    return typeof t.date === 'number' && typeof t.minutes === 'number' && typeof t.net === 'number'
      && typeof t.gross === 'number' && typeof t.accuracy === 'number' && typeof t.passed === 'boolean'
  }).slice(-50)
}

function parseKeyStats(raw: unknown): KeyStats {
  if (typeof raw !== 'string') return {}
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return {}
    const out: KeyStats = {}
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number'
        && Number.isFinite(v[0]) && Number.isFinite(v[1])) {
        out[k] = [v[0], v[1]]
      }
    }
    return out
  } catch {
    return {}
  }
}

function parseDoc(data: CloudDoc): CloudPayload {
  return {
    progress: parseProgress(data.progress),
    log: parseLog(data.log),
    tests: parseTests(data.tests),
    keystats: parseKeyStats(data.keystatsJson),
  }
}

function mergePayload(local: CloudPayload, remote: CloudPayload, fallbackName: string): CloudPayload {
  const progress: Progress = { ...remote.progress }
  for (const [k, r] of Object.entries(local.progress)) {
    progress[k] = progress[k] ? betterResult(progress[k], r) : r
  }

  const days: Record<string, number> = { ...remote.log.days }
  for (const [d, n] of Object.entries(local.log.days)) {
    days[d] = Math.max(days[d] ?? 0, n)
  }

  const badges: Record<string, string> = { ...remote.log.badges }
  for (const [id, date] of Object.entries(local.log.badges)) {
    if (!(id in badges)) badges[id] = date
    else if (date && (!badges[id] || date < badges[id])) badges[id] = date
  }

  const log: Log = {
    name: local.log.name || remote.log.name || fallbackName,
    days,
    clean: Array.from(new Set([...remote.log.clean, ...local.log.clean])),
    early: local.log.early || remote.log.early,
    badges,
  }

  const byDate = new Map<number, TestRecord>()
  for (const t of [...remote.tests, ...local.tests]) byDate.set(t.date, t)
  const tests = Array.from(byDate.values()).sort((a, b) => a.date - b.date).slice(-50)

  const keystats: KeyStats = { ...remote.keystats }
  for (const [ch, [lh, lm]] of Object.entries(local.keystats)) {
    const prev = keystats[ch]
    if (!prev || lh + lm > prev[0] + prev[1]) keystats[ch] = [lh, lm]
  }

  return { progress, log, tests, keystats }
}

function snapshot(p: CloudPayload): string {
  return JSON.stringify(p)
}

function toDoc(p: CloudPayload) {
  return {
    version: 1,
    progress: p.progress,
    log: p.log,
    tests: p.tests,
    keystatsJson: JSON.stringify(p.keystats),
    updatedAt: serverTimestamp(),
  }
}

interface SyncArgs {
  user: User | null
  progress: Progress
  log: Log
  tests: TestRecord[]
  replaceProgress: (next: Progress) => void
  replaceLog: (next: Log) => void
  replaceTests: (next: TestRecord[]) => void
}

export function useCloudSync({ user, progress, log, tests, replaceProgress, replaceLog, replaceTests }: SyncArgs) {
  const [sync, setSync] = useState<{ uid: string | null; status: SyncStatus; error: string }>({ uid: null, status: 'idle', error: '' })

  const readyUid = useRef<string | null>(null)
  const lastSaved = useRef<string>('')
  const immediateNext = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const latest = useRef({ progress, log, tests })

  useEffect(() => {
    latest.current = { progress, log, tests }
  }, [progress, log, tests])

  // Initial load + merge whenever a user signs in
  useEffect(() => {
    clearTimeout(timer.current)
    if (!user || !db) {
      readyUid.current = null
      lastSaved.current = ''
      return
    }

    const firestore = db
    const uid = user.uid
    let cancelled = false
    readyUid.current = null

    const fallbackName = (user.displayName ?? '').trim().slice(0, 24)
    const prevUid = localStorage.getItem(UID_KEY)
    const switchedAccount = Boolean(prevUid && prevUid !== uid)
    const ref = doc(firestore, 'users', uid)

    void (async () => {
      try {
        setSync({ uid, status: 'loading', error: '' })
        const snap = await getDoc(ref)
        if (cancelled) return

        const local: CloudPayload = switchedAccount
          ? { progress: {}, log: { ...EMPTY, name: fallbackName }, tests: [], keystats: {} }
          : {
              progress: latest.current.progress,
              log: latest.current.log,
              tests: latest.current.tests,
              keystats: getKeyStats(),
            }

        if (snap.exists()) {
          const remote = parseDoc(snap.data() as CloudDoc)
          const merged = switchedAccount
            ? { ...remote, log: remote.log.name || !fallbackName ? remote.log : { ...remote.log, name: fallbackName } }
            : mergePayload(local, remote, fallbackName)
          const mergedJson = snapshot(merged)
          const remoteJson = snapshot(remote)

          replaceProgress(merged.progress)
          replaceLog(merged.log)
          replaceTests(merged.tests)
          replaceKeyStats(merged.keystats)

          localStorage.setItem(UID_KEY, uid)
          lastSaved.current = mergedJson
          readyUid.current = uid

          if (mergedJson !== remoteJson) {
            setSync({ uid, status: 'saving', error: '' })
            await setDoc(ref, toDoc(merged))
            if (cancelled) return
          }
          setSync({ uid, status: 'synced', error: '' })
        } else {
          const initial: CloudPayload = {
            ...local,
            log: local.log.name || !fallbackName ? local.log : { ...local.log, name: fallbackName },
          }
          if (switchedAccount) {
            replaceProgress(initial.progress)
            replaceLog(initial.log)
            replaceTests(initial.tests)
            replaceKeyStats(initial.keystats)
          } else if (initial.log !== local.log) {
            replaceLog(initial.log)
          }

          const initialJson = snapshot(initial)
          localStorage.setItem(UID_KEY, uid)
          lastSaved.current = initialJson
          readyUid.current = uid

          setSync({ uid, status: 'saving', error: '' })
          await setDoc(ref, toDoc(initial))
          if (cancelled) return
          setSync({ uid, status: 'synced', error: '' })
        }
      } catch {
        if (cancelled) return
        setSync({ uid, status: 'error', error: 'Could not load cloud progress. Local progress is still saved.' })
      }
    })()

    return () => {
      cancelled = true
      clearTimeout(timer.current)
    }
  }, [user, replaceProgress, replaceLog, replaceTests])

  // Debounced write when local progress changes while signed in
  useEffect(() => {
    if (!user || !db || readyUid.current !== user.uid) return
    const firestore = db
    const uid = user.uid
    const payload: CloudPayload = { progress, log, tests, keystats: getKeyStats() }
    const serialized = snapshot(payload)
    if (serialized === lastSaved.current) return

    clearTimeout(timer.current)
    const delay = immediateNext.current ? 0 : 1200
    immediateNext.current = false

    timer.current = setTimeout(() => {
      void (async () => {
        setSync({ uid, status: 'saving', error: '' })
        try {
          await setDoc(doc(firestore, 'users', uid), toDoc(payload))
          lastSaved.current = serialized
          setSync({ uid, status: 'synced', error: '' })
        } catch {
          setSync({ uid, status: 'error', error: 'Could not save progress to cloud.' })
        }
      })()
    }, delay)

    return () => clearTimeout(timer.current)
  }, [user, progress, log, tests])

  const flushNext = useCallback(() => {
    immediateNext.current = true
  }, [])

  const active = Boolean(user && db)
  const status: SyncStatus = !active ? 'idle' : sync.uid === user!.uid ? sync.status : 'loading'
  const error = active && sync.uid === user!.uid ? sync.error : ''

  return { status, error, flushNext }
}
