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
export const additions: Record<string, [string, string]> = {
  '5': ['5P', '五和弦'],
  'add#11': ['3M 5P 11A', '加升十一'],
  add2: ['2M 3M 5P', '加二'],
  madd2: ['2M 3m 5P', '小加二'],
  'maj7#5': ['3M 5A 7M', '增大七'],
  maj7b5: ['3M 5d 7M', '大七降五'],
  'maj7#11': ['3M 5P 7M 11A', '大七升十一'],
  maj7sus4: ['4P 5P 7M', '大七挂四'],
  '7sus2': ['2M 5P 7m', '属七挂二'],
  '7no3': ['5P 7m', '属七省三'],
  '7no5': ['3M 7m', '属七省五'],
  maj7no5: ['3M 7M', '大七省五'],
  m7no5: ['3m 7m', '小七省五'],
  mMaj9: ['3m 5P 7M 9M', '小大九'],
  m9b5: ['3m 5d 7m 9M', '小九降五'],
  '9b5': ['3M 5d 7m 9M', '属九降五'],
  '9#5': ['3M 5A 7m 9M', '属九升五'],
  '7b5b9': ['3M 5d 7m 9m', '属七降五降九'],
  '7#5b9': ['3M 5A 7m 9m', '属七升五降九'],
  '7b5#9': ['3M 5d 7m 9A', '属七降五升九'],
  '7#5#9': ['3M 5A 7m 9A', '属七升五升九'],
  '7b9sus4': ['4P 5P 7m 9m', '属七降九挂四'],
  '7b9b13': ['3M 7m 9m 13m', '属七降九降十三（省五）'],
  '7#9b13': ['3M 7m 9A 13m', '属七升九降十三（省五）'],
  '13b9': ['3M 5P 7m 9m 11P 13M', '属十三降九'],
  '9#11': ['3M 5P 7m 9M 11A', '属九升十一'],
}
for (const [q, [formula]] of Object.entries(additions)) qualities[q] = formula
export const aliases: Record<string, string> = {
  maj: '',
  M: '',
  min: 'm',
  '-': 'm',
  '+': 'aug',
  '°': 'dim',
  o: 'dim',
  '°7': 'dim7',
  o7: 'dim7',
  sus: 'sus4',
  ø: 'm7b5',
  ø7: 'm7b5',
  Δ: 'maj7',
  '△7': 'maj7',
  Δ7: 'maj7',
  M7: 'maj7',
  min7: 'm7',
  '-7': 'm7',
  mM7: 'mMaj7',
  mΔ7: 'mMaj7',
  M9: 'maj9',
  '+7': '7#5',
  '6/9': '69',
  'm6/9': 'm69',
  '7omit5': '7no5',
  '7omit3': '7no3',
}
const letters = 'CDEFGAB'
function pitch(x: string, k: string) {
  const s = scale(k)
  if (/^[A-G](?:#{1,3}|b{1,3})?$/.test(x)) {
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
  token = token
    .replaceAll('♭', 'b')
    .replaceAll('♯', '#')
    .replace(/[(),]/g, '')
    .replace(/6\/9(?=$|\/)/, '69')
  const m = token.match(/^([A-G](?:#{1,3}|b{1,3})?|(?:bb|##|#|b)?[1-7])([^/]*)(?:\/(.+))?$/)
  if (!m) throw Error('无法识别 ' + token + '，请用 E、C#m 或 6m 等写法')
  const root = pitch(m[1], k),
    bass = m[3] ? pitch(m[3], k) : root
  const q = Object.hasOwn(aliases, m[2]) ? aliases[m[2]] : m[2]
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
  const out = [...new Set([...c.notes, c.bass])].filter((n) => !scale(k).includes(n))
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

export function bassLabels(c: Chord) {
  const standard = [
    '',
    'm',
    'dim',
    'aug',
    '7',
    'maj7',
    'm7',
    'mMaj7',
    'dim7',
    'm7b5',
    'maj7#5',
    'maj7b5',
    '7#5',
    '7b5',
  ].includes(c.q)
  return c.notes.map((n, i) =>
    standard
      ? ['原位', '第一转位', '第二转位', '第三转位'][i]
      : i
        ? '公式第 ' + (i + 1) + ' 音在下'
        : '根音在下',
  )
}
export function bassLabel(c: Chord) {
  const i = c.notes.findIndex((n) => pc(n) === pc(c.bass))
  return bassLabels(c)[i] ?? '非和弦低音'
}
