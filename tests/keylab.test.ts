import test from 'node:test'
import assert from 'node:assert/strict'
import { lessonDeck, paths, passed, cycleDeck, slashDeck, audible } from '../src/pathways'
import { question, record, topics } from '../src/practice'
import { pulseResult } from '../src/pulse'
import { keys, scale, pc } from '../src/theory'
import { midi } from '../src/export'
import { arrangeStudy, lessons } from '../src/accompaniment'
import { parseSheet } from '../src/library'
test('每条路线可以独立出题，音频标记与实际一致，掌握条件排除重复和辅助', () => {
  for (const path of paths)
    for (const u of path.units) {
      assert.ok(topics[u.t][u.d + 2])
      const deck = lessonDeck(u, [])
      assert.equal(deck.length, 5)
      for (const q of deck) {
        const card = question(q)
        assert.ok(card.answer)
        assert.equal(!!card.sound, audible(q))
      }
      const log = deck.map((q) => record(q, [], '2026-12-17', 1200, true, false))
      assert.ok(passed(u, log), u.name)
      assert.ok(!passed(u, [log[0], log[0], log[1], { ...log[2], assisted: true }]))
    }
  assert.equal(new Set(cycleDeck([]).map((x) => x.k)).size, 12)
  assert.ok(audible({ t: 9, d: 0, chartMode: 6 }))
})
test('G/B 五步与十二调旋律、低音及属七导向音', () => {
  assert.deepEqual(
    slashDeck().map((q) => question(q).answer),
    ['B', '第一转位', '5/7', 'A/C#', 'D A/C# Bm G'],
  )
  for (const k of keys) {
    const s = scale(k),
      q = (t: number, d: number, j = 0) => question({ t, d, k, i: 0, j })
    assert.deepEqual(q(7, 7).target, [s[0], s[2], s[1]].map(pc))
    assert.deepEqual(q(5, 6).target, [pc(s[6])])
    assert.equal(q(5, 7, 2).answer, '非和弦低音')
    assert.deepEqual(q(10, 6, 1).target, [pc(s[2])])
    assert.equal(q(6, 4, 4).answer, s[4] + '7')
    assert.equal(q(6, 5, 4).answer, s[4] + 'm')
  }
  assert.deepEqual(question({ t: 12, d: 3, j: 2, k: 'C', i: 0 }).slots, [0, 3, 6])
})
test('稳拍按间隔计算，不受点击起点影响', () => {
  assert.deepEqual(pulseResult([512, 1512, 2512, 3512], 60), {
    drift: [0, 0, 0],
    tempo: 60,
    spread: 0,
  })
  assert.deepEqual(pulseResult([100, 550, 1100], 120), { drift: [-50, 50], tempo: 120, spread: 50 })
})
test('20 种弹法与不同拍号的 MIDI 速度、分辨率和小节长度', () => {
  for (const [id, { beats, division, line }] of lessons.entries()) {
    const events = arrangeStudy(parseSheet(line, 'C'), id)[0].events
    const data = Buffer.from(midi(events, 60, 1, division, beats))
    assert.equal(data.readUInt16BE(12), 480)
    assert.equal(data.readUIntBE(26, 3), id === 12 ? 666667 : 1000000)
    assert.equal(data[33], id === 12 ? 6 : beats)
    let tick = 0
    for (let pos = 40; pos < data.length;) {
      let delta = 0,
        b = 0
      do {
        b = data[pos++]
        delta = delta * 128 + (b & 127)
      } while (b & 128)
      tick += delta
      if (data[pos] === 255) break
      pos += 3
    }
    assert.equal(
      tick,
      Math.round(
        (Math.max(...events.map((e) => e.at + e.len)) * (id === 12 ? 720 : 480)) / division,
      ),
    )
  }
})
