import { useEffect, useState } from 'react'
import { Select } from './controls'

export function pulseResult(taps: number[], bpm: number) {
  const beat = 60000 / bpm
  const gaps = taps.slice(1).map((t, i) => t - taps[i])
  const mean = gaps.reduce((s, x) => s + x, 0) / gaps.length
  const drift = gaps.map((x) => Math.round(x - beat))
  return {
    drift,
    tempo: Math.round(60000 / mean),
    spread: Math.round(gaps.reduce((s, x) => s + Math.abs(x - mean), 0) / gaps.length),
  }
}
export function Pulse() {
  const [speed, set] = useState(0),
    [taps, mark] = useState<number[]>([]),
    [hint, show] = useState(true)
  const bpm = [60, 72, 90, 120][speed]
  useEffect(() => {
    const reset = () => mark([])
    document.addEventListener('visibilitychange', reset)
    return () => document.removeEventListener('visibilitychange', reset)
  }, [])
  const result = taps.length === 8 ? pulseResult(taps, bpm) : null
  function hit() {
    const now = performance.now()
    if (now - (taps.at(-1) ?? -Infinity) < 100) return
    mark(result || now - (taps.at(-1) ?? 0) > 3000 ? [now] : [...taps, now])
  }
  return (
    <section className="card stack pulseCoach">
      <div className="spread">
        <h2>稳拍练习</h2>
        <button className="soft" onClick={() => show(!hint)}>
          {hint ? '隐藏闪拍' : '显示闪拍'}
        </button>
      </div>
      <p>
        先看圆点闪动，每闪一次点一下。连续点 8 拍，再隐藏闪拍重试。首拍定起点，间隔超过 3
        秒重新开始。
      </p>
      <div className="row wrap">
        <Select
          name="目标速度"
          items={['60 BPM', '72 BPM', '90 BPM', '120 BPM']}
          val={speed}
          set={(i) => {
            set(i)
            mark([])
          }}
        />
        <button className="soft" onClick={() => mark([])}>
          重来
        </button>
      </div>
      <button
        className="pulsePad"
        onPointerDown={(e) => {
          if (e.isPrimary && e.button === 0) hit()
        }}
        onClick={(e) => {
          if (!e.detail) hit()
        }}
      >
        {hint && <i key={speed} style={{ animationDuration: 60 / bpm + 's' }} />}
        {result ? '再来一组' : '点这里　' + taps.length + ' / 8'}
      </button>
      {result && (
        <div role="status" className="studyHow">
          <b>
            平均 {result.tempo} BPM · 拍间波动 {result.spread} 毫秒
          </b>
          <p>
            各间隔相对目标的偏差（毫秒）　
            {result.drift.map((x) => (x > 0 ? '+' + x : x)).join('　')}
          </p>
          <p>
            正数表示间隔偏长，负数偏短。
            {result.spread > 60
              ? '把速度调慢，边数边点，先让间隔均匀。'
              : Math.abs(result.tempo - bpm) > 4
                ? '试着跟着圆点调整整体速度。'
                : '隐藏闪拍，再试能否保持。'}
          </p>
        </div>
      )}
      <small>
        只测点击间隔，波动为相对平均间隔的平均绝对偏差。设备延迟可能影响结果，练习不计入正确率。
      </small>
    </section>
  )
}
