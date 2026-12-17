import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
})
const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
const errors = []
p.on('pageerror', (e) => {
  console.log(e.message)
  errors.push(e)
})
p.setDefaultTimeout(3000)
const click = async (t) => p.getByText(t, { exact: true }).filter({ visible: true }).first().tap()
const btn = async (name) => p.getByRole('button', { name, exact: true }).first().tap()
const check = async () =>
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    await p.locator('body').innerText(),
  )
try {
  await p.goto(pathToFileURL('Keyflow.html').href)
  await check()
  assert.ok(
    await p
      .locator('.focusTile')
      .evaluateAll(
        (els) => els.length === 4 && els.every((x) => x.scrollHeight <= x.clientHeight + 1),
      ),
  )
  await p.screenshot({ path: 'home.png' })
  await click('开始短练 · 5 题')
  await btn('C4')
  await p.getByText(/提交 ·/).tap()
  await click('下一题')
  await click('暂存退出')
  await p.reload()
  await click('继续练习')
  for (let i = 1; i < 5; i++) {
    await btn('C4')
    await p.getByText(/提交 ·/).tap()
    await click(i === 4 ? '本轮总结' : '下一题')
  }
  await click('查看薄弱项')
  await check()
  await click('字典')
  await p.getByLabel('和弦符号').fill('F#m7b5')
  await click('查询')
  await p.locator('h2').filter({ hasText: 'F#m7b5' }).waitFor()
  await p.screenshot({ path: 'book.png' })
  await click('进行')
  await p.getByLabel('进行分类').selectOption({ label: '卡农' })
  await p.locator('.list button').first().tap()
  await check()
  await click('反向练习')
  await click('开始训练 · 5 题')
  await check()
  await p.locator('.answer').first().tap()
  await click('暂存退出')
  await click('读谱')
  await click('自己输入')
  await p.getByLabel('粘贴和弦谱').fill('C G/B Am F')
  await click('调性与移调')
  await p.getByText('D　A/C#　Bm　G', { exact: true }).waitFor()
  await click('查构成与转位')
  await btn('返回')
  assert.equal(await p.getByLabel('粘贴和弦谱').inputValue(), 'C G/B Am F')
  await click('更多练习')
  await click('拿这段练级数')
  await check()
  for (const width of [320, 390, 768, 1280]) {
    await p.setViewportSize({ width, height: 840 })
    for (const t of ['今日', '训练', '字典', '读谱', '能力']) {
      await btn(t)
      await check()
      if (width === 1280 && t === '今日') await p.screenshot({ path: 'desk.png' })
      if (t === '字典')
        for (const page of ['音阶', '进行', '音程', '五度圈', '反查', '术语']) {
          await click(page)
          await check()
        }
    }
  }
  await p.setViewportSize({ width: 390, height: 844 })
  p.on('dialog', (dialog) => dialog.accept())
  await btn('字典')
  await p.getByLabel('和弦符号').fill('F#m7b5')
  await click('查询')
  await click('练这个')
  await p.getByLabel('训练方向').selectOption({ label: '点出全部音' })
  await click('开始训练 · 5 题')
  await p.getByRole('heading', { name: 'F#m7b5 · 点出全部组成音，不限顺序' }).waitFor()
  for (const key of ['F#4', 'A4', 'C4', 'E4']) await btn(key)
  await p.getByText(/提交 ·/).tap()
  await p.locator('.feedback.yes').waitFor()
  await click('暂存退出')
  await p.reload()
  await click('继续练习')
  await p.locator('h2').filter({ hasText: 'F#m7b5' }).waitFor()
  await click('暂存退出')
  await btn('训练')
  const n = await p.locator('main:visible .trainGrid:not(.featured) button').count()
  assert.equal(n, 13)
  for (let t = 0; t < n; t++) {
    await p.locator('main:visible .trainGrid:not(.featured) button').nth(t).tap()
    if (t === 12) await click('基础题复习')
    await p.getByLabel('训练方向').selectOption({ label: '混合方向' })
    await click('开始训练 · 5 题')
    await p.locator('.exercise:visible h2').waitFor()
    await check()
    await btn('训练')
  }
  await click('按目标学习')
  await p.locator('summary:visible').filter({ hasText: '分步讲解' }).first().tap()
  await click('逐音听')
  await check()
  await btn('字典')
  await click('反查')
  for (const key of ['C4', 'E4', 'G4', 'A4']) await btn(key)
  await p.getByText('Am7/C', { exact: true }).waitFor()
  await p.getByText('C6', { exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log('mobile, keyboard, lookup, drills, resume, chart and responsive screens passed')
} finally {
  await b.close()
}
