import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
})
const p = await b.newPage({
  viewport: { width: 1280, height: 920 },
  hasTouch: true,
  isMobile: true,
})
const errors = []
p.on('pageerror', (e) => {
  errors.push(e)
  console.error(e)
})
p.setDefaultTimeout(4000)
const btn = async (name) => p.getByRole('button', { name, exact: true }).first().tap()
const main = p.locator('main:visible')
const field = (name) => main.getByLabel(name, { exact: true })
const size = async (width) => {
  await p.setViewportSize({ width, height: 920 })
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    String(width),
  )
}
const shot = async (path) => {
  await p.evaluate(() => window.scrollTo(0, 0))
  await p.screenshot({ path: path + '.png', fullPage: true })
}
try {
  await p.goto(pathToFileURL('Keyflow.html').href)
  await shot('today5')
  await btn('有琴')
  await btn('训练')
  await main.locator('.trainGrid:not(.featured) button').nth(12).tap()
  await field('选择弹法').waitFor()
  assert.equal(await field('选择弹法').locator('option').count(), 20)
  await shot('studio5')
  await btn('播放示范')
  await main.locator('.piano .pressed').first().waitFor()
  await btn('停止')
  await field('选择弹法').selectOption({ label: '巴萨诺瓦 Bossa Nova' })
  const chart = main.locator('.practiceStrip b')
  assert.deepEqual(await chart.allInnerTexts(), ['Dm7', 'G7', 'Cmaj7', 'C6'])
  await field('和弦进行').selectOption({ label: '固定当前和弦' })
  await field('选择弹法').selectOption({ label: '放克 Funk' })
  assert.deepEqual(await chart.allInnerTexts(), ['Dm7', 'G7', 'Cmaj7', 'C6'])
  assert.equal(await main.locator('.beat button').count(), 16)
  await size(320)
  await btn('伴奏设置')
  await shot('funk5')
  await field('主音').selectOption({ label: 'D' })
  assert.deepEqual(await chart.allInnerTexts(), ['Em7', 'A7', 'Dmaj7', 'D6'])
  await btn('核心知识')
  await field('伴奏知识点').selectOption({ index: 6 })
  await btn('伴奏跟练')
  assert.equal(await field('选择弹法').inputValue(), '15')
  await field('选择弹法').selectOption({ label: '上行琶音' })
  await btn('只听右手')
  await btn('播放示范')
  await main.locator('.piano .pressed').nth(2).waitFor()
  assert.equal(await main.locator('.piano .pressed.leftKey').count(), 0)
  await btn('停止')
  await main.locator('.gridView summary').tap()
  await main.locator('.beat button').nth(2).tap()
  assert.equal(await main.locator('.rightKey').count(), 3)
  await main
    .getByText(/设计自己的伴奏/)
    .first()
    .tap()
  await field('第 1 小节弹法').selectOption({ label: '切分和弦' })
  await main.locator('.practiceStrip').getByText('切分和弦').waitFor()
  await btn('4 练连接')
  assert.equal(await field('播放范围').inputValue(), '2')
  await btn('开始跟弹')
  await main.locator('.scoreHeading').filter({ hasText: '预备' }).waitFor()
  await main.locator('.scoreHeading').filter({ hasText: '预备 2' }).waitFor()
  assert.equal(await main.locator('.piano .pressed').count(), 0)
  await main.locator('.piano .pressed').first().waitFor({ timeout: 5500 })
  await btn('停止')
  await btn('已连贯弹两遍')
  await main.getByRole('status').waitFor()
  await btn('读谱')
  await btn('用这段和弦练双手伴奏')
  assert.deepEqual(await chart.allInnerTexts(), ['C', 'G/B', 'Am', 'F'])
  await btn('今日')
  await p.evaluate(() => {
    const key = 'keyflow.preview.2'
    const data = JSON.parse(localStorage.getItem(key))
    data.attempts = [
      [1, 5],
      [0, 3],
      [12, 7],
    ].flatMap(([t, n]) =>
      Array.from({ length: n }, (_, i) => ({
        t,
        d: 0,
        i,
        j: i,
        k: 'C',
        ok: t === 12 || i > 0,
        slow: true,
        date: new Date().toLocaleDateString('sv-SE'),
        ms: 7000,
        at: 0,
        stage: 0,
      })),
    )
    localStorage.setItem(key, JSON.stringify(data))
  })
  await p.reload()
  await btn('能力')
  await main.getByText('双手伴奏 · 跟弹自评', { exact: true }).waitFor()
  await main.locator('.weakRow').first().waitFor()
  for (const w of [320, 390, 768, 1280]) {
    await size(w)
    const widths = await main.locator('.weakRow .segments').evaluateAll((els) =>
      els.map((el) => {
        const a = el.getBoundingClientRect(),
          b = el.parentElement.getBoundingClientRect()
        return [a.right <= b.right + 0.5, Math.round((a.width / b.width) * 100)]
      }),
    )
    assert.deepEqual(widths, [
      [true, 100],
      [true, 71],
      [true, 43],
    ])
  }
  assert.deepEqual(errors, [])
  console.log(
    'Studio: hands, progression, transposition, design, guide, self-assessment and 7/5/3 bars passed',
  )
} finally {
  await b.close()
}
