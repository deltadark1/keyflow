import test from 'node:test'
import assert from 'node:assert/strict'
import { Note } from 'tonal'
import { bassLabel, chord, pc, mod, keys, analyze } from '../src/theory'
import { families, scaleTones, scales } from '../src/rotation'
import { options, sequence, link } from '../src/explore'
import { roots, parseSheet, numberSymbol, roman } from '../src/library'
import { studySlice, dailyProgress } from '../src/study'
import { chapters } from '../src/guide'
import { styles, groove, searchAtlas } from '../src/atlas'
import { topics } from '../src/practice'
const expected: Record<string, number[]> = {
  '': [4, 7],
  m: [3, 7],
  dim: [3, 6],
  aug: [4, 8],
  sus2: [2, 7],
  sus4: [5, 7],
  5: [7],
  6: [4, 7, 9],
  m6: [3, 7, 9],
  '69': [4, 7, 9, 14],
  m69: [3, 7, 9, 14],
  add9: [4, 7, 14],
  madd9: [3, 7, 14],
  add2: [2, 4, 7],
  madd2: [2, 3, 7],
  add11: [4, 7, 17],
  madd11: [3, 7, 17],
  'add#11': [4, 7, 18],
  7: [4, 7, 10],
  maj7: [4, 7, 11],
  m7: [3, 7, 10],
  mMaj7: [3, 7, 11],
  m7b5: [3, 6, 10],
  dim7: [3, 6, 9],
  '7sus4': [5, 7, 10],
  '7sus2': [2, 7, 10],
  maj7sus4: [5, 7, 11],
  '7no3': [7, 10],
  '7no5': [4, 10],
  maj7no5: [4, 11],
  m7no5: [3, 10],
  'maj7#5': [4, 8, 11],
  maj7b5: [4, 6, 11],
  9: [4, 7, 10, 14],
  m9: [3, 7, 10, 14],
  maj9: [4, 7, 11, 14],
  mMaj9: [3, 7, 11, 14],
  '9sus4': [5, 7, 10, 14],
  11: [4, 7, 10, 14, 17],
  maj11: [4, 7, 11, 14, 17],
  m11: [3, 7, 10, 14, 17],
  13: [4, 7, 10, 14, 17, 21],
  maj13: [4, 7, 11, 14, 17, 21],
  m13: [3, 7, 10, 14, 17, 21],
  '13sus4': [5, 7, 10, 14, 21],
  'maj9#11': [4, 7, 11, 14, 18],
  '13#11': [4, 7, 10, 14, 18, 21],
  '7b9': [4, 7, 10, 13],
  '7#9': [4, 7, 10, 15],
  '7#5': [4, 8, 10],
  '7b5': [4, 6, 10],
  '7#11': [4, 7, 10, 18],
  '7b13': [4, 7, 10, 20],
  'maj7#11': [4, 7, 11, 18],
  m9b5: [3, 6, 10, 14],
  '9b5': [4, 6, 10, 14],
  '9#5': [4, 8, 10, 14],
  '7b5b9': [4, 6, 10, 13],
  '7#5b9': [4, 8, 10, 13],
  '7b5#9': [4, 6, 10, 15],
  '7#5#9': [4, 8, 10, 15],
  '7b9sus4': [5, 7, 10, 13],
  '7b9b13': [4, 10, 13, 20],
  '7#9b13': [4, 10, 15, 20],
  '13b9': [4, 7, 10, 13, 17, 21],
  '9#11': [4, 7, 10, 14, 18],
}
test('全部和弦按独立半音表核对音名、低音、排列、实际播放事件及记谱', () => {
  assert.deepEqual(new Set(Object.keys(expected)), new Set(families))
  for (const k of roots)
    for (const q of families) {
      const c = chord(k + q, k)
      const semis = [0, ...expected[q]]
      assert.deepEqual(c.semis, semis, c.name)
      assert.deepEqual(
        c.notes.map(pc),
        semis.map((m) => mod(pc(k) + m)),
        c.name,
      )
      for (const spelling of [roman(c), numberSymbol(c)])
        assert.equal(parseSheet(spelling, k)[0].name, c.name, spelling)
      for (const open of [false, true])
        for (const [i, shape] of options(c, open).entries()) {
          assert.equal(shape[0] % 12, pc(c.notes[i]))
          assert.deepEqual(new Set(shape.map(mod)), new Set(c.notes.map(pc)))
          const inv = chord(c.name + '/' + c.notes[i], k)
          for (let mode = 0; mode <= 6; mode++) {
            const frames = sequence([inv], [shape], mode)
            assert.equal(frames[0].notes[0], 36 + pc(c.notes[i]))
            assert.ok(
              frames.every((f) =>
                f.notes.every((m) => m >= 0 && m <= 127 && c.notes.map(pc).includes(mod(m))),
              ),
            )
          }
        }
    }
})
test('29 种音阶跨十二调按独立半音序列校验，八度回主音', () => {
  const patterns = [
    '024579b',
    '023578a',
    '02479',
    '0357a',
    '03567a',
    '023578b',
    '023579b',
    '023579a',
    '013578a',
    '024679b',
    '024579a',
    '013568a',
    '024679a',
    '013468a',
    '02468a',
    '0134679a',
    '0235689b',
    '024578b',
    '024578a',
    '023479',
    '013579a',
    '024689b',
    '023568a',
    '014578a',
    '023679a',
    '013569a',
    '024589b',
    '034679b',
    '0134689',
  ]
  assert.equal(scales.length, patterns.length)
  for (const k of keys)
    patterns.forEach((p, i) => {
      const seq = scaleTones(k, i)
      assert.deepEqual(
        seq.map((x) => x.m - 48 - pc(k)),
        [...(p + 'c')].map((x) => parseInt(x, 16)),
        scales[i][0],
      )
      assert.ok(seq.every((x) => pc(x.n) === mod(x.m)))
    })
})
test('实际低音、半音经过和调外音', () => {
  for (const [name, position] of [
    ['G/B', '第一转位'],
    ['C/G', '第二转位'],
    ['G7/F', '第三转位'],
    ['C/D', '非和弦低音'],
    ['Csus4/F', '公式第 2 音在下'],
  ])
    assert.equal(bassLabel(chord(name, 'C')), position)
  assert.match(analyze(chord('C/F#', 'C'), 'C'), /F#/)
  assert.match(link(chord('C', 'C'), chord('D', 'C')), /^C#dim7/)
})
test('手册、自测、搜索和七种风格的逐格发声', () => {
  for (const t of topics.keys()) assert.ok(chapters.filter((x) => x.t === t).length >= 2)
  for (const c of chapters) {
    assert.ok(c.answer && c.wrong && c.answer !== c.wrong && c.tip && c.example, c.title)
    assert.ok(
      c.notes.split(/[ /]/).every((x) => Note.midi(x) != null),
      c.title,
    )
  }
  for (const q of [
    '中古调式',
    'Dorian',
    '多利亚',
    '波萨诺瓦',
    '巴萨诺瓦',
    'Bossa Nova',
    'Shell',
    'Drop 2',
    'G/B',
    'CΔ7',
    '小调二五一',
  ])
    assert.ok(searchAtlas(q).length, q)
  for (const i of styles.keys()) {
    const frames = groove(i)
    assert.equal(frames.length, 16 * styles[i][4])
    assert.ok(
      frames.every((f) => f.notes.every((m) => f.chord!.notes.map(pc).includes(mod(m)))),
      styles[i][0],
    )
  }
})
test('首页与报告不计时，闲置、切后台和长时间挂起不累计', () => {
  for (const p of ['today', 'report', 'topics', 'me'])
    assert.equal(studySlice(p, 1000, 2000, true), 0)
  assert.equal(studySlice('sheet', 1000, 45600, true), 400)
  assert.equal(studySlice('round', 1000, 1000, false), 0)
  assert.equal(studySlice('book', 30000, 1000, true), 0)
  assert.equal(dailyProgress(300, 5, 0, false), 70)
  assert.equal(dailyProgress(300, 5, 2, true), 100)
})
