import { useState, useRef, useEffect } from 'react'
import { Download, Upload, Settings2, Sparkles, ArrowRight } from 'lucide-react'
import { get, save, decode, accuracy, useData, daily, dueNow } from './store'
import { modes, lessons } from './course'
import { keys, parse, degrees } from './theory'
import { useNav } from './nav'
import { Title, Dialog, download } from './ui'
import { patterns } from './patterns'
import { labelOf } from './rotation'
export function Profile() {
  const [storage, setStorage] = useState<'normal' | 'persistent' | 'unsupported' | 'denied'>(
    'normal',
  )
  useEffect(() => {
    if (!navigator.storage?.persist || location.protocol === 'file:') {
      setStorage('unsupported')
      return
    }
    navigator.storage
      .persisted()
      .then((ok) => {
        if (ok) setStorage('persistent')
      })
      .catch(() => setStorage('unsupported'))
  }, [])
  async function keep() {
    try {
      setStorage((await navigator.storage.persist()) ? 'persistent' : 'denied')
    } catch {
      setStorage('unsupported')
    }
  }
  const { modal, go } = useNav()
  const d = useData(),
    r = d.results
  const file = useRef<HTMLInputElement>(null)
  return (
    <>
      <Title name="学习档案">
        <button className="soft" onClick={() => modal('plan')}>
          <Settings2 />
          调整计划
        </button>
      </Title>
      <div className="duo">
        <section className="card stack">
          <h2>我的进度</h2>
          {Object.entries({
            学习天数: Object.keys(d.seconds).length,
            累计活跃时长:
              Math.floor(Object.values(d.seconds).reduce((a, b) => a + b, 0) / 60) + ' 分钟',
            初始评估: d.assessment < 0 ? '尚未评估' : d.assessment + '%',
            客观题正确率: accuracy(r),
            已答题目: r.length,
            平均反应: r.length
              ? (r.reduce((a, b) => a + b.ms, 0) / r.length / 1000).toFixed(1) + ' 秒'
              : '—',
            自评连贯织体:
              new Set(d.logs.filter((x) => x.pass).map((x) => x.pattern)).size +
              ' / ' +
              patterns.length,
            完成课程:
              new Set(d.logs.filter((x) => x.pass && x.lesson >= 0).map((x) => x.lesson)).size +
              ' / 8',
          }).map(([a, b]) => (
            <div key={a} className="spread">
              {a}
              <b>{b}</b>
            </div>
          ))}
          <button className="soft" onClick={() => go({ page: 'quiz', mode: 'assess' })}>
            能力评估 <ArrowRight />
          </button>
        </section>
        <section className="card stack">
          <h2>专项正确率</h2>
          {['degree', 'key', 'reverse', 'shape', 'read', 'ear', 'scale', 'voicing'].map((m) => {
            const a = r.filter((x) => x.kind === m)
            return (
              <div key={m}>
                <div className="spread">
                  {modes[m]}
                  <b>{accuracy(a)}</b>
                </div>
                <progress value={parseInt(accuracy(a)) || 0} max={100} />
              </div>
            )
          })}
        </section>
        <section className="card stack">
          <h2>各调正确率</h2>
          <div className="keyStats">
            {keys.map((k) => (
              <button
                className="soft"
                key={k}
                onClick={() => go({ page: 'quiz', mode: 'mixed', k })}
              >
                {k}　{accuracy(r.filter((x) => x.k === k))}
              </button>
            ))}
          </div>
          <details>
            <summary>十二调覆盖检查 · 查看练过哪些级数</summary>
            <p>
              仅统计每日通练。橙色表示最近一次答错，绿色表示答对，灰色表示未练。完成七组覆盖定位与读谱，十四组覆盖反向转换。
            </p>
            {['key', 'degree', 'reverse'].map((kind) => (
              <div key={kind}>
                <h3>{modes[kind]}</h3>
                <div className="matrix">
                  {keys.map((k) => {
                    const attempts = r.filter(
                      (x) => x.cycle != null && x.k === k && x.kind === kind,
                    )
                    return (
                      <div key={k}>
                        <b>{k}</b>
                        {degrees.map((d, i) => {
                          const last = attempts.filter((x) => x.d === d).at(-1)
                          return (
                            <span
                              key={d}
                              className={last ? (last.ok ? 'right' : 'miss') : ''}
                              aria-label={
                                k +
                                ' 调 ' +
                                (i + 1) +
                                ' 级 ' +
                                (last ? (last.ok ? '答对' : '答错') : '未练')
                              }
                            >
                              {i + 1}
                              {last ? (last.ok ? '✓' : '×') : ''}
                            </span>
                          )
                        })}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </details>
        </section>
        <section className="card stack">
          <div className="spread">
            <h2>历史错题</h2>
            <button onClick={() => go({ page: 'quiz', mode: 'review' })}>
              复习 {Object.keys(d.due).length} 题 →
            </button>
          </div>
          {r
            .filter((x) => !x.ok)
            .slice(-6)
            .reverse()
            .map((x, i) => (
              <p key={i}>
                {x.date}　{x.k} 调 · {modes[x.kind]}　{labelOf(x)}
              </p>
            ))}
          <p>当前到期 {dueNow().length} 题。答对后按 1、3、7 天安排复习。</p>
        </section>
        <section className="card stack">
          <h2>跟弹自评</h2>
          {!d.logs.length && <p>在实验室跟弹后，记录每次换和弦是否连贯。</p>}
          {d.logs
            .slice(-8)
            .reverse()
            .map((x, i) => (
              <p key={i}>
                {x.date} · {x.song || lessons[x.lesson]?.[0] || patterns[x.pattern]?.[0]} · {x.k} 调
                · {x.pass ? '连贯' : '待复练'}
              </p>
            ))}
        </section>
        <section className="card stack">
          <h2>数据与安装</h2>
          <p>
            练习自动保存到当前浏览器。换手机、换网址或清除网站数据前，请导出备份，再到新设备导入。预览版独立保存。备份含练习记录、出题用谱面与排练草稿，请私下保管。
          </p>
          {storage === 'persistent' ? (
            <p>浏览器已允许持久存储。手动清除网站数据仍会删除记录。</p>
          ) : storage === 'normal' ? (
            <button className="soft" onClick={keep}>
              申请持久存储，减少空间不足时的清理
            </button>
          ) : (
            <p>此浏览器未授予持久存储，请定期导出备份。</p>
          )}
          <p>在手机上打开 HTTPS 版后，可从浏览器菜单或分享面板选择“添加到主屏幕”。</p>
          <div className="row wrap">
            <button
              className="soft"
              onClick={() =>
                download(
                  new Blob([JSON.stringify(get())], { type: 'application/json' }),
                  'Keylab丨圈-' + new Date().toLocaleDateString('sv-SE') + '.json',
                )
              }
            >
              <Download />
              导出记录
            </button>
            <button className="soft" onClick={() => file.current?.click()}>
              <Upload />
              导入记录
            </button>
          </div>
          <input
            hidden
            type="file"
            ref={file}
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f)
                try {
                  const x = decode(await f.text())
                  parse(x.chart, x.key)
                  Object.values(x.due).forEach(({ q }) => parse(q.d, q.k))
                  if (confirm('用这份备份替换本机学习记录？')) save(x)
                } catch {
                  alert('备份文件无法读取')
                }
            }}
          />
        </section>
      </div>
    </>
  )
}
export function Plan() {
  const { modal } = useNav(),
    [a, set] = useState(get().minutes)
  return (
    <Dialog name="调整学习计划" close={() => modal('')}>
      <p>每周从第一个学习日开始计算。剩余学习日只安排无琴练习。时长为练习预算，可反复训练。</p>
      {['每日无琴 · 分钟', '实琴日 · 分钟', '每周实琴 · 天'].map((s, i) => (
        <label key={s} className="stack">
          <b>
            {s}　{a[i]}
          </b>
          <input
            type="range"
            min={[5, 10, 0][i]}
            max={[40, 120, 7][i]}
            step={i === 2 ? 1 : 5}
            value={a[i]}
            onChange={(e) => set(a.map((v, j) => (i === j ? +e.target.value : v)))}
          />
        </label>
      ))}
      <button
        className="primary"
        onClick={() => {
          save({ minutes: a })
          modal('')
        }}
      >
        保存计划
      </button>
    </Dialog>
  )
}
export function Teacher({ topic }: { topic: string }) {
  const { modal, route, go } = useNav(),
    [online, O] = useState(false),
    [q, Q] = useState(''),
    [reply, R] = useState(''),
    [busy, B] = useState(false)
  useEffect(() => {
    if (location.protocol === 'file:') return
    fetch('./api/status')
      .then((r) => r.json())
      .then((x) => O(x.enabled))
      .catch(() => {})
  }, [])
  const d = get(),
    last = d.results.filter((x) => !x.ok).at(-1)
  const weak = last
    ? '上一次错在 ' +
      last.k +
      ' 调的“' +
      modes[last.kind] +
      '”。先用慢速唱出目标音，再复练 ' +
      labelOf(last) +
      '。'
    : '今天先把 ' + daily().k + ' 调的 1、6m、4、5 唱出来，再弹根音。'
  const local = (s: string) =>
    /节奏|节拍|速度/.test(s)
      ? '先开节拍器，降到 60 拍。用左手打一小节四拍，嘴里数“一和二和三和四和”。再单独打出卷帘上右手的起点，最后合手。'
      : /连接|转位|换/.test(s)
        ? '先听原位，再切到就近连接。把共同音留在原键，其余声部提前一拍在脑中定位。如果最高音跳得太大，试着把它下移八度。'
        : /乐队|贝斯|编配/.test(s)
          ? '有贝斯先关掉左手，在人声停顿处用短和弦回答。吉他密集时用铺底音色，副歌再加入四分脉冲。'
          : /色彩|七和弦|九音/.test(s)
            ? '加九音保留三音，挂四暂时拿走三音。先唱旋律的长音，再切换原谱和加九音。如果两者形成刺耳的半音摩擦，撤掉新增的音。'
            : weak + ' 先把错误的题做对，再换调重试。'
  async function ask(s: string) {
    Q(s)
    B(true)
    R('')
    if (online)
      try {
        const res = await fetch('./api/teacher', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: s,
            topic,
            weak,
            accuracy: accuracy(d.results.slice(-24)),
          }),
        })
        if (!res.ok) throw Error()
        R((await res.json()).text)
      } catch {
        R('模型暂时不可用，以下为本地建议。' + local(s))
      }
    else
      R(
        (route.page === 'lab'
          ? '这一段先这样弹。' + topic.split(' · ').at(-1) + '\n'
          : route.page === 'band'
            ? '请先核对输入谱面与乐队分工。\n'
            : '') + local(s),
      )
    B(false)
  }
  return (
    <Dialog name="AI 老师" close={() => modal('')}>
      <div className="note">
        <b>{online ? '在线模型 · 提问时发送当前学习上下文' : '本地指导 · 未连接大模型'}</b>
        <p>
          {route.page === 'band'
            ? '乐队编配 · ' + get().song.k + ' 大调'
            : topic || '今日练习'}{' '}
        </p>
      </div>
      <p>
        {route.page === 'lab'
          ? '先只听当前小节，跟着节奏图拍手。下一遍关掉示范中的右手，自己补上。'
          : weak}
      </p>
      <div className="row wrap">
        {['如何换和弦？', '节奏不稳怎么办？', '乐队怎么弹？', '如何选色彩音？'].map((s) => (
          <button key={s} disabled={busy} className="soft" onClick={() => ask(s)}>
            {s}
          </button>
        ))}
      </div>
      {online && (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault()
            if (q.trim()) ask(q)
          }}
        >
          <input
            placeholder="问问当前练习…"
            maxLength={500}
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          <button className="dark" disabled={busy}>
            <Sparkles />
            提问
          </button>
        </form>
      )}
      {busy
        ? '正在思考…'
        : reply && (
            <div className="reply">
              <b>{q}</b>
              <p>{reply}</p>
            </div>
          )}
      <button
        className="primary"
        onClick={() => go({ page: 'quiz', mode: dueNow().length ? 'review' : 'mixed' })}
      >
        {dueNow().length ? '复习错题' : '开始综合热身'}
        <ArrowRight />
      </button>
    </Dialog>
  )
}
