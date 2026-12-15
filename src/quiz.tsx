import { useState, useEffect, useRef } from 'react'
import { MidiInput } from './midi'
import { Volume2, ArrowRight, Timer, CheckCircle2 } from 'lucide-react'
import { keys, chord, degrees, parse, mod, pc } from './theory'
import { modes } from './course'
import { get, save, finish, record, daily, dueNow, type Question } from './store'
import { useNav } from './nav'
import { Piano, Select, KeySelect, Title } from './ui'
import { audition } from './audio'
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
function shuffle<T>(a: T[]) {
  const b = a.slice()
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
function build(mode: string, key: string, chart: string, level: number) {
  const due =
    mode === 'review' ? Object.values(get().due) : mode === 'mixed' ? dueNow().slice(0, 3) : []
  const list = due.map((x) => x.q)
  if (mode === 'review') return list
  if (mode === 'line')
    return parse(chart, key).map((c) => ({ k: key, d: c.degree, kind: 'degree' }))
  const ds = shuffle(degrees)
  for (let i = 0; i < (mode === 'assess' ? 6 : 9); i++) {
    const kind = ['mixed', 'assess'].includes(mode)
      ? ['degree', 'key', 'shape', 'reverse', 'key', 'shape', 'degree', 'read', 'shape'][i]
      : mode
    const k =
      mode === 'assess' ? ['E', 'G', 'C', 'D', 'E', 'G'][i] : key === '随机' ? pick(keys) : key
    let d = ds[i % 7]
    if (mode === 'assess') d = ['6m', '4', '5', '2m', '5', '6m'][i]
    else if (level && ['shape', 'read', 'ear'].includes(kind))
      d = pick(
        level === 1
          ? ['1maj7', '2m7', '57', '4add9', '5sus4', '6m7']
          : ['1aug', '7dim', '1sus2', '16', '2m9', '59', '7m7b5', '1maj9'],
      )
    list.push({ kind, k, d })
  }
  return list
}
function question(q: Question) {
  const { kind, k, d } = q,
    c = chord(d, k)
  const answer = kind === 'reverse' ? d : kind === 'key' ? c.root : c.name
  const choices = shuffle(
    [
      ...new Set([
        ...degrees.map((a) => (kind === 'reverse' ? a : chord(a, k).name)),
        ...['', 'm', '7', 'maj7', 'sus4', 'add9']
          .map((x) => c.root + x)
          .filter(() => kind !== 'reverse'),
      ]),
    ].filter((s) => s !== answer),
  ).slice(0, 3)
  const target = (kind === 'key' ? [c.root] : c.notes).map(pc)
  return {
    answer,
    c,
    opts: shuffle([...choices, answer]),
    target,
    notes: c.semis.map((i) => 60 + pc(c.root) + i),
  }
}
export function Quiz() {
  const { route, back, go, context } = useNav()
  const mode = route.mode || 'mixed'
  const [k, K] = useState(route.k || daily().k),
    [level, L] = useState(0),
    [limit, T] = useState(mode === 'line' ? 10 : mode === 'assess' ? 0 : daily().limit)
  const [list, set] = useState<Question[]>([]),
    [pos, P] = useState(0),
    [score, S] = useState<boolean[]>([]),
    [times, M] = useState<number[]>([])
  const [picked, choose] = useState<number[]>([]),
    [left, time] = useState(limit),
    [result, R] = useState('')
  const started = useRef(0),
    lock = useRef(false)
  const q = list[pos],
    info = q ? question(q) : null
  const [opts, O] = useState<string[]>([])
  const streak = score.slice(score.lastIndexOf(false) + 1).length
  const correct = score.filter(Boolean).length
  function next(a: Question[], i: number) {
    P(i)
    R('')
    choose([])
    time(limit)
    lock.current = false
    started.current = performance.now()
    if (a[i]) {
      const item = question(a[i])
      O(item.opts)
      if (a[i].kind === 'ear') audition(item.notes)
    }
  }
  function begin() {
    const a = build(mode, k, route.chart || get().chart, level)
    set(a)
    S([])
    M([])
    next(a, 0)
  }
  function judge(s: string) {
    if (lock.current || !q || !info) return
    lock.current = true
    const ok = s === info.answer
    const ms = Math.round(performance.now() - started.current)
    record(q, ok, ms)
    S([...score, ok])
    M([...times, ms])
    R(ok ? '答对了' : s === '超时' ? '时间到' : '再看一次')
    if (pos === list.length - 1) {
      if (mode === 'assess')
        save({ assessment: Math.round(((correct + Number(ok)) * 100) / list.length) })
      if (route.task != null) finish(route.task)
    }
  }
  useEffect(() => {
    if (!q || result || !limit) return
    const id = setInterval(() => {
      const t = Math.ceil(limit - (performance.now() - started.current) / 1000)
      time(Math.max(0, t))
      if (t <= 0) judge('超时')
    }, 100)
    return () => clearInterval(id)
  }, [pos, list, result])
  useEffect(
    () =>
      context(
        q
          ? q.k +
              ' 大调 ' +
              modes[q.kind] +
              ' ' +
              (result ? q.d + ' = ' + info?.c.name + ' ' + result : '正在作答，不要透露答案')
          : modes[mode],
      ),
    [q, result],
  )
  const title = <Title name={modes[mode]} back={back} />
  if (!list.length)
    return (
      <div className="narrow">
        {title}
        <div className="card stack">
          <h2>
            {mode === 'assess'
              ? '用 6 道题找到练习起点'
              : mode === 'review'
                ? '重练错过的题目'
                : mode === 'line'
                  ? '按和弦谱顺序作答'
                  : '先想位置，再确认音名'}
          </h2>
          <p>
            {mode === 'assess'
              ? '跨调测试级数、琴键和和弦手型。结果用于安排训练起点。'
              : mode === 'review'
                ? '答对后会在 1、3、7 天后再次出现。'
                : mode === 'mixed'
                  ? '九道读谱与落键题，优先插入到期错题。'
                  : '每次一组，完成后查看准确率与平均反应时间。'}
          </p>
          <div className="fields">
            {!['assess', 'review'].includes(mode) && (
              <KeySelect k={k} on={K} random={mode !== 'line'} />
            )}
            {['shape', 'read', 'ear'].includes(mode) && (
              <Select
                label="范围"
                value={level}
                list={['调内三和弦', '七和弦与色彩', '扩展与变化']}
                on={L}
              />
            )}
            <Select
              label="每题时限"
              value={[0, 6, 10, 15].indexOf(limit)}
              list={['不限时', '6 秒', '10 秒', '15 秒']}
              on={(i) => T([0, 6, 10, 15][i])}
            />
          </div>
          {mode === 'line' && (
            <h3>
              {parse(route.chart || get().chart, k)
                .map((c) => c.degree)
                .join(' → ')}
            </h3>
          )}
          <p>答键盘题时逐个点选，忽略八度。再次点击可取消。听辨题请打开设备声音。</p>
          {mode === 'review' && !Object.keys(get().due).length ? (
            <b>暂时没有错题</b>
          ) : (
            <button className="primary" onClick={begin}>
              开始{mode === 'assess' ? '评估' : '训练'} <ArrowRight />
            </button>
          )}
        </div>
      </div>
    )
  if (!q || !info)
    return (
      <div className="narrow">
        {title}
        <div className="card stack">
          <h2>
            本轮完成 · {correct} / {list.length} 正确
          </h2>
          <p>
            平均反应 {(times.reduce((a, b) => a + b, 0) / times.length / 1000).toFixed(1)}{' '}
            秒　·　最高连对 {Math.max(...score.map((_, i) => i - score.lastIndexOf(false, i)))} 题
          </p>
          {['degree', 'reverse', 'key', 'shape', 'ear', 'read'].map((kind) => {
            const a = list
              .map((x, i) => (x.kind === kind ? score[i] : null))
              .filter((x) => x !== null)
            return (
              !!a.length && (
                <div className="spread" key={kind}>
                  {modes[kind]}
                  <b>
                    {a.filter(Boolean).length} / {a.length}
                  </b>
                </div>
              )
            )
          })}
          <p>
            {correct / list.length < 0.8
              ? '先放慢，唱出大调音阶，把错题的根音在键盘上找两遍。'
              : '试着缩短时限，把相同级数搬到另一个调。'}
          </p>
          <button
            className="primary"
            onClick={() =>
              go({
                page: 'lab',
                k: k === '随机' ? list.at(-1)!.k : k,
                chart: route.chart || '1 6m 4 5',
                pattern: daily().pattern,
                task: route.task === 0 && daily().practice ? 1 : undefined,
              })
            }
          >
            用到伴奏里 <ArrowRight />
          </button>
          {!!Object.keys(get().due).length && (
            <button className="soft" onClick={() => go({ page: 'quiz', mode: 'review' })}>
              错题重练
            </button>
          )}
          <button
            onClick={() => {
              set([])
              P(0)
            }}
          >
            再练一轮
          </button>
        </div>
      </div>
    )
  const { answer, c, target, notes } = info
  const touch = q.kind === 'shape' || q.kind === 'key'
  const prompts: Record<string, string> = {
    shape: '在键盘上弹出 ' + c.name,
    key: '找到第 ' + c.base + ' 级音',
    reverse: c.name + ' 对应哪个级数？',
    degree: q.d + ' 对应哪个和弦？',
    read: '高亮的是哪个和弦？',
    ear: '听到的是哪个和弦？',
  }
  return (
    <div className="narrow">
      {title}
      <div className="card stack quiz">
        <div className="spread">
          <b>
            {pos + 1} / {list.length}　·　连对 {streak}
          </b>
          <span className="row">
            <Timer />
            {limit ? left + ' 秒' : '不限时'}
          </span>
        </div>
        <progress value={pos + Number(!!result)} max={list.length} />
        <div className="question">
          <span className="tag">{q.k} 大调</span>
          <h2>{prompts[q.kind]}</h2>
          {q.kind === 'ear' && (
            <button className="soft" onClick={() => audition(notes)}>
              <Volume2 /> 重听
            </button>
          )}
        </div>
        {(touch || q.kind === 'read' || result) && (
          <Piano
            lo={60}
            hi={72}
            classes
            right={result || q.kind === 'read' ? target : picked}
            tap={(m) => {
              if (!result && touch) {
                const x = mod(m)
                choose(picked.includes(x) ? picked.filter((y) => x !== y) : [...picked, x])
              }
            }}
          />
        )}
        <div hidden={!touch || !!result}>
          <MidiInput
            onNote={(m) => {
              if (!result && touch) choose((a) => [...new Set([...a, mod(m)])])
            }}
          />
        </div>
        {!result ? (
          touch ? (
            <>
              <div className="spread">
                <p>
                  已选 {picked.length} / {target.length} 个不同音
                </p>
                <button onClick={() => choose([])}>清空</button>
              </div>
              <button
                className="primary"
                disabled={!picked.length}
                onClick={() =>
                  judge(
                    picked.length === target.length && picked.every((m) => target.includes(m))
                      ? answer
                      : '错',
                  )
                }
              >
                提交答案
              </button>
            </>
          ) : (
            <div className="options">
              {opts.map((s) => (
                <button key={s} onClick={() => judge(s)}>
                  {s}
                </button>
              ))}
            </div>
          )
        ) : (
          <>
            <div className={'note ' + (score.at(-1) ? 'good' : '')}>
              <b>
                {result} ·{' '}
                {q.kind === 'key'
                  ? c.base + ' 级 = ' + answer
                  : c.degree + ' = ' + c.name + '　' + c.notes.join(' · ')}
              </b>
              <p>
                {q.kind === 'key'
                  ? '从主音向上唱到目标音。'
                  : '根音是 ' +
                    c.root +
                    '，' +
                    (c.q.startsWith('m') && !c.q.startsWith('maj')
                      ? '小三度决定小调色彩。'
                      : c.q.includes('sus')
                        ? '挂留音替代三音。'
                        : '先找根音，再按高亮核对其余音。')}
                {!score.at(-1) && ' 已加入错题。'}
              </p>
              <button onClick={() => audition(q.kind === 'key' ? [notes[0]] : notes)}>
                <Volume2 /> 听答案
              </button>
            </div>
            <button className="primary" onClick={() => next(list, pos + 1)}>
              <CheckCircle2 />
              {pos === list.length - 1 ? '查看结果' : '下一题'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
