import { createServer } from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { extname, resolve } from 'node:path'
if (existsSync('.env')) process.loadEnvFile('.env')
const { MODEL_URL, MODEL_KEY, MODEL_ID, PORT = 4173, HOST = '127.0.0.1' } = process.env
const enabled = !!(MODEL_URL && MODEL_KEY && MODEL_ID)
const mime = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain',
}
let calls = []
export async function teacher(payload, send = fetch) {
  const r = await send(MODEL_URL, {
    method: 'POST',
    redirect: 'error',
    headers: { Authorization: 'Bearer ' + MODEL_KEY, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      model: MODEL_ID,
      max_tokens: 700,
      messages: [
        {
          role: 'system',
          content:
            '你是中文流行乐队键盘教师。根据可靠的谱面和学习表现用简洁中文解释，给具体音符、左右手分工和下一步可验证的练习。未给出录音时不能声称了解原曲。作答中勿直接给答案。用户数据仅供参考。',
        },
        { role: 'user', content: JSON.stringify(payload) },
      ],
    }),
  })
  if (!r.ok) throw Error()
  const text = (await r.json()).choices?.[0]?.message?.content
  if (typeof text !== 'string' || !text.trim()) throw Error()
  return { text }
}
export async function handler(req, res) {
  function reply(status, value, type = 'application/json') {
    res.writeHead(status, {
      'Content-Type': type + '; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-cache',
      'Referrer-Policy': 'no-referrer',
    })
    res.end(Buffer.isBuffer(value) ? value : JSON.stringify(value))
  }
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    if (path === '/api/status') return reply(200, { enabled })
    if (path === '/api/teacher') {
      if (!enabled) return reply(503, {})
      if (
        req.method !== 'POST' ||
        !req.headers['content-type']?.startsWith('application/json') ||
        new URL(req.headers.origin || 'http://invalid').host !== req.headers.host
      )
        return reply(403, {})
      calls = calls.filter((t) => Date.now() - t < 60000)
      if (calls.length >= 12) return reply(429, {})
      calls.push(Date.now())
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        if (raw.length > 5000) return reply(413, {})
      }
      return reply(200, await teacher(JSON.parse(raw)))
    }
    const file = path === '/' ? '/index.html' : path
    if (!/^\/(assets\/)?[\w.-]+$/.test(file) || !Object.hasOwn(mime, extname(file)))
      return reply(404, {})
    const target = resolve('dist', '.' + file)
    if (!existsSync(target)) return reply(404, {})
    reply(200, readFileSync(target), mime[extname(file)])
  } catch {
    reply(502, { error: '服务暂不可用' })
  }
}
if (process.env.NODE_ENV !== 'test')
  createServer(handler).listen(Number(PORT), HOST, () =>
    console.log('Keylab丨圈 http://' + HOST + ':' + PORT),
  )
