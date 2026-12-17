import { useState } from 'react'
import { useData, today } from './store'
import { topics, latest, span, type Attempt } from './practice'
import { useBegin } from './controls'
import { useNav } from './nav'
import { mastery, statusLabels } from './training'
import { lessons } from './accompaniment'
export const colors = ['#e3e8e6', '#d75b51', '#ea9b37', '#5589ce', '#18846a']
export function Distribution({ counts }: { counts: number[] }) {
  return (
    <div className="segments" aria-label={counts.map((n, i) => statusLabels[i] + n).join('，')}>
      {counts.map((n, i) =>
        n > 0 ? (
          <span title={statusLabels[i] + n} key={i} style={{ flex: n, background: colors[i] }} />
        ) : null,
      )}
    </div>
  )
}
export function Ring({ pct }: { pct: number }) {
  return (
    <div
      className="studyRing"
      style={{ background: 'conic-gradient(#18846a ' + pct + '%, #deebe5 0)' }}
    >
      <b>{pct}%</b>
    </div>
  )
}
const axes = [
  ['音高', [0, 1, 2]],
  ['音阶', [3]],
  ['和弦', [4, 5]],
  ['读谱', [6, 7, 8]],
  ['和声', [9, 10]],
  ['听辨节奏', [11, 12]],
] as const
function accuracy(a: Attempt[]) {
  return a.length
    ? Math.round((100 * a.filter((x) => x.ok && !x.assisted).length) / a.length)
    : null
}
function speed(a: Attempt[]) {
  const ns = a
    .filter((x) => x.ok && !x.assisted && x.ms > 0)
    .map((x) => x.ms)
    .sort((a, b) => a - b)
  const n = ns.length
  return n
    ? Math.max(
        0.1,
        Number(((ns[Math.floor(n / 2)] + ns[Math.floor((n - 1) / 2)]) / 2000).toFixed(1)),
      )
    : null
}
function Radar({ log }: { log: Attempt[] }) {
  const values = axes.map(([, ts]) =>
    log.filter((x) => (ts as readonly number[]).includes(x.t)).slice(-20),
  )
  const xy = (i: number, r: number) => [
    160 + Math.sin((i * Math.PI) / 3) * r,
    127 - Math.cos((i * Math.PI) / 3) * r,
  ]
  const poly = (r: number) => axes.map((_, i) => xy(i, r).join(',')).join(' ')
  return (
    <section className="card stack">
      <h3>哪方面答得稳？</h3>
      <small>各组最近 20 题 · 独立答对占比，辅助不计入答对</small>
      <svg viewBox="0 0 320 260" role="img" aria-label="六项独立正确率" className="radar">
        {[84, 63, 42, 21].map((r) => (
          <polygon key={r} points={poly(r)} fill="#f4f9f6" stroke="#cedfd8" />
        ))}
        {axes.map((_, i) => (
          <line key={i} x1="160" y1="127" x2={xy(i, 84)[0]} y2={xy(i, 84)[1]} stroke="#cedfd8" />
        ))}
        {values.every((x) => x.length) && (
          <polygon
            points={values.map((v, i) => xy(i, accuracy(v)! * 0.84).join(',')).join(' ')}
            fill="#27997940"
            stroke="#18846a"
            strokeWidth="2"
          />
        )}
        {axes.map(([name], i) => {
          const a = accuracy(values[i]),
            [x, y] = xy(i, i % 3 === 0 ? 111 : 126)
          return (
            <g key={name}>
              {a !== null && (
                <>
                  <line
                    x1="160"
                    y1="127"
                    x2={xy(i, a * 0.84)[0]}
                    y2={xy(i, a * 0.84)[1]}
                    stroke="#18846a"
                    strokeWidth="3"
                  />
                  <circle cx={xy(i, a * 0.84)[0]} cy={xy(i, a * 0.84)[1]} r="4" fill="#18846a" />
                </>
              )}
              <text x={x} y={y - 1} textAnchor="middle" fontSize="13" fill="#24453b">
                {name}
              </text>
              <text x={x} y={y + 15} textAnchor="middle" fontSize="12" fill="#476e62">
                {a === null ? '未练' : a + '% · ' + values[i].length + '题'}
              </text>
            </g>
          )
        })}
      </svg>
    </section>
  )
}
export function Insights() {
  const { attempts: a, study, accompaniment } = useData(),
    { go } = useNav(),
    begin = useBegin()
  const [whole, all] = useState(false),
    [metric, M] = useState(0),
    [selected, S] = useState(27),
    [filter, F] = useState(-1)
  const days = span(28).map((i) => {
    const d = new Date()
    d.setDate(d.getDate() + i - 27)
    return d.toLocaleDateString('sv-SE')
  })
  const groups = days.map((d) => a.filter((x) => x.date === d))
  const series = groups.slice(-7).map((g) => {
    const v = g.filter((x) => filter < 0 || x.t === filter)
    return metric ? speed(v) : accuracy(v)
  })
  const max = metric ? Math.max(0.1, ...series.map((x) => x ?? 0)) : 100
  const recent = latest(a)
  const weak = topics
    .map(([title], t) => {
      const logs = recent.filter((x) => x.t === t)
      const retry = logs.filter((x) => !x.ok || x.slow || x.assisted)
      return { title, t, retry, fail: retry.filter((x) => !x.ok || x.assisted).length }
    })
    .filter((g) => g.retry.length)
    .sort((a, b) => b.retry.length - a.retry.length || b.fail - a.fail)
    .slice(0, 3)
  const largest = Math.max(1, ...weak.map((g) => g.retry.length))
  const mostRecent = [...new Map(accompaniment.map((x) => [x.lesson, x])).values()]
  const revisit = mostRecent.filter((x) => !x.pass)
  return (
    <>
      <section className="card stack priorities">
        <div className="spread">
          <h2>下一步练什么</h2>
          <small>按待巩固题数</small>
        </div>
        {weak.length ? (
          weak.map(({ title, t, retry, fail }, i) => (
            <button className="weakRow" key={t} onClick={() => begin(retry.slice(0, 10))}>
              <span>{i + 1}</span>
              <div>
                <b>{t === 12 ? '节奏与织体 · 基础题' : title}</b>
                <small>
                  错题或辅助 {fail}　慢题 {retry.length - fail}
                </small>
                <div className="segments" style={{ width: (100 * retry.length) / largest + '%' }}>
                  {fail > 0 && <span style={{ flex: fail, background: colors[1] }} />}
                  {retry.length > fail && (
                    <span style={{ flex: retry.length - fail, background: colors[2] }} />
                  )}
                </div>
              </div>
              <strong>练 {Math.min(10, retry.length)} 题 →</strong>
            </button>
          ))
        ) : (
          <button className="soft" onClick={() => go({ page: 'topics' })}>
            {a.length ? '暂无错慢题，拓展新方向' : '还没有答题记录，选一项开始'} →
          </button>
        )}
      </section>
      {mostRecent.length > 0 && (
        <section className="card stack">
          <div className="spread">
            <h3>双手伴奏 · 跟弹自评</h3>
            <small>按每种弹法最近一次自评统计</small>
          </div>
          <div className="segments">
            {mostRecent.length > revisit.length && (
              <span style={{ flex: mostRecent.length - revisit.length, background: colors[4] }} />
            )}
            {revisit.length > 0 && <span style={{ flex: revisit.length, background: colors[2] }} />}
            {lessons.length > mostRecent.length && (
              <span style={{ flex: lessons.length - mostRecent.length, background: colors[0] }} />
            )}
          </div>
          <small>
            已连贯 {mostRecent.length - revisit.length}　待巩固 {revisit.length}　未自评{' '}
            {lessons.length - mostRecent.length} · 独立于答题正确率
          </small>
          {revisit.length > 0 && (
            <div className="chips">
              {revisit.map((x) => (
                <button
                  key={x.lesson}
                  onClick={() => go({ page: 'setup', topic: 12, pattern: x.lesson })}
                >
                  再练 {lessons[x.lesson].name} →
                </button>
              ))}
            </div>
          )}
        </section>
      )}
      <div className="kgrid">
        <Radar log={a} />
        <section className="card stack">
          <div className="spread">
            <h3>近七天变化</h3>
            <select aria-label="趋势专项" value={filter} onChange={(e) => F(+e.target.value)}>
              <option value="-1">全部专项</option>
              {topics.map(([n], i) => (
                <option key={i} value={i}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div className="chips">
            {['独立正确率', '答对用时'].map((x, i) => (
              <button key={x} className={metric === i ? 'sel' : ''} onClick={() => M(i)}>
                {x}
              </button>
            ))}
          </div>
          <svg viewBox="0 0 315 140" role="img" aria-label="近七天趋势">
            {[35, 73, 111].map((y) => (
              <path key={y} d={'M20 ' + y + ' H295'} stroke="#dce5df" strokeDasharray="4 3" />
            ))}
            {series.map((n, i) => {
              const x = 23 + i * 45,
                y = 111 - ((n ?? 0) * 80) / max,
                prev = series[i - 1]
              return (
                <g key={i}>
                  {n != null && prev != null && (
                    <line
                      x1={x - 45}
                      y1={111 - (prev * 80) / max}
                      x2={x}
                      y2={y}
                      stroke="#168167"
                      strokeWidth={2}
                    />
                  )}
                  {n != null && <circle cx={x} cy={y} r="4" fill="#168167" />}
                  <text x={x} y={y - 10} textAnchor="middle" fontSize="11" fill="#225f4e">
                    {n == null ? '—' : n + (metric ? 's' : '%')}
                  </text>
                  <text x={x} y="132" textAnchor="middle" fontSize="11" fill="#616961">
                    {i === 6 ? '今天' : days[21 + i].slice(5).replace('-', '/')}
                  </text>
                </g>
              )
            })}
          </svg>
          <small>
            {metric
              ? '仅独立答对且计时的题，显示中位数。请按同类题比较。'
              : '辅助完成不计为独立答对。'}{' '}
            横线表示当天没有可比数据。
          </small>
        </section>
      </div>
      <section className="card stack">
        <div className="spread">
          <h3>28 天学习日历</h3>
          <small>越深练得越多</small>
        </div>
        <div className="heat">
          {days.map((d, i) => {
            const minutes = (study[d] ?? 0) / 60
            return (
              <button
                key={d}
                title={d}
                aria-label={d}
                aria-pressed={selected === i}
                style={{
                  background:
                    minutes >= 15
                      ? '#125b49'
                      : minutes >= 5
                        ? '#339578'
                        : minutes || groups[i].length
                          ? '#b9e3cf'
                          : '#eef1ed',
                  color: minutes >= 5 ? 'white' : '#42504b',
                }}
                onClick={() => S(i)}
              >
                {Number(d.slice(-2))}
              </button>
            )
          })}
        </div>
        <small>
          {days[selected]}　学习 {((study[days[selected]] ?? 0) / 60).toFixed(1)} 分钟 ·{' '}
          {groups[selected].length} 题 · 独立答对{' '}
          {groups[selected].filter((x) => x.ok && !x.assisted).length} 题
        </small>
      </section>
      <section className="card stack">
        <h3>知识掌握分布</h3>
        <div className="chips">
          <button className={!whole ? 'sel' : ''} onClick={() => all(false)}>
            已练知识
          </button>
          <button className={whole ? 'sel' : ''} onClick={() => all(true)}>
            全部知识
          </button>
        </div>
        <div className="legendDots">
          {statusLabels.map(
            (s, i) =>
              (whole || i > 0) && (
                <small key={i}>
                  <i style={{ background: colors[i] }} />
                  {s}
                </small>
              ),
          )}
        </div>
        <small>
          {whole ? '灰色为尚未练过的题库组合。' : '只对比练过的组合，按最近一次表现着色。'}
          谱面题另计。
        </small>
        {!whole && !a.some((x) => !x.line) && <p>完成内置专项后，这里会出现掌握分布。</p>}
        {topics.map(([title], t) => {
          const m = mastery(t, a)
          if (!whole && !m.seen) return null
          return (
            <button
              key={t}
              className="skillLine"
              onClick={() => go({ page: 'setup', topic: t, direction: t === 12 ? 0 : undefined })}
            >
              <b>{t === 12 ? '节奏与织体 · 基础题' : title}</b>
              <Distribution counts={whole ? m.counts : [0, ...m.counts.slice(1)]} />
              <small>
                {whole ? '覆盖 ' + m.seen + '/' + m.total : '已练 ' + m.seen} · 稳定 {m.counts[4]}
              </small>
            </button>
          )
        })}
      </section>
    </>
  )
}
