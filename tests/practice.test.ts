import test from 'node:test'
import assert from 'node:assert/strict'
import { keys, chord, pc } from '../src/theory'
import { families, scales } from '../src/rotation'
import {
  progressions,
  numberSymbol,
  roman,
  parseSheet,
  lookup,
  roots,
  matches,
} from '../src/library'
import { question, scope, topics, record, latest, sameKeys } from '../src/practice'
test('目录去重，全部进行跨十二调及等音调互译', () => {
  assert.equal(new Set(progressions.map((p) => p.line)).size, progressions.length)
  assert.ok(progressions.length >= 50 && families.length >= 65 && scales.length >= 29)
  for (const p of progressions)
    for (const k of roots) {
      const cs = parseSheet(p.line, k)
      assert.ok(matches(cs).includes(p), p.title)
      for (const c of cs) {
        assert.ok(c.notes.every((n) => n && Number.isInteger(pc(n))))
        for (const notation of [numberSymbol(c), numberSymbol(c, true), roman(c), c.name]) {
          assert.equal(parseSheet(notation, k)[0].degree, c.degree, k + ' ' + notation)
        }
      }
    }
})
test('保留斜杠低音、复数解释、等音拼写与常见别名', () => {
  assert.equal(chord(chord('G/B', 'C').degree, 'D').name, 'A/C#')
  assert.equal(chord('F#ø7', 'C').name, 'F#m7b5')
  assert.equal(chord('C6/9', 'C').name, 'C69')
  assert.equal(chord('C7(b9)', 'C').notes.join(), 'C,E,G,Bb,Db')
  assert.equal(chord('C#maj7', 'C').notes.join(), 'C#,E#,G#,B#')
  assert.equal(chord('G#7', 'C').notes.join(), 'G#,B#,D#,F#')
  assert.equal(chord('Bbb', 'C').base, 'bb7')
  assert.equal(chord('F##', 'C').base, '##4')
  const a = lookup([0, 4, 7, 9]).map((c) => c.name)
  assert.ok(a.includes('C6') && a.includes('Am7'))
  assert.throws(() => parseSheet('C | fake', 'C'))
  assert.ok(!sameKeys([0, 0], [0, 4]))
  assert.ok(!sameKeys([4, 0], [0, 4], true))
  assert.ok(sameKeys([4, 0], [0, 4]))
})
test('每一训练方向、每一可选范围均能生成可作答的题', () => {
  let count = 0
  for (const [t, row] of topics.entries())
    for (let d = 0; d < row.length - 2; d++) {
      const num = scope(t, d).length || 14
      for (let i = 0; i < num; i++) {
        const q = question({ t, d, i: i % num, k: roots[i % roots.length], j: i % 7 })
        const msg = JSON.stringify({ t, d, i, q })
        assert.ok(q.answer && !msg.includes('undefined'), msg)
        if (q.target) assert.ok(sameKeys(q.target, q.target, true), msg)
        else
          assert.ok(
            q.choices.length >= 2 &&
              new Set(q.choices).size === q.choices.length &&
              q.choices.includes(q.answer),
            msg,
          )
        count++
      }
    }
  assert.ok(count > 750)
})
test('错题和慢题分开，当天反复练习不连续升级，隔天再复测', () => {
  const seed = { t: 4, d: 0, k: 'C', i: 1, j: 0 }
  const a = record(seed, [], '2026-01-01', 300, false, false, 0)
  const b = record(seed, [a], a.date, 8000, true, true, 500)
  const c = record(seed, [a, b], a.date, 1000, true, false, 600)
  const d = record(seed, [c], a.date, 500, true, false, 800)
  const e = record(seed, [d], '2026-01-02', 500, true, false, d.at)
  assert.deepEqual([a.stage, b.stage, c.stage, d.stage, e.stage], [0, 0, 1, 1, 2])
  assert.equal(d.at, c.at)
  assert.deepEqual(latest([a, b, c, d, e]), [e])
})
