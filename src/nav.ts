import { createContext, useContext } from 'react'
import type { Song } from './store'
export type Route = {
  page: string
  step?: number
  bass?: string
  songKey?: string
  source?: string
  topic?: number
  direction?: number
  item?: number
  book?: number

  k?: string
  mode?: string
  chart?: string
  task?: number
  pattern?: number
  lesson?: number
  bpm?: number
  section?: number
  song?: Song
  voice?: number
  color?: string
}
export type Nav = {
  go: (x: Route) => void
  route: Route
  back: () => void
  modal: (s: string) => void
  context: (s: string) => void
}
export const Navigation = createContext<Nav>(null!)
export const useNav = () => useContext(Navigation)
