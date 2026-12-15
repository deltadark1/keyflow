import { type Chord } from './theory'
import { type Tone, arrange } from './voice'
export const patterns = [
  [
    '长音柱式',
    '抒情主歌',
    '右手在第一拍同时落下，保持四拍。',
    '让歌声在长音上方移动。换和弦前先松踏板，避免低音混浊。',
  ],
  [
    '四分柱式',
    '流行摇滚副歌',
    '右手每拍齐奏一次，第二、四拍稍突出。',
    '跟军鼓一起发力。手腕回弹，别用腕力一直向下压。',
  ],
  [
    '八分律动',
    '摇滚推进段',
    '右手每拍分两次，正拍重、后半拍轻。',
    '先跟踩镲练轻重。吉他扫弦很密时改回四分。',
  ],
  [
    '分解和弦',
    '抒情前奏',
    '右手按低、中、高、中往返，八分音符均分。',
    '保留手型，用指尖交接，不要每个音都踩踏板。扩展和弦依次扫过各音。',
  ],
  [
    '半分解',
    '自弹自唱',
    '右手在低音和上方一组音之间交替，每拍一次。',
    '低音轻一点，让上方音成对落下。别压住歌词开头。',
  ],
  [
    '反拍短奏',
    '雷鬼、轻快段落',
    '只在每拍的后半拍短奏，正拍留空。',
    '嘴里数一和二和，只在“和”上按下。先跟节拍器，避免抢拍。',
  ],
  [
    '切分和弦',
    '放克、节奏布鲁斯',
    '右手落在第一拍、第二拍后半和第四拍。',
    '第二次落键跨过第三拍，心里保持正拍。和吉他交错，避免一起塞满。',
  ],
  [
    '低音与和弦交替',
    '民谣、轻摇摆',
    '左手一、三拍，右手二、四拍整组回答。',
    '双手各占一拍，低音轻短。有贝斯时只保留回答。',
  ],
  [
    '上行琶音',
    '间奏、尾奏',
    '右手从低到高逐个加入，保持到小节末。',
    '先抓整组，再逐指加入。换和弦同时放开旧音。',
  ],
]
export const timbres = ['钢琴', '电钢琴', '风琴', '柔和铺底']
export type Event = Tone & { at: number; len: number; hand: 'L' | 'R'; gain: number }
export function generate(cs: Chord[], pattern: number, voice: number, hands: string) {
  const shapes = arrange(cs, voice)
  const events: Event[] = []
  shapes.forEach(({ right: r, left: l }, i) => {
    function add(hand: 'L' | 'R', tones: Tone[], t: number, len: number, gain = 1) {
      if (hands === 'both' || hands === hand)
        tones.forEach((x) => events.push({ ...x, at: i * 8 + t, len, hand, gain }))
    }
    const hit = (t: number, len: number, notes = r, g = 1) => add('R', notes, t, len, g)
    if (pattern === 7) {
      add('L', l, 0, 2)
      add('L', l, 4, 2)
    } else add('L', l, 0, 8, 0.86)
    switch (pattern) {
      case 0:
        hit(0, 8)
        break
      case 1:
        for (let t = 0; t < 8; t += 2) hit(t, 2, r, t % 4 ? 1 : 0.78)
        break
      case 2:
        for (let t = 0; t < 8; t++) hit(t, 1, r, t % 2 ? 0.55 : 1)
        break
      case 3:
        for (let t = 0; t < 8; t++) {
          const period = 2 * r.length - 2
          hit(t, 1, [r[Math.min(t % period, period - (t % period))]])
        }
        break
      case 4:
        for (let t = 0; t < 8; t += 2) hit(t, 2, t % 4 ? r.slice(1) : r.slice(0, 1))
        break
      case 5:
        for (let t = 1; t < 8; t += 2) hit(t, 1)
        break
      case 6:
        hit(0, 2)
        hit(3, 2)
        hit(6, 1)
        break
      case 7:
        hit(2, 2)
        hit(6, 2)
        break
      case 8:
        r.forEach((x, t) => hit(t, 8 - t, [x]))
        break
    }
  })
  return { events: events.sort((a, b) => a.at - b.at), shapes }
}
