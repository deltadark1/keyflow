import { useState, useEffect, useRef } from 'react'
import { MidiInput } from './midi'
import { Volume2, ArrowRight, Timer, CheckCircle2 } from 'lucide-react'
import { keys, chord, degrees, parse, mod, pc } from './theory'
import { modes } from './course'
import { get, save, finish, record, daily, dueNow, type Question, roundIndex } from './store'
import {
  rotation,
  families,
  familyLabels,
  scales,
  drillTones,
  correctKeys,
  labelOf,
  positions,
} from './rotation'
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
  const deck = shuffle(keys)
  for (let i = 0; i < (mode === 'assess' || key === '随机' ? 12 : 9); i++) {
    const kind = ['mixed', 'assess'].includes(mode)
      ? [
          'degree',
          'key',
          'shape',
          'reverse',
          'key',
          'shape',
          'degree',
          'read',
          'shape',
          'key',
          'reverse',
          'degree',
        ][i]
      : mode
    const k =
      mode === 'assess'
        ? ['E', 'G', 'C', 'D', 'A', 'F', 'Bb', 'Db', 'Ab', 'B', 'F#', 'Eb'][i]
        : key === '随机'
          ? deck[i]
          : key
    let d = ds[i % 7]
    if (mode === 'assess')
      d = ['6m', '4', '5', '2m', '5', '6m', '3m', '4', '1', '7dim', '2m', '5'][i]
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
  const drill = drillTones(q)
  const target = drill ? drill.map((x) => x.m) : (kind === 'key' ? [c.root] : c.notes).map(pc)
  return {
    answer,
    c,
    opts: shuffle([...choices, answer]),
    target,
    notes: drill ? target : c.semis.map((i) => 60 + pc(c.root) + i),
    drill,
  }
}
export function Quiz() {
  const { route, back, go, context } = useNav()
  const mode = route.mode || 'mixed'
  const cycle = mode === 'cycle',
    custom = mode === 'voicing' || mode === 'scale'
  const [family, changeFamily] = useState(0),
    [inversion, invert] = useState(0)
  const [round] = useState(roundIndex)
  const [offset, resume] = useState(() => {
    const last = get()
      .results.filter((r) => r.cycle === round && r.slot != null)
      .at(-1)
    return last && last.slot! < 35 ? last.slot! + 1 : 0
  })
  const [k, K] = useState(route.k || daily().k),
    [level, L] = useState(0),
    [limit, T] = useState(
      mode === 'line'
        ? 10
        : mode === 'assess' || custom || cycle || mode === 'review'
          ? 0
          : daily().limit,
    )
  const [list, set] = useState<Question[]>([]),
    [pos, P] = useState(0),
    [score, S] = useState<boolean[]>([]),
    [times, M] = useState<number[]>([])
  const [picked, choose] = useState<number[]>([]),
    [left, time] = useState(limit),
    [result, R] = useState('')
  const started = useRef(0),
    lock = useRef(false)
  const soundTimers = useRef<number[]>([])
  function silence() {
    soundTimers.current.forEach(clearTimeout)
    soundTimers.current = []
  }
  useEffect(() => silence, [])
  function hear() {
    if (!info) return
    silence()
    if (q.scaleId == null) return audition(q.kind === 'key' ? [info.notes[0]] : info.notes)
    audition([info.notes[0]], 0, 0.26)
    soundTimers.current = info.notes
      .slice(1)
      .map((m, i) => window.setTimeout(() => audition([m], 0, 0.26), 300 * (i + 1)))
  }
  const q = list[pos],
    info = q ? question(q) : null
  const [opts, O] = useState<string[]>([])
  const streak = score.slice(score.lastIndexOf(false) + 1).length
  const correct = score.filter(Boolean).length
  function next(a: Question[], i: number) {
    silence()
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
    let a: Question[]
    if (cycle) {
      const all = rotation(round).map((x, slot) => ({ ...x, cycle: round, slot }))
      a = [
        ...(offset
          ? []
          : dueNow()
              .slice(0, 3)
              .map((x) => x.q)),
        ...all.slice(offset),
      ]
    } else if (custom) {
      a = shuffle(keys).map((key) =>
        mode === 'voicing'
          ? { k: key, d: '1' + families[family], kind: mode, inv: inversion }
          : { k: key, d: '1', kind: mode, scaleId: family },
      )
    } else a = build(mode, k, route.chart || get().chart, level)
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
      if (cycle) finish(0)
      else if (route.task != null) finish(route.task)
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
              ' · ' +
              modes[q.kind] +
              ' ' +
              (result
                ? labelOf(q) +
                  ' ' +
                  (info?.drill?.map((t) => t.n).join(' ') || info?.c.name) +
                  ' ' +
                  result
                : '正在作答，不要透露答案')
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
            {cycle
              ? '十二调 × 三轮'
              : custom
                ? '选定一个主题，练遍十二个根音'
                : mode === 'assess'
                  ? '用 12 道题找到练习起点'
                  : mode === 'review'
                    ? '重练错过的题目'
                    : mode === 'line'
                      ? '按和弦谱顺序作答'
                      : '先想位置，再确认音名'}
          </h2>
          <p>
            {cycle
              ? '每调先找一个音级，再读一个和弦，最后在十二个根音上弹同一类和弦。连续完成七组可覆盖每调全部七级。错题另加，离开后可接着练。'
              : custom
                ? '练习琴键范围为 C3 到 C5。可用屏幕琴或对应八度的 MIDI 键盘。'
                : mode === 'assess'
                  ? '跨调测试级数、琴键和和弦手型。结果用于安排训练起点。'
                  : mode === 'review'
                    ? '答对后会在 1、3、7 天后再次出现。'
                    : mode === 'mixed'
                      ? '九道读谱与落键题，优先插入到期错题。'
                      : '每次一组。选择随机会练遍十二调，完成后查看准确率与平均反应时间。'}
          </p>
          <div className="fields">
            {custom && (
              <Select
                label={mode === 'scale' ? '音阶' : '和弦性质'}
                value={family}
                list={mode === 'scale' ? scales.map((s) => s[0]) : familyLabels}
                on={(i) => {
                  changeFamily(i)
                  invert(0)
                }}
              />
            )}
            {mode === 'voicing' && (
              <Select
                label="最低音"
                list={positions(families[family])}
                value={inversion}
                on={invert}
              />
            )}
            {!custom && !cycle && !['assess', 'review'].includes(mode) && (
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
          {cycle && (
            <div className="note">
              第 {round + 1} 组 · {familyLabels[round % families.length]}　
              {offset > 0 ? '已练 ' + offset + ' / 36 题' : '36 道必练题'}
              <p>
                本组和弦名称以 C 为例，实际会换遍十二个根音。各轮都包含
                C、D♭、D、E♭、E、F、F♯、G、A♭、A、B♭、B。
              </p>
            </div>
          )}
          <p>
            {mode === 'scale'
              ? '从指定音开始，依次点到高八度主音。'
              : mode === 'voicing'
                ? '以指定音为最低音，其他构成音放在其上一个八度内。扩展和弦在此核对完整构成，实际伴奏可以省音。'
                : '音级和普通落键题忽略八度。转位题需核对具体八度，音阶题还要核对顺序。'}
          </p>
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
          {(cycle || custom) && (
            <p>
              {cycle ? '已完成十二调三轮。' : '本轮覆盖十二个根音。'}
              正确率和用时按实际回答统计，可在「我的」查看各调成绩。
            </p>
          )}
          {['degree', 'reverse', 'key', 'shape', 'ear', 'read', 'voicing', 'scale'].map((kind) => {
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
                chart:
                  route.chart ||
                  (mode === 'voicing'
                    ? '1' + families[family]
                    : cycle
                      ? '1' + families[round % families.length] + ' 4 5 1'
                      : '1 6m 4 5'),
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
              resume(0)
              P(0)
            }}
          >
            再练一轮
          </button>
        </div>
      </div>
    )
  const { answer, c, target, notes } = info
  const touch = q.kind === 'shape' || q.kind === 'key' || !!info.drill
  const isScale = q.scaleId != null
  function tap(m: number, midi = false) {
    if (result || !touch) return
    const a = info?.drill ? m : mod(m)
    choose((old) =>
      isScale
        ? [...old, a]
        : old.includes(a)
          ? midi
            ? old
            : old.filter((v) => v !== a)
          : [...old, a],
    )
  }
  const prompts: Record<string, string> = {
    shape: '在键盘上弹出 ' + c.name,
    key: '找到第 ' + c.base + ' 级音',
    reverse: c.name + ' 对应哪个级数？',
    degree: q.d + ' 对应哪个和弦？',
    read: '高亮的是哪个和弦？',
    ear: '听到的是哪个和弦？',
    voicing: labelOf(q),
    scale: q.k + ' ' + labelOf(q),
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
          <span className="tag">
            {q.slot != null
              ? '第 ' + (1 + Math.floor(q.slot / 12)) + ' 轮 · ' + (1 + (q.slot % 12)) + '/12　'
              : ''}
            {q.k}
            {info.drill ? ' 起始根音' : ' 大调'}
          </span>
          <h2>{prompts[q.kind]}</h2>
          {info.drill && (
            <p>
              {isScale
                ? '从 ' + q.k + '3 开始，依次上行到高八度。'
                : '最低音 ' + info.drill[0].n + '，其余构成音在其上一个八度内。'}
            </p>
          )}
          {q.kind === 'ear' && (
            <button className="soft" onClick={() => audition(notes)}>
              <Volume2 /> 重听
            </button>
          )}
        </div>
        {(touch || q.kind === 'read' || result) && (
          <Piano
            lo={info.drill ? 48 : 60}
            hi={72}
            classes={!info.drill}
            right={result || q.kind === 'read' ? target : picked}
            tap={(m) => tap(m)}
          />
        )}
        <div hidden={!touch || !!result}>
          <MidiInput onNote={(m) => tap(m, true)} />
        </div>
        {!result ? (
          touch ? (
            <>
              <div className="spread">
                <p>
                  已选 {picked.length} / {target.length} 个音
                </p>
                <button onClick={() => choose([])}>清空</button>
              </div>
              <button
                className="primary"
                disabled={!picked.length}
                onClick={() => judge(correctKeys(q, picked, target) ? answer : '错')}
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
                {info.drill
                  ? labelOf(q) + '　' + info.drill.map((t) => t.n).join(' · ')
                  : q.kind === 'key'
                    ? c.base + ' 级 = ' + answer
                    : c.degree + ' = ' + c.name + '　' + c.notes.join(' · ')}
              </b>
              <p>
                {isScale
                  ? scales[q.scaleId!][2]
                  : q.inv != null
                    ? '检查最低音和手型。构成音按根音起算为 ' + c.notes.join('、') + '。'
                    : q.kind === 'key'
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
              <button onClick={hear}>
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
