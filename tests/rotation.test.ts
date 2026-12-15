import test from 'node:test'
import assert from 'node:assert/strict'
import { keys, qualities, chord, pc, mod } from '../src/theory'
import { compact, playable } from '../src/voice'
import { families, rotation, scales, scaleTones, correctKeys, positions } from '../src/rotation'
import { generate } from '../src/patterns'

test('每日三轮无重无漏，七组覆盖七级，十四组覆盖两个转换方向', () => {
  const first = Array.from({ length: 14 }, (_, i) => rotation(i))
  for (const group of first)
    for (const start of [0, 12, 24])
      assert.deepEqual(
        group
          .slice(start, start + 12)
          .map((q) => q.k)
          .sort(),
        keys.slice().sort(),
      )
  for (const k of keys)
    for (const kind of ['key', 'degree', 'reverse'])
      assert.equal(
        new Set(
          first
            .flat()
            .filter((q) => q.k === k && q.kind === kind)
            .map((q) => q.d),
        ).size,
        7,
      )
  assert.deepEqual(families.slice().sort(), Object.keys(qualities).sort())
})
test('指定低音的位置、全部键位和音域，跨十二个根音', () => {
  for (const k of keys)
    for (const f of families) {
      const c = chord('1' + f, k)
      assert.equal(positions(f).length, c.notes.length)
      c.notes.forEach((n, i) => {
        const tones = compact(c, i)
        assert.equal(mod(tones[0].m), pc(n))
        assert.ok(tones.every((t) => t.m >= 48 && t.m <= 72))
        assert.deepEqual(tones.map((t) => mod(t.m)).sort(), c.notes.map(pc).sort())
      })
    }
})
test('十一、十三和弦的叠置、实弹省音与斜杠低音', () => {
  assert.equal(chord('Cm11', 'C').notes.join(' '), 'C Eb G Bb D F')
  assert.equal(chord('G13', 'C').notes.join(' '), 'G B D F A C E')
  assert.equal(playable(chord('G13', 'C')).notes.join(' '), 'G B F A E')
  assert.equal(chord('Cmaj9#11', 'C').notes.join(' '), 'C E G B D F#')
  assert.equal(chord('C13#11', 'C').notes.join(' '), 'C E G Bb D F# A')
  for (const f of families)
    for (const p of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
      const c = chord('1' + f + '/3', 'C')
      const { events } = generate([c], p, 0, 'both')
      assert.ok(
        events.every((e) =>
          e.hand === 'L' ? mod(e.m) === 4 : playable(c).notes.map(pc).includes(mod(e.m)),
        ),
      )
    }
})
test('17类音阶上下界、音程、顺序和顺序判题', () => {
  for (const k of keys)
    scales.forEach((s, i) => {
      const seq = scaleTones(k, i).map((x) => x.m)
      assert.equal(seq.at(-1), seq[0] + 12)
      assert.ok(seq.every((m, j) => m >= 48 && m <= 72 && (!j || m > seq[j - 1])))
      const q = { kind: 'scale', scaleId: i, k, d: '1' }
      assert.ok(correctKeys(q, seq, seq))
      assert.ok(!correctKeys(q, seq.slice().reverse(), seq))
    })
  assert.deepEqual(
    scaleTones('C', 13).map((x) => x.m - 48),
    [0, 1, 3, 4, 6, 8, 10, 12],
  )
})
