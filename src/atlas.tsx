import { useState } from 'react'
import { Note } from 'tonal'
import { chapters } from './guide'
import { Piano } from './ui'
import { useNav, type Route } from './nav'
import { usePlayer, chartFrames } from './playback'
import { chord, pc, keys, aliases, scale } from './theory'
import { families, scales } from './rotation'
import { topics, span, mix } from './practice'
import { roots, progressions, chordNames, intervalNames, parseSheet, numberSymbol } from './library'

export function chapterFor(t: number, d: number, i = 0) {
  if (t === 4) {
    const q = families[i] ?? ''
    if (/[b#]/.test(q) && q !== 'm7b5') return 7
    if (/sus|no|add/.test(q)) return 6
    if (/9|11|13/.test(q)) return 5
    if (q === 'm7b5' || q === 'dim7') return 9
    if (q.includes('7')) return 4
    if (q === 'dim' || q === 'aug') return 3
    return 2
  }
  if (t === 3)
    return [2, 3, 4, 19].includes(i)
      ? 3
      : [5, 6].includes(i)
        ? 2
        : [8, 9, 10, 11].includes(i)
          ? 4
          : i >= 7
            ? 1
            : 0
  return (
    [
      [0, 0, 2, 2],
      [0, 0, 0, 0, 0, 1],
      [0, 0, 1, 0],
      [],
      [],
      [0, 0, 1, 3, 0, 1],
      [1, 1, 0, 0],
      [1, 1, 0, 0, 1, 2],
      [0, 0, 0],
      [0, 0, 0, 0, 0, 0],
      [1, 1, 0, 2],
      [0, 1, 1, 1, 1],
      [0, 1, 1],
    ][t]?.[d] ?? 0
  )
}
export function Handbook({ t, initial = 0 }: { t: number; initial?: number }) {
  const list = chapters.filter((x) => x.t === t)
  const [idx, choose] = useState(initial)
  const ch = list[idx] ?? list[0]
  return (
    <div className="stack handbook">
      <label className="field">
        本专题共 {list.length} 节 · 选择知识点
        <select
          aria-label="选择知识点"
          value={ch.id}
          onChange={(e) => choose(list.findIndex((x) => x.id === +e.target.value))}
        >
          {list.map((x, i) => (
            <option key={x.id} value={x.id}>
              {i + 1}. {x.title}
            </option>
          ))}
        </select>
      </label>
      <Lesson key={ch.id} ch={ch} />
      <div className="spread">
        <button className="soft" disabled={!idx} onClick={() => choose(idx - 1)}>
          上一节
        </button>
        <small>
          {idx + 1} / {list.length}
        </small>
        <button className="soft" disabled={idx >= list.length - 1} onClick={() => choose(idx + 1)}>
          下一节
        </button>
      </div>
    </div>
  )
}
function Lesson({ ch }: { ch: (typeof chapters)[number] }) {
  const play = usePlayer(String(ch.id)),
    [answer, set] = useState(''),
    [answers] = useState(() => mix([ch.answer, ch.wrong]))
  const labels = ch.notes.split('/'),
    seq = labels.map((row) => row.split(' ').map((n) => Note.midi(n)!))
  const [step, pick] = useState(0)
  const at = play.frame?.index ?? step
  return (
    <article className="stack">
      <h3>{ch.title}</h3>
      <p>{ch.idea}</p>
      <div className="exampleBox">
        <b>试着这样弹</b>
        <p>{ch.example}</p>
      </div>
      <div className="chips">
        {labels.map((x, i) => (
          <button
            key={i}
            className={at === i ? 'sel' : ''}
            onClick={() => {
              pick(i)
              play.notes([seq[i]])
            }}
          >
            {x}
          </button>
        ))}
      </div>
      <Piano
        lo={Math.floor(Math.min(...seq.flat()) / 12) * 12}
        hi={Math.ceil(Math.max(...seq.flat()) / 12) * 12}
        right={seq[at]}
        sounding={play.live}
        names={labels[at].split(' ').map((s) => s.slice(0, -1))}
      />
      <div className="row wrap">
        <button
          className="primary"
          onClick={() =>
            play.start(
              seq.map((notes, index) => ({ notes, index })),
              ch.t === 12 ? 2 : 1,
            )
          }
        >
          听完整示范
        </button>
        {play.controls}
      </div>
      <p>
        <b>记住这点　</b>
        {ch.tip}
      </p>
      <div className="exampleBox">
        <small>随堂自测 · 不计入成绩</small>
        <h3>{ch.ask}</h3>
        <div className="chips">
          {answers.map((s) => (
            <button key={s} onClick={() => set(s)} className={answer === s ? 'sel' : ''}>
              {s}
            </button>
          ))}
        </div>
        {answer && (
          <p role="status">{answer === ch.answer ? '答对了！' : '再听一次。' + ch.example}</p>
        )}
      </div>
    </article>
  )
}
export const styles = [
  [
    '巴萨诺瓦 Bossa Nova',
    '波萨诺瓦 巴西 波沙诺瓦 巴萨诺瓦',
    'Dm7 G7 Cmaj7 C6',
    '轻声数四拍，低音落在一、三拍。先单听低音，再注意右手怎样在拍间提前进入。这里练两小节交替的切分。',
    2,
    '036',
    '025',
  ],
  [
    '摇摆 Swing',
    '爵士 Jazz',
    'Dm7 G7 Cmaj7 A7',
    '把一拍想成三等份，第一和第三格落下，感受长短交替。实际摇摆比例会随速度变化。',
    3,
    '0258b',
    '0358b',
  ],
  [
    '放克 Funk',
    '芬克',
    'Dm7 G7 Dm7 G7',
    '一拍分四格，短促弹在错开的十六分位置，空格要留白。先匀速点头，再跟右手。',
    4,
    '0369e',
    '257ad',
  ],
  [
    '节奏蓝调 R&B',
    'rnb rhythm blues',
    'Fmaj7 Em7 Dm9 G9',
    '听七、九和弦的柔和色彩。让和弦稍微错开低音，比较正拍与后半拍进入的感觉。',
    2,
    '037',
    '136',
  ],
  [
    '福音 Gospel',
    '教会',
    'C F/C C G7',
    '让 C 低音贯穿前三格，听上方从主到下属再回来。可以用短句应答人声。',
    2,
    '046',
    '0347',
  ],
  [
    '流行 Pop',
    '抒情',
    'C G/B Am F',
    '每拍落一次和弦，低音在第一、三拍。听 C B A 这条连续下行线。',
    2,
    '0246',
    '0246',
  ],
  [
    '蓝调 Blues',
    '布鲁斯',
    'C7 F7 C7 G7',
    '这里截取四个练习和弦，属七结构也可以停在主音上。用三连音细分听长短律动。',
    3,
    '0235689b',
    '0235689b',
  ],
] as const
export function groove(id: number) {
  const [, , line, , division, a, b] = styles[id]
  return chartFrames(parseSheet(line, 'C')).flatMap((frame, i) =>
    span(division * 4).map((j) => {
      const c = frame.chord!,
        bass = 36 + pc(c.bass)
      const low = j === 0 ? [bass] : j === division * 2 ? [id === 0 ? bass + 7 : bass] : []
      return {
        ...frame,
        low,
        part: j,
        notes: [...low, ...((i % 2 ? b : a).includes(j.toString(16)) ? frame.shape! : [])],
      }
    }),
  )
}
export function StyleLesson({ id }: { id: number }) {
  const [name, , line, tip, division] = styles[id],
    play = usePlayer(name),
    { go } = useNav()
  const frames = groove(id),
    frame = play.frame ?? frames[0]
  const [hand, H] = useState(0)
  return (
    <section className="card stack">
      <small>风格练习 · 四拍简化示范</small>
      <h2>{name}</h2>
      <p>{tip}</p>
      <div className="chips">
        {line.split(' ').map((x, i) => (
          <span key={i} className={frame.index === i ? 'retained' : ''}>
            {x}
          </span>
        ))}
      </div>
      <small>每拍 {division} 格 · 上排和弦 / 下排低音 · 深色格为起音</small>
      {[true, false].map((upper) => (
        <div className="beatGrid" key={String(upper)}>
          {frames
            .filter((x) => x.index === frame.index)
            .map((x, i) => (
              <i
                key={i}
                style={{
                  background: x.notes.some((m) => m >= 52 === upper)
                    ? upper
                      ? '#26745f'
                      : '#568aca'
                    : '#e6ece8',
                  outline: play.frame?.part === i ? '2px solid #f88240' : 'none',
                  marginLeft: i % division ? 0 : 5,
                }}
              />
            ))}
        </div>
      ))}
      <Piano
        lo={36}
        hi={84}
        left={frame.notes.filter((m) => m < 52)}
        right={frame.notes.filter((m) => m >= 52)}
        sounding={play.live}
      />
      <div className="chips">
        {['合听', '低音', '和弦'].map((s, i) => (
          <button
            className={i === hand ? 'sel' : ''}
            key={s}
            onClick={() => {
              play.clear()
              H(i)
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="row wrap">
        <button
          className="primary"
          onClick={() =>
            play.start(
              frames.map((x) => ({
                ...x,
                notes: x.notes.filter((m) => !hand || (hand === 1 ? m < 52 : m >= 52)),
              })),
              division,
            )
          }
        >
          听律动
        </button>
        {play.controls}
      </div>
      <button className="soft" onClick={() => go({ page: 'sheet', chart: line, k: 'C' })}>
        拿这组和弦读谱
      </button>
      <button className="soft" onClick={() => go({ page: 'setup', topic: 12, direction: 2 })}>
        练基础节拍听辨
      </button>
    </section>
  )
}
const modes = [0, 7, 8, 9, 10, 1, 11]
const scaleNames =
  'Ionian major|Aeolian natural minor|major pentatonic|minor pentatonic|minor blues|harmonic minor|melodic minor|Dorian 多里亚|Phrygian|Lydian|Mixolydian|Locrian|Lydian dominant|altered super locrian|whole tone|half whole diminished|whole half diminished|harmonic major|mixolydian b6|major blues|Dorian b2|Lydian augmented|Locrian #2|Phrygian dominant|Dorian #4|Locrian #6|Ionian augmented|Lydian #2|ultralocrian'.split(
    '|',
  )
const cats = [
  '音名与唱名',
  '音程',
  '调性与调号',
  '音阶',
  '调式',
  '和弦百科',
  '转位与排列',
  '和声功能',
  '和弦进行',
  '记谱系统',
  '移调与转调',
  '节奏与律动',
  '音乐风格',
  '伴奏与技巧',
]
type Entry = { cat: number; name: string; words: string; route: Route }
function entry(cat: number, name: string, words: string, params: Partial<Route>): Entry {
  return { cat, name, words, route: { page: 'book', ...params } }
}
export const glossary = [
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

const entries = [
  ...glossary.map(([name, words, t], item) =>
    entry([0, 1, 2, 3, 5, 6, 7, 9, 10, 8, 7, 13, 11][t], name, words, { book: 6, item }),
  ),
  ...chapters.flatMap((c) =>
    [[0, 1, 2, 3, 5, 6, 7, 9, 10, 8, 7, 13, 11][c.t], ...([5, 12].includes(c.t) ? [13] : [])].map(
      (cat) =>
        entry(cat, c.title, c.idea + topics[c.t][0], {
          mode: 'lesson',
          topic: c.t,
          item: chapters.filter((x) => x.t === c.t).indexOf(c),
        }),
    ),
  ),
  ...styles.map(([name, aliases, line], item) =>
    entry(12, name, line + ' ' + aliases, { mode: 'style', item }),
  ),
  ...modes.map((item) =>
    entry(
      4,
      scales[item][0],
      scaleNames[item] + ' 中古调式 教会调式 自然调式 modes ' + scales[item][0] + '调式',
      { book: 1, item },
    ),
  ),
  ...scales.map(([name], item) => entry(3, name, scaleNames[item], { book: 1, item })),
  ...scales.flatMap(([name], item) =>
    item >= 20 || [12, 13, 18].includes(item)
      ? [entry(4, name, scaleNames[item] + ' 衍生调式', { book: 1, item })]
      : [],
  ),
  ...families.map((q, item) =>
    entry(
      5,
      'C' + q + ' · ' + chordNames[item],
      Object.keys(aliases)
        .filter((a) => aliases[a] === q)
        .join(' '),
      { book: 0, item },
    ),
  ),
  ...intervalNames.map((name, item) => entry(1, name, 'interval', { book: 3, item })),
  ...progressions.map((p, item) =>
    entry(8, p.title + ' · ' + p.line, p.group + p.code, { book: 2, item }),
  ),
  entry(2, '五度圈', 'circle of fifths 调号', { book: 4, item: 7 }),
  entry(5, '琴键反查', '找和弦', { book: 5 }),
  entry(13, '伴奏实验室', '分解 跟弹 自评', { page: 'lab' }),
]
const clean = (s: string) =>
  s.toLowerCase().replace(/[\s·]/g, '').replaceAll('♭', 'b').replaceAll('♯', '#')
export function searchAtlas(q: string, cat = -1) {
  const v = clean(q)
  const matches = entries.filter(
    (x) => (cat < 0 || x.cat === cat) && clean(cats[x.cat] + x.name + x.words).includes(v),
  )
  if (v && cat < 0) matches.sort((a, b) => Number(b.route.book === 1) - Number(a.route.book === 1))
  if (/^[a-g]/i.test(q.trim()) && [5, -1].includes(cat)) {
    try {
      const c = chord(
        q.trim().replace(/^[a-g]/, (n) => n.toUpperCase()),
        'C',
      )
      if (roots.includes(c.root))
        matches.unshift(
          entry(5, c.name + ' · ' + chordNames[families.indexOf(c.q)], '', {
            book: 0,
            item: families.indexOf(c.q),
            k: c.root,
            bass: c.slash ? c.bass : undefined,
          }),
        )
      else matches.unshift(entry(5, c.name, '', { page: 'sheet', k: 'C', chart: c.name }))
    } catch {}
  }
  return matches.filter(
    (x, i, arr) => arr.findIndex((y) => x.name === y.name && x.route.mode === y.route.mode) === i,
  )
}
export function Atlas() {
  const [q, Q] = useState(''),
    [cat, C] = useState(-1),
    [browse, B] = useState(false),
    { go } = useNav()
  const list = q || cat >= 0 ? searchAtlas(q, cat) : []
  return (
    <div className="atlas stack">
      <div className="row">
        <input
          aria-label="全局搜索"
          placeholder="查 Dm7、多利亚、Bossa Nova…"
          value={q}
          onChange={(e) => {
            C(-1)
            Q(e.target.value)
          }}
        />
        <button
          className="soft"
          onClick={() => {
            B(!browse)
            Q('')
            C(-1)
          }}
        >
          {browse ? '收起' : '全部分类'}
        </button>
      </div>
      {browse && (
        <div className="catGrid">
          {cats.map((s, i) => (
            <button
              className={cat === i ? 'yes' : 'soft'}
              key={s}
              onClick={() => {
                Q('')
                C(i)
              }}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {(q || cat >= 0) && (
        <div className="card list">
          <div className="spread">
            <small>{list.length ? list.length + ' 项' : '未找到，试试其他名称或符号'}</small>
            <button
              style={{ width: 'auto' }}
              onClick={() => {
                Q('')
                C(-1)
                B(false)
              }}
            >
              清除
            </button>
          </div>
          {list.map(({ name, cat, route }, i) => (
            <button key={i} onClick={() => go(route)}>
              {name}
              <small>{cats[cat]} ›</small>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
export function Related({ k, id }: { k: string; id: number }) {
  const { go } = useNav(),
    q = families[id],
    c = chord(k + q, k)
  const options = keys
    .map((key) => ({ key, x: chord(c.name, key) }))
    .filter(({ key }) => c.notes.every((n) => scale(key).includes(n)))
  const scalesHere = scales.flatMap(([name], i) =>
    c.semis.every((s) =>
      scales[i][1].split(' ').some((x) => Note.chroma(Note.transpose('C', x)) === s % 12),
    )
      ? [i]
      : [],
  )
  const key = options.find((v) => v.x.base === '2' && q === 'm7')?.key ?? options[0]?.key ?? k
  const lines = progressions
    .flatMap((p, item) => (parseSheet(p.line, key).some((y) => y.name === c.name) ? [item] : []))
    .slice(0, 4)
  return (
    <details>
      <summary>关联知识 · 调式、进行与伴奏</summary>
      <div className="stack">
        <p>
          {options.length
            ? options.map(({ key, x }) => key + ' 调的 ' + numberSymbol(x)).join('　')
            : '常见大调里没有完全吻合的拼写，可结合调外和弦判断。'}
        </p>
        <small>以下同根音阶含全部和弦音。请再核对旋律与前后和弦。</small>
        <div className="chips">
          {scalesHere.slice(0, 6).map((item) => (
            <button key={item} onClick={() => go({ page: 'book', book: 1, k, item })}>
              {k} {scales[item][0]}
            </button>
          ))}
        </div>
        <div className="chips">
          {lines.map((item) => (
            <button key={item} onClick={() => go({ page: 'book', book: 2, k: key, item })}>
              {key} 调 · {progressions[item].title}
            </button>
          ))}
        </div>
        <div className="chips">
          {styles.flatMap(([name, , line], i) =>
            parseSheet(line, 'C').some((x) => x.q === q)
              ? [
                  <button key={i} onClick={() => go({ page: 'book', mode: 'style', item: i })}>
                    {name} 同类和弦
                  </button>,
                ]
              : [],
          )}
        </div>
        <button className="soft" onClick={() => go({ page: 'sheet', k: key, chart: c.name })}>
          看分解和弦与右手排列
        </button>
      </div>
    </details>
  )
}
