import { useCallback, useEffect, useState } from 'react'
import FallGame from './components/FallGame'
import Home from './components/Home'
import KeyboardSettings from './components/KeyboardSettings'
import Race from './components/Race'
import Settings from './components/Settings'
import TypingLesson from './components/TypingLesson'
import TypingTest from './components/TypingTest'
import { lessonById } from './curriculum'
import { GlyphProvider } from './glyphs'
import { go, useHash } from './route'
import { ShowKeysProvider } from './showkeys'
import { getSoundMode, playKey, preloadSounds, setSoundMode, type SoundMode } from './sound'
import type { Result } from './storage'
import { useFreeMode, useProgress, useTheme } from './storage'
import { useTestStore } from './testing'

const home = () => go('')

function Shell() {
  const { progress, save, reset } = useProgress()
  const { theme, toggle } = useTheme()
  const { free, toggle: toggleFree } = useFreeMode()
  const testStore = useTestStore()
  const hash = useHash()
  const lesson = lessonById(Number(hash.match(/lesson=(\d+)/)?.[1]) || 0)
  const [last, setLast] = useState<number | null>(null)
  const [snd, setSnd] = useState(getSoundMode())
  useEffect(() => { preloadSounds() }, [])
  if (lesson && lesson.id !== last) setLast(lesson.id)

  const start = useCallback((id: number) => go(`#lesson=${id}`), [])
  const common = { onSave: (id: number, r: Result) => save(lessonById(id)!.key, r), onExit: home, onGoto: (id: number) => go(`#lesson=${id}`, true), progress, free }
  const pickSound = (m: SoundMode) => { setSoundMode(m); setSnd(m); setTimeout(() => playKey(true), 150) }

  let page = 'learn', body = <Home progress={progress} free={free} last={last} onStart={start} />
  if (hash === '#test') { page = 'test'; body = <TypingTest store={testStore} /> }
  else if (hash === '#keyboard') { page = 'keys'; body = <KeyboardSettings sound={snd} onSound={pickSound} /> }
  else if (lesson) {
    page = `lesson${lesson.id}`
    const View = lesson.game?.mode === 'race' ? Race : lesson.game ? FallGame : TypingLesson
    body = <View key={lesson.id} lesson={lesson} {...common} />
  }

  return (
    <>
      <header className="nav">
        <button className="brand ne" onClick={home}>टाइपिङ क्लब</button>
        <nav className="tabs">
          <button className={lesson || page === 'learn' ? 'on' : ''} onClick={home}>Learn</button>
          <button className={page === 'test' ? 'on' : ''} onClick={() => go('#test')}>Typing test</button>
        </nav>
        <Settings theme={theme} onTheme={toggle} sound={snd} onSound={pickSound} free={free} onFree={toggleFree} onKeyboard={() => go('#keyboard')} onReset={reset} />
      </header>
      <main key={page}>{body}</main>
    </>
  )
}

export default function App() {
  return <ShowKeysProvider><GlyphProvider><Shell /></GlyphProvider></ShowKeysProvider>
}
