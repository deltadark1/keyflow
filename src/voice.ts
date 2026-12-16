import { type Chord, pc, mod, label } from './theory'
export type Tone = { m: number; n: string }
export const voices = [
  '就近连接',
  '根音在下',
  '第 2 个构成音在下',
  '第 3 个构成音在下',
  '高音区连接',
  '第 4 个构成音在下',
  '第 5 个构成音在下',
  '第 6 个构成音在下',
  '第 7 个构成音在下',
]
export function availableVoices(min: number) {
  return voices.slice(0, min + 2)
}
// 按叠置次序指定最低音，再把其余音收进一个八度。扩展音仍按原来的音程编号。
export function compact(c: Chord, i: number, minimum = 48) {
  const bass = minimum + mod(pc(c.notes[i]) - minimum)
  return c.notes
    .map((n) => {
      const m = bass + mod(pc(n) - bass)
      return { m, n: label(m, n) }
    })
    .sort((a, b) => a.m - b.m)
}
// 扩展和弦的伴奏省音不改写理论构成。保留根音以便独立演奏。
export function playable(c: Chord) {
  const omit: Record<string, number[]> = {
    '11': [4, 7],
    maj11: [4, 7],
    m11: [7],
    '13': [7, 17],
    maj13: [7, 17],
    m13: [7, 17],
    '13sus4': [7],
    'maj9#11': [7],
    '13#11': [7, 14],
    '13b9': [7, 17],
    '9#11': [7],
  }
  const skipped = omit[c.q] || []
  return {
    ...c,
    notes: c.notes.filter((_, i) => !skipped.includes(c.semis[i])),
    semis: c.semis.filter((s) => !skipped.includes(s)),
  }
}
function shape(c: Chord, i: number, base: number) {
  const start = base + pc(c.root)
  const sorted = c.semis
    .map((s, j) => ({ m: start + mod(s), name: c.notes[j] }))
    .sort((a, b) => a.m - b.m)
  for (let j = 0; j < i; j++) {
    const x = sorted.shift()!
    sorted.push({ ...x, m: x.m + 12 })
  }
  return sorted.map((x) => ({ m: x.m, n: label(x.m, x.name) }))
}
export function arrange(cs: Chord[], v: number) {
  let last: Tone[] = []
  return cs.map((source) => {
    const c = playable(source)
    const candidates = [48, 60, 72].flatMap((b) => c.notes.map((_, i) => shape(c, i, b)))
    const cost = (a: Tone[]) => {
      const lo = a[0].m,
        hi = a.at(-1)!.m
      let score = Math.abs((hi + lo) / 2 - (v === 4 ? 74 : 65)) * 0.8 + Math.max(0, hi - lo - 9) * 3
      if (last.length) {
        score += a.reduce(
          (sum, x, i) =>
            sum +
            Math.abs(x.m - last[Math.min(i, last.length - 1)].m) -
            (last.some((y) => y.m === x.m) ? 2 : 0),
          0,
        )
        score += Math.abs(hi - last.at(-1)!.m) * 0.65
      }
      return score
    }
    const fixed = v === 0 || v === 4 ? -1 : v > 4 ? v - 2 : v - 1
    const right =
      fixed >= 0 && fixed < c.notes.length
        ? compact(c, fixed, 55)
        : candidates
            .filter((a) => a[0].m >= (v === 4 ? 64 : 55) && a.at(-1)!.m <= (v === 4 ? 86 : 76))
            .sort((a, b) => cost(a) - cost(b))[0]
    const low = 36 + pc(c.bass)
    const common = right.filter((x) => last.some((y) => y.m === x.m)).map((x) => x.n)
    last = right
    return {
      right,
      left: [{ m: low, n: label(low, c.bass) }],
      common,
      omitted: source.notes.filter((n) => !c.notes.includes(n)),
    }
  })
}
