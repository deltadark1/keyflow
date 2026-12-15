import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
process.env.NODE_ENV = 'test'
process.env.MODEL_URL = 'https://example.invalid/v1/chat/completions'
process.env.MODEL_KEY = 'local-mock-key'
process.env.MODEL_ID = 'mock'
test('模型上下文与错误处理，无外部请求', async () => {
  const { teacher } = await import('../server.mjs')
  const r = await teacher({ topic: 'E C#m A B' }, async (url: string, init: RequestInit) => {
    assert.ok(JSON.parse(String(init.body)).messages[1].content.includes('C#m'))
    assert.ok(!String(init.body).includes('local-mock-key'))
    return Response.json({ choices: [{ message: { content: '测试回应' } }] })
  })
  assert.equal(r.text, '测试回应')
  await assert.rejects(() =>
    teacher({}, async () => Response.json({ error: 'bad' }, { status: 500 })),
  )
})
test('静态服务路径、配置隔离与模型请求来源', async () => {
  const { handler } = await import('../server.mjs')
  async function call(url: string, origin = 'http://localhost', method = 'GET') {
    let status = 0,
      body = ''
    await handler(
      Object.assign(Readable.from(['{}']), {
        url,
        method,
        headers: { 'content-type': 'application/json', host: 'localhost', origin },
      }),
      { writeHead: (s: number) => (status = s), end: (b: string) => (body = String(b)) },
    )
    assert.ok(!body.includes('local-mock-key'))
    return status
  }
  assert.equal(await call('/api/status'), 200)
  assert.equal(await call('/api/teacher', 'https://example.invalid', 'POST'), 403)
  assert.equal(await call('/.env'), 404)
  assert.equal(await call('/server.mjs'), 404)
})
