import { useCallback, useEffect, useState } from 'react'
import { AuthProvider, useAuth } from './auth'
import AccountMenu from './components/AccountMenu'
import BadgeEarned from './components/BadgeEarned'
import Badges from './components/Badges'
import CheatSheet from './components/CheatSheet'
import FallGame from './components/FallGame'
import Home from './components/Home'
import KeyboardSettings from './components/KeyboardSettings'
import Landing from './components/Landing'
import Profile from './components/Profile'
import Race from './components/Race'
import Settings from './components/Settings'
import TypingLesson from './components/TypingLesson'
import TypingTest from './components/TypingTest'
import { chooseCourse, lessonAt, lessonPath, useCourse } from './course'
import type { Lesson } from './curriculum'
import { resetKeyStats } from './misses'
import { GlyphProvider } from './glyphs'
import { go, useRoute } from './route'
import { ShowKeysProvider } from './showkeys'
import { getSoundMode, playKey, preloadSounds, setSoundMode, type SoundMode } from './sound'
import type { Result } from './storage'
import { useFreeMode, useProgress, useTheme } from './storage'
import { useCloudSync } from './sync'
import { useTestStore } from './testing'
import { useProfile } from './useProfile'

const GUEST_KEY = 'ntc.guest'

function Shell() {
  const { user, loading: authLoading } = useAuth()
  const { progress, save, replace: replaceProgress, reset } = useProgress()
  const { theme, toggle } = useTheme()
  const { free, toggle: toggleFree } = useFreeMode()
  const testStore = useTestStore()
  const profile = useProfile(progress, testStore.history)
  const sync = useCloudSync({
    user,
    progress,
    log: profile.log,
    tests: testStore.history,
    replaceProgress,
    replaceLog: profile.replace,
    replaceTests: testStore.replace,
  })
  const [guest, setGuest] = useState(() =>
    localStorage.getItem(GUEST_KEY) === '1'
    || (!localStorage.getItem('ntc.uid') && (Object.keys(progress).length > 0 || testStore.history.length > 0)),
  )
  const learner = { progress, tests: testStore.history, log: profile.log }
  const route = useRoute()
  const course = useCourse()
  const at = lessonAt(route)
  const lesson = at ? course.lessons[at.id - 1] : undefined
  useEffect(() => { if (lesson) chooseCourse(lesson.course) }, [lesson])
  const [last, setLast] = useState<Lesson | null>(null)
  const [snd, setSnd] = useState(getSoundMode())
  useEffect(() => { preloadSounds() }, [])
  if (lesson && lesson !== last) setLast(lesson)

  const hasAccountOrGuest = Boolean(user) || guest

  // Root `/` redirects straight to `/learn` when signed in or using a guest account
  useEffect(() => {
    if (route === '/' && hasAccountOrGuest) go('/learn', true)
  }, [route, hasAccountOrGuest])

  const enterAsGuest = useCallback((dest = '/learn') => {
    localStorage.setItem(GUEST_KEY, '1')
    setGuest(true)
    go(dest)
  }, [])

  const onSignedOut = useCallback(() => {
    localStorage.removeItem(GUEST_KEY)
    setGuest(false)
    go('/', true)
  }, [])

  const start = useCallback((id: number) => {
    if (!user) {
      localStorage.setItem(GUEST_KEY, '1')
      setGuest(true)
    }
    go(lessonPath(course.id, id))
  }, [user, course.id])

  const toLearn = useCallback(() => {
    if (user) go('/learn')
    else enterAsGuest('/learn')
  }, [user, enterAsGuest])

  const common = {
    onSave: (id: number, r: Result, clean?: boolean) => {
      const { key } = course.lessons[id - 1]
      save(key, r)
      profile.practised(clean && r.stars > 0 ? key : undefined)
    },
    onExit: () => go('/learn'),
    onGoto: (id: number) => go(lessonPath(course.id, id), true),
    progress,
    free,
  }
  const pickSound = (m: SoundMode) => { setSoundMode(m); setSnd(m); setTimeout(() => playKey(), 150) }

  const showLanding = route === '/welcome' || (route === '/' && !hasAccountOrGuest)

  let page = 'learn', body = <Home progress={progress} free={free} last={last?.course === course.id ? last.id : null} onStart={start} />
  if (route === '/' && hasAccountOrGuest) {
    page = 'learn'
    body = <Home progress={progress} free={free} last={last?.course === course.id ? last.id : null} onStart={start} />
  } else if (showLanding) {
    page = 'welcome'
    body = (
      <Landing
        authLoading={authLoading}
        onGuest={() => enterAsGuest('/learn')}
        onStartLesson={() => start(1)}
        onTest={() => enterAsGuest('/test')}
        onKeyboard={() => enterAsGuest('/keyboard')}
      />
    )
  } else if (route === '/test') {
    page = 'test'
    body = <TypingTest store={testStore} onPractised={profile.practised} />
  } else if (route === '/profile') {
    page = 'profile'
    body = <Profile learner={learner} free={free} syncStatus={sync.status} syncError={sync.error} onSignedOut={onSignedOut} onRename={profile.rename} onBadges={() => go('/badges')} onStart={start} />
  } else if (route === '/badges') {
    page = 'badges'
    body = <Badges learner={learner} onBack={() => go('/profile')} />
  } else if (route === '/keyboard') {
    page = 'keys'
    body = <KeyboardSettings sound={snd} onSound={pickSound} />
  } else if (route === '/cheat-sheet') {
    page = 'cheat'
    body = <CheatSheet />
  } else if (lesson) {
    page = `${course.id}${lesson.id}`
    const View = lesson.game?.mode === 'race' ? Race : lesson.game ? FallGame : TypingLesson
    body = <View key={lesson.key} lesson={lesson} {...common} />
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
        <button className="brand ne" onClick={() => go(hasAccountOrGuest ? '/learn' : '/')}>टाइपिङ क्लब</button>
        <nav className="tabs">
          <button className={lesson || page === 'learn' ? 'on' : ''} onClick={toLearn}>Learn</button>
          <button className={page === 'test' ? 'on' : ''} onClick={() => go('/test')}>Typing test</button>
          <button className={page === 'cheat' ? 'on' : ''} onClick={() => go('/cheat-sheet')}>Cheat sheet</button>
          <button className={page === 'profile' || page === 'badges' ? 'on' : ''} onClick={() => go('/profile')}>Profile</button>
        </nav>
        <div className="nav-right">
          <AccountMenu syncStatus={sync.status} syncError={sync.error} onProfile={() => go('/profile')} onSignedOut={onSignedOut} />
          <Settings theme={theme} onTheme={toggle} sound={snd} onSound={pickSound} free={free} onFree={toggleFree} onKeyboard={() => go('/keyboard')} onReset={() => { sync.flushNext(); reset(); profile.reset(); resetKeyStats() }} />
        </div>
      </header>}
      {!moved && <main key={page === 'learn' ? page : `${course.id} ${page}`} className={lesson?.game ? 'full' : undefined}>{body}</main>}
      {badge && (due || moved) && <BadgeEarned badge={badge} has={profile.log.badges} onClose={profile.celebrated} onAll={() => { profile.clearFresh(); go('/badges') }} />}
    </>
  )
}

export default function App() {
  return <AuthProvider><ShowKeysProvider><GlyphProvider><Shell /></GlyphProvider></ShowKeysProvider></AuthProvider>
}
