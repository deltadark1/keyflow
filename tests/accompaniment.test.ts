import test from 'node:test'
import assert from 'node:assert/strict'
import { Note } from 'tonal'
import { lessons, arrangeStudy, pulse, styleStart } from '../src/accompaniment'
import { parseSheet, progressions } from '../src/library'
import { keys, pc, mod } from '../src/theory'
import { groove } from '../src/atlas'
import { styles } from '../src/styles'

test('双手练习覆盖所有配套进行的十二调、独立低音、音名与小节边界', () => {
  assert.equal(lessons.length, 20)
  for (const [id, l] of lessons.entries())
    for (const k of keys) {
      const bars = arrangeStudy(parseSheet(l.line, k), id)
      for (const { c, events, steps } of bars) {
        const describe = l.name + k + c.name
        assert.equal(steps.length, l.division * l.beats, describe)
        const left = events.filter((e) => e.hand === 'L'),
          right = events.filter((e) => e.hand === 'R')
        assert.equal(mod(left[0].m), pc(c.bass), describe)
        assert.ok(Math.max(...left.map((e) => e.m)) < Math.min(...right.map((e) => e.m)), describe)
        for (const e of events) {
          assert.equal(Note.midi(e.n), e.m, describe + ' ' + e.n)
          assert.ok(e.at >= 0 && e.len > 0 && e.at + e.len <= steps.length, describe)
          assert.ok(
            [...c.notes, ...(e.hand === 'L' ? [c.bass] : [])].map(pc).includes(mod(e.m)),
            describe,
          )
        }
      }
    }
})
test('切分跨第三拍、琶音累积、左手八度、三拍与六八拍分组', () => {
  const c = parseSheet('C G/B', 'C')
  const hits = (id: number, h: string) =>
    arrangeStudy(c, id)[0].steps.flatMap((s) => (s.start.some((e) => e.hand === h) ? [s.at] : []))
  assert.deepEqual(hits(6, 'R'), [0, 3, 6])
  assert.equal(arrangeStudy(c, 6)[0].steps[4].active.filter((e) => e.hand === 'R').length, 3)
  assert.deepEqual(
    arrangeStudy(c, 8)[0].steps.map((s) => s.active.length),
    [2, 3, 4, 4, 4, 4, 4, 4],
  )
  assert.deepEqual(
    arrangeStudy(c, 9)[0]
      .events.filter((e) => e.hand === 'L')
      .map((e) => e.n),
    ['C2', 'G2', 'C3', 'G2'],
  )
  assert.deepEqual(hits(11, 'R'), [2, 4])
  assert.deepEqual(hits(12, 'L'), [0, 3])
  assert.equal(pulse(12, 3), '4')
  assert.equal(pulse(15, 3), '1a')
  assert.equal(pulse(6, 3), '2&')
  assert.throws(() => arrangeStudy(c, 0, 0, { 1: 11 }))
})
test('风格和弦与字典落点一致，逐小节编配不改变其他小节或和弦', () => {
  for (const [i, style] of styles.entries()) {
    const bars = arrangeStudy(parseSheet(lessons[styleStart + i].line, 'C'), styleStart + i)
    assert.equal(bars.map((x) => x.c.name).join(' '), style[2])
    assert.deepEqual(
      bars.flatMap((b) => b.steps.map((s) => s.start.some((e) => e.hand === 'R'))),
      groove(i).map((x) => x.notes.length > x.low.length),
    )
  }
  for (const p of progressions) {
    const cs = parseSheet(p.line, 'C')
    const rows = arrangeStudy(cs, 0, 0, { 1: 3 })
    assert.deepEqual(rows[0], arrangeStudy(cs, 0)[0])
    assert.equal(rows[1].pattern, 3)
    assert.deepEqual(
      rows.map((b) => b.c),
      cs,
    )
  }
})
