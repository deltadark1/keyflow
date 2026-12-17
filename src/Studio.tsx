import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { arrangeStudy, lessons, meter, pulse } from './accompaniment'
import { play, stop, audition } from './audio'
import { parseSheet, progressions, numberSymbol } from './library'
import { useNav } from './nav'
import { Select, Tonic } from './controls'
import { useData, save, today } from './store'
import { Piano, download } from './ui'
import { families } from './rotation'
import { changeColor } from './explore'
import { keys, pc } from './theory'
import { timbres } from './patterns'
import { voices, playable } from './voice'
import { midi } from './export'
import { Roll, Recall } from './roll'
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
  const { accompaniment: history, instrument, studioPresets } = useData()
  const [tone, T] = useState(0),
    [hide, H] = useState(false),
    [focus, F] = useState(false),
    [recall, R] = useState(false)
  const [colors, C] = useState<Record<number, string>>({}),
    [experiment, B] = useState(false)
  const [settings, open] = useState(false),
    [increment, I] = useState(1),
    [transpose, X] = useState(false),
    [pass, P] = useState(0)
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
  useLayoutEffect(() => {
    if (!instrument && stage) {
      train(0)
      hear(0)
      range(0)
      repeat(false)
    }
  }, [instrument, stage])
  const [hand, hear] = useState(0)
  const [scope, range] = useState(0)
  const [bpm, tempo] = useState(60)
  const [loop, repeat] = useState(false)
  const [click, tick] = useState(true)
  const [position, seek] = useState<number>()
  const [inspect, point] = useState(0)
  const strip = useRef<HTMLDivElement>(null)
  const spec = lessons[id]
  const line = source === 0 ? spec.line : source === 1 ? fixed : progressions[source - 2].line
  const origin = useMemo(() => parseSheet(line, k), [line, k])
  const arranged = useMemo(
    () =>
      origin.map((c, j) => (experiment && colors[j] != null ? changeColor(c, colors[j], k) : c)),
    [origin, experiment, colors, k],
  )
  const choices = voices
    .map((label, i) => ({ label, i }))
    .filter(
      ({ i }) =>
        i === 0 ||
        i === 4 ||
        arranged.every((c) => playable(c).notes.length >= (i > 4 ? i - 1 : i)),
    )
  const activeVoice = choices.some((x) => x.i === voice) ? voice : 0
  const rounds = useMemo(
    () =>
      Array.from({ length: focus ? 4 : 1 }, (_, i) => {
        const key = transpose && i ? keys[(pc(k) + i * 7) % 12] : k
        const cs = parseSheet(line, key).map((c, j) =>
          experiment && colors[j] != null ? changeColor(c, colors[j], key) : c,
        )
        return {
          key,
          cs,
          bars: arrangeStudy(cs, id, activeVoice, custom),
          speed: Math.min(160, bpm + i * [0, 2, 5][increment]),
        }
      }),
    [line, k, id, activeVoice, custom, focus, transpose, experiment, colors, bpm, increment],
  )
  const { bars, cs, key: activeKey, speed } = rounds[pass] ?? rounds[0]
  const { division, beats } = spec
  const size = division * beats
  const running = position !== undefined
  const current =
    position != null && position >= 0 && position < bars.length * size
      ? Math.floor(position / size)
      : bar
  const at = position != null && position >= 0 ? position % size : Math.min(inspect, size - 1)
  const data = bars[current],
    lesson = lessons[data.pattern],
    cell = data.steps[at]
  const chart = cs.map((c) => c.name).join(' ')
  const first = scope ? bar : 0
  const end = scope ? Math.min(bar + scope, bars.length) : bars.length
  const next =
    current === end - 1 && focus
      ? rounds[pass + 1]?.bars[first]
      : current === end - 1 && loop
        ? bars[first]
        : bars[current + 1]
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
    P(0)
  }
  useLayoutEffect(() => {
    seek(undefined)
    P(0)
    return stop
  }, [rounds, bar, hand, scope, loop, click, stage, tone, recall, instrument])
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
    B(false)
    C({})
    setVoice(0)
    R(false)
  }
  function changeLesson(i: number) {
    if (source === 0) reset()
    else {
      halt()
      select(0)
      point(0)
      design({})
      R(false)
    }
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
    if (recall) return
    strip.current?.scrollIntoView({ block: 'start' })
    const length = (end - first) * size
    const events = rounds.flatMap((r, index) =>
      r.bars
        .slice(first, end)
        .flatMap((b, i) =>
          b.events.filter(enabled).map((e) => ({ ...e, at: e.at + i * size + index * length })),
        ),
    )
    const durations = focus
      ? rounds.flatMap((r) => Array(length).fill(60 / (r.speed * division)))
      : undefined
    P(0)
    seek(stage ? -size : first * size)
    play(
      events,
      0,
      length * rounds.length,
      (bpm * division) / 2,
      tone,
      !focus && loop,
      click || hand === 3,
      stage > 0,
      (n) => {
        P(n < 0 ? 0 : Math.floor(n / length))
        seek(n < 0 ? n : first * size + (n % length))
      },
      halt,
      { division, beats, durations },
    )
  }
  function exportScore() {
    const events = bars.flatMap((b, i) => b.events.map((e) => ({ ...e, at: e.at + i * size })))
    download(
      new Blob([midi(events, speed, tone, division, beats)], { type: 'audio/midi' }),
      'Keylab丨圈.mid',
    )
  }
  function loadPreset(i: number) {
    const p = studioPresets[i - 1]
    if (!p) return
    reset()
    setSource(1)
    fix(p.line)
    setKey(p.k)
    setId(p.id)
    setVoice(p.voice)
    T(p.tone)
    tempo(p.bpm)
    design(p.custom)
    C(p.colors)
    B(Object.keys(p.colors).length > 0)
  }
  function assess(pass: boolean) {
    halt()
    save({
      accompaniment: [...history, { date: today(), lesson: id, chart, bpm: speed, pass }].slice(
        -500,
      ),
    })
  }
  const live = running && position >= 0 ? cell.active.filter(enabled).map((e) => e.m) : []
  const low = Math.floor(Math.min(36, ...data.events.map((e) => e.m)) / 12) * 12
  const high = Math.ceil(Math.max(72, ...data.events.map((e) => e.m)) / 12) * 12
  return (
    <>
      <section className={'studio workstation ' + (focus ? 'focused' : '')}>
        <div className="spread labTools">
          <b>
            {lesson.name} · {activeKey} 调 · {meter(id)}
          </b>
          <div className="row wrap">
            <button
              className="soft"
              onClick={() => {
                halt()
                F(!focus)
                range(focus ? 0 : 2)
                open(false)
                R(false)
              }}
            >
              {focus ? '结束专注' : '专注练习'}
            </button>
            <button className="soft" onClick={() => open(!settings)}>
              {settings ? '收起设置' : '伴奏设置'}
            </button>
          </div>
        </div>
        <aside className={'card stack parameters ' + (settings ? 'expanded' : '')}>
          <h3>伴奏设置</h3>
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
          <Select
            name="右手排列"
            val={Math.max(
              0,
              choices.findIndex((x) => x.i === voice),
            )}
            items={choices.map((x) => x.label)}
            set={(i) => setVoice(choices[i].i)}
          />
          <Select name="音色" val={tone} items={timbres} set={T} />
          <h3>和声对比</h3>
          <div className="chips">
            {['A 原谱', 'B 实验版'].map((s, i) => (
              <button key={s} className={+experiment === i ? 'sel' : ''} onClick={() => B(!!i)}>
                {s}
              </button>
            ))}
          </div>
          <Select
            name={'第 ' + (bar + 1) + ' 格 · ' + origin[bar].name + ' 改为'}
            items={families.map((q) => changeColor(origin[bar], q, k).name)}
            val={families.indexOf(colors[bar] ?? origin[bar].q)}
            set={(i) => {
              C({ ...colors, [bar]: families[i] })
              B(true)
            }}
          />
          <small>点选小节改色彩，保留低音。播放和导出使用当前版本，原谱始终保留。</small>
          <button className="soft" onClick={exportScore}>
            导出整段 MIDI
          </button>
          <button
            className="primary"
            onClick={() =>
              save({
                studioPresets: [
                  {
                    line,
                    k,
                    id,
                    voice: activeVoice,
                    tone,
                    bpm,
                    custom,
                    colors: experiment ? colors : {},
                  },
                  ...studioPresets,
                ].slice(0, 30),
              })
            }
          >
            另存编配 · {studioPresets.length}
          </button>
          <Select
            name="最近 30 份编配"
            val={0}
            items={[
              '载入编配',
              ...studioPresets.map(
                (p, i) => i + 1 + ' · ' + p.k + ' · ' + lessons[p.id].name + ' · ' + p.line,
              ),
            ]}
            set={loadPreset}
          />
          <button onClick={() => go({ page: 'lab', chart, k: activeKey })}>经典实验室</button>
        </aside>
        <section className="card stack liveDesk">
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
                <b>{b.c.name}</b>
                <small>
                  {i + 1} · {numberSymbol(b.c)}
                </small>
                {b.pattern !== id && <small>{lessons[b.pattern].name}</small>}
              </button>
            ))}
          </div>
          <div className="spread scoreHeading">
            <h3>
              第 {current + 1} 小节 · {data.c.name} ·{' '}
              {position != null && position < 0
                ? '预备 ' + (beats + 1 + Math.floor(position / division))
                : '第 ' + (1 + Math.floor(at / division)) + ' 拍'}
            </h3>
            <small>
              {next ? '接下来 ' + next.c.name : '尾声'} · 每拍 {division} 格
            </small>
          </div>
          {recall ? (
            <Recall
              key={[bar, id, k, selected, experiment, chart].join()}
              c={data.c}
              events={data.events}
              id={id}
            />
          ) : (
            <>
              <Roll
                events={data.events}
                id={id}
                at={at}
                hide={hide}
                inspect={(i) => {
                  halt()
                  point(i)
                  audition(
                    data.steps[i].start.map((e) => e.m),
                    tone,
                  )
                }}
              />
              <details className="gridView" hidden={hide}>
                <summary>逐格核对 · 右手与左手</summary>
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
                            audition(
                              s.start.map((e) => e.m),
                              tone,
                            )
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
                  <b className="rightInk">上排右手</b>　<b className="leftInk">下排左手</b>
                  　同格齐弹　— 延音　· 休止　点格听新落键
                </small>
              </details>
              <Piano
                hide={hide}
                tone={tone}
                lo={low}
                hi={high}
                names={[...data.c.notes, data.c.bass]}
                left={cell.active.filter((e) => e.hand === 'L').map((e) => e.m)}
                right={cell.active.filter((e) => e.hand === 'R').map((e) => e.m)}
                sounding={live}
              />
              <div className="spread" hidden={hide}>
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
                <button
                  aria-label="上一小节"
                  className="soft"
                  disabled={!bar}
                  onClick={() => {
                    halt()
                    select(bar - 1)
                    point(0)
                  }}
                >
                  ◀
                </button>
                <button className="primary" onClick={running ? halt : start}>
                  {running ? '停止' : stage ? '预备一小节后跟弹' : '播放示范'}
                </button>
                <button
                  aria-label="下一小节"
                  className="soft"
                  disabled={bar === bars.length - 1}
                  onClick={() => {
                    halt()
                    select(bar + 1)
                    point(0)
                  }}
                >
                  ▶
                </button>
                <button className="soft" onClick={() => H(!hide)}>
                  {hide ? '显示音名' : '隐藏音名'}
                </button>
                <Select
                  name="播放范围"
                  items={['整段', '本小节', '本节和下一节']}
                  val={scope}
                  set={range}
                />
                {!focus && (
                  <button className={loop ? 'primary' : 'soft'} onClick={() => repeat(!loop)}>
                    循环{loop ? '开' : '关'}
                  </button>
                )}
                <button className="soft" disabled={hand === 3} onClick={() => tick(!click)}>
                  节拍器{click || hand === 3 ? '开' : '关'}
                </button>
              </div>
              <label className="studioTempo">
                {speed} BPM · {bpmLabel}为一拍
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
              {focus && (
                <div className="row wrap">
                  <b>
                    第 {pass + 1} / 4 遍 · {first + 1}–{end} 小节
                  </b>
                  <Select
                    name="每遍加速"
                    items={['固定速度', '+2 BPM', '+5 BPM']}
                    val={increment}
                    set={I}
                  />
                  <button className="soft" aria-pressed={transpose} onClick={() => X(!transpose)}>
                    每遍上移五度 · {transpose ? '开' : '关'}
                  </button>
                </div>
              )}
            </>
          )}
          <div className="spread">
            <button
              className="soft"
              onClick={() => {
                halt()
                R(!recall)
              }}
            >
              {recall ? '返回示范' : '遮谱点屏练习'}
            </button>
            {!recall && (
              <button className="soft" onClick={() => tempo(Math.max(40, bpm - 10))}>
                慢 10 BPM
              </button>
            )}
          </div>
          {!recall && !focus && (
            <>
              <div className="studyHow">
                <b>
                  {lesson.name}　·　{lesson.use}
                </b>
                <p>{lesson.how}</p>
                <p>{lesson.tip}</p>
              </div>
              {instrument && (
                <>
                  <div className="stageTabs">
                    {tasks.map(([name], i) => (
                      <button
                        className={stage === i ? 'chosen' : ''}
                        key={name}
                        onClick={() => step(i)}
                      >
                        {i + 1} {name}
                      </button>
                    ))}
                  </div>
                  <p>{tasks[stage][1]}</p>
                  {stage > 0 && (
                    <button className="primary" onClick={running ? halt : start}>
                      {running ? '停止播放' : '开始跟弹'}
                    </button>
                  )}
                  {stage > 0 && (
                    <small>跟弹前有一小节预备拍。只听一只手时，另一只手仍显示落键供你跟弹。</small>
                  )}
                </>
              )}
              <div className="studyHow">
                <div className="spread">
                  <h3>换和弦怎么接</h3>
                  <div className="chips">
                    {['就近连接', '根音在下'].map((s, i) => (
                      <button
                        key={s}
                        className={i === activeVoice ? 'sel' : ''}
                        onClick={() => setVoice(i)}
                      >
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
                      左手起音 {names(data.steps[0].start, 'L')} → {names(next.steps[0].start, 'L')}
                      。右手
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
                  先用长音给主歌留空间，再在下一小节加分解或切分。逐小节选用同拍子、同细分的弹法。换课或换进行会重置逐小节弹法，请先在设置中另存编配。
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
            </>
          )}
        </section>
      </section>
      {instrument && (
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
      )}
    </>
  )
}
