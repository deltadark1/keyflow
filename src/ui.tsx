import { useState, type ReactNode } from 'react'
import { ChevronLeft, X } from 'lucide-react'
import { audition } from './audio'
import { keys, mod, pc } from './theory'
export function Piano({
  lo = 48,
  hi = 72,
  sounding = [],
  bass = [],
  added = [],
  removed = [],
  names = [],
  left = [],
  right = [],
  tap,
  tone = 0,
  classes = false,
  hide = false,
  quiet = false,
}: {
  lo?: number
  hi?: number
  sounding?: number[]
  bass?: number[]
  added?: number[]
  removed?: number[]
  names?: string[]
  left?: number[]
  right?: number[]
  tap?: (m: number) => void
  tone?: number
  classes?: boolean
  hide?: boolean
  quiet?: boolean
}) {
  const [press, set] = useState<number[]>([])
  const range = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
  const black = (m: number) => [1, 3, 6, 8, 10].includes(mod(m))
  const whites = range.filter((x) => !black(x)).length
  let w = 0
  return (
    <div className="piano">
      {range.map((m) => {
        const b = black(m),
          x = w - (b ? 0.32 : 0)
        if (!b) w++
        const a = classes ? mod(m) : m
        const n = 'C C# D D# E F F# G G# A A# B'.split(' ')[mod(m)] + (Math.floor(m / 12) - 1)
        function hit() {
          if (!quiet) audition([m], tone, 0.56)
          tap?.(m)
          set((s) => [...s, m])
          setTimeout(() => set((s) => s.filter((v) => v !== m)), 190)
        }
        return (
          <button
            key={m}
            aria-label={n}
            title={n}
            className={
              (b ? 'black ' : 'white ') +
              (left.includes(a) ? 'leftKey ' : right.includes(a) ? 'rightKey ' : '') +
              (bass.includes(a) ? 'bassKey ' : '') +
              (added.includes(mod(m)) ? 'added ' : '') +
              (removed.includes(mod(m)) ? 'removed ' : '') +
              (press.includes(m) || sounding.includes(m) ? 'pressed' : '')
            }
            style={{ width: ((b ? 0.64 : 1) * 100) / whites + '%', left: (x * 100) / whites + '%' }}
            onPointerDown={(e) => {
              if (e.button === 0) hit()
            }}
            onClick={(e) => {
              if (e.detail === 0) hit()
            }}
          >
            {!hide &&
              (names.find((x) => pc(x) === mod(m)) ??
                (b
                  ? sounding.includes(m) ||
                    left.includes(a) ||
                    right.includes(a) ||
                    bass.includes(a)
                    ? n.slice(0, -1)
                    : ''
                  : mod(m) === 0
                    ? n
                    : n[0]))}
          </button>
        )
      })}
    </div>
  )
}
export function Select({
  value,
  list,
  on,
  label,
}: {
  value: number
  list: readonly string[]
  on: (i: number) => void
  label: string
}) {
  return (
    <label className="field">
      {label}
      <select aria-label={label} value={value} onChange={(e) => on(+e.target.value)}>
        {list.map((s, i) => (
          <option key={i} value={i}>
            {s}
          </option>
        ))}
      </select>
    </label>
  )
}
export function KeySelect({
  k,
  on,
  random = false,
}: {
  k: string
  on: (s: string) => void
  random?: boolean
}) {
  const list = random ? [...keys, '随机'] : keys
  return (
    <Select
      label="调性"
      list={list.map((x) => (x === '随机' ? x : x + ' 大调'))}
      value={list.indexOf(k)}
      on={(i) => on(list[i])}
    />
  )
}
export function Tabs({
  list,
  value,
  on,
}: {
  list: string[]
  value: number
  on: (x: number) => void
}) {
  return (
    <div className="tabs">
      {list.map((s, i) => (
        <button key={s} className={value === i ? 'active' : ''} onClick={() => on(i)}>
          {s}
        </button>
      ))}
    </div>
  )
}
export function Title({
  name,
  back,
  children,
}: {
  name: string
  back?: () => void
  children?: ReactNode
}) {
  return (
    <div className="title">
      <h1>
        {back && (
          <button className="icon" aria-label="返回" onClick={back}>
            <ChevronLeft />
          </button>
        )}
        {name}
      </h1>
      {children}
    </div>
  )
}
export function Dialog({
  name,
  close,
  children,
}: {
  name: string
  close: () => void
  children: ReactNode
}) {
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section className="card modal stack" role="dialog" aria-modal aria-label={name}>
        <div className="spread">
          <h2>{name}</h2>
          <button className="icon" aria-label="关闭" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}
export function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
