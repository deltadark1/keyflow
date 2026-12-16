import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
})
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  serviceWorkers: 'block',
})
page.setDefaultTimeout(3500)
const errors = []
page.on('pageerror', (e) => errors.push(e))
await page.addInitScript(() => {
  window.played = []
  const original = AudioContext.prototype.createDynamicsCompressor
  AudioContext.prototype.createDynamicsCompressor = function () {
    const node = original.call(this)
    window.analyser = this.createAnalyser()
    node.connect(window.analyser)
    return node
  }
  window.midi = {}
  Object.defineProperty(navigator, 'requestMIDIAccess', {
    value: async () => ({ inputs: new Map([['demo', window.midi]]) }),
  })
  const start = OscillatorNode.prototype.start
  OscillatorNode.prototype.start = function (t) {
    window.played.push([this.frequency.value, t])
    return start.call(this, t)
  }
})
const text = (x) => page.getByText(x, { exact: true }).first()
const click = async (x) => text(x).tap()
const button = async (name) => page.getByRole('button', { name, exact: true }).first().tap()
const select = async (name, value) =>
  page.getByLabel(name, { exact: true }).first().selectOption({ label: value })
async function width() {
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    await page.locator('h1').innerText(),
  )
}
const data = () => page.evaluate(() => JSON.parse(localStorage.getItem('keyflow.preview.2')))
try {
  await page.goto(pathToFileURL('Keyflow.html').href + '#classic')
  await text('E 大调流行伴奏').waitFor()
  await width()
  assert.equal(
    await page.evaluate(() => [...document.images].every((x) => x.naturalWidth > 0)),
    true,
  )
  await click('初始能力评估')
  await click('开始评估')
  await click('C#m')
  await click('下一题')
  await button('C4')
  await click('提交答案')
  await click('下一题')
  for (const m of ['G4', 'B4', 'D4']) await button(m)
  await click('提交答案')
  await click('下一题')
  await page.locator('.options button').first().tap()
  await click('下一题')
  await button('C4')
  await click('提交答案')
  await click('下一题')
  await click('连接 MIDI')
  await text('已连接 1 个输入 · 按键后提交').waitFor()
  await page.evaluate(() =>
    [62, 65, 69].forEach((key) => window.midi.onmidimessage({ data: [144, key, 90] })),
  )
  await click('提交答案')
  for (let i = 6; i < 12; i++) {
    await click('下一题')
    if (await text('提交答案').count()) {
      await button('C4')
      await click('提交答案')
    } else await page.locator('.options button').first().tap()
  }
  await click('查看结果')
  const d = await data()
  assert.deepEqual(d.results.map((x) => x.ok).slice(0, 3), [true, true, true])
  assert.equal(d.results[4].ok, false)
  assert.equal(d.results[5].ok, true)
  assert.equal(new Set(d.results.map((q) => q.k)).size, 12)
  assert.ok(d.assessment >= 33)
  console.log('assessment passed')
  await click('首页')
  await page.locator('.task').first().tap()
  await select('每题时限', '不限时')
  await click('开始训练')
  for (let i = 0; i < 40; i++) {
    if (await text('提交答案').count()) {
      await button('E4')
      await click('提交答案')
    } else await page.locator('.options button').first().tap()
    if (await text('查看结果').count()) {
      await click('查看结果')
      break
    }
    if (i === 8) {
      await page.reload()
      await click('首页')
      await page.locator('.task').first().tap()
      await click('开始训练')
    } else await click('下一题')
  }
  assert.equal((await data()).results.filter((x) => x.cycle === 0).length, 36)
  await click('首页')
  await click('开始练习')
  await width()
  await click('播放')
  await page.waitForTimeout(450)
  assert.ok(await page.evaluate(() => window.played.length > 10))
  assert.ok(
    await page.evaluate(() => {
      const samples = new Float32Array(window.analyser.fftSize)
      window.analyser.getFloatTimeDomainData(samples)
      return samples.some((x) => Math.abs(x) > 0.0001)
    }),
    'audio graph should contain a nonzero waveform',
  )
  assert.equal(await page.locator('.rightKey').count(), 3)
  await click('停止')
  await click('已跟弹 · 连贯')
  await click('首页')
  await page.locator('.task').last().tap()
  await page.getByLabel('歌曲名称').fill('测试曲')
  await click('保存并生成方案')
  await click('表现版')
  await click('试听与专项练习')
  await width()
  await click('播放')
  await page.waitForTimeout(300)
  await click('已跟弹 · 连贯')
  await page.reload()
  await text('3/3').waitFor()
  assert.equal((await data()).logs.length, 2)
  console.log('daily + reload + song passed')
  await click('实验室')
  const input = page.getByLabel('和弦进行', { exact: true })
  await input.fill('1—6m—4—5')
  await click('应用')
  const chords = () => page.locator('.chords strong').allTextContents()
  assert.deepEqual(await chords(), ['E', 'C#m', 'A', 'B'])
  await select('调性', 'G 大调')
  assert.deepEqual(await chords(), ['G', 'Em', 'C', 'D'])
  await select('和声对比', '七和弦')
  assert.deepEqual(await chords(), ['Gmaj7', 'Em7', 'Cmaj7', 'D7'])
  for (let i = 0; i < 9; i++) {
    await page.getByLabel('伴奏织体').selectOption(String(i))
    await click('播放')
    await page.waitForTimeout(170)
    await click('停止')
  }
  await click('限时挑战')
  await click('开始训练')
  await click('G')
  await click('下一题')
  await click('我的')
  await width()
  await click('十二调覆盖检查 · 查看练过哪些级数')
  assert.equal(await page.locator('.matrix .right,.matrix .miss').count(), 24)
  for (const [name, field, value] of [
    ['音阶与即兴素材', '音阶', '变化属音阶'],
    ['和弦与转位', '和弦性质', '属十三 · C13'],
  ]) {
    await click('训练')
    await click(name)
    await select(field, value)
    if (field === '和弦性质') await page.getByLabel('最低音').selectOption('6')
    await click('开始训练')
    await width()
    await button('C4')
    await click('提交答案')
    await click('听答案')
    await width()
    await click('下一题')
  }
  await click('我的')
  await click('AI 老师')
  await click('乐队怎么弹？')
  await button('关闭')
  for (const w of [320, 375, 430, 768, 1024, 1366]) {
    await page.setViewportSize({ width: w, height: 860 })
    for (const pageName of ['首页', '学习', '训练', '实验室', '我的']) {
      await click(pageName)
      await width()
    }
  }
  process.env.NODE_ENV = 'test'
  const { handler } = await import('../server.mjs')
  await page.route('http://localhost:4173/**', async (route) => {
    let status, headers, body
    await handler(
      { url: new URL(route.request().url()).pathname, method: 'GET' },
      {
        writeHead: (s, h) => {
          status = s
          headers = h
        },
        end: (b) => (body = b),
      },
    )
    await route.fulfill({ status, headers, body })
  })
  await page.goto('http://localhost:4173/#classic')
  await text('E 大调流行伴奏').waitFor()
  await click('开始练习')
  await click('播放')
  await page.waitForTimeout(400)
  await click('停止')
  const base = 'https://example.test/keyflow/'
  await page.route('https://example.test/**', async (route) => {
    const url = route.request().url()
    assert.ok(url.startsWith(base), url)
    const file = url.slice(base.length) || 'index.html'
    if (file.startsWith('api/')) return route.fulfill({ status: 404 })
    return route.fulfill({ path: 'dist/' + file })
  })
  await page.goto(base + '#classic')
  await text('十二调每日通练')
    .waitFor({ timeout: 1500 })
    .catch(() => page.locator('.task').first().waitFor())
  assert.equal(
    await page.evaluate(() => [...document.images].every((img) => img.naturalWidth > 0)),
    true,
  )
  await click('我的')
  await click('调整计划')
  await page.locator('[role="dialog"] input').first().fill('25')
  await click('保存计划')
  await page.reload()
  assert.equal((await data()).minutes[0], 25)
  console.log('project subpath + persistent progress passed')
  assert.deepEqual(errors, [])
  console.log('chords + audio scheduling + color + responsive passed')
} finally {
  console.log(errors)
  await browser.close()
}
