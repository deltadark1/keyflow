import { ArrowLeft } from 'lucide-react'
import { useNav } from './nav'
import { roots } from './library'
import { type Seed } from './practice'
import { get, save } from './store'
export function Select({
  name,
  items,
  val,
  set,
}: {
  name: string
  items: readonly string[]
  val: number
  set: (i: number) => void
}) {
  return (
    <label className="field">
      {name}
      <select aria-label={name} value={val} onChange={(e) => set(+e.target.value)}>
        {items.map((v, i) => (
          <option key={i} value={i}>
            {v}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Tonic({ k, set }: { k: string; set: (k: string) => void }) {
  return <Select name="主音" items={roots} val={roots.indexOf(k)} set={(i) => set(roots[i])} />
}
export function Header({ title, sub }: { title: string; sub?: string }) {
  const { back } = useNav()
  return (
    <div className="row khead">
      <button className="soft" aria-label="返回" onClick={back}>
        <ArrowLeft />
      </button>
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
    </div>
  )
}

export function useBegin() {
  const { go } = useNav()
  return (deck: Seed[], limit = 0, assessment = false) => {
    if (!deck.length) return
    if (get().run && !confirm('正在练习的进度将换成新一轮，已答记录保留。继续吗？')) return
    save({
      run: {
        assessment,
        offset: get().attempts.length,
        deck: deck.map(({ t, d, i, k, j, line, chartMode, typed, limit: prior }) => ({
          t,
          d,
          i,
          k,
          j,
          line,
          chartMode,
          typed: !!typed,
          limit: prior ?? limit,
        })),
        cursor: 0,
        limit,
        right: 0,
        slow: 0,
      },
    })
    go({ page: 'round' })
  }
}
