import test from 'node:test'
import assert from 'node:assert/strict'
import {
  chartModes,
  chartTopics,
  identity,
  question,
  record,
  span,
  type Attempt,
} from '../src/practice'
import { mastery, schedule, catalogue } from '../src/training'
import { chord, pc } from '../src/theory'
import { parseSheet } from '../src/library'
import { families } from '../src/rotation'
import { colorInfo, edit, nearest, options, sequence, shapes } from '../src/explore'

test('五题答对不等于掌握，辅助不升级，同一范围跨轮不重复', () => {
  const list = catalogue(4, { dirs: [0], pool: [0, 1] })
  const log: Attempt[] = []
  for (let i = 0; i < 4; i++) {
    const deck = schedule(list, 5, log)
    for (const q of deck) log.push(record(q, log, '2026-01-01', 900, true, false, Date.now()))
    const report = mastery(4, log)
    assert.equal(report.stable, '0%')
    assert.ok(report.seen < report.total)
    assert.equal(report.seen, log.length)
  }
  assert.equal(new Set(log.map(identity)).size, 20)
  const q = log[0]
  log.push(record(q, log, '2026-01-02', 600, true, false, q.at))
  log.push(record(q, log, '2026-01-05', 600, true, false, log.at(-1)!.at))
  assert.equal(mastery(4, log).counts[4], 1)
  log.push(record(q, log, '2026-01-06', 0, true, false, Date.now(), true))
  assert.equal(mastery(4, log).counts[4], 0)
  assert.equal(mastery(4, log).counts[1], 1)
})
test('各方向按题型使用有效范围，转位锁定和自选调生效', () => {
  const list = catalogue(5, { dirs: [0, 1, 4], pool: [1], k: 'G', position: 2 })
  assert.deepEqual(
    list.map((q) => [q.k, q.j]),
    [
      ['G', 2],
      ['G', 2],
      ['G', 2],
    ],
  )
  assert.equal(question(list[0]).answer, 'D')
  assert.equal(question(list[1]).answer, '第二转位')
  for (const q of catalogue(5, { dirs: [0, 1, 4], k: 'C' })) assert.ok(question(q).answer)
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map((d) => catalogue(12, { dirs: [d] }).length),
    [6, 4, 4, 6, 4, 3],
  )
  assert.equal(catalogue(8, { dirs: [0], k: 'D' }).length, 77)
})
test('E 的属七解法给出目标、逐键路径、组成音', () => {
  const q = question({ t: 10, d: 1, k: 'E', i: 0, j: 0 })
  assert.equal(q.answer, 'B7')
  assert.match(q.why, /E → F → F# → G → G# → A → A# → B/)
  assert.match(q.why, /B、D#、F#、A/)
})
test('读谱八种练习保留指定低音与整段移调，均可提交', () => {
  for (const [chartMode] of chartModes.entries()) {
    for (const j of span(chartMode === 5 ? 12 : 4)) {
      const q = question({
        t: chartTopics[chartMode],
        d: 0,
        k: 'C',
        line: '1 5/7 6m 4',
        j,
        chartMode,
        i: 0,
      })
      assert.ok(q.answer)
      assert.ok(q.target || (q.choices.length > 1 && q.choices.includes(q.answer)))
      if (chartMode === 5 && j === 2) assert.equal(q.answer, 'D A/C# Bm G')
      if (chartMode === 2 && j === 1) assert.equal(q.answer, '第一转位')
      if (chartMode === 6) assert.equal(q.sound?.length, 4)
    }
  }
})
test('编辑保留小节，色彩、分解及就近排列保留独立低音', () => {
  assert.equal(edit('C | G/B Am F', 1, '替换', 'G7/B'), 'C | G7/B Am F')
  assert.equal(edit('C | G/B Am F', 1, '右移'), 'C | Am G/B F')
  const cs = parseSheet('C Am G/B C/D', 'C')
  assert.equal(nearest(options(cs[0])[0], options(cs[1])), 1)
  for (const q of families) assert.equal(colorInfo(cs[2], q, 'C').x.bass, 'B')
  assert.deepEqual(colorInfo(chord('C', 'C'), 'add9', 'C').added, ['D'])
  for (const open of [true, false]) {
    const voices = shapes(cs, true, open, {})
    for (const mode of span(7)) {
      const frames = sequence(cs, voices, mode)
      for (const [i, c] of cs.entries()) {
        const f = frames.find((f) => f.index === i)!
        assert.equal(f.notes[0], 36 + pc(c.bass))
        assert.ok(f.shape?.length)
      }
    }
  }
})
