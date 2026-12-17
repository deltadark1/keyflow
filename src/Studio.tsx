import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { arrangeStudy, lessons, meter, pulse } from './accompaniment'
import { play, stop, audition } from './audio'
import { parseSheet, progressions } from './library'
import { useNav } from './nav'
import { Select, Tonic } from './controls'
import { useData, save, today } from './store'
import { Piano } from './ui'
import type { Event } from './patterns'
import './studio.css'

const hands = ['合手', '只听左手', '只听右手', '仅节拍']
const tasks = [
  ['听示范', '听两只手在哪一拍碰面。点节奏格逐个核对落键，再选一小节慢练。'],
  ['练左手', '先听左手，跟着弹稳低音。再切到「只听右手」，自己补左手，换和弦时别停。'],
  ['练右手', '先照着上排弹，分清齐奏、延音和空拍。再切到「只听左手」，自己补右手。'],
  ['练连接', '对照两个手型，找出能留在原键的音。循环这两个小节，提前一拍看下一个低音。'],
  ['合手跟弹', '预备一小节后自己弹两只手。先跟节拍走，连续两遍换和弦都不卡，再加快 5 BPM。'],
] as const
const names = (ns: Event[], h: string) =>
  ns
    .filter((n) => n.hand === h)
    .map((e) => e.n)
    .join(' ')
const lines = [
  '课程配套和弦',
  '固定当前和弦',
  ...progressions.map((p) => p.group + ' · ' + p.title),
]
export function Studio() {
  const { route, go } = useNav()
  const { accompaniment: history } = useData()
  const [id, setId] = useState(route.pattern ?? 7)
  const [k, setKey] = useState(route.k ?? 'C')
  const [fixed, fix] = useState(() =>
    route.chart
      ? parseSheet(route.chart, k)
          .map((c) => c.degree)
          .join(' ')
      : '',
  )
  const [source, setSource] = useState(fixed ? 1 : 0)
  const [bar, select] = useState(0)
  const [custom, design] = useState<Record<number, number>>({})
  const [voice, setVoice] = useState(0)
  const [stage, train] = useState(0)
  const [hand, hear] = useState(0)
  const [scope, range] = useState(0)
  const [bpm, tempo] = useState(60)
  const [loop, repeat] = useState(false)
  const [click, tick] = useState(true)
  const [position, seek] = useState<number>()
  const [inspect, point] = useState(0)
  const strip = useRef<HTMLDivElement>(null)
  const score = useRef<HTMLDivElement>(null)
  const spec = lessons[id]
  const line = source === 0 ? spec.line : source === 1 ? fixed : progressions[source - 2].line
  const cs = useMemo(() => parseSheet(line, k), [line, k])
  const bars = useMemo(() => arrangeStudy(cs, id, voice, custom), [cs, id, voice, custom])
  const { division, beats } = spec
  const size = division * beats
  const running = position !== undefined
  const current = position != null && position >= 0 ? Math.floor(position / size) : bar
  const at = position != null && position >= 0 ? position % size : inspect
  const data = bars[current],
    lesson = lessons[data.pattern],
    cell = data.steps[at]
  const chart = cs.map((c) => c.name).join(' ')
  const next = bars[current + 1]
  const selected = bars[bar].pattern
  const records = history.filter((x) => x.lesson === id)
  const last = records.at(-1)
  const compatible = lessons.flatMap((l, i) =>
    l.beats === beats && l.division === division ? [i] : [],
  )
  const bpmLabel = id === 12 ? '附点四分音符' : '四分音符'
  function halt() {
    stop()
    seek(undefined)
  }
  useLayoutEffect(() => {
    seek(undefined)
    return stop
  }, [bars, bar, hand, scope, bpm, loop, click, stage])
  useLayoutEffect(() => {
    const row = strip.current,
      el = row?.children[current]
    if (!el || !row) return
    const a = el.getBoundingClientRect(),
      b = row.getBoundingClientRect()
    if (a.left < b.left || a.right > b.right)
      row.scrollLeft += a.left - b.left - (b.width - a.width) / 2
  }, [current])
  function reset() {
    halt()
    select(0)
    point(0)
    design({})
  }
  function changeLesson(i: number) {
    reset()
    setId(i)
  }
  function changeLine(i: number) {
    reset()
    if (i === 1) fix(line)
    setSource(i)
  }
  function step(i: number) {
    halt()
    train(i)
    hear([0, 1, 2, 0, 3][i])
    range([0, 1, 1, 2, 0][i])
    repeat(i > 0)
    tick(true)
    point(0)
    if (i === 3 && bar === bars.length - 1) select(Math.max(0, bar - 1))
  }
  const enabled = (e: Event) => !hand || hand === (e.hand === 'L' ? 1 : 2)
  function start() {
    score.current?.scrollIntoView({ block: 'start' })
    const startBar = scope ? bar : 0
    const endBar = scope ? Math.min(bar + scope, bars.length) : bars.length
    const events = bars
      .slice(startBar, endBar)
      .flatMap((b, i) => b.events.filter(enabled).map((e) => ({ ...e, at: e.at + i * size })))
    seek(stage ? -size : startBar * size)
    play(
      events,
      0,
      (endBar - startBar) * size,
      (bpm * division) / 2,
      0,
      loop,
      click || hand === 3,
      stage > 0,
      (n) => seek(n < 0 ? n : startBar * size + n),
      () => seek(undefined),
      { division, beats },
    )
  }
  function assess(pass: boolean) {
    halt()
    save({
      accompaniment: [...history, { date: today(), lesson: id, chart, bpm, pass }].slice(-500),
    })
  }
  const live = running && position >= 0 ? cell.active.filter(enabled).map((e) => e.m) : []
  const low = Math.floor(Math.min(36, ...data.events.map((e) => e.m)) / 12) * 12
  const high = Math.ceil(Math.max(72, ...data.events.map((e) => e.m)) / 12) * 12
  return (
    <>
      <section className="card stack studio">
        <div className="spread">
          <div>
            <h2>双手伴奏课</h2>
            <small>{lessons.length} 种弹法 · 跟弹自评</small>
          </div>
          <button className="primary" onClick={running ? halt : start}>
            {running ? '停止播放' : stage ? '开始跟弹' : '听一遍'}
          </button>
        </div>
        <div className="studioFields">
          <label className="field">
            选择弹法
            <select
              aria-label="选择弹法"
              value={id}
              onChange={(e) => changeLesson(+e.target.value)}
            >
              {['柱式与节奏', '分解与琶音', '不同拍子', '风格伴奏'].map((g) => (
                <optgroup key={g} label={g}>
                  {lessons.map(
                    (l, i) =>
                      l.group === g && (
                        <option key={i} value={i}>
                          {l.name}
                        </option>
                      ),
                  )}
                </optgroup>
              ))}
            </select>
          </label>
          <Select name="和弦进行" val={source} items={lines} set={changeLine} />
          <Tonic k={k} set={setKey} />
        </div>
        <div className="practiceStrip" ref={strip}>
          {bars.map((b, i) => (
            <button
              key={i}
              aria-pressed={i === current}
              onClick={() => {
                halt()
                select(i)
                point(0)
              }}
            >
              <small>第 {i + 1} 小节</small>
              <b>{b.c.name}</b>
              {b.pattern !== id && <small>{lessons[b.pattern].name}</small>}
            </button>
          ))}
        </div>
        <div className="studyHow">
          <b>
            {lesson.name}　·　{meter(id)}　{lesson.use}
          </b>
          <p>{lesson.how}</p>
          <p>{lesson.tip}</p>
        </div>
        <div className="stageTabs">
          {tasks.map(([name], i) => (
            <button className={stage === i ? 'chosen' : ''} key={name} onClick={() => step(i)}>
              {i + 1} {name}
            </button>
          ))}
        </div>
        <p>{tasks[stage][1]}</p>
        <div ref={score} className="spread scoreHeading">
          <h3>
            第 {current + 1} 小节 · {data.c.name} ·{' '}
            {position != null && position < 0
              ? '预备 ' + (beats + 1 + Math.floor(position / division))
              : '第 ' + (1 + Math.floor(at / division)) + ' 拍'}
          </h3>
          <small>
            {beats} 拍 · 每拍 {division} 格 · 每小节一个和弦
          </small>
        </div>
        <div
          className={'rhythm meter' + beats}
          style={{ '--beats': beats, '--div': division } as React.CSSProperties}
        >
          {Array.from({ length: beats }, (_, beat) => (
            <div className="beat" key={beat}>
              {data.steps.slice(beat * division, (beat + 1) * division).map((s) => (
                <button
                  key={s.at}
                  aria-label={
                    pulse(id, s.at) +
                    ' 右手 ' +
                    (names(s.start, 'R') || (names(s.active, 'R') ? '延音' : '休止')) +
                    ' 左手 ' +
                    (names(s.start, 'L') || (names(s.active, 'L') ? '延音' : '休止'))
                  }
                  aria-pressed={at === s.at}
                  onClick={() => {
                    halt()
                    point(s.at)
                    audition(s.start.map((e) => e.m))
                  }}
                >
                  <b>{pulse(id, s.at)}</b>
                  {['R', 'L'].map((h) => {
                    const notes = names(s.start, h)
                    return (
                      <span key={h} className={notes ? h : ''}>
                        {notes || (names(s.active, h) ? '—' : '·')}
                      </span>
                    )
                  })}
                </button>
              ))}
            </div>
          ))}
        </div>
        <small>
          <b className="rightInk">上排右手</b>　<b className="leftInk">下排左手</b>　同格齐弹　—
          延音　· 休止　点格听新落键
        </small>
        <Piano
          lo={low}
          hi={high}
          names={[...data.c.notes, data.c.bass]}
          left={cell.active.filter((e) => e.hand === 'L').map((e) => e.m)}
          right={cell.active.filter((e) => e.hand === 'R').map((e) => e.m)}
          sounding={live}
        />
        <div className="spread">
          <b className="leftInk">左手　{names(cell.active, 'L') || '休止'}</b>
          <b className="rightInk">右手　{names(cell.active, 'R') || '休止'}</b>
        </div>
        <div className="chips">
          {hands.map((h, i) => (
            <button key={h} className={i === hand ? 'sel' : ''} onClick={() => hear(i)}>
              {h}
            </button>
          ))}
        </div>
        <div className="row wrap studioTransport">
          <button className="primary" onClick={running ? halt : start}>
            {running ? '停止' : stage ? '预备一小节后跟弹' : '播放示范'}
          </button>
          <Select
            name="播放范围"
            items={['整段', '本小节', '本节和下一节']}
            val={scope}
            set={range}
          />
          <button className={loop ? 'primary' : 'soft'} onClick={() => repeat(!loop)}>
            循环{loop ? '开' : '关'}
          </button>
          <button className="soft" disabled={hand === 3} onClick={() => tick(!click)}>
            节拍器{click || hand === 3 ? '开' : '关'}
          </button>
        </div>
        <label className="studioTempo">
          {bpm} BPM · {bpmLabel}为一拍
          <input
            aria-label="伴奏速度"
            type="range"
            min="40"
            max="160"
            step="5"
            value={bpm}
            onChange={(e) => tempo(+e.target.value)}
          />
        </label>
        {stage > 0 && (
          <small>跟弹前有一小节预备拍。只听一只手时，另一只手仍显示落键供你跟弹。</small>
        )}
        <div className="studyHow">
          <div className="spread">
            <h3>换和弦怎么接</h3>
            <div className="chips">
              {['就近连接', '根音在下'].map((s, i) => (
                <button key={s} className={i === voice ? 'sel' : ''} onClick={() => setVoice(i)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <p>
            {data.c.name}　右手 {data.right.map((e) => e.n).join(' ')}
            {data.omitted.length ? '　省略 ' + data.omitted.join('、') : ''}
          </p>
          {next ? (
            <>
              <p>
                接 {next.c.name}　{next.right.map((e) => e.n).join(' ')}
              </p>
              <p>
                左手起音 {names(data.steps[0].start, 'L')} → {names(next.steps[0].start, 'L')}。右手
                {next.common.length
                  ? '可保留原键 ' + next.common.join('、') + '，其余音提前找位。'
                  : '没有原键可留，先慢练换位。'}
                按节奏格重新起音。
              </p>
            </>
          ) : (
            <p>已到结尾。试着让最后一个和弦多停一拍，听清收尾。</p>
          )}
        </div>
        <details>
          <summary>设计自己的伴奏 · 逐小节换弹法</summary>
          <p>
            先用长音给主歌留空间，再在下一小节加分解或切分。逐小节选用同拍子、同细分的弹法。编配仅供本次试弹，换课或换进行会重置。
          </p>
          <div className="chips">
            {bars.map((b, i) => (
              <button
                key={i}
                className={i === bar ? 'sel' : ''}
                onClick={() => {
                  halt()
                  select(i)
                  point(0)
                }}
              >
                {i + 1} · {b.c.name} · {lessons[b.pattern].name}
              </button>
            ))}
          </div>
          {compatible.length > 1 ? (
            <Select
              name={'第 ' + (bar + 1) + ' 小节弹法'}
              items={compatible.map((i) => lessons[i].name)}
              val={compatible.indexOf(selected)}
              set={(i) => {
                halt()
                design({ ...custom, [bar]: compatible[i] })
              }}
            />
          ) : (
            <small>本课目前只有一种同拍子、同细分的弹法。可固定和弦后换课比较。</small>
          )}
          <div className="chips">
            <button
              onClick={() => {
                halt()
                design({})
              }}
            >
              重置编配
            </button>
            <button
              onClick={() => {
                changeLine(1)
              }}
            >
              固定和弦再换课
            </button>
            <button onClick={() => go({ page: 'sheet', chart, k })}>把和弦带到读谱</button>
          </div>
        </details>
      </section>
      <section className="card stack studio">
        <h3>跟弹自评</h3>
        <p>
          能跟稳脉搏、双手落点准确、换和弦不停顿，再记为连贯。记录本课与速度，不自动判定实琴表现，不计入答题正确率。
        </p>
        <div className="chips">
          <button onClick={() => assess(false)}>换和弦还会停</button>
          <button className="sel" onClick={() => assess(true)}>
            已连贯弹两遍
          </button>
        </div>
        {last && (
          <small role="status">
            最近自评 · {last.date} · {last.chart} · {last.bpm} BPM ·{' '}
            {last.pass ? '已连贯，试着加快 5 BPM' : '待巩固，试着慢 10 BPM 练连接'}
          </small>
        )}
      </section>
    </>
  )
}
