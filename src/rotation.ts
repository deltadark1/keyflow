import { Note, Interval } from 'tonal'
import { additions, chord, degrees, keys, qualities, pc } from './theory'
import { compact } from './voice'
import type { Question } from './store'

// 先安排常见流行手型，再进入爵士张力音。所有类型可直接选练。
export const families = [
  '',
  'm',
  'sus2',
  'sus4',
  'add9',
  'madd9',
  '7',
  'maj7',
  'm7',
  'dim',
  'aug',
  '6',
  'm6',
  '7sus4',
  'm7b5',
  'dim7',
  '9',
  'maj9',
  'm9',
  'm11',
  '13',
  '69',
  'm69',
  'add11',
  'madd11',
  '9sus4',
  '11',
  'maj11',
  'maj9#11',
  'maj13',
  'm13',
  '13sus4',
  'mMaj7',
  '7b9',
  '7#9',
  '7b5',
  '7#5',
  '7#11',
  '7b13',
  '13#11',
]
const names = [
  '大三',
  '小三',
  '挂二',
  '挂四',
  '加九',
  '小三加九',
  '属七',
  '大七',
  '小七',
  '减三',
  '增三',
  '大六',
  '小六',
  '属七挂四',
  '半减七',
  '减七',
  '属九',
  '大九',
  '小九',
  '小十一',
  '属十三',
  '六九',
  '小六九',
  '加十一',
  '小三加十一',
  '属九挂四',
  '属十一',
  '大十一',
  '大九升十一',
  '大十三',
  '小十三',
  '属十三挂四',
  '小大七',
  '属七降九',
  '属七升九',
  '属七降五',
  '属七升五',
  '属七升十一',
  '属七降十三',
  '属十三升十一',
]
for (const [q, [, n]] of Object.entries(additions)) {
  families.push(q)
  names.push(n)
}
export const familyLabels = families.map((q, i) => names[i] + ' · C' + q)
export const scales = [
  ['自然大调（伊奥尼亚）', '1P 2M 3M 4P 5P 6M 7M', '用 1、3、5 落在主和弦上。'],
  [
    '自然小调（爱奥利亚）',
    '1P 2M 3m 4P 5P 6m 7m',
    '在小调主和弦上听降三级，留意属和弦是否升高七级。',
  ],
  ['大调五声', '1P 2M 3M 5P 6M', '用 3、2、1 回答一句主唱。'],
  ['小调五声', '1P 3m 4P 5P 7m', '在摇滚小调伴奏中用两个音做短句。'],
  ['小调布鲁斯', '1P 3m 4P 5d 5P 7m', '降五级先作经过音，听它走向五级的效果。'],
  ['和声小调', '1P 2M 3m 4P 5P 6m 7M', '唱出导音到主音，听小调属七回主。'],
  ['爵士旋律小调', '1P 2M 3m 4P 5P 6M 7M', '上下行同形，试在小大七和弦上落到七音。'],
  ['多利亚', '1P 2M 3m 4P 5P 6M 7m', '在小七和弦上比较大六度与小六度。'],
  ['弗里几亚', '1P 2m 3m 4P 5P 6m 7m', '先保留主音，再听降二级的张力。'],
  ['利底亚', '1P 2M 3M 4A 5P 6M 7M', '在大七和弦上短暂突出升四级。'],
  ['混合利底亚', '1P 2M 3M 4P 5P 6M 7m', '在属七和弦上对照三音和降七级。'],
  ['洛克里亚', '1P 2m 3m 4P 5d 6m 7m', '用于半减七的练习，注意降五级。'],
  ['利底亚属音阶', '1P 2M 3M 4A 5P 6M 7m', '比较升十一音和属七的降七音。'],
  ['变化属音阶', '1P 2m 2A 3M 5d 6m 7m', '按属和弦功能拼写。挑一个变化音，向下个和弦音解决。'],
  ['全音音阶', '1P 2M 3M 4A 5A 7m', '在增五属和弦上比较升五音与三音。'],
  ['半全减音阶', '1P 2m 2A 3M 4A 5P 6M 7m', '用于属七降九，选一个紧张音解决。'],
  ['全半减音阶', '1P 2M 3m 4P 5d 6m 6M 7M', '在减七和弦上隔一个音取一个音。'],
  ['和声大调', '1P 2M 3M 4P 5P 6m 7M', '大调降低六级，比较 IV 与 iv。'],
  ['旋律大调（混合利底亚降六）', '1P 2M 3M 4P 5P 6m 7m', '大调下行降六、降七的音列。'],
  ['大调布鲁斯', '1P 2M 3m 3M 5P 6M', '小三度滑向大三度。'],
  ['多利亚降二', '1P 2m 3m 4P 5P 6M 7m', '旋律小调第二调式，比较降二与大六。'],
  ['利底亚增', '1P 2M 3M 4A 5A 6M 7M', '大七升五上听升四与升五。'],
  ['洛克里亚自然二', '1P 2M 3m 4P 5d 6m 7m', '半减七上可取大九度。'],
  ['弗里几亚属', '1P 2m 3M 4P 5P 6m 7m', '和声小调第五调式，降二接大三。'],
  ['多利亚升四', '1P 2M 3m 4A 5P 6M 7m', '和声小调第四调式，突出升四。'],
  ['洛克里亚自然六', '1P 2m 3m 4P 5d 6M 7m', '和声小调第二调式，注意大六度。'],
  ['伊奥尼亚增', '1P 2M 3M 4P 5A 6M 7M', '和声小调第三调式，大调升五。'],
  ['利底亚升二', '1P 2A 3M 4A 5P 6M 7M', '和声小调第六调式，听升二升四。'],
  ['超洛克里亚重降七', '1P 2m 3m 4d 5d 6m 7d', '和声小调第七调式，以减七为骨架。'],
] as const
export function scaleTones(k: string, idx: number) {
  return (scales[idx][1] + ' 8P')
    .split(' ')
    .map((i) => ({ m: 48 + pc(k) + Interval.semitones(i)!, n: Note.transpose(k, i) }))
}
export function positions(q: string) {
  return qualities[q]
    .split(' ')
    .concat('1P')
    .map((_, i) =>
      i === 0
        ? '原位'
        : qualities[q].includes('9') || qualities[q].includes('11') || qualities[q].includes('13')
          ? '第 ' + (i + 1) + ' 个构成音在低音'
          : '第 ' + i + ' 转位',
    )
}
export function drillTones(q: Question) {
  if (q.scaleId != null) return scaleTones(q.k, q.scaleId)
  if (q.inv != null) return compact(chord(q.d, q.k), q.inv)
  return null
}
export function correctKeys(q: Question, picked: number[], target: number[]) {
  if (q.scaleId != null)
    return picked.length === target.length && picked.every((m, i) => m === target[i])
  return (
    picked.length === target.length &&
    new Set(picked).size === target.length &&
    picked.every((m) => target.includes(m))
  )
}
export function rotation(round: number): Question[] {
  const quality = families[round % families.length]
  const block = Math.floor(round / families.length)
  return [
    ...keys.map((k, i) => ({ k, kind: 'key', d: degrees[(i + round) % 7] })),
    ...keys.map((k, i) => ({
      k,
      kind: Math.floor(round / 7) % 2 ? 'reverse' : 'degree',
      d: degrees[(i + round + 3) % 7],
    })),
    ...keys.map((k, i) => ({
      k,
      kind: 'voicing',
      d: '1' + quality,
      inv: (block + i) % positions(quality).length,
    })),
  ]
}
export function labelOf(q: Question) {
  if (q.scaleId != null) return scales[q.scaleId][0]
  if (q.inv != null) return chord(q.d, q.k).name + ' · ' + positions(chord(q.d, q.k).q)[q.inv]
  return q.d
}
