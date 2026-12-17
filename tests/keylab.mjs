import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
})
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
})
const errors = []
page.on('pageerror', (e) => {
  console.error(e)
  errors.push(e)
})
page.setDefaultTimeout(4500)
const main = page.locator('main:visible')
const tap = (name) => page.getByRole('button', { name, exact: true }).first().tap()
const field = (name) => main.getByLabel(name, { exact: true })
const current = () => page.evaluate(() => JSON.parse(localStorage.getItem('keyflow.preview.2')))
try {
  await page.goto(pathToFileURL('Keyflow.html').href)
  assert.match(await page.title(), /Keylab丨圈 v0\.3\.0/)
  await tap('有琴')
  await page.reload()
  await main.getByText('在琴边 · 双手伴奏').waitFor()
  await tap('无琴')
  await tap('点格写节奏')
  await main.locator('.tapGrid button').first().tap()
  await tap('提交落点')
  await main.locator('.feedback').waitFor()
  assert.equal((await current()).attempts.at(-1).d, 3)
  await tap('今日')
  await tap('继续练习')
  await main.locator('.tapGrid').waitFor()
  await tap('学习')
  await main.locator('.learning aside button').last().tap()
  assert.equal(await main.locator('.syllabus button').count(), 8)
  await tap('看示范')
  await main.locator('.handbook').waitFor()
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  for (const selector of ['header', 'nav']) {
    const r = await page.locator(selector).boundingBox()
    assert.ok(r.y >= 0 && r.y + r.height <= 845)
  }
  await tap('训练')
  await field('搜索练习').fill('终止式')
  assert.equal(await main.locator('.trainGrid:not(.featured) button').count(), 1)
  await tap('伴奏')
  const roll = main.locator('.noteRoll')
  assert.ok((await roll.boundingBox()).height > 90)
  for (const selector of ['.practiceStrip', '.noteRoll', '.piano', '.studioTransport .primary']) {
    const r = await main.locator(selector).boundingBox()
    assert.ok(r.y > 50 && r.y + r.height < 778, selector)
  }
  await tap('遮谱点屏练习')
  await tap('C4')
  await tap('核对')
  await main.getByText(/答对了/).waitFor()
  await tap('换练节奏')
  await main.locator('.tapGrid button').nth(2).tap()
  await main.locator('.tapGrid button').nth(6).tap()
  await tap('核对')
  await main.getByText(/答对了/).waitFor()
  await tap('返回示范')
  await tap('伴奏设置')
  await field('音色').selectOption('1')
  await field('右手排列').selectOption('2')
  await field('第 1 格 · C 改为').selectOption('4')
  await main.locator('.practiceStrip').getByText('Cadd9', { exact: true }).waitFor()
  await tap('另存编配 · 0')
  await tap('A 原谱')
  assert.equal(await main.locator('.practiceStrip b').first().innerText(), 'C')
  await page.reload()
  await tap('伴奏')
  await tap('伴奏设置')
  await field('最近 30 份编配').selectOption('1')
  assert.equal(await main.locator('.practiceStrip b').first().innerText(), 'Cadd9')
  const file = page.waitForEvent('download')
  await tap('导出整段 MIDI')
  assert.match((await file).suggestedFilename(), /\.mid$/)
  await tap('收起设置')
  await tap('专注练习')
  await field('播放范围').selectOption('1')
  await field('伴奏速度').press('End')
  await field('伴奏速度').press('ArrowLeft')
  await tap('每遍上移五度 · 关')
  await tap('播放示范')
  await main.getByText(/157 BPM/).waitFor()
  assert.equal(await main.locator('.practiceStrip b').first().innerText(), 'Gadd9')
  await tap('停止')
  await tap('结束专注')
  await tap('稳拍')
  for (let i = 0; i < 8; i++) {
    await main.locator('.pulsePad').tap()
    await page.waitForTimeout(115)
  }
  await main.getByText(/平均 .*BPM/).waitFor()
  await tap('经典版')
  await tap('新版')
  assert.equal((await current()).run.cursor, 1)
  assert.deepEqual(errors, [])
  console.log(
    'Keylab: phone navigation, courses, recall, tempo, saved arrangement, MIDI and focus passed',
  )
} finally {
  await browser.close()
}
