import { useState, useEffect, useRef, useMemo } from 'react'
import { Play, Square, Repeat, Timer, Download, Shuffle, Check, Music2 } from 'lucide-react'
import { useNav } from './nav'
import { get, save, daily, finish, today } from './store'
import { keys, scale, analyze, color, parse } from './theory'
import { generate, patterns, timbres, type Event } from './patterns'
import { voices, playable, availableVoices } from './voice'
import { lessons, presets, sections, suggest } from './course'
import { play, stop, audition } from './audio'
import { midi } from './export'
import { KeySelect, Select, Tabs, Title, Piano, download } from './ui'
const colors = ['plain', 'seven', 'add', 'sus']
const descriptions = [
  '保留原谱。伴奏先以清晰、稳定为目标。',
  '大三和弦加大七度，五级用属七，小三和弦加小七度。先听七音与歌手长音是否过近。',
  '在三和弦上加大九度，保留三音。声音更通透，但三级等位置可能出现调外音。',
  '用纯四度替换三音，产生悬念。试着回到原三音，若歌手正唱三音，先用原谱。',
]
function Roll({ events, step, hidden }: { events: Event[]; step: number; hidden: boolean }) {
  return (
    <div className="roll">
      <div>
        <b>拍点</b>
        {['1', '&', '2', '&', '3', '&', '4', '&'].map((x, i) => (
          <span className={step === i ? 'now' : ''} key={i}>
            {x}
          </span>
        ))}
      </div>
      {(['R', 'L'] as const).map((hand) => {
        const notes = [...new Set(events.filter((e) => e.hand === hand).map((e) => e.m))].sort(
          (a, b) => b - a,
        )
        return notes.map((m) => (
          <div className={hand} key={hand + m}>
            <b>{hidden ? (hand === 'L' ? '左' : '右') : events.find((e) => e.m === m)?.n}</b>
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} className={step === i ? 'now' : ''} />
            ))}
            {events
              .filter((e) => e.m === m && e.hand === hand)
              .map((e) => (
                <i
                  key={e.at}
                  style={{
                    left: 'calc(52px + (100% - 52px) * ' + (e.at % 8) / 8 + ' + 1px)',
                    width: 'calc((100% - 52px) * ' + e.len / 8 + ' - 2px)',
                  }}
                />
              ))}
          </div>
        ))
      })}
    </div>
  )
}
export function Lab() {
  const { route, context, go, back } = useNav()
  const { song, section = 1, lesson, task } = route
  const advice = song ? suggest(section, song.level, song.style, song.band) : null
  const course = lesson == null ? null : lessons[lesson]
  const [k, K] = useState(route.k || get().key),
    [chart, A] = useState(route.chart || get().chart),
    [input, I] = useState(chart),
    [error, err] = useState('')
  const [pattern, P] = useState(advice?.pattern ?? route.pattern ?? 0),
    [requestedVoice, V] = useState(advice?.voice ?? route.voice ?? 0),
    [tone, T] = useState(advice?.sound ?? 0)
  const [colour, C] = useState(advice?.color || route.color || 'plain'),
    [hands, H] = useState(advice?.hands || 'both')
  const [bpm, B] = useState(route.bpm || 80),
    [slow, S] = useState(false),
    [loop, L] = useState(false),
    [click, M] = useState(false),
    [count, N] = useState(false)
  const [pos, J] = useState(0),
    [step, U] = useState<number | null>(null),
    [running, R] = useState(false),
    [single, F] = useState(false),
    [hidden, D] = useState(false)
  const [report, Z] = useState(''),
    [played, W] = useState(false)
  const base = useMemo(() => parse(chart, k), [chart, k])
  const cs = useMemo(() => base.map((c) => color(c, colour, k)), [base, colour, k])
  const choices = availableVoices(Math.min(...cs.map((x) => playable(x).notes.length)))
  const voice = requestedVoice < choices.length ? requestedVoice : 0
  const { events, shapes } = useMemo(
    () => generate(cs, pattern, voice, hands),
    [cs, pattern, voice, hands],
  )
  const idx = step != null && step >= 0 ? Math.floor(step / 8) : pos
  const c = cs[idx],
    shape = shapes[idx],
    bar = events.filter((x) => Math.floor(x.at / 8) === idx)
  const active = step === null ? bar : bar.filter((e) => step >= e.at && step < e.at + e.len)
  const hand = (h: string) => active.filter((x) => x.hand === h).map((x) => x.m)
  const tempo = slow ? Math.round(bpm * 0.65) : bpm
  const strip = useRef<HTMLDivElement>(null)
  function reset() {
    stop()
    R(false)
    U(null)
  }
  function run() {
    if (running) {
      reset()
      return
    }
    R(true)
    U(count ? -8 : pos * 8)
    W(true)
    play(
      events,
      pos * 8,
      (single ? pos + 1 : cs.length) * 8,
      tempo,
      tone,
      loop,
      click,
      count,
      U,
      reset,
    )
  }
  useEffect(() => {
    const pause = () => {
      if (document.hidden) reset()
    }
    document.addEventListener('visibilitychange', pause)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', pause)
    }
  }, [])
  useEffect(() => {
    reset()
    Z('')
    W(false)
  }, [k, chart, pattern, voice, tone, colour, hands, bpm, slow, loop, click, count, single])
  useEffect(() => {
    const el = strip.current,
      child = el?.children[idx] as HTMLElement
    if (el && child) el.scrollLeft = child.offsetLeft - (el.clientWidth - child.offsetWidth) / 2
  }, [idx])
  useEffect(
    () =>
      context(
        [
          song?.title,
          advice?.tips,
          k + ' 大调',
          cs.map((x) => x.name).join(' '),
          patterns[pattern][0],
          voices[voice],
          hands,
          tempo + ' BPM',
          c.name,
          shape.right.map((x) => x.n),
          voice === 0 ? '保留 ' + (shape.common.join('、') || '无共同音') : '右手 ' + voices[voice],
          pianoHint(),
        ].join(' · '),
      ),
    [k, chart, pattern, voice, colour, hands, tempo, idx],
  )
  function apply(s: string) {
    try {
      parse(s, k)
      reset()
      J(0)
      I(s)
      A(s)
      err('')
      if (!course && !song && task == null) save({ chart: s, key: k })
    } catch (e) {
      err((e as Error).message)
    }
  }
  function transpose(key: string) {
    const str = base.map((c) => c.degree).join(' ')
    K(key)
    A(str)
    I(str)
    err('')
    if (!course && !song && task == null) save({ chart: str, key })
  }
  function log(pass: boolean) {
    save({
      logs: [
        ...get().logs,
        {
          k,
          date: today(),
          pattern,
          lesson: lesson ?? -1,
          song: song ? (song.title || '未命名排练') + ' · ' + sections[section] : '',
          pass,
        },
      ],
    })
    if (pass && task != null) finish(task)
    reset()
    Z(
      pass
        ? '已记录。换一个调，先不看字母试一遍。'
        : '已记录薄弱织体。降速后先练一个小节，再接下一小节。',
    )
  }
  function pianoHint() {
    return (
      (hands === 'R' ? '左手留白' : '左手 ' + shape.left[0].n) +
      '。' +
      (hands === 'L' ? '右手休息。' : patterns[pattern][2]) +
      patterns[pattern][3]
    )
  }
  const p = patterns[pattern]
  const current = step === null || step < 0 ? -1 : step % 8
  return (
    <>
      <Title
        name={song ? sections[section] + ' · 编配练习' : course ? course[0] : '伴奏实验室'}
        back={course || song || task != null ? back : undefined}
      >
        <button className="soft" onClick={() => go({ page: 'band' })}>
          <Music2 />
          乐队编配
        </button>
      </Title>
      {(course || advice || task === 1) && (
        <div className="note lesson">
          {advice?.tips ||
            course?.[4] ||
            '先唱 ' + chart + ' 的根音。听一遍示范，再分手模仿，最后隐藏字母跟弹两轮。'}
        </div>
      )}
      <div className={'labGrid ' + (task != null || course || song ? 'guided' : '')}>
        <section id="controls" className="card stack edit">
          <h2>和弦进行</h2>
          <div className="fields">
            <KeySelect k={k} on={transpose} />
            <label className="field">
              常用进行
              <select value="" onChange={(e) => apply(e.target.value)}>
                <option disabled value="">
                  选择模板
                </option>
                {presets.map(([n, s]) => (
                  <option key={n} value={s}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              apply(input)
            }}
            className="row"
          >
            <input
              aria-label="和弦进行"
              value={input}
              onChange={(e) => I(e.target.value)}
              placeholder="1 6m 4 5"
            />
            <button className="dark">应用</button>
          </form>
          {error && <p role="alert">{error}</p>}
          <details>
            <summary>输入规则 · 每小节一个和弦</summary>
            <p>
              用空格、竖线或长横线断开。字母谱 E C#m A B，或数字谱 1 6m 4
              5。数字默认大三和弦，小和弦加 m，57 表示五级属七。斜杠后写低音，如
              1/3。台湾谱、纳什维尔数字谱的简写约定各异，请把减号小和弦改写为 m，先应用再移调。
            </p>
          </details>
          <div className="small">
            {k} 大调　{scale(k).join(' · ')}
          </div>
          <div className="row wrap">
            <button
              className="soft"
              onClick={() =>
                go({ page: 'quiz', mode: 'line', k, chart: base.map((x) => x.degree).join(' ') })
              }
            >
              <Timer />
              限时挑战
            </button>
            <button
              className="soft"
              onClick={() =>
                transpose(keys[(keys.indexOf(k) + 1 + Math.floor(Math.random() * 11)) % 12])
              }
            >
              <Shuffle />
              随机移调
            </button>
          </div>
          <hr />
          <Select label="伴奏织体" list={patterns.map((x) => x[0])} value={pattern} on={P} />
          <div className="fields">
            <Select label="右手排列" list={choices} value={voice} on={V} />
            <Select label="音色" value={tone} list={timbres} on={T} />
          </div>
          <Select
            label="和声对比"
            value={colors.indexOf(colour)}
            list={['原谱', '七和弦', '加九音 Add9', '挂四 Sus4']}
            on={(i) => C(colors[i])}
          />
          <p>
            {descriptions[colors.indexOf(colour)]}
            {colour !== 'plain' && ' 仅改变普通大小三和弦。'}
          </p>
        </section>
        <div className="stack workspace">
          <section className="card stack player">
            <div className="spread">
              <h2>
                {k} 调 · {p[0]}
              </h2>
              <span className="small">
                {idx + 1} / {cs.length} 小节 · 4/4
              </span>
            </div>
            <button
              className="jump"
              onClick={() =>
                document.getElementById('controls')?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              调整和弦、织体与音色 ↓
            </button>
            <div className="chords" ref={strip}>
              {cs.map((x, i) => (
                <button
                  className={i === idx ? 'selected' : ''}
                  key={i}
                  onClick={() => {
                    reset()
                    J(i)
                    audition(
                      events
                        .filter((e) => Math.floor(e.at / 8) === i)
                        .map((x) => x.m)
                        .filter((m, j, a) => a.indexOf(m) === j),
                      tone,
                    )
                  }}
                >
                  <small>{x.degree}</small>
                  <strong>{hidden ? '•••' : x.name}</strong>
                </button>
              ))}
            </div>
            <div className="spread wrap">
              <Tabs
                list={['双手', '左手', '右手']}
                value={['both', 'L', 'R'].indexOf(hands)}
                on={(i) => H(['both', 'L', 'R'][i])}
              />
              <label className="row">
                <input type="checkbox" checked={hidden} onChange={() => D(!hidden)} />
                隐藏字母
              </label>
            </div>
            <div className="legend">
              <span>左手　{hands === 'R' ? '休息' : hidden ? '低音' : shape.left[0].n}</span>
              <span>
                右手　
                {hands === 'L' ? '休息' : hidden ? '和弦' : shape.right.map((x) => x.n).join(' · ')}
              </span>
            </div>
            <div className="performance">
              <Piano
                lo={Math.min(...events.map((e) => e.m)) < 48 ? 36 : 48}
                hi={Math.max(...events.map((e) => e.m)) > 84 ? 96 : 84}
                left={hand('L')}
                right={hand('R')}
                tone={tone}
              />
            </div>
            <Roll events={bar} step={current} hidden={hidden} />
            <div className="transport">
              <button className="primary" onClick={run}>
                {running ? (
                  <>
                    <Square fill="currentColor" />
                    停止
                  </>
                ) : (
                  <>
                    <Play fill="currentColor" />
                    播放
                  </>
                )}
              </button>
              <b>{step != null && step < 0 ? '预备 ' + Math.ceil(-step / 2) : tempo + ' BPM'}</b>
              <input
                aria-label="每分钟拍数"
                type="range"
                min="45"
                max="180"
                value={bpm}
                onChange={(e) => B(+e.target.value)}
              />
              <button className={slow ? 'on' : 'soft'} onClick={() => S(!slow)}>
                {slow ? '回原速' : '慢速'}
              </button>
            </div>
            <div className="wrap row">
              {[
                [loop, L, '循环'],
                [single, F, '单小节'],
                [click, M, '节拍器'],
                [count, N, '预备拍'],
              ].map(([v, fn, n], i) => (
                <button
                  className={v ? 'on' : 'soft'}
                  key={i}
                  onClick={() => typeof fn === 'function' && fn(!v)}
                >
                  {!i && <Repeat />}
                  {String(n)}
                </button>
              ))}
              <button
                className="soft"
                onClick={() =>
                  download(
                    new Blob([midi(events, tempo, tone)], { type: 'audio/midi' }),
                    'Keylab丨圈.mid',
                  )
                }
              >
                <Download />
                MIDI
              </button>
            </div>
            <div className="small">
              点击小节试听手型，从选中处起播。
              {!hidden && (
                <>
                  {c.name}　{c.notes.join(' · ')}　{analyze(c, k)}
                  {!!shape.omitted.length && (
                    <p>
                      上方是完整叠置。右手示范省去 {shape.omitted.join('、')}，给手掌和旋律留空间。
                      {['11', 'maj11'].includes(c.q) && '此处省三音以避开自然十一音，听感偏挂留。'}
                    </p>
                  )}
                </>
              )}
              {idx > 0 && !hidden && hands !== 'L'
                ? ' · 原键保留 ' + (shape.common.join('、') || '无')
                : ''}
            </div>
          </section>
          <section className="card stack">
            <h2>练习要点 · {p[1]}</h2>
            <p>
              {hands === 'R'
                ? '左手先休息。'
                : pattern === 7
                  ? '左手在第一、三拍弹低音。'
                  : '左手在第一拍按住低音四拍。'}
              {hands !== 'L' && p[2]}
              {p[3]}
            </p>
            {!hidden && (
              <p>
                {idx === 0
                  ? '先按住 ' + shape.right.map((x) => x.n).join('、') + ' 找到手型。'
                  : '右手最高音从 ' +
                    shapes[idx - 1].right.at(-1)?.n +
                    ' 移到 ' +
                    shape.right.at(-1)?.n +
                    '。'}
                {cs.length > 1 &&
                  '下一小节是 ' +
                    (hidden ? cs[(idx + 1) % cs.length].degree : cs[(idx + 1) % cs.length].name) +
                    '。'}
              </p>
            )}
            <p>
              {voice === 0
                ? '就近排列兼顾共同音、手掌跨度和最高音走向。'
                : voice === 4
                  ? '高音区让出中频，注意别与人声抢高音。'
                  : '固定转位便于认手型，连接时可能要整体跳动。'}
              {' 右手排列按保留的构成音计数。全和弦转位取决于实际最低音，可用斜杠指定，如 C/E。'}
            </p>
            <details>
              <summary>独奏、弹唱和合奏怎么调整？</summary>
              <p>
                独奏先保留低音和完整手型，试着把最高音弹响一点。自弹自唱时把右手力度减半，歌词密集处只弹第一拍。乐队里先把低音交给贝斯，观察吉他在哪些拍上发力，再用右手填空。
              </p>
            </details>
            <b>{course?.[5] || '跟弹两遍，第二遍隐藏字母。换和弦时能不断拍吗？'}</b>
            {report ? (
              <div className="note">
                {report}
                <button
                  onClick={() => {
                    Z('')
                    W(false)
                  }}
                >
                  再练一次
                </button>
                {task != null && (
                  <button onClick={() => go({ page: 'home' })}>返回今日任务 →</button>
                )}
              </div>
            ) : (
              <div className="row wrap">
                <button className="primary" disabled={!played} onClick={() => log(true)}>
                  <Check />
                  已跟弹 · 连贯
                </button>
                <button className="soft" disabled={!played} onClick={() => log(false)}>
                  还会卡顿
                </button>
                {!played && <small>播放示范后可自评</small>}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  )
}
