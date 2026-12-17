import { useState, useLayoutEffect, useRef } from 'react'
import { play, stop } from './audio'
import { Piano } from './ui'
import { pc, type Chord } from './theory'
import { compact } from './voice'

export type Frame = {
  notes: number[]
  chord?: Chord
  index?: number
  shape?: number[]
  part?: number
  version?: string
}
let owner: (() => void) | undefined
export function usePlayer(context: string) {
  const [bpm, B] = useState(80),
    [loop, L] = useState(false),
    [frame, F] = useState<Frame>(),
    [paused, H] = useState(false)
  const state = useRef({ frames: [] as Frame[], at: 0, speed: 1 })
  const clear = useRef(function release() {
    if (owner === release) {
      stop()
      owner = undefined
    }
    state.current.frames = []
    F(undefined)
    H(false)
  }).current
  useLayoutEffect(() => {
    clear()
    return clear
  }, [context])
  function start(frames: Frame[], speed = 1, at = 0, tempo = bpm, repeat = loop) {
    if (!frames.length) return
    if (owner !== clear) owner?.()
    owner = clear
    state.current = { frames, at, speed }
    H(false)
    // Rotate at resume so a loop still includes its entire prefix.
    const seq = repeat ? [...frames.slice(at), ...frames.slice(0, at)] : frames.slice(at)
    play(
      seq.flatMap((x, i) => x.notes.map((m) => ({ m, at: i, len: 1, gain: 1 }))),
      0,
      seq.length,
      (tempo * speed) / 2,
      0,
      repeat,
      false,
      false,
      (i) => {
        state.current.at = (at + i) % frames.length
        F(seq[i])
      },
      clear,
    )
  }
  function change(tempo: number, repeat: boolean) {
    B(tempo)
    L(repeat)
    const { frames, speed, at } = state.current
    if (frames.length && !paused) start(frames, speed, at, tempo, repeat)
  }
  const controls = (
    <div className="row wrap transport">
      <label>
        <select aria-label="速度" value={bpm} onChange={(e) => change(+e.target.value, loop)}>
          {[40, 60, 80, 100, 120, 140, 160].map((x) => (
            <option key={x} value={x}>
              {x} BPM
            </option>
          ))}
        </select>
      </label>
      <button
        className={loop ? 'primary' : 'soft'}
        aria-pressed={loop}
        onClick={() => change(bpm, !loop)}
      >
        循环{loop ? '开' : '关'}
      </button>
      {frame && (
        <>
          <button
            className="soft"
            onClick={() => {
              const { frames, speed, at } = state.current
              if (paused) start(frames, speed, at)
              else {
                stop()
                H(true)
              }
            }}
          >
            {paused ? '继续' : '暂停'}
          </button>
          <button className="soft" onClick={clear}>
            停止
          </button>
        </>
      )}
    </div>
  )
  return {
    start,
    clear,
    controls,
    frame,
    live: paused ? [] : (frame?.notes ?? []),
    notes: (seq: number[][], speed = 1) =>
      start(
        seq.map((notes) => ({ notes })),
        speed,
      ),
  }
}
export function chartFrames(cs: Chord[]): Frame[] {
  return cs.map((chord, index) => {
    const shape = compact(chord, 0, 52).map((x) => x.m)
    return { chord, index, shape, notes: [36 + pc(chord.bass), ...shape] }
  })
}
export function Diagram({
  shape,
  root,
  bass,
  live,
  names,
  added,
  removed,
  ceiling = 72,
}: {
  shape: number[]
  root: string
  bass?: number
  live: number[]
  names: string[]
  added?: number[]
  removed?: number[]
  ceiling?: number
}) {
  const all = [...shape, ...live, ...(bass === undefined ? [] : [bass])]
  const different = bass !== undefined && bass % 12 !== pc(root)
  return (
    <>
      <Piano
        lo={Math.floor(Math.min(...all) / 12) * 12}
        hi={Math.ceil(Math.max(ceiling, ...all) / 12) * 12}
        names={names}
        sounding={live}
        added={added}
        removed={removed}
        left={all.filter((m) => m % 12 === pc(root))}
        right={shape}
        bass={different ? [bass] : []}
      />
      <small className="legend">
        <span>根音 / 主音</span>
        <span>组成音</span>
        <span>不同低音</span>
        <span>正在弹</span>
      </small>
    </>
  )
}
