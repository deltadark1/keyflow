import { type Chord, pc, chord, mod } from './theory'
import { compact } from './voice'
import { type Frame } from './playback'
import { Note } from 'tonal'

export function options(c: Chord, open = false) {
  return c.notes.map((_, i) => {
    const notes = compact(c, i, 48).map((x) => x.m)
    if (open && notes.length > 2) notes.push(notes.splice(1, 1)[0] + 12)
    return notes
  })
}
export function motion(a: number[], b: number[]) {
  return b.reduce((n, m, i) => n + Math.abs(m - a[Math.min(i, a.length - 1)]), 0)
}
export function nearest(prev: number[], choices: number[][]) {
  return choices.reduce(
    (best, x, i) => (motion(prev, x) < motion(prev, choices[best]) ? i : best),
    0,
  )
}
export function shapes(cs: Chord[], auto: boolean, open: boolean, picks: Record<number, number>) {
  const result: number[][] = []
  cs.forEach((c, i) => {
    const choices = options(c, open)
    const idx = picks[i] ?? (auto && i ? nearest(result[i - 1], choices) : 0)
    result.push(choices[idx] ?? choices[0])
  })
  return result
}
export const patterns = ['齐奏', '上行', '下行', '往返', '跳跃', '跨八度', '半分解']
export function broken(ns: number[], mode: number): number[][] {
  const [a, b] = ns,
    z = ns.at(-1)!,
    top = z >= a + 12 ? a + 24 : a + 12
  switch (mode) {
    case 1:
      return [...ns, top].map((x) => [x])
    case 2:
      return [top, ...ns.slice().reverse()].map((x) => [x])
    case 3:
      return [...ns, ...ns.slice(1, -1).reverse()].map((x) => [x])
    case 4:
      return [a, z, b, z].map((x) => [x])
    case 5: {
      const octave = top - a
      return [a, z, top, b + octave, z + octave, top + octave].map((x) => [x])
    }
    case 6:
      return [[a], ns.slice(1), [a], ns.slice(1)]
    default:
      return [ns]
  }
}
export function sequence(
  cs: Chord[],
  voicings: number[][],
  mode: number,
  version = '',
  only?: number,
): Frame[] {
  return cs.flatMap((c, index) => {
    if (only != null && index !== only) return []
    const shape = voicings[index]
    return broken(shape, mode).map((notes, part) => ({
      chord: c,
      index,
      shape,
      part,
      version,
      notes: part ? notes : [36 + pc(c.bass), ...notes],
    }))
  })
}
export function changeColor(c: Chord, q: string, k: string) {
  return chord(c.root + q + (c.slash ? '/' + c.bass : ''), k)
}
export function colorInfo(c: Chord, q: string, k: string) {
  const x = changeColor(c, q, k)
  const added = x.notes.filter((n) => !c.notes.some((y) => pc(y) === pc(n)))
  const removed = c.notes.filter((n) => !x.notes.some((y) => pc(y) === pc(n)))
  const dominant = x.semis.includes(4) && x.semis.includes(10)
  const minor = x.semis.includes(3)
  const change =
    minor !== c.semis.includes(3) || dominant !== (c.semis.includes(4) && c.semis.includes(10))
  const group = change
    ? '功能可能改变'
    : /[#b]|dim|aug|13|11|no/.test(q)
      ? '高级探索'
      : ['', 'm', 'add9', 'madd9', 'm7', 'maj7', '6', 'sus2', 'sus4', 'maj9'].includes(q)
        ? '常用推荐'
        : '其他色彩'
  const tip = q.includes('sus')
    ? '用二或四音替掉三音，制造悬念，试着接回原三和弦。'
    : q.includes('dim') || q.includes('b5')
      ? '降五音收紧距离，常作经过，听下一拍能否平稳落下。'
      : q.includes('#5') || q === 'aug'
        ? '升五音制造向上推动感，适合短暂过渡。'
        : q.includes('add')
          ? '只加标出的音，保留三音。适合想让长音更开阔、又不想加七音的地方。'
          : /[#b]/.test(q)
            ? '变化音增加半音摩擦，适合在解决之前短用，先核对旋律。'
            : q.includes('13')
              ? '十三音带来六度的暖色，适合句尾铺垫。高声部密集时可省五音。'
              : q.includes('11')
                ? '十一音有悬浮感，和大三音相邻时较紧，试着错开音区。'
                : q.includes('9')
                  ? '九音让上方更通透，适合延长和弦。听七音与九音的距离。'
                  : dominant
                    ? '大三和弦加小七，张力增强，试接根音向下五度的和弦。'
                    : q.includes('6')
                      ? '六音让长音更温暖，可在结尾代替单纯三和弦。'
                      : x.semis.includes(11)
                        ? '大七音离上方根音半音，细腻又略紧，适合轻柔铺底。'
                        : q === 'm7'
                          ? '小七音让小三和弦更柔和，可放在二五一开头。'
                          : minor
                            ? '小三音让色彩偏暗，检查旋律有没有冲突的大三音。'
                            : '对比基础骨架，听三音是否保留，省音时用旋律补足。'
  return { x, added, removed, group, tip }
}
export function common(a: Chord, b: Chord) {
  return a.notes.filter((n) => b.notes.some((y) => pc(y) === pc(n)))
}
export function link(a: Chord, b: Chord) {
  if (mod(pc(b.root) - pc(a.root)) === 2) return Note.transpose(a.root, '1A') + 'dim7 作半音经过'
  return Note.transpose(b.root, '5P') + '7 引向 ' + b.name
}
// Retain the user's separators and bar lines when editing individual tokens.
export function edit(input: string, pos: number, op: string, value = '') {
  const parts = input.split(/([\s|、→—–]+|[,，](?![#b♯♭]))/)
  const idx = parts.flatMap((s, i) => (i % 2 || !s ? [] : [i]))
  const i = idx[pos]
  if (op === '追加' || i === undefined) return (input.trim() + ' ' + value).trim()
  if (op === '插入') parts[i] = value + ' ' + parts[i]
  if (op === '替换') parts[i] = value
  if (op === '删除') parts.splice(i, 1)
  if (op === '左移' || op === '右移') {
    const j = idx[pos + (op === '左移' ? -1 : 1)]
    if (j != null) [parts[i], parts[j]] = [parts[j], parts[i]]
  }
  return parts
    .join('')
    .trim()
    .replace(/^[|,，、→—–\s]+|[|,，、→—–\s]+$/g, '')
}
