import { glossary, Handbook, Atlas, StyleLesson, Related, chapterFor } from './atlas'
import { Insights, Ring, Distribution } from './insights'
import { dailyProgress } from './study'
import { Activity, useEffect, useRef, useState } from 'react'
import { TextureGuide } from './TextureGuide'
import {
  ArrowRight,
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
import { usePlayer, Diagram, chartFrames } from './playback'
import { slashDeck, paths, lessonDeck, passed, cycleDeck, audible, nextUnit } from './pathways'
import {
  Music2,
  Check,
  Compass as CircleIcon,
  ArrowRightLeft,
  Repeat,
  Layers3,
  AudioLines,
  FileMusic,
  CornerRightUp,
  Piano as PianoIcon,
  History,
} from 'lucide-react'
import { schedule, catalogue, tips, mastery, statusLabels } from './training'
import { chartModes, formatSlots } from './practice'
import { Header, Select, Tonic, useBegin } from './controls'
import { edit } from './explore'
import { Sheet } from './sheet'
import { keys, pc, mod, chord, qualities, scale, analyze, aliases } from './theory'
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
  question,
  sameKeys,
  latest,
  record,
  span,
  type Seed,
  type Attempt,
} from './practice'
import { useData, get, save, today } from './store'
import { foundation } from './lessons'
import { version } from '../package.json'
import { Pulse } from './pulse'
import { Studio } from './Studio'
import { lessons } from './accompaniment'
export const modern = [
  'today',
  'studio',
  'topics',
  'book',
  'sheet',
  'report',
  'setup',
  'round',
  'path',
]
const tabs = ['和弦', '音阶', '进行', '音程', '五度圈', '反查', '术语']
const rate = (a: Attempt[]) =>
  a.length ? Math.round((a.filter((x) => x.ok).length * 100) / a.length) + '%' : '未练'
function median(a: Attempt[]) {
  const ms = a
    .filter((x) => x.ok && x.ms > 0)
    .map((x) => x.ms)
    .sort((a, b) => a - b)
  return ms.length
    ? Math.max(
        0.1,
        (ms[Math.floor(ms.length / 2)] + ms[Math.floor((ms.length - 1) / 2)]) / 2000,
      ).toFixed(1) + ' 秒'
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
        : (t === 9 && d === 2) || t === 8 || t === 12 || t === 10 || (t === 5 && d >= 6) || line
          ? j
          : t === 3 && !d
            ? j % 8
            : t === 0 || t === 6 || t === 7 || (t === 11 && d >= 3)
              ? j % 7
              : 0,
    line,
  }
}
function Stats({ t, logs }: { t: number; logs: Attempt[] }) {
  const m = mastery(t, logs)
  return (
    <div className="topicStats">
      <Distribution counts={m.counts} />
      <small>
        覆盖 {m.coverage} · {m.seen}/{m.total}　稳定掌握 {m.stable}
      </small>
      <small>
        正确率 {rate(logs)}　答对中位 {median(logs)}
      </small>
      <details>
        <summary>掌握分布</summary>
        <p>
          按方向、材料和适用的调性统计。自编谱和额外等音调只计答题表现。独立答对后，至少两次跨日到期复测通过才算稳定。
        </p>
        {statusLabels.map((s, i) => (
          <span key={s}>
            {s} {m.counts[i]}　
          </span>
        ))}
      </details>
    </div>
  )
}
function PlanCard() {
  const { plan, attempts, recommended, study, accompaniment } = useData(),
    { go, route } = useNav()
  const days = new Set(attempts.map((x) => x.date))
  const date = new Date()
  let streak = 0
  if (!days.has(today())) date.setDate(date.getDate() - 1)
  while (days.has(date.toLocaleDateString('sv-SE'))) {
    streak++
    date.setDate(date.getDate() - 1)
  }
  const done = attempts.filter((x) => x.date === today())
  const elapsed = done.reduce((n, a) => n + (a.duration ?? a.ms), 0) / 60000
  const learning = study[today()] ?? 0
  // Keep today's completed milestone when the route advances mid-session.
  const milestone = nextUnit(
    plan.goal,
    attempts.filter((x) => x.date !== today()),
  )
  const focus = plan.focus < 0 ? milestone.t : plan.focus
  const focused =
    done.some((x) => x.t === focus) ||
    (focus === 12 && accompaniment.some((x) => x.date === today()))
  const pct = dailyProgress(learning, plan.minutes, done.length, focused)
  if (route.page === 'report')
    return (
      <div className="card row planRow">
        <Ring pct={pct} />
        <div>
          <h3>今日计划 · {paths[plan.goal].name}</h3>
          <small>
            学习 {Math.floor(learning / 6) / 10} / {plan.minutes} 分钟 · {done.length} 题
          </small>
        </div>
      </div>
    )
  return (
    <div className="card stack planPanel">
      <div className="row planRow">
        <Ring pct={pct} />
        <div>
          <small>今日计划 · {paths[plan.goal].name}</small>
          <h3>
            学习 {Math.floor(learning / 6) / 10} / {plan.minutes} 分钟
          </h3>
          <small>
            作答 {done.length} 题 · 用时 {elapsed.toFixed(1)} 分钟
          </small>
        </div>
        {route.page !== 'report' && (
          <button className="soft" onClick={() => go({ page: 'report' })}>
            学习档案
          </button>
        )}
      </div>
      <div className="dailyTasks">
        {[done.length > 0, focused, learning >= plan.minutes * 60].map((v, i) => (
          <small key={i} className={v ? 'yes' : ''}>
            {v ? '✓' : '○'} {['完成答题', topics[focus][0], '达到时长'][i]}
          </small>
        ))}
      </div>
      <button
        className="soft dailyFocus"
        onClick={() =>
          go({
            page: 'setup',
            topic: focus,
            direction:
              focus === 12 && get().instrument
                ? undefined
                : plan.focus < 0
                  ? milestone.d
                  : focus === 12
                    ? 3
                    : undefined,
          })
        }
      >
        练今日重点 · {topics[focus][0]} <ArrowRight />
      </button>
      <div className="planOptions">
        <details>
          <summary>进度怎么算？</summary>
          <p>
            累计答题 {days.size} 天 · 连续 {streak} 天。 学习时长占 70%，答过题和练过重点各占
            15%。练习、读谱、字典、路线与专题阅读计时。首页、统计页、后台和连续 45
            秒无操作后暂停。作答用时包含在学习过程中，不额外相加。旧版活跃时长不计入。
          </p>
        </details>
        <details>
          <summary>制定计划</summary>
          <div className="fields">
            <Select
              name="每日分钟"
              items={['3', '5', '10', '15', '20', '30']}
              val={[3, 5, 10, 15, 20, 30].indexOf(plan.minutes)}
              set={(i) => save({ plan: { ...plan, minutes: [3, 5, 10, 15, 20, 30][i] } })}
            />
            <Select
              name="学习目标"
              items={paths.map((r) => r.name)}
              val={plan.goal}
              set={(goal) => save({ plan: { ...plan, goal } })}
            />
            <Select
              name="重点训练"
              items={['跟随路线', ...topics.map((r) => r[0])]}
              val={plan.focus + 1}
              set={(v) => save({ plan: { ...plan, focus: v - 1 } })}
            />
          </div>
        </details>
      </div>
      {recommended >= 0 && <small>上次摸底建议先练 {topics[recommended][0]}</small>}
    </div>
  )
}
function Today() {
  const { go } = useNav(),
    { attempts: a, run, instrument } = useData(),
    begin = useBegin()
  const { plan } = get()
  const unit = nextUnit(plan.goal, a)
  const focus =
    plan.focus >= 0 && plan.focus !== 11
      ? (paths.flatMap((p) => p.units).find((u) => u.t === plan.focus && !audible(u)) ?? unit)
      : unit
  const due = latest(a)
      .filter((x) => x.at <= Date.now() && !audible(x))
      .sort((a, b) => a.stage - b.stage || a.at - b.at),
    done = a.filter((x) => x.date === today()),
    weak = order(a)[0]
  const [size, S] = useState(0)
  const length = [5, 10, 20, 30][size]
  function daily() {
    const review = due.slice(0, Math.floor(length * 0.4))
    begin([...review, ...lessonDeck(focus, a, length - review.length)])
  }
  return (
    <>
      <div className="spread todayTitle">
        <div>
          <h1>今日练习</h1>
          <span>
            {new Date().toLocaleDateString('zh-CN', {
              month: 'long',
              day: 'numeric',
              weekday: 'long',
            })}
          </span>
        </div>
        <small>
          v{version} · {instrument ? '有琴 · 可分手跟弹' : '无琴 · 屏幕作答'}
        </small>
      </div>
      {instrument && (
        <section className="card spread handsOn">
          <div>
            <h2>在琴边 · 双手伴奏</h2>
            <p>从低音与和弦交替开始，分手练一小节，再合手。跟弹后自行评价。</p>
          </div>
          <button className="primary" onClick={() => go({ page: 'studio' })}>
            开始跟弹 <ArrowRight />
          </button>
        </section>
      )}
      <div className="todayLead">
        <section className="khero">
          <div className="stack">
            <span className="badge">
              <Timer />{' '}
              {run ? '接着上次练' : instrument ? '热身短练 · 选择时长' : '无琴短练 · 选择时长'}
            </span>
            <h2>
              {run
                ? '继续第 ' + (run.cursor + 1) + ' / ' + run.deck.length + ' 题'
                : due.length
                  ? '先复习，再练新题'
                  : focus.name}
            </h2>
            <p>
              {run
                ? topics[run.deck[run.cursor].t][0]
                : due.length
                  ? due.length + ' 道待巩固，优先安排错题和慢题。'
                  : focus.hint}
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
            <svg viewBox="0 0 240 125" fill="none">
              {span(5).map((i) => (
                <path
                  key={i}
                  d={`M-10 ${65 + i * 10} C90 ${150 + i * 10} 140 ${-24 + i * 10} 265 ${44 + i * 10}`}
                  stroke="#88d8b9"
                  strokeWidth="1"
                  opacity=".46"
                />
              ))}
              <g fill="#ffc69b" stroke="#ffc69b" transform="translate(64 92) rotate(12)">
                <ellipse rx="10" ry="7" transform="rotate(-20)" />
                <path d="M9 0V-43L43 -56V-13M9 -35L43 -48" strokeWidth="4" />
                <ellipse cx="34" cy="-13" rx="10" ry="7" />
              </g>
              <path
                fill="#d5ef97"
                d="M167 18Q168 40 189 42Q168 43 167 65Q166 43 145 42Q166 40 167 18"
              />
            </svg>
            <div>
              {span(10).map((i) => (
                <i key={i} className={[0, 2, 4].includes(i) ? 'lit' : ''} />
              ))}
            </div>
          </div>
        </section>
        <PlanCard />
      </div>
      {!instrument && (
        <div className="row wrap pocket">
          <button onClick={() => go({ page: 'path' })}>
            <BookOpen />
            先看学习路线
          </button>
          <button onClick={() => begin(lessonDeck(paths[4].units[1], a))}>
            <Keys />
            点键练低音
          </button>
          <button onClick={() => begin(lessonDeck(paths[4].units[2], a))}>
            <AudioLines />
            点格写节奏
          </button>
          <button onClick={() => go({ page: 'studio', mode: 'pulse' })}>
            <Timer />练 8 拍
          </button>
          <button onClick={() => begin(slashDeck())}>
            <Music2 />
            G/B 换调五步
          </button>
        </div>
      )}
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
        <h2>学习工具</h2>
        <button onClick={() => go({ page: 'topics' })}>
          全部专项 <ChevronRight />
        </button>
      </div>
      <div className="kgrid todayTools">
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
        <div className="spread">
          <h3>{weak.score > 0 ? '建议巩固 · ' + topics[weak.t][0] : '摸底与工具'}</h3>
          <small>Keylab丨圈</small>
        </div>
        <div className="row wrap">
          {weak.score > 0 && (
            <button className="primary" onClick={() => go({ page: 'setup', topic: weak.t })}>
              练薄弱项
            </button>
          )}
          <button
            className="soft"
            onClick={() =>
              begin(
                span(11).map((t) => make(t, 0, keys[t], t % 4, t)),
                0,
                true,
              )
            }
          >
            能力评估 · 11 题快速摸底
          </button>
          <button className="soft" onClick={() => go({ page: 'studio' })}>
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
    [side, S] = useState(0),
    player = usePlayer(t + '-' + side)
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
      <Diagram
        shape={pitches}
        live={player.live}
        root={t === 5 ? 'C' : t === 7 || t === 8 ? notes[t === 7 && !side ? 0 : 2] : notes[0]}
        names={notes}
        bass={[5, 7, 8].includes(t) ? pitches[0] : undefined}
      />
      <div className="row wrap">
        <button
          className="soft"
          onClick={() =>
            player.notes(
              pitches.map((n) => [n]),
              2,
            )
          }
        >
          逐音听
        </button>
        <button className="soft" onClick={() => player.notes([pitches])}>
          一起听
        </button>
      </div>
      {player.controls}
      <b>试一试　{lesson.task}</b>
    </div>
  )
}
const icons = [
  Keys,
  ArrowRightLeft,
  CircleIcon,
  AudioLines,
  Layers,
  Repeat,
  Music2,
  FileMusic,
  CornerRightUp,
  Layers3,
  Compass,
  Headphones,
  PianoIcon,
]
function Topics({ path = false }: { path?: boolean }) {
  const { go } = useNav(),
    { attempts: a, plan, instrument } = useData(),
    begin = useBegin()
  const [filter, F] = useState(0),
    [query, Q] = useState(''),
    [selected, pick] = useState<number>(),
    [reading, read] = useState(false)
  const { name, units } = paths[plan.goal]
  const marks = units.map((u) => passed(u, a))
  const ix =
    (selected !== undefined && units[selected] ? selected : undefined) ??
    Math.max(
      0,
      units.findIndex((u, i) => !marks[i] && !audible(u)),
    )
  const unit = units[ix]
  const review = latest(a).filter((x) => !x.ok || x.assisted)
  const subset = units.filter((u) => !audible(u))
  const groups = ['全部', '基础', '和弦', '读谱', '听辨与和声']
  const ids = span(topics.length).filter(
    (t) =>
      (!filter || [1, 1, 1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 1][t] === filter) &&
      topics[t].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  const routeIcons = [Music2, FileMusic, Layers, Headphones, Keys]
  return (
    <>
      <div className="spread">
        <div>
          <h1>{path ? '学习路线' : '专项训练'}</h1>
          <p>
            {path ? '选一个目标，跟着示范一步一步学。' : '选一项就能开始，调性和难度在练习中调整。'}
          </p>
        </div>
        <div className="row">
          {!path && (
            <input
              aria-label="搜索练习"
              placeholder="搜索练习"
              value={query}
              onChange={(e) => Q(e.target.value)}
            />
          )}
          <button className="soft" onClick={() => go({ page: 'report' })}>
            <History />
            {path ? '学习' : '训练'}记录
          </button>
        </div>
      </div>
      {path ? (
        <div className="learning">
          <aside className="card">
            <h3>我的路线</h3>
            {paths.map((p, i) => {
              const Icon = routeIcons[i]
              return (
                <button
                  key={p.name}
                  aria-pressed={i === plan.goal}
                  onClick={() => {
                    pick(undefined)
                    read(false)
                    save({ plan: { ...plan, goal: i, focus: -1 } })
                  }}
                >
                  <Icon />
                  <span>
                    {p.name}
                    <small>
                      {
                        [
                          '音名、音程与音阶',
                          '级数、谱面和移调',
                          '构成、转位和色彩',
                          '听辨、功能与进行',
                          '低音、织体和换弦',
                        ][i]
                      }
                    </small>
                  </span>
                  <ChevronRight />
                </button>
              )
            })}
            <small>选路线会同步今日计划，重点跟随路线。听辨可跳过。</small>
          </aside>
          <div className="stack">
            <div className="khero nextLesson">
              <div className="stack">
                <span className="badge">
                  {name}　/　{ix + 1} · {units.length}
                  {audible(unit) ? '　需开声音' : ''}
                </span>
                <h2>{unit.name}</h2>
                <p>{unit.hint}</p>
                <div className="row wrap">
                  <button className="primary" onClick={() => read(!reading)}>
                    {reading ? '收起讲解' : '看示范'} <BookOpen />
                  </button>
                  <button className="outlineLesson" onClick={() => begin(lessonDeck(unit, a))}>
                    随堂练 5 题 <ArrowRight />
                  </button>
                  {unit.pattern != null && (
                    <button onClick={() => go({ page: 'studio', pattern: unit.pattern })}>
                      {instrument ? '去跟弹' : '看双手分工'}
                    </button>
                  )}
                </div>
              </div>
              <div className="illustration">
                <div>
                  {span(10).map((i) => (
                    <i key={i} className={[0, 2, 4].includes(i) ? 'lit' : ''} />
                  ))}
                </div>
              </div>
            </div>
            {reading && (
              <section key={plan.goal + '-' + ix} className="card stack">
                <Handbook t={unit.t} initial={chapterFor(unit.t, unit.d)} />
                <h3>示例题</h3>
                <Example seed={make(unit.t, unit.d, 'C', 0, 1)} />
                <button className="primary" onClick={() => begin(lessonDeck(unit, a))}>
                  开始随堂练习
                </button>
              </section>
            )}
            <section className="card syllabus">
              <div className="spread">
                <h3>课程目录</h3>
                <small>
                  已通过 {marks.filter(Boolean).length} / {units.length} 课
                </small>
              </div>
              <small>每课独立答对 3 道不同题即通过。长期掌握看能力中心。</small>
              {units.map((u, i) => (
                <button
                  key={i}
                  aria-pressed={i === ix}
                  onClick={() => {
                    pick(i)
                    read(true)
                    document
                      .querySelector('main:not([style*="display: none"]) .nextLesson')
                      ?.scrollIntoView()
                  }}
                >
                  <b>{marks[i] ? <Check /> : String(i + 1).padStart(2, '0')}</b>
                  <span>{u.name}</span>
                  <small>{u.hint}</small>
                  <ChevronRight />
                </button>
              ))}
            </section>
            <details className="card" key={unit.t}>
              <summary>分步讲解 · A/B 对照</summary>
              <MiniLesson t={unit.t} />
            </details>
            <div className="row wrap">
              <button
                className="soft"
                onClick={() => go({ page: 'setup', topic: unit.t, direction: unit.d })}
              >
                自选难度
              </button>
              <button
                className="primary"
                onClick={() => begin(subset.flatMap((u) => lessonDeck(u, a, 2)))}
              >
                路线检测 · {subset.length * 2} 题（静音可练）
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="trainGrid featured">
            {(
              [
                [
                  RotateCcw,
                  '错题重练',
                  review.length ? review.length + ' 道错题或辅助题' : '暂无错题 · 查看复习清单',
                  () => (review.length ? begin(review.slice(-5)) : go({ page: 'report' })),
                ],
                [Repeat, '十二调轮练', '每次换一调，练同一级数', () => begin(cycleDeck(a))],
                [
                  Keys,
                  '双手伴奏',
                  instrument ? '20 种弹法 · 分手跟练' : '20 种弹法 · 点屏拆解',
                  () => go({ page: 'studio' }),
                ],
              ] as const
            ).map(([Icon, label, hint, fn], i) => (
              <button key={label} className={'topicTile hue' + (i + 2)} onClick={fn}>
                <i>
                  <Icon />
                </i>
                <span>
                  {label}
                  <small>{hint}</small>
                </span>
                <ArrowRight />
              </button>
            ))}
          </div>
          <div className="spread">
            <h2>分项练习</h2>
            <div className="chips">
              {groups.map((s, i) => (
                <button key={s} className={filter === i ? 'sel' : ''} onClick={() => F(i)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="trainGrid">
            {ids.map((t) => {
              const Icon = icons[t],
                row = topics[t]
              return (
                <button
                  key={t}
                  className={'topicTile hue' + Math.floor(t / 3)}
                  onClick={() => go({ page: 'setup', topic: t })}
                >
                  <i>
                    <Icon />
                  </i>
                  <span>
                    {row[0]}
                    <small>{row.slice(2, 4).join(' · ')}</small>
                  </span>
                  <ChevronRight />
                </button>
              )
            })}
          </div>
          {!ids.length && <p>没有匹配项，试试“低音”或“节奏”。</p>}
          <div className="row wrap pocket">
            <button onClick={() => go({ page: 'path' })}>按目标学习</button>
            <button onClick={() => go({ page: 'train' })}>经典训练与 MIDI</button>
            <button onClick={() => go({ page: 'band' })}>乐队编配</button>
          </div>
        </>
      )}
    </>
  )
}
function Example({ seed }: { seed: Seed }) {
  const [q] = useState(() => question(seed)),
    player = usePlayer(q.title)
  return (
    <div className="stack">
      <strong>{q.title}</strong>
      {q.lowStaff != null && <BassStaff index={q.lowStaff} />}
      {q.staff && <Staff notes={q.staff} />}
      {q.show && <Piano hide classes left={q.show} />}
      {q.sound && (
        <button className="soft" onClick={() => player.notes(q.sound!)}>
          听示例
        </button>
      )}
      <p>
        {q.answer}　{q.why}
      </p>
    </div>
  )
}
function reference(t: number, d: number, k: string, i: number, j?: number) {
  const book =
    t === 3 || (t === 11 && d === 2)
      ? 1
      : t === 9 || (t === 8 && d === 2)
        ? 2
        : t === 1 || (t === 11 && d === 1)
          ? 3
          : t === 2
            ? 4
            : 0
  const inversion = t === 5 && [0, 1, 4].includes(d)
  const item = inversion ? families.indexOf(invFamilies[i]) : book === 4 ? circle.indexOf(k) : i
  const bass = inversion && j != null ? chord(k + invFamilies[i], k).notes[j] : undefined
  return { page: 'book', book, k, item, bass }
}
function Setup() {
  const { route } = useNav()
  const [view, choose] = useState(route.mode === 'pulse' ? 3 : route.direction != null ? 2 : 0)
  if (route.topic !== 12 && route.page !== 'studio') return <Questions />
  return (
    <>
      <div className="studioHeader">
        <Header title="伴奏实验室" />
        <div className="sourceTabs">
          {['伴奏跟练', '核心知识', '基础题复习', '稳拍'].map((s, i) => (
            <button key={s} aria-pressed={view === i} onClick={() => choose(i)}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <Activity mode={view === 0 ? 'visible' : 'hidden'}>
        <Studio />
      </Activity>
      {view === 1 ? <TextureGuide /> : view === 2 ? <Questions /> : view === 3 ? <Pulse /> : null}
    </>
  )
}
function Questions() {
  const { route, go } = useNav(),
    t = route.topic ?? (route.page === 'studio' ? 12 : 0),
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
  const labels = scope(t, mixed ? 0 : d),
    fromChart = t === 12 ? undefined : route.chart
  const options = labels
    .map((s, i) => ({ s, i }))
    .filter((x) => x.s.toLowerCase().includes(filter.toLowerCase()))
  const sizes = [5, 10, 20, 30]
  function start() {
    const dirs = mixed ? span(row.length - 2) : [d]
    const list = dirs.flatMap((dir) => {
      const compatible = pool.filter((i) => scope(t, dir)[i] === labels[i] && labels[i])
      if (mixed && pool.length && !compatible.length) return []
      return catalogue(t, {
        dirs: [dir],
        pool: compatible,
        basic: !level,
        k: key,
        typed: typing && !mixed,
        line: fromChart,
        position:
          ((t === 5 && [0, 1, 4].includes(dir)) || (t === 9 && dir === 2)) &&
          pool.length === 1 &&
          pool[0] === route.item
            ? route.step
            : undefined,
      })
    })
    begin(schedule(list, sizes[count], get().attempts), [0, 3, 5, 10, 15][limit])
  }
  return (
    <>
      {t !== 12 && <Header title={row[0]} />}
      <section className="card stack">
        <details className="lessonEntry">
          <summary>核心知识手册 · 讲解、试听与自测</summary>
          <Handbook key={d} t={t} initial={chapterFor(t, mixed ? 0 : d, pool[0])} />
        </details>
        {route.step != null &&
          t === 9 &&
          d === 2 &&
          pool.length === 1 &&
          pool[0] === route.item && <small>沿用所选第 {route.step + 1} 格</small>}
        {route.step != null &&
          t === 5 &&
          [0, 1, 4].includes(d) &&
          pool.length === 1 &&
          pool[0] === route.item && <small>沿用所选低音 · 第 {route.step + 1} 个构成音</small>}
        <div className="fields">
          <Select
            name="训练方向"
            items={fromChart ? row.slice(2, 4) : [...row.slice(2), '混合方向']}
            val={d}
            set={(v) => {
              D(v)
              Y(false)
              const next = scope(t, v === row.length - 2 ? 0 : v)
              if (next.length && labels.length) P(pool.filter((i) => next[i] === labels[i]))
              if (!next.length && t === 11) P([])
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
          !(t === 6 && d === 3) &&
          !(t === 7 && d === 7) && (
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
      {t !== 12 && (
        <button
          className="soft"
          onClick={() =>
            go({
              ...reference(t, mixed ? 0 : d, key === '随机' ? 'C' : key, pool[0] ?? 0, route.step),
              step: t === 9 && pool[0] === route.item ? route.step : undefined,
            })
          }
        >
          先查字典
        </button>
      )}
    </>
  )
}

function BassStaff({ index }: { index: number }) {
  const y = 108 - index * 8
  return (
    <svg style={{ width: '100%', height: 146 }} viewBox="0 0 280 156" aria-label="低音谱表">
      {span(5).map((i) => (
        <path key={i} stroke="#45524f" d={'M12 ' + (44 + i * 16) + ' h256'} />
      ))}
      <path
        fill="currentColor"
        d="M27 62 C24 33 74 34 64 68 Q57 87 23 101 Q55 80 54 59 C54 40 33 43 30 57 A7 7 0 1 1 27 62"
      />
      {[52, 68].map((cy) => (
        <circle key={cy} cx="73" cy={cy} r="3" />
      ))}
      {index === 10 && <path stroke="currentColor" d="M138 28 h36" />}
      <ellipse cx="156" cy={y} rx="11" ry="7" transform={'rotate(-16 156 ' + y + ')'} />
    </svg>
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
  const retry = useBegin()
  const [run, update] = useState(get().run),
    { go, back } = useNav()
  const [summary, S] = useState<typeof run>(null)
  const { plan, attempts, run: activeRun } = useData()
  if (!summary && run && activeRun && activeRun.deck !== run.deck)
    return <button onClick={back}>本轮已被替换，返回</button>
  const results = summary
    ? attempts.slice(summary.offset ?? 0, (summary.offset ?? 0) + summary.deck.length)
    : []
  const weak = results
    .filter((a) => !a.ok || a.slow || a.assisted)
    .sort((a, b) => Number(a.ok) - Number(b.ok))
  const focus = weak[0]?.t ?? nextUnit(plan.goal, attempts).t
  if (summary || !run)
    return (
      <section className="card stack">
        <span className="eyeline">SESSION　/　完成</span>
        <h1>{summary ? summary.right + ' / ' + summary.deck.length + ' 题答对' : '本轮已结束'}</h1>
        <p>{summary?.slow} 道答对但偏慢。错题与慢题已分别记录。</p>
        {summary?.assessment && (
          <>
            <h3>摸底建议</h3>
            <p>
              {weak.length
                ? '优先巩固 ' +
                  weak.map((a) => topics[a.t][0] + (a.ok ? '（慢或辅助）' : '（答错）')).join('、')
                : '本次抽样顺利，可继续学习目标路线。'}{' '}
              每项仅抽一题，建议先用 5 分钟练 {topics[focus][0]}，次日再测。
            </p>
            <button className="soft" onClick={() => save({ plan: { ...plan, minutes: 5, focus } })}>
              {plan.focus === focus && plan.minutes === 5 ? '已采用计划' : '采用推荐计划'}
            </button>
          </>
        )}
        {weak.length > 0 && (
          <div className="studyHow">
            <b>下一步 · {topics[weak[0].t][0]}</b>
            <p>
              {weak[0].chartMode != null
                ? chartModes[weak[0].chartMode]
                : topics[weak[0].t][2 + weak[0].d]}
              　{question(weak[0]).why}
            </p>
            <button className="soft" onClick={() => retry(weak.slice(0, 5))}>
              再练本轮薄弱题 · {Math.min(5, weak.length)} 题
            </button>
          </div>
        )}
        <button className="soft" onClick={back}>
          返回练习来源
        </button>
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
  const { go, back } = useNav(),
    [variant, showVariant] = useState(false),
    [help, A] = useState(''),
    [assisted, assist] = useState(false),
    [q] = useState(() => question(item)),
    [picked, P] = useState<number[]>([]),
    [word, W] = useState(''),
    [fb, B] = useState<Attempt>(),
    [paused, H] = useState(false)
  const clock = useRef(0),
    player = usePlayer(q.title),
    [heard, E] = useState(false)
  const { quiet } = useData()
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
    if (fb || paused || get().run !== run) return
    const norm = (s: string) =>
      s.trim().replaceAll('♭', 'b').replaceAll('♯', '#').replace(/\s+/g, ' ')
    const ok = q.target ? sameKeys(picked, q.target, q.order) : norm(value) === norm(q.answer)
    const ms =
      clock.current && !q.sound && performance.now() - clock.current <= 45000
        ? Math.max(1, Math.round(performance.now() - clock.current))
        : 0
    const a = get().attempts,
      x = record(
        item,
        a,
        today(),
        assisted ? 0 : ms,
        ok,
        !assisted && ok && ms > limit * 1000,
        Date.now(),
        assisted,
      )
    x.duration = clock.current ? Math.min(45000, Math.round(performance.now() - clock.current)) : 0
    const next = {
      ...run,
      cursor: run.cursor + 1,
      right: run.right + Number(ok),
      slow: run.slow + Number(x.slow),
    }
    W(value)
    B(x)
    const report =
      run.assessment && next.cursor >= run.deck.length
        ? [...a, x]
            .slice(run.offset ?? 0)
            .filter((v) => !v.ok || v.slow || v.assisted)
            .sort((a, b) => Number(a.ok) - Number(b.ok))
        : null
    save({
      ...(report ? { recommended: report[0]?.t ?? -1 } : {}),
      attempts: [...a, x],
      run: next.cursor >= run.deck.length ? null : next,
    })
  }
  const title =
    item.chartMode !== undefined
      ? '谱面 · ' + chartModes[item.chartMode]
      : topics[item.t][item.d + 2]
  const detail = item.chartMode === undefined && scope(item.t, item.d)[item.i]
  const hint =
    item.t === 4 || item.t === 5 || (item.t === 11 && item.d === 0)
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
      <button className="soft" onClick={back}>
        返回
      </button>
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
          <div className="chips">
            {['提示', '知识速查', '详细解法'].map((x) => (
              <button
                key={x}
                className={help === x ? 'sel' : ''}
                onClick={() => {
                  A(help === x ? '' : x)
                  if (!fb) {
                    assist(true)
                    clock.current = 0
                  }
                }}
              >
                {x}
              </button>
            ))}
          </div>
          {help && (
            <div className="stack help">
              <div className="spread">
                <b>{help}</b>
                <button onClick={() => A('')}>收起</button>
              </div>
              <p>{tips[item.t]}</p>
              {help === '知识速查' && (
                <Handbook t={item.t} initial={chapterFor(item.t, item.d, item.i)} />
              )}
              {help === '详细解法' && <Solution item={item} answered={!!fb} />}
            </div>
          )}
          {assisted && <small>已使用辅助 · 不计独立掌握</small>}
          {q.sound ? (
            <button
              className="soft"
              onClick={() => {
                player.notes(q.sound!)
                if (heard && !fb) assist(true)
                E(true)
              }}
            >
              <Headphones />
              {heard ? '重听' : '播放题目'}
            </button>
          ) : (
            <small>超过 {limit} 秒标为慢题，不强制交卷</small>
          )}
          {q.lowStaff != null && <BassStaff index={q.lowStaff} />}
          {q.staff && <Staff notes={q.staff} />}
          {q.voicing && <Piano hide right={q.voicing} />}
          {(q.target || q.show) && (
            <>
              {!q.sound && (
                <button
                  className="minor"
                  aria-pressed={quiet}
                  onClick={() => save({ quiet: !quiet })}
                >
                  {quiet ? '点键已静音' : '点键发声'} · 切换
                </button>
              )}
              <Piano
                quiet={quiet && !q.sound}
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
          {q.slots && (
            <>
              <div className="tapGrid">
                {span(8).map((i) => (
                  <button
                    key={i}
                    disabled={!!fb}
                    aria-pressed={picked.includes(i)}
                    className={
                      fb ? (q.slots!.includes(i) ? 'hit' : picked.includes(i) ? 'miss' : '') : ''
                    }
                    onClick={() =>
                      P(
                        picked.includes(i)
                          ? picked.filter((x) => x !== i)
                          : [...picked, i].sort((a, b) => a - b),
                      )
                    }
                  >
                    {formatSlots([i])}
                  </button>
                ))}
              </div>
              <button
                className="primary"
                disabled={!picked.length || !!fb}
                onClick={() => submit(formatSlots(picked))}
              >
                提交落点
              </button>
              {fb && <small>绿色为正确落点，橙色为多点的位置。这里只检查位置。</small>}
            </>
          )}
          {!q.target &&
            !q.slots &&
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
              <Solution item={item} answered />
              {!item.line && (
                <>
                  <button className="soft" onClick={() => showVariant(!variant)}>
                    再练一道 · 不计分
                  </button>
                  {variant && <CheckExample seed={{ ...item, k: keys[mod(pc(item.k) + 7)] }} />}
                </>
              )}
              {detail && hint !== null && (
                <button
                  className="soft"
                  onClick={() => go(reference(item.t, item.d, item.k, item.i, item.j))}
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
function CheckExample({ seed }: { seed: Seed }) {
  const [q] = useState(() => question(seed)),
    [answer, pick] = useState('')
  const player = usePlayer(q.title)
  return (
    <div className="stack">
      <b>{q.title}</b>
      {q.sound && (
        <button className="soft" onClick={() => player.notes(q.sound!)}>
          听示例
        </button>
      )}
      {q.show && <Piano hide classes left={q.show} />}
      {q.voicing && <Piano hide right={q.voicing} />}
      {q.lowStaff != null && <BassStaff index={q.lowStaff} />}
      {q.staff && <Staff notes={q.staff} />}
      {q.target ? (
        <button className="soft" onClick={() => pick(q.answer)}>
          心算后对答案
        </button>
      ) : (
        <div className="chips">
          {q.choices.map((a) => (
            <button key={a} onClick={() => pick(a)}>
              {a}
            </button>
          ))}
        </div>
      )}
      {answer && (
        <p>
          {answer === q.answer ? '答案' : '再想想，答案是'} {q.answer}　{q.why}
        </p>
      )}
    </div>
  )
}
function Solution({ item, answered }: { item: Seed; answered: boolean }) {
  const player = usePlayer('solution')
  const q = question(item)
  const cs =
    item.t === 10 && item.d === 1
      ? [chord(scale(item.k)[4] + '7', item.k), chord(item.k, item.k)]
      : []
  const frames = chartFrames(cs)
  const current = player.frame ?? frames[0]
  if (q.sound && !answered) return <p>先听完再作答，提交后可查看对应音名。</p>
  return (
    <>
      <p style={{ whiteSpace: 'pre-line' }}>{q.why}</p>
      {!answered && <b>答案　{q.answer}</b>}
      {current?.chord && (
        <>
          <button className="soft" onClick={() => player.start(frames)}>
            试听 {cs.map((c) => c.name).join(' → ')}
          </button>
          <Diagram
            shape={current.shape!}
            live={player.live}
            names={current.chord.notes}
            root={current.chord.root}
            bass={current.notes[0]}
          />
        </>
      )}
      {answered && <small>{tips[item.t]}</small>}
    </>
  )
}
function PatternsReport({ a }: { a: Attempt[] }) {
  const groups = new Map<string, Attempt[]>()
  for (const x of a) {
    if (x.chartMode !== undefined) continue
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
    last.filter((x) => !x.ok || x.assisted),
    last.filter((x) => x.slow),
    last.filter((x) => x.at <= Date.now()),
  ]
  const names = ['错题与辅助', '慢题', '到期']
  return (
    <>
      <Header title="能力中心" sub="专项练习 · 正确率含辅助，独立答对单独统计" />
      <div className="metrics">
        {[
          ['累计题数', a.length],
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
      <PlanCard />
      <Insights />
      <details className="card">
        <summary>复习清单 · 错题、慢题和到期</summary>
        <section className="stack">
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
                <div key={view + '-' + i + '-' + x.at}>
                  <button className="spread" onClick={() => begin([x])}>
                    {x.chartMode === undefined
                      ? topics[x.t][x.d + 2]
                      : '谱面 · ' + chartModes[x.chartMode]}{' '}
                    · {x.k}　{x.ms ? (x.ms / 1000).toFixed(1) + ' 秒' : '未计时'} <ChevronRight />
                  </button>
                  <details>
                    <summary>知识速查与解法</summary>
                    <details>
                      <summary>打开本题知识手册</summary>
                      <Handbook t={x.t} initial={chapterFor(x.t, x.d, x.i)} />
                    </details>
                    <b>
                      {question(x).title} · {question(x).answer}
                    </b>
                    <Solution item={x} answered />
                  </details>
                </div>
              ))}
            </>
          ) : (
            <p>目前没有{names[view]}。答对后按 1、3、7、21 天安排复习。</p>
          )}
        </section>
      </details>
      <details className="card">
        <summary>更多数据 · 各方向、调性与练习日</summary>
        <section className="stack">
          <h2>专项表现</h2>
          <p>展开对比不同方向，点一行就能重练。用时只适合同类题之间比较。</p>
          {topics.map(([title, , ...ds], t) => {
            const l = a.filter((x) => x.t === t)
            return (
              <details key={t}>
                <summary>
                  {title}　正确率 {rate(l)} · {l.length} 题
                </summary>
                <Stats t={t} logs={l} />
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
                        正确率 {rate(r)} · {median(r)}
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
      </details>
      <button className="soft" onClick={() => go({ page: 'me' })}>
        经典档案 · 导入与导出
      </button>
    </>
  )
}

function Book() {
  const { route, go } = useNav()
  if (route.mode === 'style')
    return (
      <>
        <Header title="音乐风格" />
        <StyleLesson id={route.item ?? 0} />
      </>
    )
  if (route.mode === 'lesson')
    return (
      <>
        <Header title={topics[route.topic!][0]} />
        <section className="card stack">
          <Handbook t={route.topic!} initial={route.item} />
          <button className="primary" onClick={() => go({ page: 'setup', topic: route.topic })}>
            进入专项
          </button>
        </section>
      </>
    )
  return <Directory />
}
function Directory() {
  const { route, go } = useNav(),
    { stars } = useData(),
    [b, B] = useState(route.book ?? 0),
    [id, I] = useState(route.item ?? (route.book === 4 ? 7 : 0)),
    [k, K] = useState(route.k ?? 'C'),
    [term, T] = useState(''),
    [group, G] = useState('全部'),
    [fav, F] = useState(false),
    [input, U] = useState(''),
    [msg, M] = useState(''),
    [picked, P] = useState<number[]>([]),
    [step, J] = useState(route.step ?? 0),
    [bass, Bass] = useState(route.bass),
    player = usePlayer([b, k, id].join())
  function select(i: number) {
    I(i)
    Bass(undefined)
    J(0)
    window.scrollTo(0, 0)
  }
  function tab(v: number) {
    B(v)
    Bass(undefined)
    I(v === 4 ? 7 : 0)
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
    if (b === 0 && bass && pc(bass) !== pc(k)) {
      const c = chord(k + families[id], k),
        idx = c.notes.findIndex((n) => pc(n) === pc(bass)),
        item = invFamilies.indexOf(c.q)
      if (item >= 0 && idx >= 0)
        return go({ page: 'setup', topic: 5, direction: d, item, k, step: idx })
      return go({
        page: 'setup',
        topic: 6,
        direction: d,
        k: route.songKey ?? k,
        chart: c.name + '/' + bass,
      })
    }
    go({
      page: 'setup',
      topic,
      direction: d,
      item: b < 4 ? id : undefined,
      step: b === 2 ? step : undefined,
      k: b === 4 ? circle[id] : k,
    })
  }
  function lookupSymbol() {
    try {
      const c = chord(
        input.trim().replace(/^[a-g]/, (x) => x.toUpperCase()),
        'C',
      )
      if (!roots.includes(c.root)) {
        go({ page: 'sheet', chart: c.name, k })
        return
      }
      K(c.root)
      G('全部')
      F(false)
      select(families.indexOf(c.q))
      Bass(c.slash ? c.bass : undefined)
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
      <Atlas />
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
                    Bass(c.notes.find((n) => pc(n) === picked[0]))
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
                  Bass(undefined)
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
              {b < 4 ? (
                <Tonic
                  k={k}
                  set={(v) => {
                    Bass(undefined)
                    K(v)
                  }}
                />
              ) : (
                <span className="eyeline">{tabs[b]}</span>
              )}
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
            <details>
              <summary>{tabs[b]}怎么用</summary>
              <p>{tips[topic]}</p>
              {b === 4 && (
                <b>
                  {circle[id]} 顺时针找 {scale(circle[id])[4]}，加 7 得 {scale(circle[id])[4]}
                  7，通常可回到 {circle[id]}。逆时针是 {scale(circle[id])[3]}。
                </b>
              )}
            </details>
            {b === 0 && <ChordPanel key={k + id} k={k} id={id} bass={bass} set={Bass} />}
            {b === 1 && (
              <>
                <b>{formula(scales[id][1])}</b>
                <h3>{tones(k, id).join('　')}</h3>
                <Diagram
                  root={k}
                  names={tones(k, id)}
                  live={player.live}
                  shape={scaleTones(k, id).map((x) => x.m)}
                />
                {player.controls}
                <p>{scales[id][2]}</p>
                <button
                  className="soft"
                  onClick={() =>
                    player.notes(
                      scaleTones(k, id).map((x) => [x.m]),
                      2,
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
                  sounding={player.live}
                  hi={84}
                  left={[48 + pc(k)]}
                  right={[48 + pc(k) + Interval.semitones(intervals[id])!]}
                />
                <button
                  className="soft"
                  onClick={() =>
                    player.notes([[48 + pc(k)], [48 + pc(k) + Interval.semitones(intervals[id])!]])
                  }
                >
                  听音程
                </button>
                {player.controls}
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
            {b === 0 && <Related k={k} id={id} />}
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
function ChordPanel({
  k,
  id,
  bass,
  set,
}: {
  k: string
  id: number
  bass?: string
  set: (v?: string) => void
}) {
  const { go, route } = useNav(),
    player = usePlayer(bass ?? k),
    q = families[id],
    c = chord(k + q, k),
    inv = bass ? c.notes.findIndex((n) => pc(n) === pc(bass)) : 0,
    ns = compact(c, Math.max(0, inv))
  if (inv < 0 && bass) ns.unshift({ m: 36 + pc(bass), n: bass })
  const alt = Object.keys(aliases).filter((a) => aliases[a] === q)
  const colour = q.includes('sus')
    ? '挂留音取代三音，比较回到三音的感觉。'
    : q.includes('add')
      ? '附加色彩音，保留三音，不自动补七音。'
      : q.includes('dim') || q.includes('b5')
        ? '注意降五或减七与根音的紧张关系。'
        : q === '7no3'
          ? '省去三音后，单凭这一组键很难判断大小调色彩。'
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
          <button key={n} className={inv === i ? 'sel' : ''} onClick={() => set(i ? n : undefined)}>
            {!i ? '原位' : n + ' 在低音'}
          </button>
        ))}
      </div>
      <b>
        {bass && inv !== 0 ? c.name + '/' + bass + ' · ' : ''}
        {ns.map((x) => x.n).join('　')}
      </b>
      <Diagram
        root={k}
        shape={ns.map((x) => x.m)}
        names={bass ? [bass, ...c.notes] : c.notes}
        bass={ns[0].m}
        live={player.live}
      />
      {player.controls}
      <div className="row wrap">
        <button className="soft" onClick={() => player.notes([ns.map((x) => x.m)])}>
          齐奏
        </button>
        <button
          className="soft"
          onClick={() =>
            player.notes(
              ns.map((x) => [x.m]),
              2,
            )
          }
        >
          分解
        </button>
        <button
          className="soft"
          onClick={() =>
            go({
              page: 'sheet',
              chart: route.source
                ? edit(route.source, route.step ?? 0, '替换', c.name + (inv ? '/' + bass : ''))
                : c.name + (inv ? '/' + bass : ''),
              step: route.step,
              k: route.songKey ?? k,
            })
          }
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
    player = usePlayer(k + ':' + id),
    current = player.frame?.index ?? step,
    c = player.frame?.chord ?? cs[current],
    next = cs[(current + 1) % cs.length]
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
            className={current === i ? 'sel' : ''}
            onClick={() => {
              set(i)
              player.start([chartFrames(cs)[i]])
            }}
          >
            {i === current ? c.name : x.name}
            <small>{numberSymbol(i === current ? c : x)}</small>
          </button>
        ))}
      </div>
      <span>{cs.map(roman).join(' → ')}</span>
      <p>低音　{cs.map((x) => x.bass).join(' → ')}</p>
      <b>
        {c.name} · {c.notes.join(' ')}　低音 {c.bass}
      </b>
      <Diagram
        root={c.root}
        shape={player.frame?.shape ?? chartFrames([c])[0].shape!}
        bass={36 + pc(c.bass)}
        live={player.live}
        names={c.notes}
      />
      {player.controls}
      <p>
        {analyze(c, k)}　{readings(c, next)}
      </p>
      <p>
        {c.name} → {next.name}　
        {common.length ? '可保留 ' + common.join('、') : '无共同音，可就近移动'}
      </p>
      <div className="row wrap">
        <button className="soft" onClick={() => player.start(chartFrames(cs))}>
          <Play />
          试听整段
        </button>
        <button
          className="soft"
          onClick={() => go({ page: 'sheet', chart: p.line, k, step: current })}
        >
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
      {substitutes(cs[step], k).length > 0 && (
        <details>
          <summary>替换当前和弦试听</summary>
          <p>仅作色彩对比，请核对旋律。</p>
          <div className="chips">
            {substitutes(cs[step], k).map((x) => (
              <button
                key={x.name}
                onClick={() => player.start(chartFrames(cs.map((y, i) => (i === step ? x : y))))}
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
      ) : page === 'setup' || page === 'studio' ? (
        <Setup />
      ) : page === 'round' ? (
        <Round />
      ) : (
        <Report />
      )}
    </div>
  )
}
