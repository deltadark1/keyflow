/// <reference types="vite/client" />
import { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  House,
  LibraryBig,
  AudioLines,
  FlaskConical,
  UserRound,
  Sparkles,
  ArrowRight,
  ChevronRight,
  Play,
  Clock3,
  CalendarDays,
  SlidersHorizontal,
  Piano,
  GraduationCap,
  Headphones,
  Music2,
  Timer,
  BookOpenCheck,
  ListRestart,
  Layers3,
  Guitar,
  Check,
  Goal,
  Sun,
  ArrowUpRight,
  SquareStack,
  ScanLine,
  Activity,
} from 'lucide-react'
import { daily, today, useData, dueNow, save } from './store'
import { lessons, modes } from './course'
import { patterns } from './patterns'
import { Quiz } from './quiz'
import { Band } from './band'
import { Lab } from './lab'
import { Profile, Plan, Teacher } from './profile'
import { Navigation, useNav, type Route } from './nav'
import { Title, Piano as Keys } from './ui'
import './style.css'
import { Workspace, modern } from './workspace'
import './workspace.css'
const classicTabs = [
  ['home', '首页', House],
  ['study', '学习', LibraryBig],
  ['train', '训练', AudioLines],
  ['lab', '实验室', FlaskConical],
  ['me', '我的', UserRound],
] as const
function Home() {
  const { go, modal } = useNav(),
    d = useData()
  const { day, k, practice, pattern, bpm, done } = daily()
  const date = new Date(),
    hour = date.getHours(),
    n = practice ? 3 : 1,
    count = done.filter((i) => i < n).length,
    percent = Math.round((count / n) * 100)
  const chart = day % 3 === 1 ? '1 6m 4 5' : day % 3 === 2 ? '1 5 6m 4' : '4 5 3m 6m'
  const time = Math.round((d.minutes[1] * 0.55) / 5) * 5
  const tasks = [
    ['十二调每日通练', '音级定位、读谱与手型，每轮练遍十二调', d.minutes[0], '无琴', AudioLines],
    [patterns[pattern][0] + '伴奏', '分手练习，保持稳定的四拍律动', time, '实琴', Piano],
    ['乐队伴奏实战', '为主歌与副歌设计不同的键盘声部', d.minutes[1] - time, '实战', Guitar],
  ] as const
  function start(i: number) {
    if (i === 0) go({ page: 'quiz', mode: 'cycle', k, task: 0, chart })
    else if (i === 1) go({ page: 'lab', k, pattern, chart, bpm, task: 1 })
    else go({ page: 'band', task: 2 })
  }
  const quick = [
    ['自由键盘', Piano, () => modal('keys')],
    ['听力训练', Headphones, () => go({ page: 'quiz', mode: 'ear' })],
    ['和弦实验室', FlaskConical, () => go({ page: 'lab' })],
    ['错题复习', ListRestart, () => go({ page: 'quiz', mode: 'review' })],
  ] as const
  return (
    <>
      <div className="title greeting">
        <h1>
          {hour < 5 ? '夜深了' : hour < 12 ? '早上好' : hour < 18 ? '下午好' : '晚上好'}，键盘手{' '}
          <Sun className="sun" />
        </h1>
        <span className="row date">
          <CalendarDays />
          {date.getMonth() + 1}月{date.getDate()}日　星期{'日一二三四五六'[date.getDay()]}
        </span>
      </div>
      <div className="dashboard">
        <section className="hero">
          <img src="./jam.svg" alt="戴耳机的黑猫在弹电钢琴" />
          <div className="heroText">
            <div className="eyebrow">
              <span>DAY {String(day).padStart(2, '0')}</span>今日主课
            </div>
            <h2>{k} 大调流行伴奏</h2>
            <div className="formula">
              {chart.split(' ').map((x) => (
                <b key={x}>{x}</b>
              ))}
            </div>
            <button className="dark" onClick={() => start(practice ? 1 : 0)}>
              <Play fill="currentColor" />
              {done.includes(practice ? 1 : 0) ? '再次练习' : '开始练习'}
            </button>
          </div>
        </section>
        <section className="card stats">
          <div className="spread">
            <h2>今日进度</h2>
            <button className="icon" aria-label="查看学习档案" onClick={() => go({ page: 'me' })}>
              <ArrowUpRight />
            </button>
          </div>
          <div className="summary">
            <div
              className="ring"
              style={{ background: 'conic-gradient(var(--accent) ' + percent + '%, #f2f0eb 0)' }}
            >
              <strong>
                {percent}
                <small>%</small>
              </strong>
            </div>
            <div>
              <p>
                完成任务
                <b>
                  {count} <small>/ {n}</small>
                </b>
              </p>
              <p>
                练习时长
                <b>
                  {Math.floor((d.seconds[today()] || 0) / 60)} <small>分钟</small>
                </b>
              </p>
            </div>
          </div>
          <div className="week">
            {[...'一二三四五六日'].map((s, i) => {
              const v = new Date()
              v.setDate(date.getDate() - ((date.getDay() + 6) % 7) + i)
              const key = v.toLocaleDateString('sv-SE')
              return (
                <div key={i} className={key === today() ? 'current' : ''}>
                  <small>{s}</small>
                  <b>{d.tasks[key]?.length ? <Check /> : v.getDate()}</b>
                </div>
              )
            })}
          </div>
        </section>
        <section className="card tasks">
          <div className="spread">
            <h2>
              训练清单{' '}
              <small>
                {count}/{n}
              </small>
            </h2>
            <button className="minor" onClick={() => modal('plan')}>
              <SlidersHorizontal />
              调整计划
            </button>
          </div>
          {tasks.slice(0, n).map(([name, desc, t, mode, Icon], i) => (
            <button key={name} className="task" onClick={() => start(i)}>
              <span className={'tile t' + i}>
                <Icon />
              </span>
              <div>
                <h3>
                  {name} <em>{mode}</em>
                </h3>
                <p>{desc}</p>
              </div>
              <span className="row duration">
                <Clock3 />
                {t} 分钟
              </span>
              <span className={done.includes(i) ? 'round done' : 'round'}>
                {done.includes(i) ? <Check /> : <ChevronRight />}
              </span>
            </button>
          ))}
        </section>
        <section className="card shortcuts">
          <h2>快捷入口</h2>
          <div>
            {quick.map(([name, Icon, fn], i) => (
              <button key={name} className={'shortcut t' + i} onClick={fn}>
                <Icon />
                {name}
              </button>
            ))}
          </div>
        </section>
        <button className="card checkup" onClick={() => go({ page: 'quiz', mode: 'assess' })}>
          <span className="tile t3">
            <Goal />
          </span>
          <div>
            <h3>{d.assessment < 0 ? '初始能力评估' : '重新评估能力'}</h3>
            <p>用 12 道题校准你的训练起点</p>
          </div>
          <ArrowRight />
        </button>
        <button className="card coach" onClick={() => modal('teacher')}>
          <Sparkles />
          <div>
            <h3>老师提示</h3>
            <p>
              {dueNow().length
                ? '今天先回顾 ' + dueNow().length + ' 道到期错题。'
                : '先唱根音，再把手放到琴键上。'}
            </p>
          </div>
        </button>
      </div>
    </>
  )
}
function Study() {
  const { go } = useNav(),
    d = useData()
  return (
    <>
      <Title name="学习路线">
        <button className="soft" onClick={() => go({ page: 'quiz', mode: 'assess' })}>
          <Goal />
          能力评估
        </button>
      </Title>
      <div className="note lesson">
        每天练遍十二调，再选一调深入伴奏。前 30
        个学习日优先练读谱、连续伴奏和合奏，八个主题都可随时进入。
      </div>
      <div className="duo">
        {lessons.map(([n, k, c, p, s], i) => (
          <button
            key={n}
            className="card course stack"
            onClick={() => {
              save({ lesson: i })
              go({ page: 'lab', lesson: i, k, chart: c, pattern: p, bpm: 68 })
            }}
          >
            <div className="spread">
              <span className="tag">
                0{i + 1}　{d.logs.some((x) => x.lesson === i && x.pass) ? '已完成' : k + ' 大调'}
              </span>
              <ArrowUpRight />
            </div>
            <h2>{n}</h2>
            <p>{s}</p>
            <b>{c.split(' ').join('　·　')}</b>
          </button>
        ))}
      </div>
    </>
  )
}
function Train() {
  const { go } = useNav()
  return (
    <>
      <Title name="专项训练">
        <button className="soft" onClick={() => go({ page: 'band' })}>
          <Guitar />
          乐队实战
        </button>
      </Title>
      <div className="duo">
        {Object.entries(modes).map(([m, name], i) => {
          const Icon = [
            Activity,
            GraduationCap,
            Music2,
            SquareStack,
            ScanLine,
            Piano,
            Layers3,
            Headphones,
            Timer,
            BookOpenCheck,
            Activity,
            Piano,
            Music2,
          ][i]
          return (
            <button className="card checkup" key={m} onClick={() => go({ page: 'quiz', mode: m })}>
              <span className={'tile t' + (i % 4)}>
                <Icon />
              </span>
              <div>
                <h3>{name}</h3>
                <p>
                  {
                    [
                      '结合近期错题练习',
                      '跨调测验，调整难度',
                      '把 6m 等级数读成字母',
                      '从和弦名称回到功能谱',
                      '直接点出指定音级',
                      '按和弦名称选中构成音',
                      '从键盘手型反推和弦',
                      '凭声音辨认和弦',
                      '使用实验室保存的进行',
                      '按复习间隔巩固薄弱点',
                      '每个调都练音级、和弦与落键',
                      '指定低音，在十二个根音上还原手型',
                      '顺序弹出音阶，再用特征音做短句',
                    ][i]
                  }
                </p>
              </div>
              <ChevronRight />
            </button>
          )
        })}
      </div>
    </>
  )
}
function App() {
  const [history, set] = useState<Route[]>([
      { page: location.hash === '#classic' ? 'home' : 'today' },
    ]),
    [modal, M] = useState(''),
    [topic, C] = useState('')
  const route = history.at(-1)!,
    page = route.page
  function nav(next: Route[]) {
    M('')
    C('')
    set(next)
    window.scrollTo(0, 0)
  }
  function go(x: Route) {
    nav([...history, x])
  }
  function back() {
    nav(history.length > 1 ? history.slice(0, -1) : [{ page: 'home' }])
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') M('')
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  const fresh = modern.includes(page)
  const tabs = fresh
    ? ([
        ['today', '今日', House],
        ['topics', '专项', AudioLines],
        ['book', '字典', LibraryBig],
        ['sheet', '读谱', BookOpenCheck],
        ['report', '能力', UserRound],
      ] as const)
    : classicTabs
  const current =
    page === 'path'
      ? 'today'
      : page === 'setup' || page === 'round'
        ? 'topics'
        : page === 'quiz'
          ? 'train'
          : page === 'band'
            ? 'lab'
            : route.lesson != null
              ? 'study'
              : page
  return (
    <Navigation.Provider value={{ route, go, back, context: C, modal: M }}>
      <header>
        <div className="shell bar">
          <button className="brand" onClick={() => nav([{ page: 'today' }])}>
            <img src="./logo.svg" alt="" />
            Keyflow
          </button>
          <nav>
            {tabs.map(([p, n, Icon]) => (
              <button
                key={p}
                className={p === current ? 'active' : ''}
                onClick={() => nav([{ page: p }])}
              >
                <Icon />
                {n}
              </button>
            ))}
          </nav>
          <div className="row tools">
            {!fresh && (
              <button className="soft" onClick={() => nav([{ page: 'today' }])}>
                新版
              </button>
            )}
            <button className="ask" onClick={() => M('teacher')}>
              <Sparkles />
              AI 老师
            </button>
            <button className="avatar" aria-label="我的档案" onClick={() => nav([{ page: 'me' }])}>
              <img src="./cat.svg" alt="" />
            </button>
          </div>
        </div>
      </header>
      <main className="shell" key={history.length + page}>
        {fresh ? (
          <Workspace />
        ) : page === 'home' ? (
          <Home />
        ) : page === 'lab' ? (
          <Lab />
        ) : page === 'study' ? (
          <Study />
        ) : page === 'quiz' ? (
          <Quiz />
        ) : page === 'band' ? (
          <Band />
        ) : page === 'me' ? (
          <Profile />
        ) : (
          <Train />
        )}
      </main>
      {modal === 'teacher' && (
        <Teacher topic={topic || tabs.find((x) => x[0] === current)?.[1] || ''} />
      )}
      {modal === 'plan' && <Plan />}
      {modal === 'keys' && (
        <div className="overlay" onClick={() => M('')}>
          <section className="card modal stack" onClick={(e) => e.stopPropagation()}>
            <div className="spread">
              <h2>自由键盘</h2>
              <button onClick={() => M('')}>关闭</button>
            </div>
            <Keys />
          </section>
        </div>
      )}
    </Navigation.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
if (location.protocol !== 'file:' && import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(console.warn)
