import { useCallback, useEffect, useState } from 'react'
import { newlyWon, type Badge } from './badges'
import { dayKey, EMPTY, loadLog, logPractice, saveLog, type Log } from './profile'
import type { Progress } from './storage'
import type { TestRecord } from './testing'

/** First visit since profiles were added: hand out what was already earned, without dates or a fuss. */
function begin(progress: Progress, tests: TestRecord[]): Log {
  const log = { ...EMPTY, clean: Object.keys(progress).filter((k) => progress[k].stars > 0 && progress[k].accuracy === 100) }
  return { ...log, badges: Object.fromEntries(newlyWon({ progress, tests, log }).map((b) => [b.id, ''])) }
}

export function useProfile(progress: Progress, tests: TestRecord[]) {
  const [log, setLog] = useState<Log>(() => loadLog() ?? begin(progress, tests))
  /** badges earned but not celebrated yet */
  const [fresh, setFresh] = useState<Badge[]>([])
  useEffect(() => { saveLog(log) }, [log])

  const won = newlyWon({ progress, tests, log })
  if (won.length) {
    setLog({ ...log, badges: { ...log.badges, ...Object.fromEntries(won.map((b) => [b.id, dayKey()])) } })
    setFresh([...fresh, ...won])
  }
  const practised = useCallback((cleanLesson?: string) => setLog((l) => logPractice(l, cleanLesson)), [])
  const rename = useCallback((name: string) => setLog((l) => ({ ...l, name })), [])
  const replace = useCallback((next: Log) => setLog(next), [])
  const reset = useCallback(() => { setLog((l) => ({ ...begin({}, tests), name: l.name })); setFresh([]) }, [tests])
  const celebrated = useCallback(() => setFresh((f) => f.slice(1)), [])
  const clearFresh = useCallback(() => setFresh([]), [])
  return { log, fresh, practised, rename, replace, reset, celebrated, clearFresh }
}
