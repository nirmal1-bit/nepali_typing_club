import { useCallback, useEffect, useState } from 'react'
import BadgeEarned from './components/BadgeEarned'
import Badges from './components/Badges'
import FallGame from './components/FallGame'
import Home from './components/Home'
import KeyboardSettings from './components/KeyboardSettings'
import Profile from './components/Profile'
import Race from './components/Race'
import Settings from './components/Settings'
import TypingLesson from './components/TypingLesson'
import TypingTest from './components/TypingTest'
import { lessonById } from './curriculum'
import { resetKeyStats } from './misses'
import { GlyphProvider } from './glyphs'
import { go, useHash } from './route'
import { ShowKeysProvider } from './showkeys'
import { getSoundMode, playKey, preloadSounds, setSoundMode, type SoundMode } from './sound'
import type { Result } from './storage'
import { useFreeMode, useProgress, useTheme } from './storage'
import { useTestStore } from './testing'
import { useProfile } from './useProfile'

const home = () => go('')

function Shell() {
  const { progress, save, reset } = useProgress()
  const { theme, toggle } = useTheme()
  const { free, toggle: toggleFree } = useFreeMode()
  const testStore = useTestStore()
  const profile = useProfile(progress, testStore.history)
  const learner = { progress, tests: testStore.history, log: profile.log }
  const hash = useHash()
  const lesson = lessonById(Number(hash.match(/lesson=(\d+)/)?.[1]) || 0)
  const [last, setLast] = useState<number | null>(null)
  const [snd, setSnd] = useState(getSoundMode())
  useEffect(() => { preloadSounds() }, [])
  if (lesson && lesson.id !== last) setLast(lesson.id)

  const start = useCallback((id: number) => go(`#lesson=${id}`), [])
  const common = { onSave: (id: number, r: Result, clean?: boolean) => { const { key } = lessonById(id)!; save(key, r); profile.practised(clean && r.stars > 0 ? key : undefined) }, onExit: home, onGoto: (id: number) => go(`#lesson=${id}`, true), progress, free }
  const pickSound = (m: SoundMode) => { setSoundMode(m); setSnd(m); setTimeout(() => playKey(), 150) }

  let page = 'learn', body = <Home progress={progress} free={free} last={last} onStart={start} />
  if (hash === '#test') { page = 'test'; body = <TypingTest store={testStore} onPractised={profile.practised} /> }
  else if (hash === '#profile') { page = 'profile'; body = <Profile learner={learner} free={free} onRename={profile.rename} onBadges={() => go('#badges')} onStart={start} /> }
  else if (hash === '#badges') { page = 'badges'; body = <Badges learner={learner} onBack={() => go('#profile')} /> }
  else if (hash === '#keyboard') { page = 'keys'; body = <KeyboardSettings sound={snd} onSound={pickSound} /> }
  else if (lesson) {
    page = `lesson${lesson.id}`
    const View = lesson.game?.mode === 'race' ? Race : lesson.game ? FallGame : TypingLesson
    body = <View key={lesson.id} lesson={lesson} {...common} />
  }

  // a new badge is celebrated a moment after the score appears, or as soon as the learner moves on
  const badge = profile.fresh[0]
  const [earnedOn, setEarnedOn] = useState<string | null>(null)
  const [due, setDue] = useState(false)
  if (badge && earnedOn === null) setEarnedOn(page)
  if (!badge && earnedOn !== null) { setEarnedOn(null); setDue(false) }
  useEffect(() => {
    if (!badge) return
    const t = setTimeout(() => setDue(true), 1800)
    return () => clearTimeout(t)
  }, [badge])
  const moved = !!badge && earnedOn !== null && page !== earnedOn

  return (
    <>
      {!lesson?.game && <header className="nav">
        <button className="brand ne" onClick={home}>टाइपिङ क्लब</button>
        <nav className="tabs">
          <button className={lesson || page === 'learn' ? 'on' : ''} onClick={home}>Learn</button>
          <button className={page === 'test' ? 'on' : ''} onClick={() => go('#test')}>Typing test</button>
          <button className={page === 'profile' || page === 'badges' ? 'on' : ''} onClick={() => go('#profile')}>Profile</button>
        </nav>
        <Settings theme={theme} onTheme={toggle} sound={snd} onSound={pickSound} free={free} onFree={toggleFree} onKeyboard={() => go('#keyboard')} onReset={() => { reset(); profile.reset(); resetKeyStats() }} />
      </header>}
      {!moved && <main key={page} className={lesson?.game ? 'full' : undefined}>{body}</main>}
      {badge && (due || moved) && <BadgeEarned badge={badge} has={profile.log.badges} onClose={profile.celebrated} onAll={() => { profile.clearFresh(); go('#badges') }} />}
    </>
  )
}

export default function App() {
  return <ShowKeysProvider><GlyphProvider><Shell /></GlyphProvider></ShowKeysProvider>
}
