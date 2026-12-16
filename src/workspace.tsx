import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Timer,
  Headphones,
  Star,
  Layers,
  Piano as Keys,
  Compass,
  Play,
  RotateCcw,
} from 'lucide-react'
import { useNav } from './nav'
import { Piano } from './ui'
import { audition } from './audio'
import { keys, pc, mod, chord, qualities, scale, analyze, aliases, type Chord } from './theory'
import { families, scales, scaleTones } from './rotation'
import { compact, playable } from './voice'
import { Interval, Note } from 'tonal'
import {
  familyGroup,
  substitutes,
  progressions,
  formula,
  parseSheet,
  roman,
  numberSymbol,
  readings,
  matches,
  candidates,
  lookup,
  tones,
  chordNames,
  roots,
  intervalNames,
  intervals,
  circle,
  signatures,
} from './library'
import {
  invFamilies,
  topics,
  scope,
  mix,
  question,
  sameKeys,
  latest,
  record,
  span,
  routes,
  type Seed,
  type Attempt,
} from './practice'
import { useData, get, save, today } from './store'
import { foundation } from './lessons'
export const modern = ['today', 'topics', 'book', 'sheet', 'report', 'setup', 'round', 'path']
const tabs = ['和弦', '音阶', '进行', '音程', '五度圈', '反查', '术语']
function Select({
  name,
  items,
  val,
  set,
}: {
  name: string
  items: readonly string[]
  val: number
  set: (i: number) => void
}) {
  return (
    <label className="field">
      {name}
      <select aria-label={name} value={val} onChange={(e) => set(+e.target.value)}>
        {items.map((v, i) => (
          <option key={i} value={i}>
            {v}
          </option>
        ))}
      </select>
    </label>
  )
}
function Tonic({ k, set }: { k: string; set: (k: string) => void }) {
  return <Select name="主音" items={roots} val={roots.indexOf(k)} set={(i) => set(roots[i])} />
}
function Header({ title, sub }: { title: string; sub?: string }) {
  const { back } = useNav()
  return (
    <div className="row khead">
      <button className="soft" aria-label="返回" onClick={back}>
        <ArrowLeft />
      </button>
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
    </div>
  )
}
function useSound() {
  const timer = useRef<number[]>([])
  function stop() {
    timer.current.forEach(clearTimeout)
    timer.current = []
  }
  useEffect(() => stop, [])
  return (steps: number[][], speed = 530) => {
    stop()
    steps.forEach((a, i) => {
      const hit = () => audition(a, 0, speed / 1080)
      if (!i) hit()
      else timer.current.push(window.setTimeout(hit, i * speed))
    })
  }
}
const playChart = (cs: Chord[]) =>
  cs.map((c) => [36 + pc(c.bass), ...compact(playable(c), 0, 52).map((x) => x.m)])
const rate = (a: Attempt[]) =>
  a.length ? Math.round((a.filter((x) => x.ok).length * 100) / a.length) + '%' : '未练'
function median(a: Attempt[]) {
  const ms = a
    .filter((x) => x.ok && x.ms > 0)
    .map((x) => x.ms)
    .sort((a, b) => a - b)
  return ms.length
    ? ((ms[Math.floor(ms.length / 2)] + ms[Math.floor((ms.length - 1) / 2)]) / 2000).toFixed(1) +
        ' 秒'
    : '—'
}
function order(log: Attempt[]) {
  const scores = topics.map((_, t) => {
    const a = log.filter((x) => x.t === t).slice(-12)
    return {
      t,
      score: a.length ? a.reduce((n, x) => n + (!x.ok ? 2 : x.slow ? 1 : 0), 0) / a.length : -1,
    }
  })
  return scores.sort((a, b) => b.score - a.score)
}
function useBegin() {
  const { go } = useNav()
  return (deck: Seed[], limit = 0) => {
    if (!deck.length) return
    if (get().run && !confirm('正在练习的进度将换成新一轮，已答记录保留。继续吗？')) return
    save({
      run: {
        deck: deck.map(({ t, d, i, k, j, line, typed, limit: prior }) => ({
          t,
          d,
          i,
          k,
          j,
          line,
          typed: !!typed,
          limit: prior ?? limit,
        })),
        cursor: 0,
        limit,
        right: 0,
        slow: 0,
      },
    })
    go({ page: 'round' })
  }
}
function make(t: number, d: number, k: string, i: number, j: number, line?: string): Seed {
  const count = scope(t, d).length
  return {
    t,
    d,
    k,
    i: count ? i % count : 0,
    j:
      t === 5 && (d < 2 || d === 4)
        ? j % chord(k + invFamilies[i % count], k).notes.length
        : (t === 9 && d === 2) || t === 8 || t === 12 || t === 10 || line
          ? j
          : t === 3 && !d
            ? j % 8
            : t === 0 || t === 6 || t === 7 || (t === 11 && d >= 3)
              ? j % 7
              : 0,
    line,
  }
}
function Today() {
  const { go } = useNav(),
    { attempts: a, run } = useData(),
    begin = useBegin()
  const due = latest(a)
      .filter(
        (x) =>
          x.at <= Date.now() &&
          x.t !== 11 &&
          !(x.t === 9 && x.d === 4) &&
          !(x.t === 12 && x.d === 2),
      )
      .sort((a, b) => a.stage - b.stage || a.at - b.at),
    done = a.filter((x) => x.date === today()),
    weak = order(a)[0]
  const [size, S] = useState(0)
  const length = [5, 10, 20, 30][size]
  function daily() {
    const seq = [0, 6, 4, 7, 9, 1, 2, 3, 5, 8, 10]
    const list: Seed[] = due.slice(0, Math.ceil(length / 2))
    const offset = a.length
    while (list.length < length) {
      const j = list.length + offset
      const ref = list.length % 3 === 2 ? due[j % Math.max(1, due.length)] : undefined
      if (ref) {
        list.push({ ...ref, k: keys[(pc(ref.k) + 7) % 12] })
        continue
      }
      const t = seq[j % seq.length],
        d = Math.floor(j / 11) % (topics[t].length - 2)
      const dir = t === 9 && d === 4 ? 0 : d
      const en = starter(t, dir)
      list.push(make(t, dir, keys[(Math.floor(j / 5) * 7) % 12], en[j % en.length], j % 7))
    }
    begin(list)
  }
  return (
    <>
      <div className="spread">
        <div>
          <span className="eyeline">KEYFLOW　/　0.2 预览版</span>
          <h1>今天练点什么？</h1>
        </div>
        <button className="soft" onClick={() => go({ page: 'home' })}>
          经典版入口
        </button>
      </div>
      <section className="khero">
        <div className="stack">
          <span className="badge">
            <Timer /> {run ? '未完成的练习' : '无琴短练　·　预计用时'}
          </span>
          <h2>
            {run
              ? '继续第 ' + (run.cursor + 1) + ' / ' + run.deck.length + ' 题'
              : due.length
                ? '先复习，再换个调'
                : '把乐理练成直觉'}
          </h2>
          <p>
            {run
              ? topics[run.deck[run.cursor].t][0]
              : due.length
                ? due.length + ' 道待巩固，优先安排错题和慢题。'
                : '认琴键、拆和弦、读级数，手机上就能练。'}
          </p>
          {!run && (
            <div className="chips">
              {[3, 5, 10, 15].map((n, i) => (
                <button className={i === size ? 'sel' : ''} key={n} onClick={() => S(i)}>
                  {n} 分钟
                </button>
              ))}
            </div>
          )}
          <button className="primary" onClick={() => (run ? go({ page: 'round' }) : daily())}>
            {run ? '继续练习' : '开始短练 · ' + length + ' 题'}
            <ArrowRight />
          </button>
        </div>
        <div className="illustration" aria-hidden="true">
          <b>
            G<span>/B</span>
          </b>
          <div>
            {span(10).map((i) => (
              <i key={i} className={[6, 8].includes(i) || i === 4 ? 'lit' : ''} />
            ))}
          </div>
        </div>
      </section>
      <div className="metrics">
        {[
          ['今日答题', done.length],
          ['今日正确率', rate(done)],
          ['答对用时中位', median(done)],
          ['待巩固', due.length],
        ].map(([l, n]) => (
          <div key={l}>
            <small>{l}</small>
            <strong>{n}</strong>
          </div>
        ))}
      </div>
      <div className="spread">
        <h2>从一个问题开始</h2>
        <button onClick={() => go({ page: 'topics' })}>
          全部专项 <ChevronRight />
        </button>
      </div>
      <div className="kgrid">
        {[
          ['不知道学什么', '按目标选路线，先看例题', 'path', Compass],
          ['想多认识些套路', progressions.length + ' 条进行 · 听辨与移调', 'book', Layers],
          ['遇到陌生和弦', '查构成、转位与琴键', 'book', Keys],
          ['拿到一段谱', '看级数、低音与调外音', 'sheet', BookOpen],
        ].map(([label, hint, page, Icon], i) => (
          <button
            key={i}
            className="card focusTile"
            onClick={() => go({ page: String(page), book: i === 1 ? 2 : 0 })}
          >
            <Icon />
            <div>
              <h3>{String(label)}</h3>
              <p>{String(hint)}</p>
            </div>
            <ChevronRight />
          </button>
        ))}
      </div>
      <div className="card stack">
        <h3>{weak.score > 0 ? '建议巩固 · ' + topics[weak.t][0] : '摸底与工具'}</h3>
        <div className="row wrap">
          {weak.score > 0 && (
            <button className="primary" onClick={() => go({ page: 'setup', topic: weak.t })}>
              练薄弱项
            </button>
          )}
          <button
            className="soft"
            onClick={() => begin(span(11).map((t) => make(t, 0, keys[t], t % 4, t)))}
          >
            11 题快速摸底
          </button>
          <button className="soft" onClick={() => go({ page: 'lab' })}>
            伴奏实验室
          </button>
          <button className="soft" onClick={() => go({ page: 'band' })}>
            乐队编配
          </button>
          <button className="soft" onClick={() => go({ page: 'me' })}>
            记录与备份
          </button>
        </div>
      </div>
    </>
  )
}
function MiniLesson({ t }: { t: number }) {
  const lesson = foundation[t],
    play = useSound(),
    [side, S] = useState(0)
  const notes = (side ? lesson.b : lesson.a).split(' ')
  const pitches = notes.map((n) => 48 + pc(notes[0]) + mod(pc(n) - pc(notes[0])))
  if (t === 4) pitches[pitches.length - 1] += 12
  if (t === 9 || t === 12) for (let i = 0; i < notes.length; i++) pitches[i] = 48 + pc(notes[i])
  return (
    <div className="stack">
      {lesson.before.length > 0 && (
        <small>建议先了解　{lesson.before.map((x) => topics[x][0]).join('、')}</small>
      )}
      <p>{lesson.text}</p>
      <div className="chips">
        {[lesson.a, lesson.b].map((x, i) => (
          <button key={i} className={side === i ? 'sel' : ''} onClick={() => S(i)}>
            {i ? 'B' : 'A'}　{x}
          </button>
        ))}
      </div>
      <Piano lo={48} hi={76} right={pitches} />
      <div className="row wrap">
        <button
          className="soft"
          onClick={() =>
            play(
              pitches.map((n) => [n]),
              380,
            )
          }
        >
          逐音听
        </button>
        <button className="soft" onClick={() => play([pitches], 900)}>
          一起听
        </button>
      </div>
      <b>试一试　{lesson.task}</b>
    </div>
  )
}
function Topics({ path = false }: { path?: boolean }) {
  const { go } = useNav(),
    { attempts: a } = useData(),
    [r, R] = useState(0),
    begin = useBegin()
  const ids = path ? routes[r].ids : span(topics.length)
  return (
    <>
      <Header
        title={path ? '系统学习' : '专项训练'}
        sub={path ? '建议按序学习，熟悉的环节可跳过。' : '选一个方向，固定难点或混合练习。'}
      />
      <div className="row wrap">
        {path ? (
          <Select name="学习目标" items={routes.map((x) => x.name)} val={r} set={R} />
        ) : (
          <button className="soft" onClick={() => go({ page: 'path' })}>
            按目标学习 <ArrowRight />
          </button>
        )}
        <button className="soft" onClick={() => go({ page: 'train' })}>
          经典训练与 MIDI
        </button>
      </div>
      <div className={path ? 'stack' : 'kgrid'}>
        {ids.map((t, i) => {
          const row = topics[t],
            logs = a.filter((x) => x.t === t)
          return (
            <section className="card stack" key={t}>
              <div className="spread">
                <span className="eyeline">
                  {String(i + 1).padStart(2, '0')}　/　{row.length - 2} 个方向
                </span>
                <small>{rate(logs)}</small>
              </div>
              <h2>{row[0]}</h2>
              <p>{path ? row[1] : row.slice(2).join(' · ')}</p>
              {path && (
                <details>
                  <summary>分步讲解 · A/B 对照</summary>
                  <MiniLesson t={t} />
                  <hr />
                  <Example seed={make(t, 0, 'C', 0, 1)} />
                </details>
              )}
              <button
                className={path ? 'primary' : 'soft'}
                onClick={() => go({ page: 'setup', topic: t })}
              >
                进入专项 <ArrowRight />
              </button>
            </section>
          )
        })}
      </div>
      {path && (
        <button
          className="primary"
          onClick={() => begin(ids.flatMap((t) => [make(t, 0, 'G', 1, 2), make(t, 1, 'D', 2, 3)]))}
        >
          路线检测 · {ids.length * 2} 题
        </button>
      )}
    </>
  )
}
function Example({ seed }: { seed: Seed }) {
  const [q] = useState(() => question(seed)),
    play = useSound()
  return (
    <div className="stack">
      <strong>{q.title}</strong>
      {q.sound && (
        <button className="soft" onClick={() => play(q.sound!)}>
          听示例
        </button>
      )}
      <p>
        {q.answer}　{q.why}
      </p>
    </div>
  )
}
function starter(t: number, d: number) {
  const len = scope(t, d).length
  if (t === 9 || (t === 8 && d === 2))
    return progressions.flatMap((p, i) => (p.level === 1 ? [i] : []))
  if (t === 4 || (t === 11 && !d)) return [0, 1, 2, 3, 6, 7, 8]
  if (t === 1 || (t === 11 && d === 1)) return [1, 2, 4, 5, 6, 9]
  return span(Math.max(1, Math.min(6, len)))
}
function Setup() {
  const { route, go } = useNav(),
    t = route.topic ?? 0,
    row = topics[t],
    begin = useBegin()
  const [d, D] = useState(route.direction ?? 0),
    [key, K] = useState(route.k || '随机'),
    [pool, P] = useState<number[]>(route.item != null ? [route.item] : []),
    [count, N] = useState(0),
    [limit, L] = useState(0),
    [level, H] = useState(0),
    [filter, F] = useState(''),
    [typing, Y] = useState(false)
  const mixed = d === row.length - 2
  const labels = scope(t, d),
    fromChart = route.chart
  const options = labels
    .map((s, i) => ({ s, i }))
    .filter((x) => x.s.toLowerCase().includes(filter.toLowerCase()))
  const sizes = [5, 10, 20, 30]
  function start() {
    const ks = key === '随机' ? mix(keys) : [key]
    const choices = pool.length
      ? mix(pool)
      : mix(level ? span(Math.max(1, labels.length)) : starter(t, d))
    const js = mix(
      span(
        fromChart
          ? parseSheet(fromChart, ks[0]).length
          : t === 10 && d === 2
            ? 13
            : t === 9 && d === 2
              ? 12
              : t === 3 && !d
                ? 8
                : 7,
      ),
    )
    const deck = span(sizes[count]).map((j) => {
      const dir = mixed ? j % (row.length - 2) : d
      const max = scope(t, dir).length
      const idx = mixed
        ? level
          ? Math.floor(Math.random() * max)
          : mix(starter(t, dir))[0]
        : choices[j % choices.length]
      return make(t, dir, ks[j % ks.length], idx, js[j % js.length] + (t === 8 ? j : 0), fromChart)
    })
    begin(
      deck.map((x) => ({ ...x, typed: typing })),
      [0, 3, 5, 10, 15][limit],
    )
  }
  return (
    <>
      <Header title={row[0]} />
      <section className="card stack">
        <p>{row[1]}</p>
        <div className="fields">
          <Select
            name="训练方向"
            items={fromChart ? row.slice(2, 4) : [...row.slice(2), '混合方向']}
            val={d}
            set={(v) => {
              D(v)
              Y(false)
              if (!scope(t, v).length || scope(t, v).length !== labels.length) P([])
              F('')
            }}
          />
          <Select
            name="调性 / 根音"
            items={['随机', ...roots]}
            val={['随机', ...roots].indexOf(key)}
            set={(v) => K(['随机', ...roots][v])}
          />
          <Select name="每轮题量" items={sizes.map((x) => x + ' 题')} val={count} set={N} />
          <Select
            name="慢题阈值"
            items={['自动 · 按题型', '3 秒', '5 秒', '10 秒', '15 秒']}
            val={limit}
            set={L}
          />
        </div>
        {key !== '随机' && (
          <div className="row wrap">
            <small>固定主音和单个条目时，同题会重复巩固。</small>
            <button className="soft" onClick={() => K('随机')}>
              换成随机十二调
            </button>
          </div>
        )}
        {fromChart && <p>取自当前谱面 · {fromChart}</p>}
        {(labels.length > 0 || mixed) && (
          <div className="row wrap">
            {['入门范围', '全部难度'].map((n, i) => (
              <button
                className={level === i && !pool.length ? 'primary' : 'soft'}
                key={i}
                onClick={() => {
                  H(i)
                  P([])
                }}
              >
                {n}
              </button>
            ))}
            <small>
              {pool.length ? '自选 ' + pool.length + ' 项' : level ? '含进阶内容' : '常用基础项'}
            </small>
          </div>
        )}
        {labels.length > 0 && (
          <details open={!!route.item || route.item === 0}>
            <summary>自选范围 · {labels.length} 项，可多选</summary>
            <input
              placeholder="筛选名称或符号"
              value={filter}
              onChange={(e) => F(e.target.value)}
            />
            {(t === 4 || t === 9 || (t === 8 && d === 2) || (t === 11 && !d)) && (
              <div className="chips" style={{ marginBlock: 10 }}>
                {[
                  ...new Set(
                    t === 4 || t === 11
                      ? families.map(familyGroup)
                      : progressions.map((p) => p.group),
                  ),
                ].map((g) => (
                  <button
                    key={g}
                    onClick={() =>
                      P(
                        labels.flatMap((_, i) =>
                          (t === 4 || t === 11
                            ? familyGroup(families[i])
                            : progressions[i].group) === g
                            ? [i]
                            : [],
                        ),
                      )
                    }
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}
            <div className="chips scrollchips">
              {options.map(({ s, i }) => (
                <button
                  className={pool.includes(i) ? 'sel' : ''}
                  key={i}
                  onClick={() => P(pool.includes(i) ? pool.filter((x) => x !== i) : [...pool, i])}
                >
                  {s}
                </button>
              ))}
            </div>
          </details>
        )}
        {[4, 6, 7, 8].includes(t) &&
          !mixed &&
          !(t === 4 && [2, 3].includes(d)) &&
          !(t === 6 && d === 3) && (
            <label>
              <input type="checkbox" checked={typing} onChange={(e) => Y(e.target.checked)} />{' '}
              隐藏选项，手动拼写（符号按示例）
            </label>
          )}
        <details>
          <summary>查看示例题</summary>
          <Example
            key={[d, pool[0], key].join()}
            seed={make(t, mixed ? 0 : d, key === '随机' ? 'C' : key, pool[0] ?? 0, 1, fromChart)}
          />
        </details>
        <button className="primary" onClick={start}>
          <Play />
          开始训练 · {sizes[count]} 题
        </button>
      </section>
      <button
        className="soft"
        onClick={() =>
          go({ page: 'book', book: t === 3 ? 1 : t === 9 ? 2 : t === 1 ? 3 : t === 2 ? 4 : 0 })
        }
      >
        先查字典
      </button>
    </>
  )
}

function Staff({ notes }: { notes: string[] }) {
  const pos = (n: string) => 'CDEFGAB'.indexOf(n[0])
  return (
    <svg style={{ width: '100%', height: 155 }} viewBox="0 0 280 156" aria-label="高音谱表">
      {span(5).map((i) => (
        <path stroke="#524d46" strokeWidth="1.3" key={i} d={'M12 ' + (44 + i * 16) + ' h256'} />
      ))}
      <path
        stroke="#242422"
        fill="none"
        strokeWidth="3"
        d="M52 100 C75 90 57 64 40 83 C24 105 74 120 65 86 C57 56 12 88 29 103 C4 77 72 56 46 17 Q32 28 45 72 L56 129 Q55 145 40 134"
      />
      {notes.map((n, i) => {
        const j = pos(n) + (pos(n) < pos(notes[0]) ? 7 : 0),
          y = 124 - j * 8
        return (
          <g key={i}>
            {(j === 0 || j === 12) && <path stroke="#333" d={'M137 ' + y + 'h36'} />}
            <ellipse cx="155" cy={y} rx="11" ry="7" transform={'rotate(-16 155 ' + y + ')'} />
            <text x={128 - (i % 2) * 26} y={y + 6} textAnchor="end" fontSize="20">
              {n.slice(1).replaceAll('#', '♯').replaceAll('b', '♭')}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
function Round() {
  const [run, update] = useState(get().run),
    { go } = useNav()
  const [summary, S] = useState<typeof run>(null)
  if (summary || !run)
    return (
      <section className="card stack">
        <span className="eyeline">SESSION　/　完成</span>
        <h1>{summary ? summary.right + ' / ' + summary.deck.length + ' 题答对' : '本轮已结束'}</h1>
        <p>{summary?.slow} 道答对但偏慢。错题与慢题已分别记录。</p>
        <button className="primary" onClick={() => go({ page: 'report' })}>
          查看薄弱项 <ArrowRight />
        </button>
        <button className="soft" onClick={() => go({ page: 'topics' })}>
          继续选专项
        </button>
      </section>
    )
  return (
    <Exercise
      key={run.cursor}
      item={run.deck[run.cursor]}
      run={run}
      done={(x) => (get().run ? update(get().run) : S(x))}
    />
  )
}
function Exercise({
  item,
  done,
  run,
}: {
  item: Seed
  run: NonNullable<ReturnType<typeof get>['run']>
  done: (v: NonNullable<ReturnType<typeof get>['run']>) => void
}) {
  const { go } = useNav(),
    [q] = useState(() => question(item)),
    [picked, P] = useState<number[]>([]),
    [word, W] = useState(''),
    [fb, B] = useState<Attempt>(),
    [paused, H] = useState(false)
  const clock = useRef(0),
    play = useSound(),
    [heard, E] = useState(false)
  useEffect(() => {
    clock.current = performance.now()
    const blur = () => {
      if (document.hidden) {
        H(true)
        clock.current = 0
      }
    }
    document.addEventListener('visibilitychange', blur)
    return () => document.removeEventListener('visibilitychange', blur)
  }, [])
  const limit =
    item.limit ||
    ((q.target?.length ?? 0) > 1 || item.typed || item.t === 9 || (item.t === 8 && item.d === 2)
      ? 15
      : 6)
  function submit(value: string) {
    if (fb || paused) return
    const norm = (s: string) =>
      s.trim().replaceAll('♭', 'b').replaceAll('♯', '#').replace(/\s+/g, ' ')
    const ok = q.target ? sameKeys(picked, q.target, q.order) : norm(value) === norm(q.answer)
    const ms =
      clock.current && !q.sound ? Math.max(1, Math.round(performance.now() - clock.current)) : 0
    const a = get().attempts,
      x = record(item, a, today(), ms, ok, ok && ms > limit * 1000)
    const next = {
      ...run,
      cursor: run.cursor + 1,
      right: run.right + Number(ok),
      slow: run.slow + Number(x.slow),
    }
    W(value)
    B(x)
    save({ attempts: [...a, x], run: next.cursor >= run.deck.length ? null : next })
  }
  const title = topics[item.t][item.d + 2]
  const detail = scope(item.t, item.d)[item.i]
  const hint =
    item.t === 4 || (item.t === 11 && item.d === 0)
      ? 0
      : item.t === 3 || (item.t === 11 && item.d === 2)
        ? 1
        : item.t === 9 || (item.t === 8 && item.d === 2)
          ? 2
          : item.t === 1 || (item.t === 11 && item.d === 1)
            ? 3
            : null
  return (
    <section className="card stack exercise">
      <div className="spread">
        <span className="eyeline">
          {title}　{run.cursor + 1} / {run.deck.length}
        </span>
        <button onClick={() => go({ page: 'today' })}>暂存退出</button>
      </div>
      <progress value={run.cursor + Number(!!fb)} max={run.deck.length} />
      {paused && !fb ? (
        <button className="primary" onClick={() => H(false)}>
          继续本题 · 不计时
        </button>
      ) : (
        <>
          <h2>{q.title}</h2>
          {q.sound ? (
            <button
              className="soft"
              onClick={() => {
                play(q.sound!)
                E(true)
              }}
            >
              <Headphones />
              {heard ? '重听' : '播放题目'}
            </button>
          ) : (
            <small>超过 {limit} 秒标为慢题，不强制交卷</small>
          )}
          {q.staff && <Staff notes={q.staff} />}
          {q.voicing && <Piano hide right={q.voicing} />}
          {(q.target || q.show) && (
            <>
              <Piano
                lo={60}
                hi={72}
                hide
                classes
                left={q.show ?? (fb ? q.target : [])}
                right={picked}
                tap={(n) => {
                  if (!q.target || fb) return
                  const p = mod(n)
                  P(picked.includes(p) ? picked.filter((x) => x !== p) : [...picked, p])
                }}
              />
              {q.target && (
                <div className="row wrap">
                  {q.order && <small>{picked.map((p) => keys[p]).join(' → ')}</small>}
                  <button className="soft" disabled={!!fb} onClick={() => P([])}>
                    重选
                  </button>
                  <button
                    className="primary"
                    disabled={!!fb || !picked.length || (!!q.sound && !heard)}
                    onClick={() => submit(picked.map((p) => keys[p]).join(' '))}
                  >
                    提交 · 已点 {picked.length} 音
                  </button>
                </div>
              )}
            </>
          )}
          {!q.target &&
            (item.typed ? (
              <form
                className="row"
                onSubmit={(e) => {
                  e.preventDefault()
                  submit(word)
                }}
              >
                <input
                  required
                  disabled={!!fb}
                  placeholder="多个音用空格分开"
                  value={word}
                  onChange={(e) => W(e.target.value)}
                />
                <button disabled={!!fb} className="primary">
                  提交
                </button>
              </form>
            ) : (
              <div className="fields">
                {q.choices.map((x) => (
                  <button
                    key={x}
                    disabled={!!fb || (!!q.sound && !heard)}
                    className={
                      'answer ' + (fb ? (x === q.answer ? 'yes' : word === x ? 'no' : '') : '')
                    }
                    onClick={() => submit(x)}
                  >
                    {x}
                  </button>
                ))}
              </div>
            ))}
          {fb && (
            <div className={'stack feedback ' + (fb.ok ? 'yes' : 'no')}>
              <b>
                {fb.ok ? (fb.slow ? '答对了 · 记入慢题' : '答对了') : '再记一次'}　
                {fb.ms ? (fb.ms / 1000).toFixed(1) + ' 秒' : ''}
              </b>
              {!fb.ok && <span>你的答案　{word}</span>}
              <h3>{q.answer}</h3>
              <p>{q.why}</p>
              <p>{topics[item.t][1]}</p>
              {detail && hint !== null && (
                <button
                  className="soft"
                  onClick={() => go({ page: 'book', book: hint, item: item.i, k: item.k })}
                >
                  查字典 · {detail}
                </button>
              )}
              <button
                className="primary"
                onClick={() => {
                  done({
                    ...run,
                    right: run.right + Number(fb.ok),
                    slow: run.slow + Number(fb.slow),
                  })
                }}
              >
                {run.cursor + 1 === run.deck.length ? '本轮总结' : '下一题'} <ArrowRight />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
function PatternsReport({ a }: { a: Attempt[] }) {
  const groups = new Map<string, Attempt[]>()
  for (const x of a) {
    const label =
      x.t === 4 || (x.t === 11 && x.d === 0)
        ? chordNames[x.i]
        : x.t === 5 && (x.d < 2 || x.d === 4)
          ? chordNames[families.indexOf(invFamilies[x.i])]
          : null
    if (label) groups.set(label, [...(groups.get(label) || []), x])
  }
  const unseen = topics.filter((_, i) => !a.some((x) => x.t === i))
  const history = [...new Set(a.map((x) => x.date))].slice(-7).reverse()
  return (
    <section className="card stack">
      <h2>覆盖与保持</h2>
      <p>
        {unseen.length ? '还没测过 · ' + unseen.map((x) => x[0]).join('、') : '已尝试所有专项分类'}
      </p>
      <p>
        通过跨日复测 {latest(a).filter((x) => x.stage >= 2).length} 项　·　做过{' '}
        {new Set(a.map((x) => x.t + ':' + x.d)).size} /{' '}
        {topics.reduce((n, x) => n + x.length - 2, 0)} 个方向
      </p>
      <details>
        <summary>和弦类型 · 已练 {groups.size} 种</summary>
        {[...groups].map(([s, l]) => (
          <p key={s}>
            {s}　{rate(l)}　{l.length} 题
          </p>
        ))}
      </details>
      <details>
        <summary>近七个练习日</summary>
        {history.map((s) => {
          const l = a.filter((x) => x.date === s)
          return (
            <p key={s}>
              {s}　{l.length} 题　{rate(l)}
            </p>
          )
        })}
      </details>
    </section>
  )
}
function Report() {
  const { go } = useNav(),
    { attempts: a } = useData(),
    begin = useBegin(),
    last = latest(a),
    [view, V] = useState(0)
  const lists = [
    last.filter((x) => !x.ok),
    last.filter((x) => x.slow),
    last.filter((x) => x.at <= Date.now()),
  ]
  const names = ['错题', '慢题', '到期']
  return (
    <>
      <Header title="能力中心" sub="专项与经典版分开统计。听辨及切出页面的题目不计速度。" />
      <div className="metrics">
        {[
          ['累计', a.length],
          ['正确率', rate(a)],
          ['答对用时中位', median(a)],
          ['练习日', new Set(a.map((x) => x.date)).size],
        ].map(([s, v]) => (
          <div key={s}>
            <small>{s}</small>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <section className="card stack">
        <h2>重点巩固</h2>
        <div className="chips">
          {lists.map((l, i) => (
            <button key={i} className={view === i ? 'sel' : ''} onClick={() => V(i)}>
              {names[i]} {l.length}
            </button>
          ))}
        </div>
        {lists[view].length ? (
          <>
            <button className="primary" onClick={() => begin(lists[view].slice(0, 20))}>
              <RotateCcw />
              强化这一组
            </button>
            {lists[view].slice(0, 5).map((x, i) => (
              <button className="spread" key={i} onClick={() => begin([x])}>
                {topics[x.t][x.d + 2]} · {x.k}　{x.ms ? (x.ms / 1000).toFixed(1) + ' 秒' : '未计时'}{' '}
                <ChevronRight />
              </button>
            ))}
          </>
        ) : (
          <p>目前没有{names[view]}。答对后按 1、3、7、21 天安排复习。</p>
        )}
      </section>
      <section className="card stack">
        <h2>专项表现</h2>
        <p>展开对比不同方向，点一行就能重练。用时只适合同类题之间比较。</p>
        {topics.map(([title, , ...ds], t) => {
          const l = a.filter((x) => x.t === t)
          return (
            <details key={t}>
              <summary>
                {title}　{rate(l)} · {l.length} 题
              </summary>
              {ds.map((n, d) => {
                const r = l.filter((x) => x.d === d)
                return (
                  <button
                    key={d}
                    className="reportRow"
                    onClick={() => go({ page: 'setup', topic: t, direction: d })}
                  >
                    {n}
                    <small>
                      {rate(r)} · {median(r)}
                    </small>
                  </button>
                )
              })}
            </details>
          )
        })}
      </section>
      <PatternsReport a={a} />
      <section className="card stack">
        <h2>按调性 / 根音</h2>
        <div className="kgrid">
          {roots.map((k) => (
            <span key={k}>
              {k}　{rate(a.filter((x) => x.k === k))}
            </span>
          ))}
        </div>
      </section>
      <button className="soft" onClick={() => go({ page: 'me' })}>
        经典档案 · 导入与导出
      </button>
    </>
  )
}

const glossary = [
  [
    '挂留与附加音',
    'sus4 用四音代替三音，add11 保留三音并增加十一音。对照 Csus4 和 Cadd11 的 E。',
    4,
  ],
  ['九和弦与加九', 'C9 包含 Bb，Cadd9 没有七音。maj9 则用大七音 B。', 4],
  [
    '扩展和弦的省略',
    '字典按完整叠置列音。实弹 13 常保留三、七、十三音，交给贝斯演奏根音时还可省根。',
    4,
  ],
  [
    '变化属七 · alt',
    '7alt 是变化属和弦的集合写法，常改变五音和九音。可查 G7b9、G7#5#9 等具体实例，不能反推唯一音集。',
    4,
  ],
  [
    '复合和弦 · 上层结构',
    '例如在 C7 骨架 E、Bb 上叠 D 大三和弦 D、F#、A，可得到九、升十一、十三色彩。这里斜线单独表示低音。',
    5,
  ],
  [
    'Shell 与无根音排列',
    'Shell 常取根、三、七。已有贝斯时可仅留三、七，或加入九、十三构成无根音排列。',
    5,
  ],
  [
    '共同音与最小移动',
    'C E G 到 C E A 只动最高音。开放排列可把中声部移高八度，音区改变不必改变和弦性质。',
    5,
  ],
  ['副属与借用', 'C 调中 E7 接 Am，G# 指向 A，可视作 V7/vi。Fm 接 C 则可从同主小调借来。', 10],
  [
    '固定唱名与首调',
    'G 大调里的 D，固定唱名 re，首调 sol。单个音的 5 是音级，数字和弦谱的 5 表示该级大三和弦。',
    0,
  ],
  [
    '移调与转调',
    '整段搬到新主音是移调；曲中确立新的调性中心是转调。单独一个调外音不足以证明转调。',
    8,
  ],
  ['等音与拼写', 'C 到 F# 为增四，C 到 Gb 为减五。两者同键，写谱时用字母跨度区别。', 1],
  ['旋律小调', '古典常见上行升六、七，下行还原为自然小调；爵士旋律小调一般上下行相同。', 3],
] as const
function Book() {
  const { route, go } = useNav(),
    { stars } = useData(),
    [b, B] = useState(route.book ?? 0),
    [id, I] = useState(route.item ?? 0),
    [k, K] = useState(route.k ?? 'C'),
    [term, T] = useState(''),
    [group, G] = useState('全部'),
    [fav, F] = useState(false),
    [input, U] = useState(''),
    [msg, M] = useState(''),
    [picked, P] = useState<number[]>([]),
    [step, J] = useState(0),
    play = useSound()
  function select(i: number) {
    I(i)
    J(0)
    window.scrollTo(0, 0)
  }
  function tab(v: number) {
    B(v)
    I(0)
    G('全部')
    T('')
    J(0)
    F(false)
    M('')
  }
  const options = [
    families.map((q, i) => k + q + ' · ' + chordNames[i]),
    scales.map((s) => s[0]),
    progressions.map((p) => p.code + ' · ' + p.title),
    intervalNames,
    circle,
    [],
    glossary.map((g) => g[0]),
  ][b]
  const star = b + ':' + id
  const all = options
    .map((s, i) => ({ s, i }))
    .filter(
      ({ s, i }) =>
        (!fav || stars.includes(b + ':' + i)) &&
        (group === '全部' ||
          (b === 0 ? familyGroup(families[i]) : progressions[i]?.group) === group) &&
        (s + (b === 2 ? progressions[i].group + ' ' + progressions[i].line : ''))
          .toLowerCase()
          .includes(term.trim().toLowerCase()),
    )
  const groups = [
    '全部',
    ...new Set(b === 0 ? families.map(familyGroup) : progressions.map((p) => p.group)),
  ]
  const topic = [4, 3, 9, 1, 2, 4, glossary[b === 6 ? id : 0][2]][b]
  function train(d = 0) {
    go({
      page: 'setup',
      topic,
      direction: d,
      item: b < 4 ? id : undefined,
      k: b === 4 ? circle[id] : k,
    })
  }
  function lookupSymbol() {
    try {
      const c = chord(
        input.trim().replace(/^[a-g]/, (x) => x.toUpperCase()),
        'C',
      )
      if (!roots.includes(c.root) || c.slash) {
        go({ page: 'sheet', chart: c.name, k })
        return
      }
      K(c.root)
      G('全部')
      F(false)
      select(families.indexOf(c.q))
      M('')
      T('')
    } catch {
      M('未识别该写法。试试 F#m7b5、BbΔ7；7alt 等集合写法请看术语。')
    }
  }
  return (
    <>
      <Header
        title="音乐字典"
        sub={
          families.length +
          ' 种和弦　/　' +
          scales.length +
          ' 种音阶　/　' +
          progressions.length +
          ' 条进行'
        }
      />
      <div className="chips">
        {tabs.map((n, i) => (
          <button key={i} className={b === i ? 'sel' : ''} onClick={() => tab(i)}>
            {n}
          </button>
        ))}
      </div>
      {b === 0 && (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault()
            lookupSymbol()
          }}
        >
          <input
            aria-label="和弦符号"
            placeholder="输入完整和弦，如 F#m7b5"
            value={input}
            onChange={(e) => U(e.target.value)}
          />
          <button className="primary">查询</button>
        </form>
      )}
      {msg && <p>{msg}</p>}
      {b === 5 ? (
        <section className="card stack">
          <h2>点琴键找和弦</h2>
          <p>先点最低音，再点其余组成音。重复点可取消，整组按音高类别匹配。</p>
          <Piano
            classes
            lo={60}
            hi={72}
            right={picked}
            tap={(m) => {
              const p = mod(m)
              P(picked.includes(p) ? picked.filter((x) => x !== p) : [...picked, p])
            }}
          />
          <div className="spread">
            <b>{picked.map((x) => keys[x]).join(' · ') || '等待点键'}</b>
            <button className="soft" onClick={() => P([])}>
              清空
            </button>
          </div>
          {picked.length > 1 && (
            <div className="chips">
              {lookup(picked).map((c) => (
                <button
                  key={c.name}
                  onClick={() => {
                    tab(0)
                    K(c.root)
                    I(families.indexOf(c.q))
                  }}
                >
                  {c.name}
                  {pc(c.root) !== picked[0] ? '/' + c.notes.find((n) => pc(n) === picked[0]) : ''}
                </button>
              ))}
              {!lookup(picked).length && <p>没有完整匹配，试试补齐省略的音。</p>}
            </div>
          )}
        </section>
      ) : (
        <div className="booklayout">
          <section className="card stack directory">
            <div className="row">
              <input
                aria-label="筛选目录"
                placeholder={'筛选' + tabs[b] + ' · ' + all.length + ' 项'}
                value={term}
                onChange={(e) => T(e.target.value)}
              />
              <button
                className={fav ? 'primary' : 'soft'}
                aria-label="只看收藏"
                onClick={() => F(!fav)}
              >
                <Star />
              </button>
            </div>
            {(b === 2 || b === 0) && (
              <Select
                name={b === 2 ? '进行分类' : '和弦分类'}
                items={groups}
                val={groups.indexOf(group)}
                set={(i) => {
                  G(groups[i])
                  F(false)
                  T('')
                  I(
                    i === 0
                      ? 0
                      : b === 0
                        ? families.findIndex((q) => familyGroup(q) === groups[i])
                        : progressions.findIndex((p) => p.group === groups[i]),
                  )
                  J(0)
                }}
              />
            )}
            <div className="list">
              {all.map(({ s, i }) => (
                <button key={i} className={i === id ? 'picked' : ''} onClick={() => select(i)}>
                  {s}
                  {b === 2 && (
                    <small>
                      {progressions[i].group} · {progressions[i].level} 级
                    </small>
                  )}
                </button>
              ))}
              {!all.length && <p>没有符合条件的条目</p>}
            </div>
          </section>
          <section className="card stack">
            <div className="spread">
              {b < 4 ? <Tonic k={k} set={K} /> : <span className="eyeline">{tabs[b]}</span>}
              <button
                className="soft"
                onClick={() =>
                  save({
                    stars: stars.includes(star)
                      ? stars.filter((x) => x !== star)
                      : [...stars, star],
                  })
                }
              >
                <Star />
                {stars.includes(star) ? '已收藏' : '收藏'}
              </button>
            </div>
            <h2>{options[id]}</h2>
            {b === 0 && <ChordPanel key={k + id} k={k} id={id} />}
            {b === 1 && (
              <>
                <b>{formula(scales[id][1])}</b>
                <h3>{tones(k, id).join('　')}</h3>
                <Piano classes right={tones(k, id).map(pc)} />
                <p>{scales[id][2]}</p>
                <button
                  className="soft"
                  onClick={() =>
                    play(
                      scaleTones(k, id).map((x) => [x.m]),
                      320,
                    )
                  }
                >
                  试听上行
                </button>
              </>
            )}
            {b === 2 && <Progression id={id} k={k} step={step} set={J} />}
            {b === 3 && (
              <>
                <p>
                  {Interval.semitones(intervals[id])} 个半音　·　{formula(intervals[id])}
                </p>
                <h2>
                  {k} → {Note.transpose(k, intervals[id])}
                </h2>
                <Piano
                  lo={48}
                  hi={84}
                  left={[48 + pc(k)]}
                  right={[48 + pc(k) + Interval.semitones(intervals[id])!]}
                />
                <button
                  className="soft"
                  onClick={() =>
                    play([[48 + pc(k)], [48 + pc(k) + Interval.semitones(intervals[id])!]])
                  }
                >
                  听音程
                </button>
              </>
            )}
            {b === 4 && (
              <>
                <p>
                  {signatures[id]}　·　关系小调 {scale(circle[id])[5]}m
                </p>
                <h3>{scale(circle[id]).join('　')}</h3>
                <div className="wheel">
                  {keys.map((_, i) => {
                    const a = (i * 7) % 12
                    return (
                      <button
                        key={i}
                        className={pc(circle[id]) === a ? 'sel' : ''}
                        style={{
                          left: 50 + 41 * Math.sin((i * Math.PI) / 6) + '%',
                          top: 50 - 41 * Math.cos((i * Math.PI) / 6) + '%',
                        }}
                        onClick={() => I(circle.indexOf(keys[a]))}
                      >
                        {keys[a]}
                      </button>
                    )
                  })}
                  <b>{circle[id]} 大调</b>
                </div>
              </>
            )}
            {b === 6 && <p>{glossary[id][1]}</p>}
            <div className="row wrap">
              <button className="primary" onClick={() => train()}>
                练这个 <ArrowRight />
              </button>
              {b < 4 && (
                <button className="soft" onClick={() => train(1)}>
                  反向练习
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  )
}
function ChordPanel({ k, id }: { k: string; id: number }) {
  const { go } = useNav(),
    [inv, I] = useState(0),
    play = useSound(),
    q = families[id],
    c = chord(k + q, k),
    ns = compact(c, inv),
    alt = Object.keys(aliases).filter((a) => aliases[a] === q)
  const colour = q.includes('sus')
    ? '挂留音取代三音，比较回到三音的感觉。'
    : q.includes('add')
      ? '附加色彩音，保留三音，不自动补七音。'
      : q.includes('dim') || q.includes('b5')
        ? '注意降五或减七与根音的紧张关系。'
        : q.startsWith('7')
          ? '常用于属功能，听三音与七音如何解决。'
          : q.includes('13') || q.includes('11') || q.includes('9')
            ? '延伸音按理论列全，实际伴奏可精简。'
            : q.startsWith('m') && !q.startsWith('maj')
              ? '小三度决定小和弦的底色。'
              : '对照音程公式与下方琴键，听各音的距离。'
  return (
    <>
      <div className="noteStrip">
        {c.notes.map((n, i) => (
          <span key={i}>
            {n}
            <small>{formula(('1P ' + qualities[q]).split(' ')[i])}</small>
          </span>
        ))}
      </div>
      <p>
        {colour} {alt.length ? '别名 ' + alt.map((a) => k + a).join('、') : ''}
      </p>
      <div className="chips">
        {c.notes.map((n, i) => (
          <button key={n} className={inv === i ? 'sel' : ''} onClick={() => I(i)}>
            {!i ? '原位' : n + ' 在低音'}
          </button>
        ))}
      </div>
      <b>{ns.map((x) => x.n).join('　')}</b>
      <Piano left={[ns[0].m]} right={ns.slice(1).map((x) => x.m)} />
      <div className="row wrap">
        <button className="soft" onClick={() => play([ns.map((x) => x.m)], 900)}>
          齐奏
        </button>
        <button
          className="soft"
          onClick={() =>
            play(
              ns.map((x) => [x.m]),
              320,
            )
          }
        >
          分解
        </button>
        <button
          className="soft"
          onClick={() => go({ page: 'sheet', chart: c.name + (inv ? '/' + c.notes[inv] : ''), k })}
        >
          查级数
        </button>
      </div>
      <details>
        <summary>理论叠置与常见省音</summary>
        <p>完整　{c.notes.join(' · ')}</p>
        <p>伴奏参考　{playable(c).notes.join(' · ')}</p>
      </details>
    </>
  )
}
function Progression({
  id,
  k,
  step,
  set,
}: {
  id: number
  k: string
  step: number
  set: (i: number) => void
}) {
  const { go } = useNav(),
    p = progressions[id],
    cs = parseSheet(p.line, k),
    c = cs[step],
    play = useSound(),
    next = cs[(step + 1) % cs.length]
  const common = c.notes.filter((n) => next.notes.includes(n))
  return (
    <>
      <p>{p.tip}</p>
      <small>
        {p.group} · {['', '入门', '进阶', '挑战'][p.level]} · 按同主大调标记级数
      </small>
      <div className="chips">
        {cs.map((x, i) => (
          <button
            key={i}
            className={step === i ? 'sel' : ''}
            onClick={() => {
              set(i)
              play(playChart([x]))
            }}
          >
            {x.name}
            <small>{numberSymbol(x)}</small>
          </button>
        ))}
      </div>
      <span>{cs.map(roman).join(' → ')}</span>
      <p>低音　{cs.map((x) => x.bass).join(' → ')}</p>
      <Piano classes left={[pc(c.bass)]} right={c.notes.map(pc)} />
      <p>
        {analyze(c, k)}　{readings(c, next)}
      </p>
      <p>
        {c.name} → {next.name}　
        {common.length ? '可保留 ' + common.join('、') : '无共同音，可就近移动'}
      </p>
      <div className="row wrap">
        <button className="soft" onClick={() => play(playChart(cs), 780)}>
          <Play />
          试听整段
        </button>
        <button className="soft" onClick={() => go({ page: 'sheet', chart: p.line, k })}>
          逐个分析
        </button>
      </div>
      <details>
        <summary>十二调速查</summary>
        {keys.map((key) => (
          <p key={key}>
            <b>{key}　</b>
            {parseSheet(p.line, key)
              .map((x) => x.name)
              .join('　')}
          </p>
        ))}
      </details>
      {substitutes(c, k).length > 0 && (
        <details>
          <summary>替换当前和弦试听</summary>
          <p>仅作色彩对比，请核对旋律。</p>
          <div className="chips">
            {substitutes(c, k).map((x) => (
              <button
                key={x.name}
                onClick={() => play(playChart(cs.map((y, i) => (i === step ? x : y))), 740)}
              >
                {x.name}
              </button>
            ))}
          </div>
        </details>
      )}
      <details>
        <summary>同类变体</summary>
        {progressions.map(
          (x, i) =>
            x.group === p.group &&
            i !== id && (
              <button
                className="reportRow"
                key={i}
                onClick={() => go({ page: 'book', book: 2, item: i, k })}
              >
                {x.title} · {x.code}
              </button>
            ),
        )}
      </details>
    </>
  )
}

let draft: { input: string; k: string; to: string; id: number } | undefined
function Sheet() {
  const { route, go } = useNav(),
    play = useSound()
  const [input, U] = useState(
      route.chart ?? draft?.input ?? 'Cmaj7 | E7 | Am7 | Gm7 C7 | Fmaj7 | Fm6 | C/G | G7',
    ),
    [k, K] = useState(route.k || draft?.k || 'C'),
    [to, Z] = useState(draft?.to || 'D'),
    [id, I] = useState(route.chart ? 0 : (draft?.id ?? 0))
  useEffect(() => {
    draft = { input, k, to, id }
  }, [input, k, to, id])
  let cs: Chord[] = [],
    msg = ''
  try {
    cs = parseSheet(input, k)
  } catch (e) {
    msg = (e as Error).message
  }
  const c = cs[id] ?? cs[0],
    line = cs.map((x) => x.degree).join(' '),
    hits = matches(cs)
  return (
    <>
      <Header title="读谱助手" sub="本地计算 · 以同主大调为级数参照，和声功能供参考。" />
      <section className="card stack">
        <div className="fields">
          <Tonic k={k} set={K} />
          <Select name="移至" items={roots} val={roots.indexOf(to)} set={(i) => Z(roots[i])} />
        </div>
        <textarea
          aria-label="粘贴和弦谱"
          rows={3}
          value={input}
          onChange={(e) => {
            U(e.target.value)
            I(0)
          }}
        />
        <p>
          空格分和弦，竖线分小节。数字谱请写 1 6m 4 5，5(7) 或 57 表示五级属七。每个和弦等时试听。
        </p>
        <div className="chips">
          {['1 5/7 6m 4', 'ii7 V7 Imaj7', 'C | E7 | Am | Fm G7'].map((s) => (
            <button
              key={s}
              onClick={() => {
                U(s)
                I(0)
                K('C')
              }}
            >
              {s}
            </button>
          ))}
          <button onClick={() => U('')}>清空</button>
        </div>
        {msg && <p role="alert">{msg}</p>}
        {c && (
          <>
            <div className="chips">
              {cs.map((x, i) => (
                <button
                  key={i}
                  className={i === id ? 'sel' : ''}
                  onClick={() => {
                    I(i)
                    play(playChart([x]))
                  }}
                >
                  {x.name}
                  <small>{numberSymbol(x)}</small>
                </button>
              ))}
            </div>
            <div className="row wrap">
              <button className="soft" onClick={() => play(playChart(cs), 700)}>
                <Play />
                试听
              </button>
              <button
                className="primary"
                onClick={() => go({ page: 'setup', topic: 6, direction: 1, k, chart: line })}
              >
                拿这段练级数
              </button>
            </div>
            <div className="dataTable">
              {['字母谱', '数字谱', '罗马数字', '纳什维尔简写', '低音线', '移至 ' + to].map(
                (label, i) => (
                  <div key={i}>
                    <small>{label}</small>
                    <b>
                      {input
                        .split('|')
                        .map((bar) =>
                          bar.trim()
                            ? parseSheet(bar, k)
                                .map(
                                  (x) =>
                                    [
                                      x.name,
                                      numberSymbol(x),
                                      roman(x),
                                      numberSymbol(x, true),
                                      x.bass,
                                      chord(x.degree, to).name,
                                    ][i],
                                )
                                .join('　')
                            : '',
                        )
                        .join(' | ')}
                    </b>
                  </div>
                ),
              )}
            </div>
            <small>罗马数字用大小写区分大小和弦，斜线后为实际低音。纳什维尔用 - 表示小和弦。</small>
            <p>匹配进行　{hits.map((x) => x.title).join('、') || '尚无精确片段'}</p>
            <p>按调内音数量推荐的大调 / 关系小调（不含节奏权重）</p>
            <div className="chips">
              {candidates(cs).map((x) => (
                <button key={x.k} onClick={() => K(x.k)}>
                  {x.k} / {scale(x.k)[5]}m
                </button>
              ))}
            </div>
          </>
        )}
      </section>
      {c && (
        <section className="card stack">
          <h2>
            {c.name}　·　{roman(c)}
          </h2>
          <p>
            {c.notes.join('　')}　低音 {c.bass}
          </p>
          <Piano classes left={[pc(c.bass)]} right={c.notes.map(pc)} />
          <p>
            {analyze(c, k)}　{readings(c, cs[id + 1])}
          </p>
          {substitutes(c, k).length > 0 && (
            <>
              <small>试换色彩 · 点按对比，最终取舍需核对旋律</small>
              <div className="chips">
                {[c, ...substitutes(c, k)].map((x) => (
                  <button key={x.name} onClick={() => play(playChart([x]))}>
                    {x.name}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="row wrap">
            {roots.includes(c.root) && (
              <button
                className="soft"
                onClick={() =>
                  go({ page: 'book', book: 0, item: families.indexOf(c.q), k: c.root })
                }
              >
                查构成与转位
              </button>
            )}
            <button
              className="soft"
              onClick={() =>
                go({
                  page: 'setup',
                  topic: 4,
                  item: families.indexOf(c.q),
                  k: roots.includes(c.root) ? c.root : '随机',
                })
              }
            >
              练这种和弦
            </button>
          </div>
        </section>
      )}
    </>
  )
}
export function Workspace() {
  const {
    route: { page },
  } = useNav()
  return (
    <div className="kf stack">
      {page === 'today' ? (
        <Today />
      ) : page === 'path' ? (
        <Topics path />
      ) : page === 'topics' ? (
        <Topics />
      ) : page === 'book' ? (
        <Book />
      ) : page === 'sheet' ? (
        <Sheet />
      ) : page === 'setup' ? (
        <Setup />
      ) : page === 'round' ? (
        <Round />
      ) : (
        <Report />
      )}
    </div>
  )
}
