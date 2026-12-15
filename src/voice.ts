import { type Chord, pc, mod, label } from './theory'
export type Tone = { m: number; n: string }
export const voices = ['就近连接', '原位', '第一转位', '第二转位', '高音区连接']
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
  return cs.map((c) => {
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
    const right =
      v > 0 && v < 4
        ? shape(c, v - 1, 60)
        : candidates
            .filter((a) => a[0].m >= (v === 4 ? 64 : 55) && a.at(-1)!.m <= (v === 4 ? 86 : 76))
            .sort((a, b) => cost(a) - cost(b))[0]
    const low = 36 + pc(c.bass)
    const common = right.filter((x) => last.some((y) => y.m === x.m)).map((x) => x.n)
    last = right
    return { right, left: [{ m: low, n: label(low, c.bass) }], common }
  })
}
