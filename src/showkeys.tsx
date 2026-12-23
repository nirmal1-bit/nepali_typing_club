import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

const Ctx = createContext<{ on: boolean; toggle: () => void }>({ on: true, toggle: () => {} })
export const useShowKeys = () => useContext(Ctx)

export function ShowKeysProvider({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(() => localStorage.getItem('ntc.showkeys') !== 'off')
  useEffect(() => { localStorage.setItem('ntc.showkeys', on ? 'on' : 'off') }, [on])
  return <Ctx.Provider value={{ on, toggle: () => setOn((v) => !v) }}>{children}</Ctx.Provider>
}
