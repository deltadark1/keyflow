import { generate, patterns, type Event } from './patterns'
import { styles } from './styles'
import { label, mod, pc, type Chord } from './theory'
import { parseSheet } from './library'
import { arrange, type Tone } from './voice'

const pop = '1 5/7 6m 4'
const studies = [
  [
    '左手低音与上方音',
    '叙事主歌',
    '左手每拍弹一个音，用低音、上方和弦音、高八度、上方和弦音往返。右手首拍铺长和弦。',
    '先用左手 5、2、1、2 指试弹 C、G、上方 C、G。够不到就轻移手腕，不要硬撑。',
    '1 6m 4 5',
  ],
  [
    '左手八分分解',
    '抒情副歌',
    '左手把四个音压进两拍，反复两遍。右手在一、三拍落下，给左手做参照。',
    '先让左手匀速走，右手跟每组第一个音一起落下。八度跳进前先看落点。',
    '1 3m 4 5',
  ],
  [
    '圆舞曲 · 低音与双击',
    '圆舞曲伴奏',
    '数一二三。左手第一拍落低音，右手在二、三拍各弹一次，第三拍后立刻准备换和弦。',
    '第一拍稳，后两拍轻。别把第三拍拖成下一小节的重拍。',
    '1 4 57 1',
  ],
  [
    '六八拍 · 分解起伏',
    '抒情慢歌',
    '数一二三、四五六。左手落在一和四，右手每组三音由低到高，感受两个大拍。',
    '先只跟节拍器摇两下，再把每下分成三格。多音和弦选取低、中、高三个位置。',
    '1 5 6m 4',
  ],
] as const
const challenges = [
  '先在第一小节数一和二和三和四和，第二小节换一组落点，听右手怎样绕开左手的正拍。',
  '先只敲从每拍第一格到第三格的长短距离，再加和弦。别把每拍第二格也填上。',
  '把每拍念作 1 e & a，先只弹右手。短音后立即放松，空格不补音。',
  '让低音先稳住。听右手晚半拍进入和正拍进入的差别，留出人声呼吸的位置。',
  '先让低音稳住，再练右手和弦的问答。换到斜线和弦时只动需要改变的手指。',
  '右手一拍一击，二、四拍稍重。对照长音柱式，听同一段进行怎样从主歌走向副歌。',
  '右手按三连音第一、三格长短交替。先对一个属七和弦练稳，再换到下一个。',
]
export const styleStart = patterns.length + studies.length
export const lessons = [
  ...[...patterns, ...studies].map(([name, use, how, tip], i) => ({
    name,
    use,
    how,
    tip,
    line:
      i < patterns.length
        ? [
            pop,
            '1 4 5 1',
            '1 5 6m 4',
            pop,
            '1 6m 2m 5',
            '1m b7 b6 b7',
            '2m7 57 1maj7 6m7',
            pop,
            '1 6m7 2m7 57',
          ][i]
        : studies[i - patterns.length][4],
    beats: i === 11 ? 3 : i === 12 ? 2 : 4,
    division: i === 12 ? 3 : 2,
    group: i >= 11 ? '不同拍子' : [3, 4, 8, 9, 10].includes(i) ? '分解与琶音' : '柱式与节奏',
  })),
  ...styles.map(([name, , line, how, division], i) => ({
    name,
    how: [
      '在第一、三拍稳住低音，上方和弦分两个小节交替切分。先单听低音，再加入右手。',
      how,
      how,
      '让右手与低音稍微错开。第一小节对齐正拍起步，第二小节从后半拍进入。',
      '在配套和弦里，前三小节左手保持同一低音，右手换和弦。试着给人声留出应答的空隙。',
      '左手在第一、三拍落下，右手每拍齐奏。配套进行前三小节的低音逐步下行。',
      '配套进行选取四个属七和弦练习。用三连音细分听长短律动。',
    ][i],
    tip: challenges[i],
    use: '风格练习',
    line: parseSheet(line, 'C')
      .map((c) => c.degree)
      .join(' '),
    beats: 4,
    division,
    group: '风格伴奏',
  })),
]
export const meter = (id: number) => (id === 12 ? '6/8' : id === 11 ? '3/4' : '4/4')
export function pulse(id: number, at: number) {
  const d = lessons[id].division
  if (id === 12) return String(at + 1)
  return (
    String(1 + Math.floor(at / d)) +
    (d === 2 ? ['', '&'] : d === 3 ? ['', '中', '末'] : ['', 'e', '&', 'a'])[at % d]
  )
}
// Write all durations in subdivisions so the score, keyboard and audio share one clock.
export function arrangeStudy(
  cs: Chord[],
  id: number,
  voice = 0,
  overrides: Record<number, number> = {},
) {
  const { division, beats } = lessons[id]
  const size = division * beats
  const shapes = arrange(cs, voice)
  const bank = new Map<number, Event[]>()
  return cs.map((c, i) => {
    const pattern = overrides[i] ?? id
    const spec = lessons[pattern]
    if (spec.beats !== beats || spec.division !== division) throw Error('拍子或细分不同')
    const { left, right } = shapes[i]
    const events: Event[] = []
    const add = (hand: 'L' | 'R', tones: Tone[], at: number, len: number, gain = 1) => {
      for (const tone of tones) events.push({ ...tone, hand, at, len, gain })
    }
    const bass = left[0]
    const above = c.notes
      .map((n) => ({ n, delta: mod(pc(n) - bass.m) }))
      .filter((x) => x.delta > 0)
      .sort((a, b) => Math.abs(a.delta - 7) - Math.abs(b.delta - 7))[0]
    const up = (n: number, pitch: string) => ({ m: bass.m + n, n: label(bass.m + n, pitch) })
    const middle = up(above.delta, above.n)
    if (pattern < patterns.length) {
      if (!bank.has(pattern)) bank.set(pattern, generate(cs, pattern, voice, 'both').events)
      for (const e of bank.get(pattern)!)
        if (Math.floor(e.at / 8) === i)
          events.push({ ...e, at: e.at % 8, len: pattern === 5 ? 0.55 : e.len })
    } else if (pattern === 9 || pattern === 10) {
      const line = [bass, middle, up(12, c.bass), middle]
      const step = pattern === 9 ? 2 : 1
      for (let j = 0; j < 8; j += step) add('L', [line[(j / step) % 4]], j, step, 0.84)
      for (let j = 0; j < 8; j += 4 * step) add('R', right, j, 4 * step)
    } else if (pattern === 11) {
      add('L', left, 0, 2)
      for (const j of [2, 4]) add('R', right, j, 1.4, 0.75)
    } else if (pattern === 12) {
      for (const j of [0, 3]) {
        add('L', left, j, 3)
        const trio = [
          right[0],
          right[Math.floor(right.length / 2)],
          right.length === 2
            ? { m: right[0].m + 12, n: label(right[0].m + 12, right[0].n.replace(/\d+$/, '')) }
            : right.at(-1)!,
        ]
        trio.forEach((note, k) => add('R', [note], j + k, 1, k ? 0.72 : 1))
      }
    } else {
      const style = pattern - styleStart
      const hits = styles[style][i % 2 ? 6 : 5].split('').map((s) => parseInt(s, 16))
      add('L', left, 0, division * 1.6)
      add('L', style === 0 && !c.slash ? [middle] : left, division * 2, division * 1.6)
      hits.forEach((at, h) => {
        const gap = (hits[h + 1] ?? size) - at
        const len = style === 2 ? 0.62 : Math.min(gap, division === 3 ? 2 : division)
        add('R', right, at, len, style === 5 && at % 4 === 2 ? 1.1 : 0.82)
      })
    }
    events.sort((a, b) => a.at - b.at)
    // Leave room above the octave of the bass, including slash bass notes.
    if (Math.max(...events.filter((e) => e.hand === 'L').map((e) => e.m)) >= right[0].m)
      for (const e of events)
        if (e.hand === 'L') {
          e.m -= 12
          e.n = label(e.m, e.n.replace(/\d+$/, ''))
        }
    const steps = Array.from({ length: size }, (_, at) => ({
      at,
      start: events.filter((e) => e.at === at),
      active: events.filter((e) => e.at <= at && e.at + e.len > at),
    }))
    return { pattern, c, steps, events, ...shapes[i] }
  })
}
