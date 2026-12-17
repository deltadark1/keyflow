import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const html = readFileSync('preview/Keyflow.html')
const file = 'preview/Keylab丨圈-v' + version + '.html'
if (
  !html.includes('<title>Keylab丨圈 v' + version + ' ·') ||
  !readFileSync('CHANGELOG.md', 'utf8').includes('## v' + version + ' ·')
)
  throw Error('请先同步页面标题、包版本与版本记录。')
if (existsSync(file)) {
  if (!html.equals(readFileSync(file))) throw Error('该版本已留档，请递增版本号后重建。')
} else writeFileSync(file, html, { flag: 'wx' })
console.log('本地版本快照', file)
