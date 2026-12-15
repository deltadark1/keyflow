import test from 'node:test'
import assert from 'node:assert/strict'
import { Note } from 'tonal'
import { chord, scale, parse, keys, degrees, qualities, color, pc, mod } from '../src/theory'
import { arrange, playable } from '../src/voice'
import { generate, patterns } from '../src/patterns'
import { midi } from '../src/export'
import { suggest } from '../src/course'
const names = (s: string, k: string) => parse(s, k).map((x) => x.name)
test('E 大调两套谱与斜杠低音', () => {
  assert.deepEqual(names('1—6m—4—5', 'E'), ['E', 'C#m', 'A', 'B'])
  assert.deepEqual(
    parse('E C#m A B', 'E').map((x) => x.degree),
    ['1', '6m', '4', '5'],
  )
  assert.equal(chord('1/3', 'E').name, 'E/G#')
  assert.equal(chord('C/E', 'G').degree, '4/6')
  assert.equal(chord('b7', 'E').name, 'D')
  assert.deepEqual(scale('F#'), ['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'E#'])
  assert.deepEqual(scale('Db'), ['Db', 'Eb', 'F', 'Gb', 'Ab', 'Bb', 'C'])
})
test('十二调七级音阶与调内三和弦', () => {
  for (let i = 0; i < 12; i++) {
    const s = scale(keys[i])
    assert.deepEqual(
      s.map((n) => mod(pc(n) - i)),
      [0, 2, 4, 5, 7, 9, 11],
    )
    degrees.forEach((d, j) => {
      const c = chord(d, keys[i])
      assert.deepEqual(c.notes, [s[j], s[(j + 2) % 7], s[(j + 4) % 7]])
      assert.equal(chord(c.name, keys[i]).degree, d)
    })
  }
})
test('跨十二调双向移调，保留低音关系与性质', () => {
  for (const a of keys)
    for (const b of keys)
      for (const t of ['1/3', '57', '2m7', '6m', 'b7', '1add9', '4sus2']) {
        const x = chord(t, a),
          y = chord(x.degree, b)
        assert.equal(mod(pc(y.root) - pc(x.root)), mod(pc(b) - pc(a)))
        assert.equal(mod(pc(y.bass) - pc(x.bass)), mod(pc(b) - pc(a)))
        assert.equal(y.q, x.q)
      }
})
test('大、小、增、减与常见色彩音', () => {
  for (const [s, notes] of Object.entries({
    C: 'C E G',
    Cm: 'C Eb G',
    Caug: 'C E G#',
    Cdim: 'C Eb Gb',
    Cdim7: 'C Eb Gb Bbb',
    Cmaj7: 'C E G B',
    C7: 'C E G Bb',
    Cm7: 'C Eb G Bb',
    C6: 'C E G A',
    C9: 'C E G Bb D',
    Csus2: 'C D G',
    Csus4: 'C F G',
    Cadd9: 'C E G D',
  }))
    assert.equal(chord(s, 'C').notes.join(' '), notes)
  assert.equal(color(chord('5', 'F'), 'seven', 'F').name, 'C7')
  assert.equal(color(chord('6m', 'F'), 'add', 'F').name, 'Dmadd9')
})
test('三和弦转位，保持根音低音', () => {
  for (const k of keys)
    for (const d of degrees)
      for (const i of [0, 1, 2]) {
        const c = chord(d, k),
          a = arrange([c], i + 1)[0]
        assert.equal(mod(a.right[0].m), pc(c.notes[i]))
        assert.equal(mod(a.left[0].m), pc(c.root))
      }
})
test('所有和弦性质、调和排列的音域与音名', () => {
  for (const k of keys)
    for (const q of Object.keys(qualities)) {
      const c = chord('1' + q, k)
      for (let v = 0; v < 5; v++) {
        const a = arrange([c], v)[0]
        assert.ok(a.right.at(-1)!.m - a.right[0].m <= 12)
        assert.deepEqual(a.right.map((x) => mod(x.m)).sort(), playable(c).notes.map(pc).sort())
        assert.ok(a.right.length <= 5)
        assert.deepEqual([...a.omitted, ...playable(c).notes].sort(), c.notes.slice().sort())
        for (const t of [...a.left, ...a.right]) assert.equal(Note.midi(t.n), t.m, t.n)
      }
    }
})
test('九种织体逐拍核验，分手、音高、时值、导出', () => {
  const starts = [
    [0],
    [0, 2, 4, 6],
    [0, 1, 2, 3, 4, 5, 6, 7],
    [0, 1, 2, 3, 4, 5, 6, 7],
    [0, 2, 4, 6],
    [1, 3, 5, 7],
    [0, 3, 6],
    [2, 6],
    [0, 1, 2],
  ]
  for (const k of keys)
    patterns.forEach((_, p) => {
      const cs = parse('1 6m 4 5', k)
      const { events } = generate(cs, p, 0, 'both')
      assert.deepEqual(
        [...new Set(events.filter((x) => x.at < 8 && x.hand === 'R').map((x) => x.at))],
        starts[p],
      )
      for (const x of events) {
        const c = cs[Math.floor(x.at / 8)]
        assert.ok(x.len > 0 && (x.at % 8) + x.len <= 8)
        assert.ok((x.hand === 'L' ? [c.bass] : c.notes).map(pc).includes(mod(x.m)))
      }
      for (const h of ['L', 'R'])
        assert.deepEqual(
          generate(cs, p, 0, h).events,
          events.filter((e) => e.hand === h),
        )
      const out = midi(events, 90, 0)
      assert.equal(Buffer.from(out).subarray(0, 4).toString(), 'MThd')
      assert.equal(Buffer.from(out).readUInt32BE(18), out.length - 22)
    })
})
test('拒绝不支持的和弦或空谱', () => {
  for (const s of ['', '—', 'H', 'C15', '8', 'E/', 'C '.repeat(65)])
    assert.throws(() => parse(s, 'C'))
})
test('乐队分工对生成事件生效', () => {
  for (let level = 0; level < 3; level++)
    for (let section = 0; section < 5; section++)
      for (let style = 0; style < 4; style++) {
        const a = suggest(section, level, style, ['贝斯', '吉他'])
        assert.equal(a.voice, 4)
        assert.ok(
          generate(parse('1 4 5', 'Bb'), a.pattern, a.voice, a.hands).events.every(
            (e) => e.hand === 'R',
          ),
        )
      }
})
