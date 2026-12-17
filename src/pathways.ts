import { catalogue, schedule } from './training'
import { routes, latest, type Attempt, type Seed } from './practice'
import { keys } from './theory'
export type Unit = { name: string; hint: string; t: number; d: number; pattern?: number }
function unit(t: number, d: number, name: string, hint: string, pattern?: number): Unit {
  return { t, d, name, hint, pattern }
}
const base = [
  unit(0, 0, '用黑键定位白键', '从两黑键左侧的 C 出发，找到七个白键。'),
  unit(1, 1, '先数度数，再数半音', '用 C–E 与 C–E♭ 区分大三度和小三度。'),
  unit(2, 2, '从调号找到关系小调', '唱到大调第六级，换一个落点。'),
  unit(3, 2, '在键盘上搭出音阶', '从主音开始，按顺序点出每一个音。'),
  unit(6, 0, '把级数换成和弦', '先找根音，再补上大、小、减的性质。'),
  unit(4, 2, '在屏幕上拼和弦', '找到根音，从三音听明暗，用五音补齐。'),
  unit(5, 1, '认出转位', '先找实际最低音，再判断它在和弦里的位置。'),
  unit(7, 7, '读一小句简谱', '按 1 的位置，把旋律数字变成琴键。'),
  unit(8, 1, '带着低音换调', 'G/B 从 C 调移到 D 调，两个音都要移动。'),
  unit(9, 2, '补全常用进行', '按给定套路找缺失的一格。'),
  unit(10, 4, '读懂一句的结尾', '比较回到主和弦与停在属和弦的感觉。'),
  unit(11, 0, '听辨三和弦', '可选听辨，先对比大三和小三。'),
  unit(12, 3, '点出正拍与反拍', '一拍分两格，只标新起音。', 5),
]
const rhythm = [
  unit(12, 4, '先把拍子数稳', '区分三拍和两大拍，跟着横条数细分。', 11),
  unit(5, 6, '左手找到低音', 'G/B 的左手弹 B，单独读出低音线。', 0),
  unit(12, 3, '让左右手交替起来', '左手一、三拍，右手二、四拍。', 7),
  unit(5, 2, '换和弦时少跳动', '看看相邻手型中哪些音可以停在原键。', 4),
  unit(12, 1, '从柱式变成分解', '观察同时起音与逐个进入的差别。', 3),
  unit(12, 5, '分清延音和休止', '手指留在键上和完全松开时都继续数拍。', 6),
  unit(10, 6, '让属七平稳解决', '三音向上、七音向下，分别找最近的键。', 8),
  unit(10, 5, '让伴奏托住旋律', '优先检查重拍与长音，再尝试更换织体。', 9),
]
const extras = [
  [
    unit(2, 4, '比较同主音大小调', '保持主音不变，改变第三、六、七级。'),
    unit(6, 5, '自然小调顺阶和弦', '小调的第五级也可以是小三和弦。'),
  ],
  [
    unit(7, 6, '从低音谱表读左手', '两点夹住 F3，上加一线是中央 C。'),
    unit(7, 3, '认清数字和弦谱', '数字指根音，后缀给性质，斜线后写低音。'),
    unit(8, 2, '把整段移到新调', '先写级数，保留各和弦的性质和低音。'),
  ],
  [
    unit(6, 4, '顺阶七和弦', '从每一级开始，隔一个音取一个，共取四个。'),
    unit(5, 7, '斜线一定是转位吗', '把低音与和弦内每个音逐一比较。'),
    unit(10, 3, '借用还是副属', '先找目标，再看变化音的去向。'),
  ],
  [
    unit(9, 4, '听辨进行', '先跟低音唱，再留意小和弦出现在哪一拍。'),
    unit(10, 5, '给旋律配和弦', '根据两个重音筛选候选和弦。'),
  ],
]
export const paths = [
  ...routes.map((r, i) => ({
    name: r.name,
    units: [...r.ids.map((t) => base.find((u) => u.t === t)!), ...extras[i]],
  })),
  { name: '双手伴奏入门', units: rhythm },
]
export const audible = (x: Pick<Seed, 't' | 'd' | 'chartMode'>) =>
  x.t === 11 ||
  (x.t === 9 && (x.chartMode != null ? x.chartMode === 6 : x.d === 4)) ||
  (x.t === 12 && x.d === 2)
export function passed(u: Unit, log: Attempt[]) {
  return (
    latest(log.filter((a) => a.t === u.t && a.d === u.d && !a.line)).filter(
      (a) => a.ok && !a.assisted,
    ).length >= 3
  )
}
export function lessonDeck(u: Unit, log: Attempt[], size = 5) {
  const { t, d } = u
  const early: Record<number, number[]> = {
    1: [1, 2, 4, 5, 6, 9],
    3: [0, 1],
    4: [0, 1],
    5: [0, 1],
    11: [0, 1],
  }
  const pool = early[t] && (t !== 5 || d === 1) ? early[t] : undefined
  const all = catalogue(t, { dirs: [d], basic: true, pool })
  const first = all.filter((a) => a.k === 'C')
  const simple = all.filter((a) => ['C', 'G', 'F'].includes(a.k))
  const chosen =
    first.length >= size - 1 && !passed(u, log) ? first : simple.length >= size ? simple : all
  const easyTransfer = simple.filter((a) => !chosen.includes(a))
  const transfer = easyTransfer.length ? easyTransfer : all.filter((a) => !chosen.includes(a))
  return transfer.length && size > 1
    ? [...schedule(chosen, size - 1, log), ...schedule(transfer, 1, log)]
    : schedule(chosen, size, log)
}
export function nextUnit(goal: number, log: Attempt[]) {
  const units = paths[goal].units.filter((u) => !audible(u))
  return units.find((u) => !passed(u, log)) ?? units[Math.floor(log.length / 5) % units.length]
}
export function slashDeck(): Seed[] {
  const line = '1 5/7 6m 4'
  const base = { k: 'C', i: 0, j: 1 }
  return [
    { ...base, t: 5, d: 6, j: 0 },
    { ...base, t: 5, d: 1, line, chartMode: 2 },
    { ...base, t: 6, d: 1, line, chartMode: 4 },
    // j % 7 selects degree V, j % 11 + 1 raises both notes by two semitones.
    { ...base, t: 8, d: 1, j: 67 },
    { ...base, t: 8, d: 2, line, chartMode: 5, j: 2 },
  ]
}
export function cycleDeck(log: Attempt[]) {
  const j = log.filter((a) => a.t === 6 && !a.d).length
  return keys.map((_, i) => ({
    t: 6,
    d: 0,
    k: keys[(i * 7) % 12],
    i: 0,
    j: Math.floor(j / 12) % 7,
  }))
}
