import test from 'node:test'
import assert from 'node:assert/strict'
const noop = () => {}
const memory = new Map()
Object.assign(globalThis, {
  window: { addEventListener: noop },
  localStorage: {
    setItem: (k: string, v: string) => memory.set(k, v),
    getItem: (k: string) => memory.get(k),
  },
})
test('复习间隔、重新出错、学习日幂等与备份', async () => {
  const realInterval = globalThis.setInterval
  const clock = Date.now
  globalThis.setInterval = noop as any
  const { record, get, save, dueNow, finish, decode, daily } = await import('../src/store')
  globalThis.setInterval = realInterval
  let now = clock()
  Date.now = () => now
  try {
    const q = { k: 'E', kind: 'degree', d: '6m' }
    record(q, false, 500)
    assert.equal(dueNow().length, 1)
    for (const wait of [1, 3, 7]) {
      record(q, true, 1234)
      assert.equal(dueNow().length, 0)
      now += wait * 86400000
      assert.deepEqual(dueNow()[0].q, q)
    }
    record(q, true, 700)
    assert.equal(Object.keys(get().due).length, 0)
    record(q, false, 750)
    record(q, false, 850)
    record(q, false, 950)
    assert.equal(daily().k, 'E')
    finish(1)
    finish(1)
    finish(0)
    assert.deepEqual(daily().done, [1, 0])
    const raw = memory.get('keyflow.preview.2')
    const old = JSON.parse(raw)
    delete old.quiet
    delete old.instrument
    delete old.studioPresets
    delete old.attempts
    delete old.stars
    delete old.run
    delete old.study
    delete old.plan
    delete old.scores
    delete old.recommended
    delete old.accompaniment
    assert.deepEqual(decode(JSON.stringify(old)), get())
    assert.ok(!memory.has('keyflow.1'))
    assert.deepEqual(decode(raw), get())
    assert.throws(() => decode('{}'))
    assert.throws(() => decode(JSON.stringify({ ...get(), logs: [{ pattern: -1 }] })))
    save({ minutes: [10, 30, 0] })
    assert.equal(daily().practice, false)
  } finally {
    Date.now = clock
  }
})
