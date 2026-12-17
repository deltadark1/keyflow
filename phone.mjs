import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { BlockList } from 'node:net'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createInterface } from 'node:readline/promises'
import { pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

const page = readFileSync(
  new URL(
    process.argv.includes('--preview') ? './preview/Keyflow.html' : './Keyflow.html',
    import.meta.url,
  ),
)
const port = 4174

export function networks() {
  return Object.entries(networkInterfaces()).flatMap(([name, entries]) =>
    entries
      .filter(
        (i) =>
          i.family === 'IPv4' &&
          !i.internal &&
          i.cidr &&
          /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address),
      )
      .map((i) => ({ name, address: i.address, cidr: i.cidr })),
  )
}

export function serve({ address, cidr }) {
  const prefix = Number(cidr.split('/')[1])
  const ip = address.split('.').reduce((n, part) => (n << 8) | Number(part), 0)
  const net = ip & (-1 << (32 - prefix))
  const base = [24, 16, 8, 0].map((shift) => (net >>> shift) & 255).join('.')
  const local = new BlockList()
  local.addSubnet(base, prefix)
  return (req, res) => {
    if (!local.check(req.socket.remoteAddress) || req.headers.host !== address + ':' + port) {
      res.writeHead(403).end()
    } else if (req.url !== '/' || !['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(404).end()
    } else {
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      })
      res.end(page)
    }
  }
}

async function launch() {
  const list = networks()
  if (!list.length) throw Error('没有找到局域网，请先连接家庭网络或开启移动热点。')
  console.log('Keylab丨圈 手机访问 · 仅选择你信任的网络。该网段内的设备可读取练习页面。')
  list.forEach(({ name, address }, i) => console.log(i + 1, name, address))
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  const input = await rl.question('输入手机所在网络的序号后按回车，直接回车退出。')
  rl.close()
  const choice = list[Number(input) - 1]
  if (!choice) return
  const url = 'http://' + choice.address + ':' + port + '/'
  const server = createServer(serve(choice))
  server.on('error', (e) => {
    console.error(e.code === 'EADDRINUSE' ? '地址已被占用，请先检查已打开的启动窗口。' : e.message)
    process.exitCode = 1
  })
  server.listen(port, choice.address, () => {
    console.log('请在手机浏览器打开', url)
    try {
      const qr = createRequire(import.meta.url)(
        join(dirname(process.execPath), 'node_modules/npm/node_modules/qrcode-terminal'),
      )
      qr.generate(url, { small: true })
    } catch {
      console.log('此电脑不支持二维码显示，请输入上面的网址。')
    }
    console.log('保持窗口开启，按 Ctrl+C 或关闭窗口停止。')
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  launch().catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
}
