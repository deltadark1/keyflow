import {
  type Seed,
  type Attempt,
  scope,
  span,
  mix,
  topics,
  invFamilies,
  latest,
  identity,
} from './practice'
import { progressions, parseSheet } from './library'
import { keys, qualities } from './theory'
import { scales } from './rotation'

export function starter(t: number, d: number) {
  const len = scope(t, d).length
  if (t === 9 || (t === 8 && d === 2))
    return progressions.flatMap((p, i) => (p.level === 1 ? [i] : []))
  if (t === 4 || (t === 11 && !d)) return [0, 1, 2, 3, 6, 7, 8]
  if (t === 1 || (t === 11 && d === 1)) return [1, 2, 4, 5, 6, 9]
  return span(Math.max(1, Math.min(6, len)))
}
function variants(t: number, d: number, i: number) {
  if (t === 7 && d === 6) return 11
  if (t === 5 && d >= 6) return 7
  if (t === 0 || t === 6 || t === 7) return 7
  if (t === 3 && !d) return scales[i][1].split(' ').length
  if (t === 5 && (d < 2 || d === 4)) return qualities[invFamilies[i]].split(' ').length + 1
  if (t === 8) return d === 2 ? 11 : 77
  if (t === 9) return d === 2 ? progressions[i].line.split(' ').length : d === 5 ? 11 : 1
  if (t === 10) return [1, 1, 13, 4, 4, 7, 2][d]
  if (t === 11) return [1, 1, 1, 7, 3][d]
  if (t === 12) return [6, 4, 4, 6, 4, 3][d]
  return 1
}
function keyed(t: number, d: number) {
  return (
    t !== 12 &&
    !(t === 7 && d === 6) &&
    !(t === 1 && [3, 5].includes(d)) &&
    !(t === 3 && d === 3) &&
    !(t === 4 && d === 3)
  )
}
type Options = {
  dirs?: number[]
  pool?: number[]
  basic?: boolean
  k?: string
  typed?: boolean
  line?: string
  position?: number
}
export function catalogue(
  t: number,
  { dirs, pool, basic, k, typed, line, position }: Options = {},
): Seed[] {
  const list: Seed[] = []
  for (const d of dirs ?? span(topics[t].length - 2)) {
    const items = pool?.length
      ? pool
      : basic
        ? starter(t, d)
        : span(Math.max(1, scope(t, d).length))
    const ks = k && k !== '随机' ? [k] : keyed(t, d) ? keys : ['C']
    for (const i of items) {
      const count = line ? parseSheet(line, ks[0]).length : variants(t, d, i)
      for (const j of position != null && position < count ? [position] : span(count))
        for (const key of ks) list.push({ t, d, k: key, i, j, line, typed })
    }
  }
  return list
}
function point(q: Seed) {
  return [q.t, q.d, keyed(q.t, q.d) ? q.k : 'C', q.i, q.j % variants(q.t, q.d, q.i)].join(':')
}
export const statusLabels = ['未接触', '薄弱 / 辅助', '理解但慢', '熟练待验证', '稳定掌握']
export function status(a?: Attempt) {
  return !a ? 0 : !a.ok || a.assisted ? 1 : a.slow ? 2 : a.stage >= 3 ? 4 : 3
}
const library = new Map<number, Set<string>>()
export function mastery(t: number, log: Attempt[]) {
  if (!library.has(t)) library.set(t, new Set(catalogue(t).map(point)))
  const all = library.get(t)!
  const seen = new Map<string, number>()
  for (const x of log)
    if (x.t === t && !x.line && !x.chartMode && all.has(point(x))) seen.set(point(x), status(x))
  const counts = [all.size - seen.size, 0, 0, 0, 0]
  for (const state of seen.values()) counts[state]++
  const pct = (n: number) => Math.floor((n * 1000) / all.size) / 10 + '%'
  return {
    counts,
    coverage: pct(seen.size),
    stable: pct(counts[4]),
    total: all.size,
    seen: seen.size,
  }
}
// Prioritize unvisited combinations. Break ties by the least practiced key,
// direction and material, including selections already made in this round.
export function schedule(candidates: Seed[], size: number, log: Attempt[]) {
  const recent = new Map(latest(log).map((a) => [identity(a), a]))
  const freq = new Map<string, number>()
  function axes(x: Seed) {
    return ['d' + x.d, 'k' + x.k, 'i' + x.i]
  }
  function bump(x: Seed) {
    for (const a of axes(x)) freq.set(a, (freq.get(a) ?? 0) + 1)
  }
  const allowed = new Set(candidates.map(identity))
  for (const a of log) if (allowed.has(identity(a))) bump(a)
  const now = Date.now()
  const buckets: Seed[][] = [[], [], [], [], []]
  for (const q of mix(candidates)) {
    const a = recent.get(identity(q))
    buckets[a && status(a) === 3 && a.at > now ? 4 : Math.min(3, status(a))].push(q)
  }
  const deck: Seed[] = []
  if (!candidates.length) return deck
  const remaining = buckets.map((a) => a.slice())
  for (let j = 0; j < size; j++) {
    if (remaining.every((a) => !a.length)) buckets.forEach((a, i) => (remaining[i] = a.slice()))
    const target = [0, 1, 0, 2, 3, 0, 1, 0, 2, 3, 0, 1, 0, 2, 1, 0, 1, 0, 2, 3][j % 20]
    const group = [target, 0, 1, 2, 3, 4].map((i) => remaining[i]).find((a) => a.length)!
    let best = Infinity,
      idx = 0
    group.forEach((q, i) => {
      const a = recent.get(identity(q))
      const cost =
        axes(q).reduce((sum, x) => sum + (freq.get(x) ?? 0), 0) + (a && a.at > now ? 1e6 : 0)
      if (cost < best) {
        best = cost
        idx = i
      }
    })
    const [next] = group.splice(idx, 1)
    deck.push(next)
    bump(next)
  }
  return deck
}
export const tips = [
  '两黑左 C，三黑左 F。固定唱名跟音名走，首调把主音唱 do。',
  '字母连起点一起数，半音从下一键数。大三度走 4 键，小三度走 3 键。',
  '点 C，顺时针到 G 是属音，逆时针到 F 是下属音。顺行每格多一升或少一降，遇等音换写先看调号。主音往左 3 个半音可找关系小调。',
  '大调记全全半、全全全半。全音走两键，半音走一键。多利亚可从自然小调升六级得到。',
  '大三从根音走 4 再走 3，小三反过来。叠七音听张力，add 只加标出的音。',
  '看最下面的音。三音在下是第一转位，五音在下是第二转位。连接时先留住相同的键。',
  '把大调音阶写成 1 到 7，再把数字换成音名。m 和 7 等后缀照抄。',
  '台湾数字和弦谱这里用 5(7) 写五级属七，5/7 是五级和弦配七级低音。旋律简谱的数字只代表单音。',
  '原调先换数字，新调再换字母。斜杠两侧都换，和弦性质照抄。',
  '先唱低音，再唱根音。流行循环记起点，二五一听末尾回家的感觉。斜杠出现时两条线可能不同。',
  '主像回家，下属像出门，属催你回来。题中“解决到”后面的音就是目标，从它顺时针走一格加 7。',
  '先哼最低音，再找明亮或偏暗的三音。比较两次播放时只追踪一个变化。',
  '先匀速数一二三四，再在每拍中间加一个“和”。同时响是柱式，轮流响是分解。',
]
