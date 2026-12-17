import { useState } from 'react'
import { type Event } from './patterns'
import { pulse, lessons } from './accompaniment'
import { useData } from './store'
import { Piano } from './ui'
import { mod, pc, type Chord } from './theory'

export function Roll({
  events,
  id,
  at,
  hide,
  inspect,
}: {
  events: Event[]
  id: number
  at: number
  hide: boolean
  inspect: (i: number) => void
}) {
  const { division, beats } = lessons[id],
    size = division * beats
  const rows = [...new Set(events.map((e) => e.m))].sort((a, b) => b - a)
  return (
    <div className="noteRoll" aria-label="逐音时值图">
      <div className="pitches">
        <b>拍点</b>
        {rows.map((m) => {
          const e = events.find((e) => e.m === m)!
          return (
            <span className={e.hand === 'L' ? 'leftInk' : 'rightInk'} key={m}>
              {hide ? e.hand : e.n}
            </span>
          )
        })}
      </div>
      <div className="tracks">
        <div className="markers">
          {Array.from({ length: size }, (_, i) => (
            <button
              key={i}
              aria-label={'拍点 ' + pulse(id, i)}
              aria-pressed={at === i}
              onClick={() => inspect(i)}
            >
              {pulse(id, i)}
            </button>
          ))}
        </div>
        {rows.map((m) => (
          <div className="lane" key={m}>
            {events
              .filter((e) => e.m === m)
              .map((e, i) => (
                <i
                  key={i}
                  className={e.hand}
                  style={{
                    left: (100 * e.at) / size + '%',
                    width: 'calc(' + (100 * e.len) / size + '% - 2px)',
                  }}
                />
              ))}
          </div>
        ))}
        <i className="needle" style={{ left: (100 * (at + 0.5)) / size + '%' }} />
      </div>
    </div>
  )
}

export function Recall({ c, events, id }: { c: Chord; events: Event[]; id: number }) {
  const { quiet } = useData()
  const [grid, show] = useState(false),
    [picks, set] = useState<number[]>([]),
    [done, check] = useState(false)
  const { beats, division } = lessons[id]
  const target = grid
    ? [...new Set(events.filter((e) => e.hand === 'R').map((e) => e.at))]
    : [pc(c.bass)]
  const toggle = (n: number) => {
    if (!done) set(picks.includes(n) ? picks.filter((i) => i !== n) : [...(grid ? picks : []), n])
  }
  const ok = picks.length === target.length && target.every((i) => picks.includes(i))
  const reset = () => {
    check(false)
    set([])
  }
  return (
    <div className="stack recall">
      <div className="spread">
        <b>
          {c.name} · {grid ? '凭记忆点出右手全部起音' : '点出左手起始低音，忽略八度'}
        </b>
        <button
          className="soft"
          onClick={() => {
            reset()
            show(!grid)
          }}
        >
          换练{grid ? '低音' : '节奏'}
        </button>
      </div>
      {grid ? (
        <div className="tapGrid">
          {Array.from({ length: beats * division }, (_, i) => (
            <button
              key={i}
              aria-pressed={picks.includes(i)}
              disabled={done}
              className={done ? (target.includes(i) ? 'hit' : picks.includes(i) ? 'miss' : '') : ''}
              onClick={() => toggle(i)}
            >
              {pulse(id, i)}
            </button>
          ))}
        </div>
      ) : (
        <Piano
          quiet={quiet}
          lo={60}
          hi={72}
          hide
          classes
          left={done ? target : []}
          right={picks}
          tap={(n) => toggle(mod(n))}
        />
      )}
      {done && (
        <p role="status">
          {ok ? '答对了！' : '再对照一次。'}
          {grid
            ? '右手起音在 ' + target.map((i) => pulse(id, i)).join('、') + '，延音不重复按。'
            : '根音 ' + c.root + '，最低音 ' + c.bass + '。斜线右侧优先。'}
        </p>
      )}
      <div className="spread">
        <small>看谱回忆 · 即时核对，不计分</small>
        <button
          className="primary"
          disabled={!picks.length}
          onClick={() => (done ? reset() : check(true))}
        >
          {done ? '再试一次' : '核对'}
        </button>
      </div>
    </div>
  )
}
