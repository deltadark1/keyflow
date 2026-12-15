import { useState, useEffect } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { get, save } from './store'
import { levels, sections, suggest } from './course'
import { patterns, timbres } from './patterns'
import { parse } from './theory'
import { useNav } from './nav'
import { KeySelect, Title, Select, Tabs } from './ui'
export function Band() {
  const { go, route, context, back } = useNav()
  const [s, set] = useState(get().song),
    [show, A] = useState(!!route.song),
    [error, E] = useState('')
  const change = (x: Partial<typeof s>) => {
    set({ ...s, ...x })
    A(false)
    E('')
  }
  useEffect(() => context(JSON.stringify(s)), [s])
  function generate() {
    try {
      if (!s.lines.some((x) => x.trim())) throw Error('请填写至少一个段落')
      if (s.bpm < 45 || s.bpm > 180) throw Error('速度范围为 45 到 180')
      s.lines.forEach((x) => {
        if (x.trim()) parse(x, s.k)
      })
      save({ song: s })
      A(true)
    } catch (e) {
      E((e as Error).message)
    }
  }
  return (
    <>
      <Title name="乐队编配" back={back} />
      <div className="labGrid">
        <section className="card stack">
          <h2>排练资料</h2>
          <input
            aria-label="歌曲名称"
            placeholder="歌曲名称（可选）"
            value={s.title}
            onChange={(e) => change({ title: e.target.value })}
          />
          <div className="fields">
            <KeySelect k={s.k} on={(k) => change({ k })} />
            <label className="field">
              速度 BPM
              <input
                type="number"
                value={s.bpm || ''}
                onChange={(e) => change({ bpm: Number(e.target.value) })}
              />
            </label>
          </div>
          <Select
            label="风格"
            value={s.style}
            list={['流行', '摇滚', '节奏布鲁斯', '放克']}
            on={(style) => change({ style })}
          />
          <b>除键盘外的成员</b>
          <div className="row wrap">
            {['主唱', '贝斯', '鼓', '吉他'].map((x) => (
              <button
                key={x}
                className={s.band.includes(x) ? 'on' : 'soft'}
                onClick={() =>
                  change({
                    band: s.band.includes(x) ? s.band.filter((a) => a !== x) : [...s.band, x],
                  })
                }
              >
                {s.band.includes(x) && <Check />}
                {x}
              </button>
            ))}
          </div>
          <p>每个和弦占 4/4 拍一小节。空段落跳过。默认谱例可替换，字母谱按原音高读取。</p>
          {sections.map((name, i) => (
            <label key={name} className="row">
              {name}
              <input
                aria-label={name}
                value={s.lines[i]}
                placeholder="如 1 6m 4 5"
                onChange={(e) =>
                  change({ lines: s.lines.map((x, j) => (i === j ? e.target.value : x)) })
                }
              />
            </label>
          ))}
          {error && <p role="alert">{error}</p>}
          <button className="primary" onClick={generate}>
            保存并生成方案 <ArrowRight />
          </button>
        </section>
        <section className="card stack">
          <h2>
            {s.title || '段落编配'} · {s.k} 大调
          </h2>
          <div className="note">
            根据填写的谱面与人员分工推演。未分析原录音或主旋律，色彩音和填充位置需在排练中核对。
          </div>
          {show ? (
            <>
              <Tabs
                list={levels}
                value={s.level}
                on={(level) => {
                  set({ ...s, level })
                  save({ song: { ...s, level } })
                }}
              />
              {s.lines.map((line, i) => {
                if (!line.trim()) return null
                const a = suggest(i, s.level, s.style, s.band)
                return (
                  <div className="stack segment" key={i}>
                    <h3>
                      {sections[i]} · {patterns[a.pattern][0]} · {timbres[a.sound]}
                    </h3>
                    <b>
                      {parse(line, s.k)
                        .map((c) => c.name)
                        .join('　')}
                    </b>
                    <p>{a.tips}</p>
                    <p>{patterns[a.pattern][2]}</p>
                    <button
                      className="dark"
                      onClick={() =>
                        go({
                          page: 'lab',
                          k: s.k,
                          chart: line,
                          bpm: s.bpm,
                          song: s,
                          section: i,
                          task: route.task,
                        })
                      }
                    >
                      试听与专项练习 <ArrowRight />
                    </button>
                  </div>
                )
              })}
            </>
          ) : (
            <div className="stack">
              <h3>先判断哪里需要键盘</h3>
              <p>
                听主歌的和声是否已经饱满。若吉他扫弦、人声和低音都很密，先试一遍完全不弹，再在句尾加一个长音。副歌需要更强的推进时再改变节奏。
              </p>
              <p>保存后可切换三种难度，每一段都能单独慢练和自评。保留最近一首排练草稿。</p>
            </div>
          )}
        </section>
      </div>
    </>
  )
}
