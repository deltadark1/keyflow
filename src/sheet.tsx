import { useEffect, useState } from 'react'
import { useNav } from './nav'
import { Header, Select, Tonic, useBegin } from './controls'
import { useData, save, type Arrangement } from './store'
import { families } from './rotation'
import {
  parseSheet,
  progressions,
  roots,
  numberSymbol,
  roman,
  readings,
  candidates,
  matches,
  chordNames,
  formula,
} from './library'
import {
  bassLabel,
  pc,
  scale,
  degrees,
  keys,
  chord,
  qualities,
  analyze,
  type Chord,
} from './theory'
import { usePlayer, Diagram } from './playback'
import {
  options,
  shapes,
  sequence,
  nearest,
  broken,
  patterns,
  colorInfo,
  common,
  link,
  edit,
} from './explore'
import { chartModes, chartTopics, span } from './practice'
import { tips } from './training'

type SheetState = { input: string; k: string; id: number }
let draft: SheetState | undefined
const operations = ['追加', '插入', '替换']
const tabs = ['构成', '转位', '色彩', '分解', '功能']
const label = (m: number, c: Chord) => c.notes.find((n) => pc(n) === m % 12) ?? keys[m % 12]
export function Sheet() {
  const { route, go } = useNav(),
    { scores } = useData(),
    begin = useBegin()
  const [doc, setDoc] = useState<SheetState>(() =>
    route.chart
      ? { input: route.chart, k: route.k ?? 'C', id: route.step ?? 0 }
      : (draft ?? { input: 'C G/B Am F', k: 'C', id: 0 }),
  )
  const { input, k, id } = doc
  const [panel, show] = useState(-1),
    [settings, configure] = useState(false),
    [more, expand] = useState(-1)
  const [to, Z] = useState('D'),
    [history, undo] = useState<
      { doc: SheetState; original?: SheetState; arrangement: Arrangement }[]
    >([]),
    [op, O] = useState(0),
    [root, R] = useState(0),
    [quality, Q] = useState(0),
    [low, L] = useState(0),
    [tab, T] = useState(0),
    [title, N] = useState(''),
    [saved, S] = useState(''),
    [group, G] = useState(0),
    [open, W] = useState(false),
    [auto, A] = useState(true),
    [picks, P] = useState<Record<number, number>>({}),
    [mode, M] = useState(1),
    [color, C] = useState(''),
    [original, B] = useState<SheetState>()
  useEffect(() => {
    if (!route.chart) draft = doc
  }, [doc, route.chart])
  const player = usePlayer(JSON.stringify([input, k, tab, open, auto, mode, color]))
  const arrangement = { open, auto, picks, mode }
  function arrange(next?: Arrangement) {
    P(next?.picks ?? {})
    W(next?.open ?? false)
    A(next?.auto ?? true)
    M(next?.mode ?? 1)
  }
  function remember() {
    undo((h) => [...h.slice(-39), { doc, original, arrangement }])
    if (!original) B(doc)
    S('')
  }
  function write(next: SheetState, experiment = false) {
    remember()
    setDoc(next)
    S('')
    if (!experiment) {
      B(undefined)
      arrange()
    }
  }
  function load(input: string, key = k) {
    write({ input, k: key, id: 0 })
  }
  let cs: Chord[] = [],
    msg = ''
  try {
    if (input.trim()) cs = parseSheet(input, k)
  } catch (e) {
    msg = (e as Error).message
  }
  function change(action: string, v = '') {
    const text = edit(input, id, action, v)
    const pos =
      action === '追加'
        ? cs.length
        : action === '左移'
          ? id - 1
          : action === '右移'
            ? id + 1
            : action === '删除'
              ? Math.min(id, cs.length - 2)
              : id
    write({ ...doc, input: text, id: Math.max(0, pos) })
  }
  function add(value: string) {
    change(operations[op], value)
  }
  function saveScore() {
    const name =
      title.trim() ||
      cs
        .slice(0, 5)
        .map((x) => x.name)
        .join(' · ')
    save({ scores: [{ title: name, input, k, star: false, arrangement }, ...scores] })
    S('已另存 ' + name)
    N('')
  }
  const voicings = shapes(cs, auto, open, picks),
    base = cs[id],
    frame = cs[player.frame?.index ?? -1] ? player.frame : undefined,
    index = frame?.index ?? id,
    c = frame?.chord ?? cs[index],
    shape = frame?.shape ?? voicings[index]
  const colorChoices =
    base && tab === 2 ? families.filter((q) => q !== base.q).map((q) => colorInfo(base, q, k)) : []
  const changes = colorChoices.find((a) => a.x.q === color) ?? colorChoices[0]
  const proposed = changes && cs.map((x, i) => (i === id ? changes.x : x))
  const suggestion = base && id ? nearest(voicings[id - 1], options(base, open)) : 0
  const previous = original ? parseSheet(original.input, original.k) : []
  function track(list: Chord[], name: string, pattern = 0, only?: number) {
    return sequence(
      list,
      shapes(
        list,
        name === '原谱' ? false : auto,
        name === '原谱' ? false : open,
        name === '原谱' ? {} : picks,
      ),
      pattern,
      name,
      only,
    )
  }
  const normal = track(cs, '当前')
  const seq = track(cs, '分解', mode)
  const preview = changes && track(proposed, '候选')
  const raw = track(previous, '原谱')
  const groups = ['全部', ...new Set(progressions.map((p) => p.group))]
  const visible = progressions.filter((p) => !group || p.group === groups[group])
  const canAdd = !msg && (!cs.length || op === 2 || cs.length < 64)
  const symbols = cs.map((x) => numberSymbol(x)).join(' ')
  function jump(i: number) {
    setDoc({ ...doc, id: i })
    player.start([normal[i]])
  }
  function practice(a: number) {
    begin(
      span(a === 5 ? 12 : cs.length).map((i) => ({
        t: chartTopics[a],
        d: [0, 2, 1, 2, 1, 2, 4, 2][a],
        k,
        i: 0,
        j: a === 5 ? (pc(k) + i + 1) % 12 : (id + i) % cs.length,
        line: symbols,
        chartMode: a,
      })),
    )
  }
  const recommended = base?.slash ? 2 : base?.notes.length > 3 ? 0 : cs.length > 1 ? 3 : 1
  return (
    <>
      <Header title="读谱助手" sub="选一段谱，点和弦看琴键，再挑一处练习。" />
      <section className="card stack reader">
        <div className="sourceTabs">
          {['自己输入', '选择套路', '我的谱库'].map((name, i) => (
            <button
              key={i}
              aria-pressed={panel === i}
              onClick={() => {
                player.clear()
                show(panel === i ? -1 : i)
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="spread">
          <b>
            {k} 大调参照 · {cs.length} 格
          </b>
          <button className="soft" onClick={() => configure(!settings)}>
            调性与移调
          </button>
        </div>
        {settings && (
          <div className="exampleBox">
            <div className="fields keyRow">
              <Tonic k={k} set={(key) => write({ ...doc, k: key })} />
              <Select name="移至" items={roots} val={roots.indexOf(to)} set={(i) => Z(roots[i])} />
            </div>
            <small>改主音会重新解释数字谱。移调结果保留低音关系。</small>
            {base && <p>{cs.map((x) => chord(x.degree, to).name).join('　')}</p>}
          </div>
        )}
        <div className="stack editSheet" hidden={panel !== 0}>
          <textarea
            rows={2}
            aria-label="粘贴和弦谱"
            placeholder="粘贴和弦，空格分隔，竖线分小节"
            value={input}
            onChange={(e) => load(e.target.value)}
          />
          <div className="row wrap editActions">
            <button className="soft" onClick={() => load('')}>
              清空
            </button>
            <button
              className="soft"
              disabled={!history.length}
              onClick={() => {
                const prior = history.at(-1)!
                setDoc(prior.doc)
                undo(history.slice(0, -1))
                arrange(prior.arrangement)
                B(prior.original)
                S('')
              }}
            >
              撤销
            </button>
            <button className="primary" disabled={!base} onClick={() => show(-1)}>
              完成输入
            </button>
          </div>

          <details>
            <summary>添加和弦 · 按级数或自选</summary>
            <div className="stack">
              <div className="chips">
                {['左移', '右移', '删除'].map((x, i) => (
                  <button
                    key={x}
                    disabled={!base || (i === 0 ? !id : i === 1 ? id === cs.length - 1 : false)}
                    onClick={() => change(x)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              <div className="chips">
                {operations.map((s, i) => (
                  <button key={s} className={op === i ? 'sel' : ''} onClick={() => O(i)}>
                    {s}
                  </button>
                ))}
              </div>
              <small>
                插入到选中格之前，替换只改当前格。数字 5(7) 表示五级属七，5/7 指定七级低音。
              </small>
              <div className="chips">
                {degrees.map((s) => (
                  <button key={s} disabled={!canAdd} onClick={() => add(s)}>
                    {chord(s, k).name} <small>{s}</small>
                  </button>
                ))}
              </div>
              <div className="fields">
                <Select name="根音" items={roots} val={root} set={R} />
                <Select
                  name="性质"
                  items={families.map((q, i) => roots[root] + q + ' · ' + chordNames[i])}
                  val={quality}
                  set={Q}
                />
                <Select name="低音" items={['跟随根音', ...roots]} val={low} set={L} />
              </div>
              <button
                className="primary"
                disabled={!canAdd}
                onClick={() =>
                  add(roots[root] + families[quality] + (low ? '/' + roots[low - 1] : ''))
                }
              >
                {operations[op]}{' '}
                {roots[root] + families[quality] + (low ? '/' + roots[low - 1] : '')}
              </button>
            </div>
          </details>
        </div>
        {panel === 1 && (
          <div className="stack exampleBox">
            <small>共 {progressions.length} 条进行 · 点击载入当前调</small>
            <Select name="进行分类" items={groups} val={group} set={G} />
            <div className="list">
              {visible.map((p) => (
                <button
                  key={p.line}
                  onClick={() => {
                    load(p.line)
                    show(-1)
                    T(0)
                  }}
                >
                  <b>{p.title}</b>
                  <small>{p.line}</small>
                </button>
              ))}
            </div>
          </div>
        )}
        {panel === 2 && (
          <div className="stack exampleBox">
            <small>保存在本机 · {scores.length} 份</small>
            <input placeholder="给当前谱面命名" value={title} onChange={(e) => N(e.target.value)} />
            <button className="soft" onClick={saveScore} disabled={!base}>
              保存到我的谱库
            </button>
            {scores
              .map((s, i) => ({ s, i }))
              .sort((a, b) => Number(b.s.star) - Number(a.s.star))
              .map(({ s, i }) => (
                <div key={i} className="row wrap">
                  <button
                    onClick={() => {
                      load(s.input, s.k)
                      arrange(s.arrangement)
                      show(-1)
                      T(0)
                    }}
                  >
                    {s.k} · {s.title}
                  </button>
                  <button
                    className="soft"
                    onClick={() =>
                      save({ scores: scores.map((x) => (x === s ? { ...x, star: !x.star } : x)) })
                    }
                  >
                    {s.star ? '已收藏' : '收藏'}
                  </button>
                  <button
                    onClick={() => {
                      if (confirm('移除这份已存谱面？'))
                        save({ scores: scores.filter((x) => x !== s) })
                    }}
                  >
                    移除
                  </button>
                </div>
              ))}
          </div>
        )}
        {msg && <p role="alert">{msg}</p>}
        {base && (
          <>
            <div className="chips score">
              {cs.map((x, i) => (
                <button
                  key={i}
                  className={index === i ? 'sel' : ''}
                  onClick={() => {
                    setDoc({ ...doc, id: i })
                    player.start([normal[i]])
                  }}
                >
                  {i === index ? c.name : x.name}
                  <small>{numberSymbol(i === index ? c : x)}</small>
                </button>
              ))}
            </div>
            <div className="row playerRow">
              <button
                className="soft"
                aria-label="上一格"
                onClick={() => jump((id + cs.length - 1) % cs.length)}
              >
                ‹
              </button>
              <button className="primary" onClick={() => player.start(normal)}>
                试听整段
              </button>
              <button
                className="soft"
                aria-label="下一格"
                onClick={() => jump((id + 1) % cs.length)}
              >
                ›
              </button>
              <button className="soft" onClick={saveScore}>
                另存方案
              </button>
            </div>
            {saved && <small role="status">{saved}</small>}
            {player.controls}
            <div className="stack monitor">
              <div className="spread">
                <h2>
                  {c.name}　<small>{bassLabel(c)}</small>
                </h2>
                <small>
                  {frame?.version} 第 {index + 1} 格 · 低音 {c.bass}
                </small>
              </div>
              <b>
                {c.notes.join(' · ')}　
                <small>　音级 {c.notes.map((n) => chord(n, k).base).join(' · ')}</small>
              </b>
              <Diagram
                ceiling={tab === 3 ? Math.max(72, ...seq.flatMap((x) => x.notes)) : open ? 84 : 72}
                root={c.root}
                shape={shape}
                names={[...c.notes, c.bass]}
                bass={36 + pc(c.bass)}
                live={player.live}
                added={index === id ? changes?.added.map(pc) : undefined}
                removed={index === id ? changes?.removed.map(pc) : undefined}
              />
            </div>
            <div className="chips">
              {tabs.map((x, i) => (
                <button key={x} className={tab === i ? 'sel' : ''} onClick={() => T(i)}>
                  {x}
                </button>
              ))}
            </div>
            {tab === 0 && (
              <>
                <b>
                  {chordNames[families.indexOf(c.q)]}　{formula('1P ' + qualities[c.q])}
                </b>
                <p>
                  {roman(c)} · {analyze(c, k)}　
                  {c.slash
                    ? c.notes.some((n) => pc(n) === pc(c.bass))
                      ? '最低音 ' +
                        c.bass +
                        ' 是公式中的第 ' +
                        (c.notes.findIndex((n) => pc(n) === pc(c.bass)) + 1) +
                        ' 个音，根音仍为 ' +
                        c.root +
                        '。'
                      : '左手单独弹 ' + c.bass + '，右手保留 ' + c.root + c.q + '。'
                    : readings(c, cs[index + 1])}
                </p>
                <div className="row wrap">
                  <button className="soft" onClick={() => player.start([normal[id]])}>
                    听当前
                  </button>
                  {roots.includes(base.root) && (
                    <button
                      className="soft"
                      onClick={() =>
                        go({
                          page: 'book',
                          book: 0,
                          k: base.root,
                          item: families.indexOf(base.q),
                          songKey: k,
                          source: input,
                          step: id,
                          bass: base.slash ? base.bass : undefined,
                        })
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
                        item: families.indexOf(base.q),
                        k: roots.includes(base.root) ? base.root : keys[pc(base.root)],
                      })
                    }
                  >
                    练这种和弦
                  </button>
                </div>
              </>
            )}
            {tab === 1 && (
              <>
                <p>这里改变右手排列。左手仍弹谱面低音 {base.bass}，判断真正的转位要听最低音。</p>
                <div className="chips">
                  <button
                    className={open ? '' : 'sel'}
                    onClick={() => {
                      if (open) remember()
                      W(false)
                    }}
                  >
                    密集
                  </button>
                  <button
                    className={open ? 'sel' : ''}
                    onClick={() => {
                      if (!open) remember()
                      W(true)
                    }}
                  >
                    开放
                  </button>
                  <button
                    className={auto ? 'sel' : ''}
                    onClick={() => {
                      remember()
                      P({})
                      A(!auto)
                    }}
                  >
                    {auto ? '取消就近连接' : '整段就近连接'}
                  </button>
                </div>
                {id > 0 && (
                  <small>
                    对照前一格 {cs[id - 1].name}，推荐当前音区内按声部次序移动最少的排列。共同音{' '}
                    {common(cs[id - 1], base).join('、') || '无'}。
                  </small>
                )}
                {options(base, open).map((ns, i) => (
                  <button
                    key={i}
                    className={'reportRow ' + (ns.join() === voicings[id].join() ? 'yes' : 'soft')}
                    onClick={() => {
                      remember()
                      P({ ...picks, [id]: i })
                      const pair = sequence(
                        cs,
                        voicings.map((v, j) => (j === id ? ns : v)),
                        0,
                      ).slice(Math.max(0, id - 1), id + 2)
                      player.start(pair)
                    }}
                  >
                    {!i ? '根音在下' : base.notes[i] + ' 在下'}{' '}
                    {ns.map((m) => (
                      <span
                        key={m}
                        className={id && voicings[id - 1].includes(m) ? 'retained' : ''}
                      >
                        {label(m, base)}
                      </span>
                    ))}{' '}
                    {suggestion === i ? '★ 推荐' : ''}
                  </button>
                ))}
                <small>点一行听前后连接。下划线表示可原键保留的音。</small>
              </>
            )}
            {tab === 2 && changes && (
              <>
                <p>先听 A，再听 B。绿框标出新增音，虚线框标出移除音。按旋律选用，听感仅供参考。</p>
                <label className="field">
                  选择色彩
                  <select
                    aria-label="选择色彩"
                    value={changes.x.q}
                    onChange={(e) => C(e.target.value)}
                  >
                    {['常用推荐', '其他色彩', '功能可能改变', '高级探索'].map((g) => (
                      <optgroup key={g} label={g}>
                        {colorChoices
                          .filter((x) => x.group === g)
                          .map(({ x }) => (
                            <option value={x.q} key={x.q}>
                              {x.name} · {chordNames[families.indexOf(x.q)]}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
                <b>
                  {base.name} → {changes.x.name}　+ {changes.added.join(' ') || '无'}　−{' '}
                  {changes.removed.join(' ') || '无'}
                </b>
                <p>
                  {changes.group} · {changes.tip}
                </p>
                <div className="chips">
                  <button onClick={() => player.start([normal[id], preview[id]])}>A/B 对比</button>
                  <button onClick={() => player.start(preview)}>放回整段听</button>
                  <button
                    className="sel"
                    onClick={() => {
                      write({ ...doc, input: edit(input, id, '替换', changes.x.name) }, true)
                    }}
                  >
                    应用到实验版
                  </button>
                </div>
              </>
            )}
            {tab === 3 && (
              <>
                <div className="chips">
                  {patterns.slice(1).map((s, i) => (
                    <button
                      key={s}
                      className={mode === i + 1 ? 'sel' : ''}
                      onClick={() => M(i + 1)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <p>左手在每格开头弹低音，右手按下列顺序逐拍弹。加号表示同时按。</p>
                <div className="chips">
                  {broken(shape, mode).map((ns, i) => (
                    <span className={frame?.part === i ? 'retained' : ''} key={i}>
                      {ns.map((m) => label(m, c)).join('+')}　
                    </span>
                  ))}
                </div>
                <div className="row wrap">
                  <button
                    className="soft"
                    onClick={() => player.start(seq.filter((x) => x.index === id))}
                  >
                    听当前分解
                  </button>
                  <button className="soft" onClick={() => player.start(seq)}>
                    整段分解
                  </button>
                </div>
              </>
            )}
            {tab === 4 && (
              <>
                <b>{analyze(c, k)}</b>
                <p>
                  {readings(c, cs[index + 1])}　{tips[10]}
                </p>
              </>
            )}
            {original && (
              <div className="stack experiment">
                <h3>和声实验</h3>
                <p>原谱　{original.input}</p>
                <p>
                  实验　{input} · {open ? '开放' : '密集'} · {auto ? '就近连接' : '按选定排列'}
                </p>
                <div className="chips">
                  <button onClick={() => player.start(raw)}>试听原版</button>
                  <button onClick={() => player.start(normal)}>试听新版</button>
                  <button onClick={() => player.start([...raw, ...normal])}>交替对比</button>
                  <button onClick={() => write(original)}>恢复原谱</button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
      {base && (
        <>
          <section className="card stack destination">
            <small>
              建议先练 ·{' '}
              {base.slash
                ? '听清斜杠指定的最低音'
                : base.notes.length > 3
                  ? '拆开延伸音和基本结构'
                  : cs.length > 1
                    ? '找相邻和弦能保留的音'
                    : '先在键盘上找到组成音'}
            </small>
            <button className="primary" onClick={() => practice(recommended)}>
              练这段 · {chartModes[recommended]} →
            </button>
            <div className="sourceTabs">
              {['整段分析', '更多练习'].map((n, i) => (
                <button
                  key={i}
                  aria-pressed={more === i}
                  onClick={() => expand(more === i ? -1 : i)}
                >
                  {n}
                </button>
              ))}
            </div>
            {more === 0 && (
              <div className="stack">
                <div className="dataTable">
                  {['字母谱', '数字谱', '罗马数字', '纳什维尔简写', '低音线'].map((s, i) => (
                    <div key={s}>
                      <small>{s}</small>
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
                                      ][i],
                                  )
                                  .join('　')
                              : '',
                          )
                          .join(' | ')}
                      </b>
                    </div>
                  ))}
                </div>
                <p>{tips[7]} 罗马数字小写表示小或减和弦，纳什维尔用 - 表示小和弦。</p>
                <p>
                  候选调（按音集重合）　
                  {candidates(cs)
                    .map((x) => x.k + ' / ' + scale(x.k)[5] + 'm')
                    .join('、')}
                </p>
                <p>
                  匹配进行　
                  {matches(cs)
                    .map((p) => p.title)
                    .join('、') || '暂无精确片段'}
                </p>
                {cs.map((x, i) => {
                  const next = cs[i + 1]
                  return (
                    <p className="analysisLine" key={i}>
                      <b>
                        {i + 1}　{x.name}
                      </b>
                      　{analyze(x, k)}　{readings(x, next)}
                      <br />
                      {next && (
                        <>
                          共同音 {common(x, next).join('、') || '无'}。可试 {link(x, next)}。
                        </>
                      )}
                      {!x.q ? '可试 add9 增加空间。' : x.q === 'm' ? '可试 m7 柔化长音。' : ''}
                    </p>
                  )
                })}
                <small>
                  先用就近连接保留共同音，慢歌试上行分解，密集段落用齐奏。经过音和替代和弦需核对旋律。
                </small>
              </div>
            )}
            {more === 1 && (
              <div className="stack">
                <button
                  className="primary"
                  onClick={() => go({ page: 'setup', topic: 6, direction: 1, k, chart: symbols })}
                >
                  拿这段练级数
                </button>
                <h3>按这段谱训练</h3>
                <div className="chips">
                  {chartModes.map((s, a) => (
                    <button key={s} onClick={() => practice(a)}>
                      {s}
                    </button>
                  ))}
                </div>
                {keys.includes(k) && (
                  <button className="soft" onClick={() => go({ page: 'lab', k, chart: symbols })}>
                    带到伴奏实验室 · 跟弹自评
                  </button>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </>
  )
}
