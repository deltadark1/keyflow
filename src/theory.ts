import { Note, Interval } from 'tonal'
export const keys = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
export const pc = (n: string) => Note.chroma(n)!
export const mod = (n: number) => ((n % 12) + 12) % 12
export const scale = (k: string) =>
  '1P 2M 3M 4P 5P 6M 7M'.split(' ').map((i) => Note.transpose(k, i))
export const degrees = ['1', '2m', '3m', '4', '5', '6m', '7dim']
export const qualities: Record<string, string> = {
  '': '3M 5P',
  m: '3m 5P',
  dim: '3m 5d',
  aug: '3M 5A',
  sus2: '2M 5P',
  sus4: '4P 5P',
  '7': '3M 5P 7m',
  maj7: '3M 5P 7M',
  m7: '3m 5P 7m',
  dim7: '3m 5d 7d',
  m7b5: '3m 5d 7m',
  '6': '3M 5P 6M',
  m6: '3m 5P 6M',
  '9': '3M 5P 7m 9M',
  maj9: '3M 5P 7M 9M',
  m9: '3m 5P 7m 9M',
  add9: '3M 5P 9M',
  madd9: '3m 5P 9M',
  '7sus4': '4P 5P 7m',
  add11: '3M 5P 11P',
  madd11: '3m 5P 11P',
  '69': '3M 5P 6M 9M',
  m69: '3m 5P 6M 9M',
  mMaj7: '3m 5P 7M',
  '9sus4': '4P 5P 7m 9M',
  '11': '3M 5P 7m 9M 11P',
  m11: '3m 5P 7m 9M 11P',
  maj11: '3M 5P 7M 9M 11P',
  'maj9#11': '3M 5P 7M 9M 11A',
  '13': '3M 5P 7m 9M 11P 13M',
  m13: '3m 5P 7m 9M 11P 13M',
  maj13: '3M 5P 7M 9M 11P 13M',
  '13sus4': '4P 5P 7m 9M 13M',
  '7b9': '3M 5P 7m 9m',
  '7#9': '3M 5P 7m 9A',
  '7b5': '3M 5d 7m',
  '7#5': '3M 5A 7m',
  '7#11': '3M 5P 7m 11A',
  '7b13': '3M 5P 7m 13m',
  '13#11': '3M 5P 7m 9M 11A 13M',
}
const letters = 'CDEFGAB'
function pitch(x: string, k: string) {
  const s = scale(k)
  if (/^[A-G][#b]?$/.test(x)) {
    const idx = (letters.indexOf(x[0]) - letters.indexOf(k[0]) + 7) % 7
    const d = mod(pc(x) - pc(s[idx]) + 6) - 6
    return { n: x, d: (d < 0 ? 'b' : '#').repeat(Math.abs(d)) + (idx + 1) }
  }
  if (!/^(bb|##|b|#)?[1-7]$/.test(x)) throw Error('无法识别音名 ' + x)
  const base = s[Number(x.slice(-1)) - 1]
  return {
    n: [...x.slice(0, -1)].reduce((n, a) => Note.transpose(n, a === 'b' ? '-1A' : '1A'), base),
    d: x,
  }
}
export function chord(token: string, k: string) {
  const m = token.match(/^([A-G][#b]?|(?:bb|##|#|b)?[1-7])([^/]*)(?:\/(.+))?$/)
  if (!m) throw Error('无法识别 ' + token + '，请用 E、C#m 或 6m 等写法')
  const root = pitch(m[1], k),
    bass = m[3] ? pitch(m[3], k) : root
  const q = m[2] === '°' ? 'dim' : m[2] === 'sus' ? 'sus4' : m[2]
  if (!Object.hasOwn(qualities, q)) throw Error('暂不支持和弦 ' + token)
  const intervals = ('1P ' + qualities[q]).split(' ')
  const notes = intervals.map((i) => Note.transpose(root.n, i))
  const semis = intervals.map((i) => Interval.semitones(i)!)
  const name = root.n + q + (m[3] ? '/' + bass.n : '')
  const degree = root.d + q + (m[3] ? '/' + bass.d : '')
  return { root: root.n, q, bass: bass.n, name, degree, notes, semis, base: root.d, slash: !!m[3] }
}
export type Chord = ReturnType<typeof chord>
export function parse(input: string, k: string) {
  const tokens = input
    .trim()
    .replaceAll('♯', '#')
    .replaceAll('♭', 'b')
    .split(/[\s,，|、→—–\-]+/)
    .filter(Boolean)
  if (!tokens.length || tokens.length > 64) throw Error('请输入 1 到 64 个和弦')
  return tokens.map((t) => chord(t, k))
}
export function color(c: Chord, mode: string, k: string) {
  let q = c.q
  if (q === '' || q === 'm') {
    if (mode === 'add') q += 'add9'
    if (mode === 'sus') q = 'sus4'
    if (mode === 'seven') q = q ? 'm7' : c.base === '5' ? '7' : 'maj7'
  }
  return chord(c.base + q + (c.slash ? '/' + c.degree.split('/')[1] : ''), k)
}
export function analyze(c: Chord, k: string) {
  const out = c.notes.filter((n) => !scale(k).includes(n))
  const family = ['主', '下属', '主的延伸', '下属', '属', '主的延伸', '属'][Number(c.base) - 1]
  return out.length
    ? '调外音 ' + out.join('、') + '，请核对旋律'
    : family
      ? family + '功能倾向'
      : '核对低音'
}
export function label(m: number, n: string) {
  const natural = 'C D EF G A B'.indexOf(n[0])
  const offset = [...n.slice(1)].reduce((a, x) => a + (x === '#' ? 1 : -1), 0)
  return n + ((m - natural - offset) / 12 - 1)
}
